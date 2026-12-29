import { loadComponent } from './component-loader.js';
import { initializeCommonComponents } from './common-init.js';
import { SiteConfig } from './site-config.js';
import { escapeHtml } from './utils.js';

/**
 * Initializes the application by loading shared components and then running page-specific scripts.
 */
async function main() {
    console.log("🚀 App Loader: Starting initialization...");

    // DEBUG: Heartbeat removed to reduce noise
    // const heartbeat = setInterval(...) 

    try {
        // 1. Initialize Critical Systems
        console.log("🚀 App Loader: Initializing systems...");

        // Update Meta Tags & Title dynamically (preserve non-empty page-specific titles)
        const isHomePage = /(?:^|\/)(?:index\.html)?$/.test(window.location.pathname);
        if (!document.title || !document.title.trim() || isHomePage) {
            document.title = SiteConfig.appTitle;
        }
        document.querySelector('meta[name="description"]')?.setAttribute("content", SiteConfig.appDescription);
        document.querySelector('meta[name="keywords"]')?.setAttribute("content", SiteConfig.appKeywords);
        document.querySelector('meta[name="author"]')?.setAttribute("content", SiteConfig.author);

        // Dark mode is initialized via dark-mode.js early init and common-init.js

        // 2. Load Shared Components in Parallel
        console.log("🚀 App Loader: Loading components in parallel...");

        const components = [
            { id: '#main_header-placeholder', path: './components/main_header.html', name: 'Header' },
            { id: '#footer-placeholder', path: './components/footer.html', name: 'Footer' },
            { id: '#modals-placeholder', path: './components/modals_common.html', name: 'Modals' }
        ];

        // Load all components with a strict "Force Proceed" timeout.
        // If components take longer than 4s, we abandon them and start the app anyway.
        const componentsPromise = Promise.allSettled(
            components.map(comp => loadComponent(comp.id, comp.path).then(ok => ({ name: comp.name, ok })))
        );

        let timeoutId;
        const forceProceedPromise = new Promise(resolve => {
            timeoutId = setTimeout(() => {
                console.warn("⚠️ App Loader: Component loading took too long. Forcing start...");
                resolve('timeout');
            }, 4500);
        });

        const loadResults = await Promise.race([componentsPromise, forceProceedPromise]);
        clearTimeout(timeoutId); // Clear timeout if components load successfully

        if (Array.isArray(loadResults)) {
            loadResults.forEach((result, index) => {
                if (result.status === 'fulfilled' && result.value?.ok) {
                    console.log(`✅ App Loader: ${result.value.name} loaded.`);
                } else {
                    const reason = result.status === 'rejected' ? result.reason : 'loadComponent returned false';
                    console.error(`❌ App Loader: ${components[index].name} failed to load:`, reason);
                }
            });
        }

        console.log("✅ App Loader: Component loading phase complete.");

        // 3. Initialize UI Logic
        console.log("🚀 App Loader: Initializing UI...");
        await initializeCommonComponents();

        // Initialize Gamification LATE (Dynamic Import, shared singleton)
        console.log("🚀 App Loader: Initializing Gamification...");
        const { getGamification } = await import('./gamification.js');
        getGamification();
        try {
            const { initSimGamificationSync } = await import('./sim-gamification-sync.js');
            initSimGamificationSync();
        } catch (err) {
            console.warn('Sim gamification sync init skipped:', err);
        }

        console.log("✅ App Loader: UI Initialized.");

        // 4. Page-Specific Logic
        console.log("🚀 App Loader: Loading page scripts...");

        if (document.getElementById('landing-page-container')) {
            try {
                console.log("🚀 App Loader: Importing landing-page.js...");
                const landingMod = await import('./landing-page.js');
                if (landingMod && typeof landingMod.initializeLandingPage === 'function') {
                    await landingMod.initializeLandingPage();
                }
            } catch (err) {
                console.error("❌ App Loader: Failed to initialize landing page logic:", err);
            }
        }

        if (document.getElementById('quiz-categories-container')) {
            try {
                // Dynamic import for main page logic
                console.log("🚀 App Loader: Importing main.js...");

                let mainTimeoutId;
                let mainMod;
                const mainPromise = import('./main.js');
                const timeoutPromise = new Promise((_, reject) => {
                    mainTimeoutId = setTimeout(() => reject(new Error("Timeout loading main.js")), 5000);
                });

                try {
                    mainMod = await Promise.race([mainPromise, timeoutPromise]);
                } finally {
                    clearTimeout(mainTimeoutId);
                }
                console.log("✅ App Loader: main.js imported. Initializing...");

                // Ensure DOM has caught up with component injections
                await new Promise(r => requestAnimationFrame(r));

                if (mainMod && typeof mainMod.initializePage === 'function') {
                    mainMod.initializePage();
                } else {
                    console.error("❌ App Loader: main.js loaded but initializePage not found.");
                }
            } catch (err) {
                console.error("❌ App Loader: Failed to initialize main page logic:", err);
                // Try to clear loading state if possible
                const placeholder = document.getElementById('categories-placeholder');
                if (placeholder) {
                    placeholder.setAttribute('aria-busy', 'false');
                    placeholder.innerHTML = `<div class="p-4 text-center text-red-500">เกิดข้อผิดพลาดในการโหลดเนื้อหา: ${escapeHtml(err?.message || 'Unknown error')}</div>`;
                }
            }
        }

        if (document.getElementById('sim-categories-container')) {
            try {
                console.log("🚀 App Loader: Importing simulations-page.js...");
                const simsMod = await import('./simulations-page.js');
                if (simsMod && typeof simsMod.initializeSimulationsPage === 'function') {
                    simsMod.initializeSimulationsPage();
                }
            } catch (err) {
                console.error("❌ App Loader: Failed to initialize simulations page logic:", err);
                const placeholder = document.getElementById('sim-categories-placeholder');
                if (placeholder) {
                    placeholder.setAttribute('aria-busy', 'false');
                    placeholder.innerHTML = `<div class="p-4 text-center text-red-500">เกิดข้อผิดพลาดในการโหลดห้องปฏิบัติการ: ${escapeHtml(err?.message || 'Unknown error')}</div>`;
                }
            }
        }

        if (document.getElementById('create-custom-quiz-btn')) {
            try {
                const customMod = await import('./custom-quiz-handler.js');
                customMod.initializeCustomQuizHandler();
            } catch (err) {
                console.error("Failed to load custom quiz handler:", err);
            }
        }

        // 6. Sync Toast Listener
        const syncToast = document.getElementById('sync-toast');
        const syncToastTitle = document.getElementById('sync-toast-title');
        const syncToastSubtitle = document.getElementById('sync-toast-subtitle');
        let syncToastTimer = null;
        let syncToastHideTimer = null;
        window.addEventListener('auth-synced', (event) => {
            if (!syncToast) return;
            const isLoad = event?.detail?.action === 'load';
            if (syncToastTitle) {
                syncToastTitle.textContent = isLoad ? 'เชื่อมต่อข้อมูลล่าสุดแล้ว' : 'บันทึกข้อมูลแล้ว';
            }
            if (syncToastSubtitle) {
                syncToastSubtitle.textContent = isLoad ? 'ซิงค์จาก Cloud เรียบร้อย' : 'ซิงค์กับ Cloud เรียบร้อย';
            }
            if (syncToastTimer) clearTimeout(syncToastTimer);
            if (syncToastHideTimer) clearTimeout(syncToastHideTimer);

            syncToast.classList.remove('hidden');
            syncToast.removeAttribute('aria-hidden');
            syncToast.removeAttribute('inert');
            void syncToast.offsetWidth;
            syncToast.classList.remove('translate-y-24', 'opacity-0');

            syncToastTimer = setTimeout(() => {
                syncToast.classList.add('translate-y-24', 'opacity-0');
                syncToastHideTimer = setTimeout(() => {
                    syncToast.classList.add('hidden');
                    syncToast.setAttribute('aria-hidden', 'true');
                    syncToast.setAttribute('inert', '');
                }, 320);
            }, 3000);
        });

        console.log("✅ App Loader: Initialization complete!");
        document.body.dataset.appInitialized = 'true';
    } catch (error) {
        console.error("❌ App Loader: CRITICAL ERROR:", error);
        document.body.dataset.appInitialized = 'error';
        // Fallback UI
        const container = document.querySelector('main') || document.body;
        if (container) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center min-h-[50vh] text-center p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl m-4 border-2 border-red-100 dark:border-red-900/30">
                    <div class="text-6xl mb-4">🩺</div>
                    <h2 class="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">ระบบขัดข้องชั่วคราว</h2>
                    <p class="text-gray-600 dark:text-gray-400 mb-6 max-w-sm mx-auto">
                        ไม่สามารถเริ่มระบบได้เนื่องจาก: <br>
                        <span class="text-red-500 font-mono text-sm break-all">${escapeHtml(error?.message || 'Unknown error')}</span>
                    </p>
                    <button onclick="window.location.reload()" class="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full shadow-lg transition-transform active:scale-95">
                        รีโหลดหน้าเว็บ
                    </button>
                    <p class="mt-6 text-xs text-gray-400 uppercase tracking-widest">Quiz App</p>
                </div>
             `;
        }
    }
}

document.addEventListener('DOMContentLoaded', main);