import { authManager } from './auth-manager.js';
import { db } from './firebase-config.js';
import { collection, query, orderBy, limit, getDocs, where, getCountFromServer } from "firebase/firestore";
import { XP_THRESHOLDS, TRACK_TITLES, PROFICIENCY_GROUPS, getLevelBorderClass, getAvatarFrameClass } from './gamification.js';
import { openProfileModal } from './profile-modal.js';
import { escapeHtml, isSafeAvatarUrl, toSafeInt, formatLeaderboardDisplayName } from './utils.js';
import { computeLeaderboardScore, rankLeaderboardEntries, getDailyRankDelta } from './leaderboard-utils.js';

const LB_CACHE_PREFIX = 'lb_cache_v1_';
const LB_CACHE_TTL_MS = 10 * 60 * 1000;
const LB_COOLDOWN_KEY = 'lb_refresh_cooldown_until';
const LB_COOLDOWN_MS = 120 * 1000;

function readLeaderboardCache(type) {
    try {
        const raw = sessionStorage.getItem(`${LB_CACHE_PREFIX}${type}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.entries)) return null;
        const age = Date.now() - Number(parsed.timestamp || 0);
        if (age < 0 || age >= LB_CACHE_TTL_MS) return null;
        return parsed;
    } catch (e) {
        return null;
    }
}

function writeLeaderboardCache(type, entries) {
    const payload = { entries, timestamp: Date.now() };
    try {
        sessionStorage.setItem(`${LB_CACHE_PREFIX}${type}`, JSON.stringify(payload));
    } catch (e) {
        // Ignore sessionStorage errors
    }
    return payload;
}

function formatThaiTime(timestamp) {
    try {
        const d = new Date(timestamp);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `อัปเดตล่าสุด ${hh}:${mm} น.`;
    } catch (e) {
        return '';
    }
}

function getLevelInfoForLeaderboard(xp, type) {
    let track = 'overall';
    if (type === 'physicsTrackXP') track = 'physics';
    else if (type === 'earthTrackXP') track = 'earth';
    else if (type === 'posnEarthTrackXP') track = 'posn_earth';
    else if (type === 'posnAstroTrackXP') track = 'posn_astro';

    // Map specific proficiency fields to their main tracks
    for (const group of Object.values(PROFICIENCY_GROUPS)) {
        if (group.field === type) {
            track = group.track;
            break;
        }
    }

    const safeXp = toSafeInt(xp, 0);
    let level = 1;
    for (const threshold of XP_THRESHOLDS) {
        if (safeXp >= threshold.xp) {
            level = threshold.level;
        } else {
            break;
        }
    }

    const titles = TRACK_TITLES[track] || TRACK_TITLES.overall;
    const titleIndex = Math.min(Math.max(0, level - 1), titles.length - 1);
    const title = titles[titleIndex];
    return { level, title };
}

export async function initializeLeaderboard() {
    const listContainer = document.getElementById('leaderboard-list-full');
    const tabs = document.querySelectorAll('.leaderboard-tab');
    const refreshBtn = document.getElementById('leaderboard-refresh-btn');
    const lastUpdatedEl = document.getElementById('leaderboard-last-updated');

    if (!listContainer || tabs.length === 0) return;

    let activeType = 'xp';
    let activeRequestId = 0;
    let cooldownTimer = null;
    const userLookup = new Map();

    const updateLastUpdatedLabel = (ts) => {
        if (lastUpdatedEl) {
            lastUpdatedEl.textContent = ts ? formatThaiTime(ts) : '';
        }
    };

    const syncRefreshCooldownUI = () => {
        if (!refreshBtn) return;
        let until = 0;
        try {
            until = Number(sessionStorage.getItem(LB_COOLDOWN_KEY) || 0);
        } catch (e) {
            until = 0;
        }
        const remainingSec = Math.ceil((until - Date.now()) / 1000);
        if (remainingSec > 0) {
            refreshBtn.disabled = true;
            refreshBtn.textContent = `รอ ${remainingSec} วิ...`;
            if (!cooldownTimer) {
                cooldownTimer = setInterval(() => {
                    const left = Math.ceil((until - Date.now()) / 1000);
                    if (left > 0) {
                        refreshBtn.disabled = true;
                        refreshBtn.textContent = `รอ ${left} วิ...`;
                    } else {
                        clearInterval(cooldownTimer);
                        cooldownTimer = null;
                        refreshBtn.disabled = false;
                        refreshBtn.textContent = '↻ รีเฟรชอันดับ';
                    }
                }, 1000);
            }
        } else {
            if (cooldownTimer) {
                clearInterval(cooldownTimer);
                cooldownTimer = null;
            }
            refreshBtn.disabled = false;
            refreshBtn.textContent = '↻ รีเฟรชอันดับ';
        }
    };

    const startRefreshCooldown = () => {
        try {
            sessionStorage.setItem(LB_COOLDOWN_KEY, String(Date.now() + LB_COOLDOWN_MS));
        } catch (e) {
            // Ignore sessionStorage errors
        }
        syncRefreshCooldownUI();
    };

    // Single delegated click/keyboard handler using in-memory Map lookup
    if (!listContainer.dataset.lbDelegated) {
        listContainer.dataset.lbDelegated = 'true';
        const openRow = (row) => {
            const userData = userLookup.get(row.dataset.userKey);
            if (userData) openProfileModal(userData, row);
        };
        listContainer.addEventListener('click', (e) => {
            const row = e.target.closest('.leaderboard-row-item');
            if (row) openRow(row);
        });
        listContainer.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                const row = e.target.closest('.leaderboard-row-item');
                if (!row) return;
                e.preventDefault();
                openRow(row);
            }
        });
    }

    const renderList = async (type, { forceRefresh = false } = {}) => {
        activeType = type;
        const requestId = ++activeRequestId;

        const cached = !forceRefresh ? readLeaderboardCache(type) : null;
        if (!cached) {
            listContainer.innerHTML = `
                <div class="flex flex-col items-center justify-center h-64 text-gray-500">
                    <svg class="animate-spin h-8 w-8 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    <span>กำลังโหลดอันดับ...</span>
                </div>
            `;
        }

        try {
            const usersRef = collection(db, 'users');
            let leaderboard = [];
            let dataTimestamp = Date.now();

            if (cached) {
                leaderboard = cached.entries;
                dataTimestamp = cached.timestamp;
            } else {
                const q = query(usersRef, orderBy(type, 'desc'), limit(30)); // Fetch top 30
                const querySnapshot = await authManager.retryOperation(() => getDocs(q));
                if (requestId !== activeRequestId) return;

                querySnapshot.forEach((doc) => {
                    leaderboard.push({ id: doc.id, ...(doc.data() || {}) });
                });
                const saved = writeLeaderboardCache(type, leaderboard);
                dataTimestamp = saved.timestamp;
            }
            updateLastUpdatedLabel(dataTimestamp);

            if (leaderboard.length === 0) {
                listContainer.innerHTML = `<div class="text-center py-16 text-gray-500">ยังไม่มีข้อมูลการจัดอันดับ</div>`;
                return;
            }

            const rankedLeaderboard = rankLeaderboardEntries(leaderboard, type);

            const currentUser = authManager?.currentUser;
            const currentUserId = currentUser ? currentUser.uid : null;
            const localState = (await authManager.loadUserData()) || {};
            if (requestId !== activeRequestId) return;

            const userInTop = rankedLeaderboard.some(entry => entry.user.id === currentUserId);
            let userRankData = null;

            if (!userInTop && currentUserId) {
                try {
                    const userScore = computeLeaderboardScore(localState, type);
                    const rankQuery = query(usersRef, where(type, '>', userScore));
                    const snapshot = await authManager.retryOperation(() => getCountFromServer(rankQuery));
                    if (requestId !== activeRequestId) return;
                    const rank = toSafeInt(snapshot.data().count, 0) + 1;

                    userRankData = {
                        rank,
                        id: currentUserId,
                        displayName: localState.displayName,
                        avatar: localState.avatar,
                        selectedTitle: localState.selectedTitle,
                        level: Math.max(1, toSafeInt(localState.level, 1)),
                        xp: toSafeInt(localState.xp, 0),
                        quizzesCompleted: toSafeInt(localState.quizzesCompleted, 0),
                        totalQuestionsAnswered: toSafeInt(localState.totalQuestionsAnswered, 0),
                        totalCorrectAnswers: toSafeInt(localState.totalCorrectAnswers, 0),
                        badges: Array.isArray(localState.badges) ? localState.badges : [],
                        unlockedAchievements: Array.isArray(localState.unlockedAchievements) ? localState.unlockedAchievements : [],
                        score: userScore,
                        _computedScore: userScore,
                        _safeLevel: Math.max(1, toSafeInt(localState.level, 1)),
                        isMe: true
                    };
                } catch (err) {
                    console.warn("Failed to fetch user rank:", err);
                }
            }

            // --- Daily Rank Change Logic (Shared with profile.html) ---
            let myRankChange = null;
            if (currentUserId) {
                let currentRank = null;
                if (userInTop) {
                    const found = rankedLeaderboard.find(entry => entry.user.id === currentUserId);
                    currentRank = found ? found.rank : null;
                } else if (userRankData) {
                    currentRank = userRankData.rank;
                }

                myRankChange = getDailyRankDelta(type, currentUserId, currentRank);
            }

            userLookup.clear();

            const renderRow = (user, rank, isMe) => {
                const score = isMe && user.score !== undefined ? toSafeInt(user.score, 0) : toSafeInt(user._computedScore, 0);

                // Rank Change UI (higher contrast for WCAG AA)
                let changeHtml = '';
                const change = isMe ? myRankChange : (typeof user.rankChange === 'number' ? user.rankChange : null);

                if (change !== null && change !== 0) {
                    const isUp = change > 0;
                    const colorClass = isUp ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                    const icon = isUp ? '▲' : '▼';
                    const titleText = isUp
                        ? `อันดับขึ้น ${change} อันดับจากต้นวัน`
                        : `อันดับลง ${Math.abs(change)} อันดับจากต้นวัน`;
                    changeHtml = `<div class="text-[10px] font-bold ${colorClass} flex items-center justify-center -mt-1" title="${titleText}">${icon} ${Math.abs(change)}</div>`;
                } else if (change === 0) {
                    changeHtml = `<div class="text-[10px] font-bold text-gray-400 flex items-center justify-center -mt-1" title="อันดับคงที่">-</div>`;
                }

                let rankIcon = rank;
                let rankClass = "text-gray-500 text-lg";

                // Only award podium medals when score > 0
                if (score > 0) {
                    if (rank === 1) { rankIcon = '🥇'; rankClass = "text-3xl"; }
                    else if (rank === 2) { rankIcon = '🥈'; rankClass = "text-3xl"; }
                    else if (rank === 3) { rankIcon = '🥉'; rankClass = "text-3xl"; }
                }

                const rankDisplay = `
                    <div class="flex flex-col items-center justify-center w-8">
                        <span class="font-bold ${rankClass}">${rankIcon}</span>
                        ${changeHtml}
                    </div>
                `;

                const scoreFormatted = score.toLocaleString();
                let level, rankTitle;

                if (type === 'xp') {
                    level = Math.max(1, toSafeInt(user.level, 1));
                    const titles = TRACK_TITLES.overall;
                    const titleIndex = Math.min(Math.max(0, level - 1), titles.length - 1);
                    rankTitle = titles[titleIndex];
                } else {
                    const levelInfo = getLevelInfoForLeaderboard(score, type);
                    level = levelInfo.level;
                    rankTitle = levelInfo.title;
                }

                const avatar = String(user.avatar || '🧑‍🎓');
                const isImage = avatar.includes('/') || avatar.includes('.');
                const avatarContent = isImage
                    ? (isSafeAvatarUrl(avatar)
                        ? `<img src="${escapeHtml(avatar)}" alt="Avatar" class="w-full h-full rounded-full object-cover">`
                        : `<span class="text-2xl sm:text-3xl">🧑‍🎓</span>`)
                    : `<span class="text-2xl sm:text-3xl">${escapeHtml(avatar)}</span>`;

                const levelBorderClass = getLevelBorderClass(level);
                const avatarFrameClass = getAvatarFrameClass(avatar, 'small');
                const safeDisplayName = escapeHtml(formatLeaderboardDisplayName(user.displayName));
                const safeRankTitle = escapeHtml(rankTitle);
                const safeSelectedTitle = user.selectedTitle ? escapeHtml(user.selectedTitle) : '';
                const userKey = `${user.id || 'row'}_${rank}_${isMe ? 'me' : 'u'}`;
                userLookup.set(userKey, {
                    id: user.id,
                    displayName: user.displayName,
                    avatar: user.avatar,
                    selectedTitle: user.selectedTitle,
                    level: Math.max(1, toSafeInt(user.level, 1)),
                    xp: toSafeInt(user.xp, 0),
                    quizzesCompleted: toSafeInt(user.quizzesCompleted, 0),
                    totalQuestionsAnswered: toSafeInt(user.totalQuestionsAnswered, 0),
                    totalCorrectAnswers: toSafeInt(user.totalCorrectAnswers, 0),
                    badges: Array.isArray(user.badges) ? user.badges : [],
                    unlockedAchievements: Array.isArray(user.unlockedAchievements) ? user.unlockedAchievements : [],
                });

                const avatarHtml = `
                    <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-full p-0.5 shadow-md ${levelBorderClass}">
                        <div class="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center overflow-hidden ${avatarFrameClass}">
                            ${avatarContent}
                        </div>
                    </div>
                `;

                return `
                    <div role="button" tabindex="0" data-user-key="${escapeHtml(userKey)}" class="leaderboard-row-item cursor-pointer flex items-center gap-2.5 sm:gap-4 p-2.5 sm:p-3 rounded-xl ${isMe ? 'bg-blue-500/12 dark:bg-blue-400/15 border border-blue-500/40 dark:border-blue-400/40 ring-1 ring-blue-500/20 dark:ring-blue-400/20 shadow-md backdrop-blur-md z-10 relative' : 'bg-white/60 dark:bg-white/[0.05] border border-slate-900/[0.08] dark:border-white/[0.09] hover:bg-white/85 dark:hover:bg-white/[0.10] backdrop-blur-md'} transition-[background-color,border-color,transform] duration-200">
                        <div class="flex-shrink-0">${rankDisplay}</div>
                        <div class="flex-shrink-0">${avatarHtml}</div>
                        <div class="flex-grow min-w-0 flex flex-col justify-center">
                            <div class="font-bold text-sm sm:text-lg leading-snug text-gray-800 dark:text-gray-200 line-clamp-2 sm:truncate">
                                ${safeDisplayName} ${isMe ? '<span class="text-xs sm:text-sm text-blue-600 dark:text-blue-400 ml-1">(คุณ)</span>' : ''}
                            </div>
                            <div class="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-2">
                                <span class="font-bold text-gray-600 dark:text-gray-300">(Lv.${level})</span>
                                <span class="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">${safeRankTitle}</span>
                                ${safeSelectedTitle ? `<span class="hidden sm:inline text-gray-400 dark:text-gray-600">•</span> <span class="truncate max-w-[150px] sm:max-w-none">《 ${safeSelectedTitle} 》</span>` : ''}
                            </div>
                        </div>
                        <div class="flex-shrink-0 text-right">
                            <div class="font-mono font-bold text-blue-600 dark:text-blue-400 text-base sm:text-lg">
                                ${scoreFormatted}
                            </div>
                            <div class="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 font-medium uppercase">XP</div>
                        </div>
                    </div>
                `;
            };

            let listHtml = rankedLeaderboard.map(({ user, rank }) => renderRow(user, rank, user.id === currentUserId)).join('');

            if (userRankData) {
                listHtml += `
                    <div class="flex items-center justify-center py-2 opacity-60">
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                    </div>
                    ${renderRow(userRankData, userRankData.rank, true)}
                `;
            }

            listContainer.innerHTML = listHtml;

        } catch (error) {
            if (requestId !== activeRequestId) return;
            console.error("Leaderboard error:", error);
            listContainer.innerHTML = `<div class="text-center py-16 text-red-500">ไม่สามารถโหลดข้อมูลได้<br>กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</div>`;
        }
    };

    const groupButtons = document.querySelectorAll('.leaderboard-group-btn');
    const activateTab = (tab) => {
        if (!tab) return;
        tabs.forEach(t => {
            t.classList.remove('bg-blue-600', 'text-white', 'shadow-md');
            t.classList.add('bg-gray-100', 'dark:bg-gray-700', 'text-gray-600', 'dark:text-gray-300', 'hover:bg-gray-200', 'dark:hover:bg-gray-600');
            t.setAttribute('aria-selected', 'false');
        });
        tab.classList.remove('bg-gray-100', 'dark:bg-gray-700', 'text-gray-600', 'dark:text-gray-300', 'hover:bg-gray-200', 'dark:hover:bg-gray-600');
        tab.classList.add('bg-blue-600', 'text-white', 'shadow-md');
        tab.setAttribute('aria-selected', 'true');
        renderList(tab.dataset.type);
    };

    tabs.forEach(tab => {
        tab.addEventListener('click', () => activateTab(tab));
    });

    if (groupButtons.length > 0) {
        const setActiveGroup = (groupName, shouldLoadFirst = true) => {
            groupButtons.forEach(btn => {
                const isActive = btn.dataset.group === groupName;
                btn.setAttribute('aria-pressed', String(isActive));
                btn.className = isActive
                    ? 'leaderboard-group-btn whitespace-nowrap py-1.5 px-3.5 rounded-lg text-xs sm:text-sm font-bold font-kanit transition-[background-color,border-color,box-shadow] bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                    : 'leaderboard-group-btn whitespace-nowrap py-1.5 px-3.5 rounded-lg text-xs sm:text-sm font-semibold font-kanit transition-[background-color,border-color,box-shadow] bg-gray-100 dark:bg-gray-700/70 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600';
            });

            let firstTab = null;
            tabs.forEach(tab => {
                const matches = tab.dataset.group === groupName;
                tab.classList.toggle('hidden', !matches);
                if (matches && !firstTab) firstTab = tab;
            });
            if (shouldLoadFirst && firstTab) {
                activateTab(firstTab);
            }
        };

        groupButtons.forEach(btn => {
            btn.addEventListener('click', () => setActiveGroup(btn.dataset.group, true));
        });
        setActiveGroup('overview', false);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            if (refreshBtn.disabled) return;
            startRefreshCooldown();
            renderList(activeType, { forceRefresh: true });
        });
        syncRefreshCooldownUI();
    }

    if (typeof authManager.waitForAuthReady === 'function') {
        await authManager.waitForAuthReady();
    }
    let lastRenderedUid = authManager?.currentUser?.uid || null;
    if (typeof authManager.onUserChange === 'function') {
        authManager.onUserChange((user) => {
            const uid = user?.uid || null;
            if (uid !== lastRenderedUid) {
                lastRenderedUid = uid;
                renderList(activeType);
            }
        });
    }

    renderList('xp');
}