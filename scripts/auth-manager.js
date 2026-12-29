// scripts/auth-manager.js
import { auth, db, googleProvider } from './firebase-config.js';
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, writeBatch, deleteDoc, terminate } from "firebase/firestore";
import { showToast } from './toast.js';

const ADDITIVE_COUNTERS = [
    'quizzesCompleted',
    'totalQuestionsAnswered',
    'totalCorrectAnswers',
    'perfectScores',
    'highScores80',
    'weekendQuizzesCompleted',
    'coins',
];

const SET_UNION_ARRAYS = [
    'badges',
    'unlockedAchievements',
    'achievements',
    'inventory',
    'claimedSimMissions',
    'claimedSimMastery',
];

const SESSION_SYNC_KEY = 'auth_session_sync_v1';
const CUSTOM_QUIZ_SYNC_KEY = 'auth_custom_quiz_sync_v1';
const SESSION_SYNC_TTL_MS = 30 * 60 * 1000;
const HISTORY_DEBOUNCE_MS = 120 * 1000;

/**
 * Returns a shallow copy of a plain user payload object without privileged fields.
 * Clients must never create or modify `role`, `isAdmin`, or `email` on their own user document.
 * @param {object} data
 * @returns {object}
 */
export function sanitizeUserPayload(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const copy = { ...data };
    delete copy.role;
    delete copy.isAdmin;
    delete copy.email;
    return copy;
}

/**
 * Resolves the authoritative XP value from a user data object (`xp` preferred over legacy `totalXP`).
 * @param {object | null | undefined} data
 * @returns {number}
 */
export function resolveUserXP(data) {
    if (!data || typeof data !== 'object') return 0;
    if (data.xp !== undefined && data.xp !== null) {
        const val = Number(data.xp);
        if (Number.isFinite(val)) return val;
    }
    if (data.totalXP !== undefined && data.totalXP !== null) {
        const val = Number(data.totalXP);
        if (Number.isFinite(val)) return val;
    }
    return 0;
}

/**
 * Returns true when local guest data holds meaningful progress worth merging into Cloud.
 * @param {object | null | undefined} localData
 * @returns {boolean}
 */
export function hasGuestProgress(localData) {
    if (!localData || typeof localData !== 'object' || Array.isArray(localData)) return false;
    return (
        resolveUserXP(localData) > 0 ||
        Number(localData.coins || 0) > 0 ||
        (Array.isArray(localData.claimedSimMissions) && localData.claimedSimMissions.length > 0) ||
        Number(localData.quizzesCompleted || 0) > 0 ||
        Number(localData.totalQuestionsAnswered || 0) > 0
    );
}

/**
 * Merges un-synced local guest progress into existing Cloud user data without overwriting Cloud identity/config
 * or copying privileged fields such as `role`.
 * @param {object} cloudData
 * @param {object} localData
 * @returns {object}
 */
export function mergeGuestWithCloudData(cloudData, localData) {
    const baseCloud = cloudData && typeof cloudData === 'object' ? cloudData : {};
    const baseLocal = localData && typeof localData === 'object' ? localData : {};
    const merged = { ...baseCloud };

    const mergedXP = resolveUserXP(baseCloud) + resolveUserXP(baseLocal);
    merged.xp = mergedXP;
    if ('totalXP' in baseCloud || 'totalXP' in baseLocal) {
        merged.totalXP = mergedXP;
    }

    for (const key of Object.keys(baseLocal)) {
        if (
            key.endsWith('XP') &&
            key !== 'xp' &&
            key !== 'totalXP' &&
            key !== 'totalSpentXP'
        ) {
            const localVal = Number(baseLocal[key]);
            if (Number.isFinite(localVal) && localVal > 0) {
                merged[key] = (Number(baseCloud[key]) || 0) + localVal;
            }
        }
    }

    for (const key of ADDITIVE_COUNTERS) {
        const localVal = Number(baseLocal[key]);
        if (Number.isFinite(localVal) && localVal > 0) {
            merged[key] = (Number(baseCloud[key]) || 0) + localVal;
        }
    }

    for (const key of SET_UNION_ARRAYS) {
        const localArr = Array.isArray(baseLocal[key]) ? baseLocal[key] : [];
        if (localArr.length > 0) {
            const cloudArr = Array.isArray(baseCloud[key]) ? baseCloud[key] : [];
            merged[key] = Array.from(new Set([...cloudArr, ...localArr]));
        }
    }

    const cloudExplore = baseCloud.simExploreDaily && typeof baseCloud.simExploreDaily === 'object' ? baseCloud.simExploreDaily : null;
    const localExplore = baseLocal.simExploreDaily && typeof baseLocal.simExploreDaily === 'object' ? baseLocal.simExploreDaily : null;
    if (cloudExplore || localExplore) {
        const cDate = typeof cloudExplore?.date === 'string' ? cloudExplore.date : '';
        const lDate = typeof localExplore?.date === 'string' ? localExplore.date : '';
        if (cDate && lDate && cDate === lDate) {
            const cIds = Array.isArray(cloudExplore.questionIds) ? cloudExplore.questionIds : [];
            const lIds = Array.isArray(localExplore.questionIds) ? localExplore.questionIds : [];
            const mergedIds = Array.from(new Set([...cIds, ...lIds]));
            merged.simExploreDaily = {
                date: cDate,
                questionIds: mergedIds,
                count: Math.max(Number(cloudExplore.count) || 0, Number(localExplore.count) || 0, mergedIds.length),
            };
        } else if (lDate && (!cDate || lDate > cDate)) {
            merged.simExploreDaily = {
                date: lDate,
                questionIds: Array.isArray(localExplore.questionIds) ? Array.from(new Set(localExplore.questionIds)) : [],
                count: Math.max(0, Number(localExplore.count) || 0),
            };
        }
    }

    return merged;
}

