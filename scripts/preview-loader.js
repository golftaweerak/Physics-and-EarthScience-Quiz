import { escapeHtml } from './utils.js';
import { authManager } from './auth-manager.js';
import { isTeacherAccount, verifyDevPassword } from './access-control.js';

/**
 * Displays a user-friendly critical error message on the page.
 * @param {string} errorMessage - The error message to display for developers.
 */
function displayCriticalErrorToUser(errorMessage) {
    const container = document.querySelector('#preview-container') || document.body;
    container.innerHTML = `
        <div class="mt-8 mx-auto max-w-2xl text-center p-6 bg-red-50 border-l-4 border-red-400 text-red-800 rounded-r-lg shadow-md">
            <h2 class="text-2xl font-bold mb-3">เกิดข้อผิดพลาดร้ายแรง</h2>
            <p class="mb-4">ไม่สามารถแสดงผลหน้าพรีวิวได้ โปรดลองรีเฟรชหน้าอีกครั้ง หรือติดต่อผู้ดูแลระบบ</p>
            <p class="text-xs text-gray-600 bg-gray-100 p-2 rounded border"><strong>Developer Info:</strong> ${escapeHtml(String(errorMessage ?? ''))}</p>
        </div>
    `;
}

async function initPreviewPageContent() {
    try {
        const { initializePreviewPage } = await import('./preview.js');
        initializePreviewPage();
    } catch (error) {
        console.error("A critical error occurred while initializing the preview page:", error);
        displayCriticalErrorToUser(`Error initializing preview page (preview.js): ${error.message}`);
    }
}

function renderTeacherGateCard(shell) {
    const gate = document.createElement('div');
    gate.id = 'preview-data-gate';
    gate.className = 'container mx-auto px-4 max-w-md';
    gate.style.paddingTop = 'calc(var(--header-height-offset, 5rem) + 2rem)';
    gate.innerHTML = `
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 text-center font-sarabun">
            <div class="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
            </div>
            <h1 class="text-xl font-bold text-gray-900 dark:text-white font-kanit">เครื่องมือผู้สอนเท่านั้น</h1>
            <p class="text-sm text-gray-600 dark:text-gray-300 mt-2">
                หน้าจัดการและส่งออกข้อมูลข้อสอบ (<span class="font-mono text-xs">preview-data</span>) จำกัดสิทธิ์เฉพาะบัญชีผู้สอนหรือรหัสผ่านผู้พัฒนา
            </p>
            <button type="button" id="preview-gate-login-btn"
                class="mt-5 w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition font-kanit shadow-sm">
                เข้าสู่ระบบด้วยบัญชีผู้สอน
            </button>
            <div class="my-4 flex items-center gap-2 text-xs text-gray-400">
                <div class="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                <span>หรือใช้รหัสผ่านผู้พัฒนา</span>
                <div class="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
            </div>
            <form id="preview-gate-pwd-form" class="space-y-3 text-left">
                <label for="preview-gate-pwd-input" class="sr-only">รหัสผ่านผู้พัฒนา</label>
                <input type="password" id="preview-gate-pwd-input" autocomplete="current-password" placeholder="กรอกรหัสผ่านผู้พัฒนา..."
                    class="w-full px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none">
                <p id="preview-gate-error" class="hidden text-xs text-red-600 dark:text-red-400 font-medium"></p>
                <button type="submit"
                    class="w-full py-2.5 px-4 bg-gray-800 hover:bg-gray-900 dark:bg-gray-600 dark:hover:bg-gray-500 text-white font-bold rounded-xl transition text-sm font-kanit">
                    ปลดล็อกเครื่องมือ
                </button>
            </form>
            <a href="./index.html" class="inline-block mt-4 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline">
                กลับหน้าหลัก
            </a>
        </div>
    `;
    shell.parentNode.insertBefore(gate, shell);
    return gate;
}

/**
 * Initializes all scripts required for the quiz preview page.
 * This acts as the main entry point after the DOM is loaded.
 */
async function main() {
    const authPromise = authManager.waitForAuthReady();

    try {
        const { loadComponent } = await import('./component-loader.js');
        await Promise.all([
            loadComponent('#main_header-placeholder', './components/main_header.html'),
            loadComponent('#footer-placeholder', './components/footer.html'),
            loadComponent('#modals-placeholder', './components/modals_common.html')
        ]);
    } catch (error) {
        console.error("Failed to load core HTML components:", error);
        displayCriticalErrorToUser(`Error loading HTML components (component-loader.js): ${error.message}`);
        return;
    }

    try {
        const { initializeCommonComponents } = await import('./common-init.js');
        await initializeCommonComponents();
    } catch (error) {
        console.warn("A non-critical error occurred during common component initialization.", error);
    }

    const previewDataShell = document.getElementById('preview-data-shell');
    const isPreviewDataPage = Boolean(previewDataShell) || window.location.pathname.endsWith('preview-data.html');

    if (!isPreviewDataPage) {
        await initPreviewPageContent();
        return;
    }

    const user = await authPromise;
    const urlParams = new URLSearchParams(window.location.search);
    const isDevBypass = Boolean(import.meta.env.DEV) && urlParams.get('dev') === 'true';
    let unlocked = false;

    const unlock = async (gateEl = null) => {
        if (unlocked) return;
        unlocked = true;
        gateEl?.remove();
        previewDataShell?.classList.remove('hidden');
        await initPreviewPageContent();
    };

    if (isDevBypass || (await isTeacherAccount(user))) {
        await unlock();
        return;
    }

    const gate = renderTeacherGateCard(previewDataShell);
    gate.querySelector('#preview-gate-login-btn')?.addEventListener('click', () => {
        authManager.login().catch(console.warn);
    });
    gate.querySelector('#preview-gate-pwd-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwdInput = gate.querySelector('#preview-gate-pwd-input');
        const errEl = gate.querySelector('#preview-gate-error');
        const ok = await verifyDevPassword(pwdInput?.value || '');
        if (ok) {
            await unlock(gate);
        } else if (errEl) {
            errEl.textContent = 'รหัสผ่านผู้พัฒนาไม่ถูกต้อง หรือยังไม่ได้เข้าสู่ระบบด้วยบัญชีผู้สอน';
            errEl.classList.remove('hidden');
        }
    });

    if (typeof authManager.onUserChange === 'function') {
        authManager.onUserChange(async (nextUser) => {
            if (!unlocked && (await isTeacherAccount(nextUser))) {
                await unlock(gate);
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', main);