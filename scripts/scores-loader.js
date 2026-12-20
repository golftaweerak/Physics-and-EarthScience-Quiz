import { authManager } from './auth-manager.js';
import { isSchoolEmail } from './utils.js';

async function main() {
    try {
        const authPromise = authManager.waitForAuthReady();

        const { loadComponent } = await import('./component-loader.js');
        // Load shared HTML components
        await Promise.all([
            loadComponent('#main_header-placeholder', './components/main_header.html'),
            loadComponent('#footer-placeholder', './components/footer.html'),
            loadComponent('#modals-placeholder', './components/modals_common.html')
        ]);

        const { initializeCommonComponents } = await import('./common-init.js');
        // Initialize common functionalities
        await initializeCommonComponents();

        const user = await authPromise;
        const urlParams = new URLSearchParams(window.location.search);
        const isDevMode = Boolean(import.meta.env.DEV) && urlParams.get('dev') === 'true';
        const hasAccess = isSchoolEmail(user) || isDevMode;

        const mainContent = document.getElementById('main-content');
        let scoresInitialized = false;
        const handleAccessModalEscape = (e) => {
            if (e.key === 'Escape') {
                window.location.href = './index.html';
            }
        };

        const unlockScores = async () => {
            if (scoresInitialized) return;
            scoresInitialized = true;
            document.removeEventListener('keydown', handleAccessModalEscape);
            document.body.style.overflow = '';
            const modal = document.getElementById('access-denied-modal');
            if (modal) modal.classList.add('hidden', 'opacity-0');
            if (mainContent) mainContent.classList.remove('hidden');

            const { initializeScoreSearch } = await import('./scores-handler.js');
            await initializeScoreSearch();
        };

        if (hasAccess) {
            await unlockScores();
        } else {
            const modal = document.getElementById('access-denied-modal');
            if (modal) {
                document.body.style.overflow = 'hidden';
                modal.classList.remove('hidden');
                const iconWrap = document.getElementById('access-denied-icon-wrap');
                const titleEl = document.getElementById('access-denied-title');
                const bodyEl = document.getElementById('access-denied-body');
                const loginBtn = document.getElementById('access-denied-login-btn');

                if (!user) {
                    if (iconWrap) {
                        iconWrap.className = 'mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 mb-6 shadow-inner';
                    }
                    if (titleEl) titleEl.textContent = 'เข้าสู่ระบบด้วยบัญชีโรงเรียน';
                    if (bodyEl) {
                        bodyEl.innerHTML = 'กรุณาเข้าสู่ระบบด้วยอีเมล <span class="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">@promma.ac.th</span> เพื่อดูคะแนนและสถานะการส่งงานของคุณ';
                    }
                    if (loginBtn) loginBtn.textContent = 'เข้าสู่ระบบด้วย Google';
                } else {
                    if (iconWrap) {
                        iconWrap.className = 'mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 mb-6 shadow-inner';
                    }
                    if (titleEl) titleEl.textContent = 'สงวนสิทธิ์เฉพาะอีเมลโรงเรียน';
                    if (bodyEl) {
                        bodyEl.innerHTML = 'บัญชีปัจจุบันไม่ใช่อีเมล <span class="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">@promma.ac.th</span> กรุณาเปลี่ยนบัญชีโรงเรียนเพื่อเข้าใช้งาน';
                    }
                    if (loginBtn) loginBtn.textContent = 'เปลี่ยนบัญชีโรงเรียน';
                }

                if (loginBtn && !loginBtn.dataset.bound) {
                    loginBtn.dataset.bound = 'true';
                    loginBtn.addEventListener('click', () => {
                        authManager.login().catch(console.error);
                    });
                }

                document.addEventListener('keydown', handleAccessModalEscape);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        modal.classList.remove('opacity-0');
                        const content = modal.querySelector('.transform');
                        if (content) content.classList.replace('scale-95', 'scale-100');
                        loginBtn?.focus();
                    });
                });
            }

            if (typeof authManager.onUserChange === 'function') {
                authManager.onUserChange((nextUser) => {
                    if (isSchoolEmail(nextUser)) {
                        unlockScores().catch(console.error);
                    }
                });
            }
        }

    } catch (error) {
        console.error("Failed to initialize scores page:", error);
        const container = document.getElementById('result-container');
        if (container) {
            container.innerHTML = `
                <div class="text-center py-16 px-6 bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60">
                    <h3 class="text-xl font-semibold text-red-500 dark:text-red-400 font-kanit">เกิดข้อผิดพลาด</h3>
                    <p class="mt-2 text-base text-gray-500 dark:text-gray-400">ไม่สามารถโหลดหน้าค้นหาคะแนนได้<br>กรุณาลองรีเฟรชหน้าอีกครั้ง</p>
                    <a href="./index.html" class="mt-6 inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-5 rounded-lg transition duration-300 no-transition">กลับไปหน้าหลัก</a>
                </div>`;
        }
    }
}

document.addEventListener('DOMContentLoaded', main);