class AuthManagerInternal {
    constructor() {
        this.currentUser = null;
        this.onUserChangeCallbacks = [];
        this.isInitialized = false;
        this.LOCAL_STORAGE_KEY = 'app_gamification_data'; // คีย์หลักที่คุณใช้เก็บข้อมูลใน LocalStorage
        this.isLoggingIn = false;
        this.isCloudSyncInProgress = false;
        this._lastWrittenUserHash = null;
        this._pendingHistoryWrites = new Map();
        this._historyDebounceTimers = new Map();
        this._lastWrittenHistoryHashes = new Map();

        // Promise เพื่อรอให้ตรวจสอบ Auth เสร็จสิ้นครั้งแรก
        this.authReadyPromise = new Promise((resolve) => {
            this.resolveAuthReady = resolve;
        });

        this.init();
        this.handlePostLogout();
        this.setupNetworkListeners();
        this.setupUnloadFlushListeners();
    }

    setupUnloadFlushListeners() {
        if (typeof window === 'undefined' || typeof document === 'undefined') return;
        window.addEventListener('pagehide', () => {
            this.flushPendingHistoryWrites();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                this.flushPendingHistoryWrites();
            }
        });
    }

    isSessionSyncFresh(uid) {
        if (!uid) return false;
        try {
            const raw = sessionStorage.getItem(SESSION_SYNC_KEY);
            if (!raw) return false;
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.uid !== uid) return false;
            const age = Date.now() - Number(parsed.timestamp || 0);
            return age >= 0 && age < SESSION_SYNC_TTL_MS && Boolean(localStorage.getItem(this.LOCAL_STORAGE_KEY));
        } catch (e) {
            return false;
        }
    }

    markSessionSynced(uid) {
        if (!uid) return;
        try {
            sessionStorage.setItem(SESSION_SYNC_KEY, JSON.stringify({ uid, timestamp: Date.now() }));
        } catch (e) {
            // Ignore sessionStorage errors
        }
    }

    clearSessionSyncCache() {
        try {
            sessionStorage.removeItem(SESSION_SYNC_KEY);
            sessionStorage.removeItem(CUSTOM_QUIZ_SYNC_KEY);
        } catch (e) {
            // Ignore sessionStorage errors
        }
    }

    clearPendingHistoryState() {
        if (this._historyDebounceTimers) {
            this._historyDebounceTimers.forEach((timerId) => clearTimeout(timerId));
            this._historyDebounceTimers.clear();
        }
        if (this._pendingHistoryWrites) {
            this._pendingHistoryWrites.clear();
        }
        if (this._lastWrittenHistoryHashes) {
            this._lastWrittenHistoryHashes.clear();
        }
    }

    init() {
        // TEST MODE: Bypass Authentication for E2E Testing (Uncomment to enable)
        /*
        if (localStorage.getItem('TEST_MODE') === 'true') {
            console.log("⚠️ TEST_MODE ENABLED: Simulating Auth");
            this.isInitialized = true;
            this.currentUser = {
                uid: 'test-user-id',
                displayName: 'Test User',
                photoURL: './assets/icons/study.png',
                email: 'test@example.com'
            };
            if (this.resolveAuthReady) {
                this.resolveAuthReady(this.currentUser);
                this.resolveAuthReady = null;
            }
            return; // Skip real auth
        }
        */

        onAuthStateChanged(auth, async (user) => {
            const previousUser = this.currentUser; // เก็บสถานะผู้ใช้ก่อนหน้า
            this.isInitialized = true;
            if (user) {
                this.isCloudSyncInProgress = true;
            }
            this.currentUser = user;
            if (user) {
                console.log("User signed in:", user.uid);

                // NEW: ตรวจสอบว่ามีการสลับบัญชีหรือไม่ (Switching Account)
                // ถ้ามีผู้ใช้ก่อนหน้า และไม่ตรงกับผู้ใช้ใหม่ ให้ล้างข้อมูลในเครื่องทิ้งเพื่อไม่ให้ข้อมูลปนกัน
                if (previousUser && previousUser.uid !== user.uid) {
                    console.log("Account switched. Clearing local data to prevent merge.");
                    localStorage.removeItem(this.LOCAL_STORAGE_KEY);
                    localStorage.removeItem('last_cloud_sync');
                    localStorage.removeItem('customQuizzesList');
                    this.clearSessionSyncCache();
                    this._lastWrittenUserHash = null;
                    this.clearPendingHistoryState();

                    const keysToRemove = [];
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);
                        if (key && key.startsWith('quizState-')) {
                            keysToRemove.push(key);
                        }
                    }
                    keysToRemove.forEach(k => localStorage.removeItem(k));
                }

                if (this.isSessionSyncFresh(user.uid)) {
                    this.isCloudSyncInProgress = false;
                } else {
                    try {
                        // Add delay to allow connection to stabilize
                        await new Promise(resolve => setTimeout(resolve, 1000));

                        // Optimized: Run sync operations in parallel
                        await Promise.all([
                            this.syncLocalToCloud(user),
                            this.syncHistory(user)
                        ]);
                        this.markSessionSynced(user.uid);
                    } catch (e) {
                        console.warn("Data sync failed:", e);
                    } finally {
                        this.isCloudSyncInProgress = false;
                    }
                }
            } else {
                this.isCloudSyncInProgress = false;
                console.log("User signed out");
            }
            this.notifyUserChange(user);

            // แจ้งว่า Auth ตรวจสอบเสร็จแล้ว (ไม่ว่าจะล็อกอินหรือไม่)
            if (this.resolveAuthReady) {
                this.resolveAuthReady(user);
                this.resolveAuthReady = null; // เรียกแค่ครั้งเดียว
            }
        });
    }

    handlePostLogout() {
        if (sessionStorage.getItem('logout_toast')) {
            sessionStorage.removeItem('logout_toast');
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => {
                    showToast('ออกจากระบบสำเร็จ', 'คุณได้ออกจากระบบเรียบร้อยแล้ว', '👋');
                });
            } else {
                showToast('ออกจากระบบสำเร็จ', 'คุณได้ออกจากระบบเรียบร้อยแล้ว', '👋');
            }
        }

        if (sessionStorage.getItem('login_toast')) {
            sessionStorage.removeItem('login_toast');

            // ตรวจสอบว่าอยู่หน้า Profile แล้วหรือยัง และกำหนด URL ให้ถูกต้องตามโฟลเดอร์ที่อยู่
            const isProfilePage = window.location.pathname.includes('profile.html');
            const isInQuizFolder = window.location.pathname.includes('/quiz/');
            const profileUrl = isInQuizFolder ? '../profile.html' : './profile.html';
            const action = isProfilePage ? null : { label: 'ไปที่หน้า Profile', url: profileUrl };

            const showLoginToast = () => showToast('เข้าสู่ระบบสำเร็จ', 'ยินดีต้อนรับกลับมา!', '🎉', 'success', action);
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', showLoginToast);
            } else {
                showLoginToast();
            }
        }
    }

    setupNetworkListeners() {
        const updateStatus = () => {
            const statusEl = document.getElementById('header-network-status');
            if (!statusEl) return;

            if (navigator.onLine) {
                // Online: Show briefly
                statusEl.innerHTML = `
                    <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 shadow-sm">
                        <span class="relative flex h-2 w-2">
                          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span class="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <span class="text-[10px] font-bold text-green-700 dark:text-green-300">ONLINE</span>
                    </div>
                `;
                statusEl.classList.remove('hidden');

                if (this.onlineStatusTimeout) clearTimeout(this.onlineStatusTimeout);
                this.onlineStatusTimeout = setTimeout(() => {
                    statusEl.classList.add('hidden');
                }, 3000);
            } else {
                // Offline: Show permanently
                if (this.onlineStatusTimeout) clearTimeout(this.onlineStatusTimeout);
                statusEl.innerHTML = `
                    <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 shadow-sm">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 text-red-600 dark:text-red-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M13.477 14.89A6 6 0 015.11 6.524l1.414 1.414a4 4 0 005.656 5.656l1.298 1.297zm-7.98 1.122a1 1 0 001.414 1.415l11.314-11.315a1 1 0 00-1.414-1.414L5.497 16.012z" clip-rule="evenodd" />
                        </svg>
                        <span class="text-[10px] font-bold text-red-700 dark:text-red-300">OFFLINE</span>
                    </div>
                `;
                statusEl.classList.remove('hidden');
            }
        };

        window.addEventListener('online', updateStatus);
        window.addEventListener('offline', updateStatus);

        // Check periodically for header element injection (bounded so pages without header stop polling)
        let checkAttempts = 0;
        const checkHeader = setInterval(() => {
            const statusEl = document.getElementById('header-network-status');
            checkAttempts++;
            if (statusEl || checkAttempts >= 15) {
                clearInterval(checkHeader);
                if (statusEl && !navigator.onLine) updateStatus();
            }
        }, 1000);
    }

    // ฟังก์ชัน Login
    async login() {
        if (this.isLoggingIn) {
            console.log("Login already in progress. Ignoring.");
            return;
        }

        this.isLoggingIn = true;
        try {
            const result = await signInWithPopup(auth, googleProvider);
            sessionStorage.setItem('login_toast', 'true');

            // Redirect to profile if on homepage (and not in a quiz subfolder), otherwise reload to preserve context
            const path = window.location.pathname;
            const isHomePage = (path.endsWith('/') || path.endsWith('index.html')) && !path.includes('/quiz/');

            if (isHomePage) {
                window.location.href = './profile.html';
            } else {
                window.location.reload();
            }

            return result.user;
        } catch (error) {
            console.error("Login failed:", error);
            // Ignore popup closed by user error
            if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
                console.warn("Login popup was closed or cancelled.");
            } else if (error.code === 'auth/network-request-failed') {
                showToast('เข้าสู่ระบบไม่สำเร็จ', 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบอินเทอร์เน็ต', '⚠️', 'error');
            } else {
                throw error;
            }
        } finally {
            this.isLoggingIn = false;
        }
    }

    // ฟังก์ชัน Logout
    async logout() {
        try {
            await signOut(auth);

            // Terminate Firestore to prevent connection errors during cleanup
            try {
                await terminate(db);
            } catch (e) {
                console.warn("Firestore termination error:", e);
            }

            // Clear main gamification data to prevent data leakage
            localStorage.removeItem(this.LOCAL_STORAGE_KEY);
            localStorage.removeItem('last_cloud_sync');
            localStorage.removeItem('customQuizzesList');

            // Clear quiz history items
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('quizState-')) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));

            // Clear SessionStorage and pending writes
            this.clearPendingHistoryState();
            this._lastWrittenUserHash = null;
            this.clearSessionSyncCache();
            sessionStorage.clear();

            // Set flag to show toast after reload
            sessionStorage.setItem('logout_toast', 'true');

            // Optional: ล้างหน้าจอหรือรีโหลด
            window.location.reload();
        } catch (error) {
            console.error("Logout failed:", error);
            showToast('ออกจากระบบไม่สำเร็จ', 'เกิดข้อผิดพลาดในการออกจากระบบ', '❌', 'error');
        }
    }

    getCachedUser() {
        return this.currentUser;
    }

    // ลงทะเบียน Callback เพื่ออัปเดต UI เมื่อสถานะล็อกอินเปลี่ยน
    onUserChange(callback) {
        this.onUserChangeCallbacks.push(callback);
        if (this.isInitialized) {
            callback(this.currentUser);
        }
        return () => {
            this.onUserChangeCallbacks = this.onUserChangeCallbacks.filter(cb => cb !== callback);
        };
    }

    notifyUserChange(user) {
        this.onUserChangeCallbacks.forEach(cb => cb(user));
    }

    // ฟังก์ชันสำหรับรอให้ Auth พร้อมใช้งาน
    async waitForAuthReady() {
        // OPTIMIZED: Return immediately if already initialized
        if (this.isInitialized) {
            return this.currentUser;
        }

        // Fallback: If authReadyPromise takes too long (e.g. 2s), assume not logged in to unblock the UI
        const timeout = new Promise(resolve => setTimeout(() => resolve(null), 2000));
        await Promise.race([this.authReadyPromise, timeout]);
        return this.currentUser;
    }

    /**
     * Helper function to retry Firestore operations on failure
     * @param {Function} operation - Async function to execute
     * @param {number} maxRetries - Maximum number of retries
     * @param {number} baseDelay - Initial delay in ms
     */
    async retryOperation(operation, maxRetries = 3, baseDelay = 2000) {
        let lastError;
        for (let i = 0; i < maxRetries; i++) {
            try {
                // Add a timeout to the operation itself to prevent indefinite hanging
                const operationPromise = operation();
                const timeoutPromise = new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Operation timed out')), 10000)
                );

                return await Promise.race([operationPromise, timeoutPromise]);
            } catch (error) {
                lastError = error;
                // Explicitly do NOT retry Quota Exceeded errors as it will just spam the API
                if (error.code === 'resource-exhausted' || error.message?.includes('Quota') || error.message?.includes('exceeded')) {
                    throw error;
                }

                // Retry on network errors or unavailable service
                const isRetryable = error.code === 'unavailable' ||
                    error.message?.includes('offline') ||
                    error.message?.includes('transport') ||
                    error.message?.includes('network') ||
                    error.message?.includes('timed out'); // Also retry timeouts

                if (!isRetryable) throw error;

                const delay = baseDelay * Math.pow(2, i);
                console.warn(`Firestore operation failed (attempt ${i + 1}/${maxRetries}). Retrying in ${delay}ms...`, error);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        throw lastError;
    }

    // --- ส่วนจัดการข้อมูล (Data Sync) ---

    // ฟังก์ชันหลักสำหรับโหลดข้อมูล (ใช้แทนการดึง localStorage โดยตรง)
    async loadUserData() {
        if (this.currentUser) {
            if (this.isSessionSyncFresh(this.currentUser.uid)) {
                try {
                    const cachedLocal = localStorage.getItem(this.LOCAL_STORAGE_KEY);
                    if (cachedLocal) return JSON.parse(cachedLocal);
                } catch (e) {
                    console.warn("AuthManager: Failed to parse cached local data:", e);
                }
            }

            // ถ้าล็อกอิน ให้ดึงจาก Firestore
            const docRef = doc(db, "users", this.currentUser.uid);

            try {
                const docSnap = await this.retryOperation(() => getDoc(docRef));

                if (docSnap.exists()) {
                    const cloudData = docSnap.data();
                    // อัปเดตลง LocalStorage ด้วยเพื่อให้โค้ดเดิมทำงานต่อได้ (Hybrid)
                    localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(cloudData));
                    this._lastWrittenUserHash = `${this.currentUser.uid}:${JSON.stringify(sanitizeUserPayload(cloudData))}`;
                    this.markSessionSynced(this.currentUser.uid);
                    this.updateLastSyncTime('load');
                    return cloudData;
                }
            } catch (error) {
                console.warn("Failed to load cloud data after retries, falling back to local:", error);
            }
        }

        // ถ้าไม่ล็อกอิน หรือไม่มีข้อมูลบน Cloud ให้ดึงจาก LocalStorage
        try {
            const localData = localStorage.getItem(this.LOCAL_STORAGE_KEY);
            return localData ? JSON.parse(localData) : null;
        } catch (e) {
            console.warn("AuthManager: Failed to parse local data:", e);
            return null;
        }
    }

    // ฟังก์ชันหลักสำหรับบันทึกข้อมูล (ใช้แทนการ setItem)
    async saveUserData(data) {
        // 1. บันทึกลง LocalStorage เสมอ (เพื่อความเร็วและ Offline เบื้องต้น)
        try {
            localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.warn("AuthManager: Failed to save to localStorage:", e);
        }

        // 2. ถ้าล็อกอิน และไม่ได้อยู่ระหว่างการดึงข้อมูลซิงค์เริ่มต้น ให้บันทึกลง Firestore จุดเดียว (users/{uid})
        if (this.currentUser && !this.isCloudSyncInProgress) {
            try {
                const safeData = sanitizeUserPayload(data);
                const payloadHash = `${this.currentUser.uid}:${JSON.stringify(safeData)}`;
                if (this._lastWrittenUserHash === payloadHash) {
                    return;
                }
                const userRef = doc(db, "users", this.currentUser.uid);
                // ใช้ setDoc แบบ merge: true เพื่อไม่ให้ข้อมูลอื่นหาย (รวมถึง role บน Cloud)
                await this.retryOperation(() => setDoc(userRef, safeData, { merge: true }));
                this._lastWrittenUserHash = payloadHash;
                this.markSessionSynced(this.currentUser.uid);
                this.updateLastSyncTime();
            } catch (e) {
                console.error("Error saving to cloud:", e);
            }
        }
    }

    // ฟังก์ชัน Sync ข้อมูลกับ Cloud เมื่อล็อกอิน
    async syncLocalToCloud(user) {
        if (!user) return;
        const hadPriorCloudSync = Boolean(localStorage.getItem('last_cloud_sync'));
        const localDataString = localStorage.getItem(this.LOCAL_STORAGE_KEY);
        let localData = null;
        if (localDataString) {
            try {
                localData = JSON.parse(localDataString);
            } catch (e) {
                console.warn("AuthManager: Failed to parse local data for cloud sync:", e);
            }
        }

        const userRef = doc(db, "users", user.uid);
        const docSnap = await this.retryOperation(() => getDoc(userRef));
        if (!docSnap) return;

        if (docSnap.exists()) {
            const cloudData = docSnap.data();

            // กรณี: เล่นแบบ Guest บนเครื่องใหม่ (ยังไม่เคยซิงค์ Cloud) แล้วค่อยล็อกอินบัญชีเดิมที่มีข้อมูลบน Cloud
            if (!hadPriorCloudSync && hasGuestProgress(localData)) {
                const guestXP = resolveUserXP(localData);
                const mergedData = mergeGuestWithCloudData(cloudData, localData);
                const safePayload = sanitizeUserPayload(mergedData);

                await this.retryOperation(() => setDoc(userRef, safePayload, { merge: true }));
                this._lastWrittenUserHash = `${user.uid}:${JSON.stringify(safePayload)}`;

                try {
                    localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(mergedData));
                    this.updateLastSyncTime();
                } catch (e) {
                    console.warn("AuthManager: Failed to save merged cloud data to local storage:", e);
                }

                showToast(
                    'ผสานข้อมูลสำเร็จ',
                    guestXP > 0
                        ? `รวมคะแนนจากการเล่นก่อนเข้าสู่ระบบ (+${guestXP.toLocaleString()} XP) เข้ากับบัญชีของคุณแล้ว!`
                        : 'รวมความคืบหน้าจากการเล่นก่อนเข้าสู่ระบบเข้ากับบัญชีของคุณแล้ว!',
                    '☁️',
                    'success'
                );
                return;
            }

            // กรณี: ผู้ใช้เดิมที่ข้อมูลในเครื่องสูงกว่าบน Cloud (เช่น เคยติดกฎ 60 keys) ให้อัปเดตค่าที่สูงกว่าขึ้น Cloud 1 ครั้ง
            const localXP = resolveUserXP(localData);
            const cloudXP = resolveUserXP(cloudData);
            const localQuizzes = Number(localData?.quizzesCompleted || 0);
            const cloudQuizzes = Number(cloudData?.quizzesCompleted || 0);
            const localQuestions = Number(localData?.totalQuestionsAnswered || 0);
            const cloudQuestions = Number(cloudData?.totalQuestionsAnswered || 0);

            if (localData && (localXP > cloudXP || localQuizzes > cloudQuizzes || localQuestions > cloudQuestions)) {
                const maxXP = Math.max(localXP, cloudXP);
                const recovered = {
                    ...cloudData,
                    ...sanitizeUserPayload(localData),
                    xp: maxXP,
                    quizzesCompleted: Math.max(localQuizzes, cloudQuizzes),
                    totalQuestionsAnswered: Math.max(localQuestions, cloudQuestions),
                };
                if ('totalXP' in cloudData || 'totalXP' in localData) {
                    recovered.totalXP = maxXP;
                }
                const safeRecovered = sanitizeUserPayload(recovered);
                await this.retryOperation(() => setDoc(userRef, safeRecovered, { merge: true }));
                this._lastWrittenUserHash = `${user.uid}:${JSON.stringify(safeRecovered)}`;
                try {
                    localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(safeRecovered));
                    this.updateLastSyncTime();
                } catch (e) {
                    console.warn("AuthManager: Failed to save recovered local data:", e);
                }
                return;
            }

            // กรณี: มีข้อมูลบน Cloud อยู่แล้ว และเท่ากับหรือสูงกว่าข้อมูลในเครื่อง (0 Write)
            console.log("Found cloud data, syncing to local...");
            this._lastWrittenUserHash = `${user.uid}:${JSON.stringify(sanitizeUserPayload(cloudData))}`;
            try {
                localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(cloudData));
                this.updateLastSyncTime('load');
            } catch (e) {
                console.warn("AuthManager: Failed to sync cloud data to local storage:", e);
            }
            return;
        }

        // กรณี: ผู้ใช้ใหม่บน Cloud แต่มีข้อมูลในเครื่อง (ผู้เรียนเก่าเพิ่งล็อกอิน)
        if (!localData) return;

        const safeLocalData = sanitizeUserPayload(localData);
        console.log("Migrating local data to cloud...");
        await this.retryOperation(() => setDoc(userRef, safeLocalData));
        this._lastWrittenUserHash = `${user.uid}:${JSON.stringify(safeLocalData)}`;
        this.updateLastSyncTime();
        showToast('ซิงค์ข้อมูลสำเร็จ', 'ซิงค์ข้อมูลเก่าของคุณขึ้นระบบเรียบร้อยแล้ว!', '☁️', 'success');
    }

    // บันทึกเวลาซิงค์ล่าสุดและแจ้งเตือน UI
    updateLastSyncTime(action = 'save') {
        const now = new Date().toISOString();
        try {
            localStorage.setItem('last_cloud_sync', now);
        } catch (e) {
            // Ignore
        }
        // ส่ง Event ให้หน้าจออื่นรับรู้
        window.dispatchEvent(new CustomEvent('auth-synced', { detail: { time: now, action } }));
    }

    getLastSyncTime() {
        return localStorage.getItem('last_cloud_sync');
    }

    // --- ส่วนจัดการการลบข้อมูล (Deletion Management) ---

    /**
     * ลบประวัติการทำแบบทดสอบ 1 รายการ ทั้งใน LocalStorage และ Firestore
     * @param {string} key - The storage key of the quiz history to delete (e.g., 'quizState-...')
     */
    async deleteQuizHistoryItem(key) {
        localStorage.removeItem(key); // Remove from local
        if (this._historyDebounceTimers?.has(key)) {
            clearTimeout(this._historyDebounceTimers.get(key));
            this._historyDebounceTimers.delete(key);
        }
        this._pendingHistoryWrites?.delete(key);
        this._lastWrittenHistoryHashes?.delete(key);
        if (this.currentUser) {
            try {
                const docRef = doc(db, "users", this.currentUser.uid, "quiz_history", key);
                await deleteDoc(docRef);
                console.log(`Deleted history item ${key} from cloud.`);
            } catch (e) {
                console.error("Error deleting quiz history item from cloud:", e);
            }
        }
    }

    /**
     * รีเซ็ตข้อมูล Gamification ทั้งหมด (XP, Level, Badges)
     */
    async resetGamificationData() {
        localStorage.removeItem(this.LOCAL_STORAGE_KEY); // Remove from local
        if (this.currentUser) {
            try {
                const batch = writeBatch(db);
                const userDocRef = doc(db, "users", this.currentUser.uid);
                const leaderboardDocRef = doc(db, "leaderboard", this.currentUser.uid);

                // ลบข้อมูลผู้ใช้และข้อมูลบน Leaderboard
                batch.delete(userDocRef);
                batch.delete(leaderboardDocRef);

                await batch.commit();
                console.log("Deleted user gamification and leaderboard data from cloud.");
            } catch (e) {
                console.error("Error resetting gamification data on cloud:", e);
            }
        }
    }

    /**
     * ลบประวัติการทำข้อสอบและแบบทดสอบที่สร้างเองทั้งหมดจาก Cloud
     */
    async clearAllCloudHistory() {
        if (!this.currentUser) return;

        const batch = writeBatch(db);
        let deletedCount = 0;

        try {
            // ลบ quiz_history ทั้งหมด
            const historyRef = collection(db, "users", this.currentUser.uid, "quiz_history");
            const historySnapshot = await getDocs(historyRef);
            historySnapshot.forEach(doc => { batch.delete(doc.ref); deletedCount++; });

            // ลบ custom_quizzes ทั้งหมด
            const customQuizzesRef = collection(db, "users", this.currentUser.uid, "custom_quizzes");
            const customQuizzesSnapshot = await getDocs(customQuizzesRef);
            customQuizzesSnapshot.forEach(doc => { batch.delete(doc.ref); deletedCount++; });

            if (deletedCount > 0) await batch.commit();
            console.log(`Successfully deleted ${deletedCount} history/custom quiz documents from cloud.`);
        } catch (e) {
            console.error("Error clearing all cloud history:", e);
        }
    }

    // --- ส่วนจัดการประวัติการทำข้อสอบ (Quiz History Sync) ---

    // ฟังก์ชันซิงค์ประวัติทั้งหมด (ทำงานตอนล็อกอิน)
    async syncHistory(user) {
        if (!user) return;

        const historyRef = collection(db, "users", user.uid, "quiz_history");

        try {
            // 1. ดึงข้อมูลจาก Cloud มาเทียบ
            const cloudSnapshot = await this.retryOperation(() => getDocs(historyRef));
            const cloudMap = new Map();
            cloudSnapshot.forEach(doc => {
                cloudMap.set(doc.id, doc.data());
            });

            const batch = writeBatch(db);
            let batchCount = 0;
            let hasChanges = false;

            // 2. วนลูปดูข้อมูลในเครื่อง (LocalStorage)
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                // เช็คว่าเป็น key ของประวัติข้อสอบหรือไม่
                if (key && key.startsWith('quizState-')) {
                    try {
                        const localData = JSON.parse(localStorage.getItem(key));
                        const cloudData = cloudMap.get(key);

                        const localTime = localData.lastAttemptTimestamp || 0;
                        const cloudTime = cloudData ? (cloudData.lastAttemptTimestamp || 0) : -1;

                        const localFinished = Boolean(localData?.isFinished);
                        const cloudFinished = Boolean(cloudData?.isFinished);

                        if ((localFinished && !cloudFinished) || (localTime > cloudTime && !(cloudFinished && !localFinished))) {
                            // ถ้าข้อมูลในเครื่องเสร็จแล้ว (แต่ Cloud ยังไม่เสร็จ) หรือใหม่กว่า -> อัปขึ้น Cloud
                            const docRef = doc(historyRef, key);
                            batch.set(docRef, localData);
                            batchCount++;
                            hasChanges = true;
                        } else if ((cloudFinished && !localFinished) || cloudTime > localTime) {
                            // ถ้าข้อมูลบน Cloud เสร็จแล้วหรือใหม่กว่า -> ดึงลงเครื่อง
                            localStorage.setItem(key, JSON.stringify(cloudData));
                            hasChanges = true;
                        }
                    } catch (e) {
                        console.warn("Error syncing key:", key, e);
                    }
                }
            }

            // 3. เช็คข้อมูลที่มีบน Cloud แต่ไม่มีในเครื่อง (กรณีเครื่องใหม่)
            cloudMap.forEach((data, key) => {
                if (!localStorage.getItem(key)) {
                    localStorage.setItem(key, JSON.stringify(data));
                    hasChanges = true;
                }
            });

            if (batchCount > 0) {
                await this.retryOperation(() => batch.commit());
                console.log(`Uploaded ${batchCount} quiz history items.`);
            }

            if (hasChanges) {
                this.updateLastSyncTime('load');
            }
        } catch (e) {
            console.error("Error syncing history:", e);
        }
    }

    // --- ส่วนจัดการแบบทดสอบที่สร้างเอง (Custom Quiz Sync) ---

    async saveCustomQuiz(quizData) {
        if (!this.currentUser) return;
        try {
            const docRef = doc(db, "users", this.currentUser.uid, "custom_quizzes", quizData.customId);
            await this.retryOperation(() => setDoc(docRef, quizData));
            try { sessionStorage.removeItem(CUSTOM_QUIZ_SYNC_KEY); } catch (e) { /* ignore */ }
            this.updateLastSyncTime();
            console.log(`Synced custom quiz ${quizData.customId} to cloud.`);
        } catch (e) {
            console.error("Error saving custom quiz to cloud:", e);
            throw e;
        }
    }

    async deleteCustomQuiz(quizData) {
        if (!this.currentUser || !quizData || !quizData.customId) return;
        try {
            const batch = writeBatch(db);
            const quizDefRef = doc(db, "users", this.currentUser.uid, "custom_quizzes", quizData.customId);
            batch.delete(quizDefRef);

            // Also delete associated progress if it exists
            if (quizData.storageKey) {
                const progressRef = doc(db, "users", this.currentUser.uid, "quiz_history", quizData.storageKey);
                batch.delete(progressRef);
            }

            await this.retryOperation(() => batch.commit());
            try { sessionStorage.removeItem(CUSTOM_QUIZ_SYNC_KEY); } catch (e) { /* ignore */ }
            console.log(`Deleted custom quiz ${quizData.customId} and its history from cloud.`);
        } catch (e) {
            console.error("Error deleting custom quiz from cloud:", e);
            throw e;
        }
    }

    async updateCustomQuiz(customId, dataToUpdate) {
        if (!this.currentUser || !customId) return;
        try {
            const docRef = doc(db, "users", this.currentUser.uid, "custom_quizzes", customId);
            await this.retryOperation(() => updateDoc(docRef, dataToUpdate));
            try { sessionStorage.removeItem(CUSTOM_QUIZ_SYNC_KEY); } catch (e) { /* ignore */ }
            this.updateLastSyncTime();
        } catch (e) {
            console.error(`Error updating custom quiz ${customId} in cloud:`, e);
            throw e;
        }
    }

    // ฟังก์ชันซิงค์รายการ Custom Quiz (เรียกจาก custom-quiz-handler.js) — แคช 30 นาทีใน sessionStorage
    async syncCustomQuizzes(localQuizzes) {
        if (!this.currentUser) return localQuizzes;

        try {
            const cachedRaw = sessionStorage.getItem(CUSTOM_QUIZ_SYNC_KEY);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw);
                if (
                    cached &&
                    cached.uid === this.currentUser.uid &&
                    (Date.now() - Number(cached.timestamp || 0)) < SESSION_SYNC_TTL_MS
                ) {
                    return localQuizzes;
                }
            }
        } catch (e) {
            // Ignore sessionStorage errors
        }

        try {
            const customQuizzesRef = collection(db, 'users', this.currentUser.uid, 'custom_quizzes');
            const cloudSnapshot = await this.retryOperation(() => getDocs(customQuizzesRef));

            const cloudQuizzesMap = new Map();
            cloudSnapshot.forEach(doc => cloudQuizzesMap.set(doc.id, doc.data()));

            const localQuizzesMap = new Map(localQuizzes.map(q => [q.customId, q]));
            const batch = writeBatch(db);
            let hasCloudUploads = false;

            // 1. Upload Local -> Cloud (ถ้า Cloud ไม่มี)
            for (const localQuiz of localQuizzes) {
                if (!cloudQuizzesMap.has(localQuiz.customId)) {
                    const docRef = doc(customQuizzesRef, localQuiz.customId);
                    batch.set(docRef, localQuiz);
                    hasCloudUploads = true;
                }
            }
            if (hasCloudUploads) await this.retryOperation(() => batch.commit());

            // 2. Merge Cloud -> Local (เอาของ Cloud มาเติมใส่ Local)
            const mergedQuizzes = [...localQuizzes];
            cloudQuizzesMap.forEach((cloudQuiz, customId) => {
                if (!localQuizzesMap.has(customId)) {
                    mergedQuizzes.push(cloudQuiz);
                }
            });

            try {
                sessionStorage.setItem(CUSTOM_QUIZ_SYNC_KEY, JSON.stringify({
                    uid: this.currentUser.uid,
                    timestamp: Date.now(),
                }));
            } catch (e) {
                // Ignore sessionStorage errors
            }

            return mergedQuizzes;
        } catch (e) {
            console.error("Error syncing custom quizzes:", e);
            return localQuizzes; // คืนค่าเดิมถ้ามีปัญหา
        }
    }

    async _writeQuizHistoryNow(key, data, entryHash) {
        if (!this.currentUser) return;
        if (this._lastWrittenHistoryHashes.get(key) === entryHash) return;
        try {
            const docRef = doc(db, "users", this.currentUser.uid, "quiz_history", key);
            await this.retryOperation(() => setDoc(docRef, data, { merge: true }));
            this._lastWrittenHistoryHashes.set(key, entryHash);
            this.updateLastSyncTime();
        } catch (e) {
            console.error("Error saving quiz history item:", e);
        }
    }

    flushPendingHistoryWrites() {
        if (!this.currentUser || !this._pendingHistoryWrites || this._pendingHistoryWrites.size === 0) return;
        const entries = Array.from(this._pendingHistoryWrites.entries());
        this._historyDebounceTimers.forEach((timerId) => clearTimeout(timerId));
        this._historyDebounceTimers.clear();
        this._pendingHistoryWrites.clear();

        entries.forEach(([key, entry]) => {
            this._writeQuizHistoryNow(key, entry.data, entry.entryHash).catch(() => {});
        });
    }

    // ฟังก์ชันบันทึกประวัติรายข้อ (เซฟ localStorage ทันทีทุกข้อ; หน่วงส่ง Firestore 120 วินาที ยกเว้นเมื่อจบชุดหรือ immediate: true)
    async saveQuizHistoryItem(key, data, options = { immediate: false }) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.warn("AuthManager: Failed to save quiz history to localStorage:", e);
        }

        if (!this.currentUser || this.isCloudSyncInProgress) return;

        let serialized = '';
        try {
            serialized = JSON.stringify(data);
        } catch (e) {
            return;
        }
        const entryHash = `${this.currentUser.uid}:${serialized}`;

        if (Boolean(data?.isFinished) || Boolean(options?.immediate)) {
            if (this._historyDebounceTimers.has(key)) {
                clearTimeout(this._historyDebounceTimers.get(key));
                this._historyDebounceTimers.delete(key);
            }
            this._pendingHistoryWrites.delete(key);
            await this._writeQuizHistoryNow(key, data, entryHash);
            return;
        }

        this._pendingHistoryWrites.set(key, { data, entryHash });
        if (this._historyDebounceTimers.has(key)) {
            clearTimeout(this._historyDebounceTimers.get(key));
        }
        const timerId = setTimeout(() => {
            this._historyDebounceTimers.delete(key);
            const pending = this._pendingHistoryWrites.get(key);
            this._pendingHistoryWrites.delete(key);
            if (pending) {
                this._writeQuizHistoryNow(key, pending.data, pending.entryHash).catch(() => {});
            }
        }, HISTORY_DEBOUNCE_MS);
        this._historyDebounceTimers.set(key, timerId);
    }

}

// Create and export a single, shared instance of the AuthManager.
export const authManager = new AuthManagerInternal();
