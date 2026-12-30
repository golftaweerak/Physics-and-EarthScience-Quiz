import { ModalHandler } from './modal-handler.js';
import { getQuizProgress, categoryDetails as allCategoryDetails, getQuizzesList } from './data-manager.js';
import { getSavedCustomQuizzes } from './custom-quiz-handler.js';
import { getSyllabusForCategory } from './syllabus-manager.js';
import { authManager } from './auth-manager.js';
import { openCompletedQuizModal } from './ui-utils.js';
import { escapeHtml, isSchoolEmail } from './utils.js';
import { getGamification } from './gamification.js';
import { isTeacherAccount } from './access-control.js';
import { initAnimatedIcons, setMenuIconState } from './animated-icons.js';

let sidebarCloseTimer = null;
let sidebarCloseTransitionHandler = null;
let remedialObserver = null;
let isRemedialLocked = false;

function prefersReducedMotion() {
    try {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
        return false;
    }
}

function clearPendingSidebarClose() {
    const sidebar = document.getElementById('main-menu-dropdown');
    if (sidebarCloseTimer) {
        clearTimeout(sidebarCloseTimer);
        sidebarCloseTimer = null;
    }
    if (sidebar && sidebarCloseTransitionHandler) {
        sidebar.removeEventListener('transitionend', sidebarCloseTransitionHandler);
        sidebarCloseTransitionHandler = null;
    }
}

function getBasePath() {
    return window.location.pathname.includes('/quiz/') ? '../' : './';
}

function isSimulationsPage() {
    if (document.body?.dataset?.pageMode === 'simulations') return true;
    return /(?:^|\/)simulations\.html$/i.test(window.location.pathname || '');
}

/**
 * Configures header title, sidebar context badge, mode-switch button, and search placeholder
 * to match Quiz Bank mode vs Simulations Lab mode while reusing the exact same sidebar shell.
 */
function applySidebarPageMode() {
    const onSims = isSimulationsPage();
    const basePath = getBasePath();
    const brandLink = document.getElementById('main-header-brand-link');
    const brandTitle = document.getElementById('main-header-brand-title');
    const contextLabel = document.getElementById('sidebar-context-label');
    const switchLink = document.getElementById('sidebar-mode-switch-link');
    const switchIcon = document.getElementById('sidebar-mode-switch-icon');
    const switchLabel = document.getElementById('sidebar-mode-switch-label');
    const searchInput = document.getElementById('sidebar-quiz-search');
    const emptyEl = document.getElementById('sidebar-search-empty');

    if (onSims) {
        if (brandLink) {
            brandLink.setAttribute('href', './simulations.html');
            brandLink.setAttribute('aria-label', 'แล็บจำลองฟิสิกส์ & วิทย์โลก');
        }
        if (brandTitle) {
            brandTitle.textContent = 'แล็บจำลองฟิสิกส์ & วิทย์โลก';
        }
        if (contextLabel) {
            contextLabel.textContent = 'ห้องปฏิบัติการจำลองเสมือนจริง';
        }
        if (switchLink) {
            switchLink.setAttribute('href', './index.html');
        }
        if (switchIcon) {
            switchIcon.setAttribute('src', './assets/icons/exam.png');
        }
        if (switchLabel) {
            switchLabel.textContent = 'กลับสู่คลังข้อสอบ (หน้าแรก)';
        }
        if (searchInput) {
            searchInput.placeholder = 'ค้นหาห้องปฏิบัติการจำลอง...';
            searchInput.setAttribute('aria-label', 'ค้นหาห้องปฏิบัติการจำลอง');
        }
        if (emptyEl) {
            emptyEl.textContent = 'ไม่พบห้องปฏิบัติการที่ตรงกับคำค้นหา';
        }
    } else {
        if (contextLabel) {
            contextLabel.textContent = 'คลังข้อสอบฟิสิกส์ & วิทย์โลก';
        }
        if (switchLink) {
            switchLink.setAttribute('href', `${basePath}simulations.html`);
        }
        if (switchIcon) {
            switchIcon.setAttribute('src', `${basePath}assets/icons/science.png`);
        }
        if (switchLabel) {
            switchLabel.textContent = 'ห้องปฏิบัติการจำลอง';
        }
    }
}

function isSidebarOpen() {
    const sidebar = document.getElementById('main-menu-dropdown');
    return Boolean(sidebar && sidebar.classList.contains('is-open') && !sidebar.classList.contains('hidden'));
}

function openSidebar() {
    if (isRemedialLocked) return;
    const sidebar = document.getElementById('main-menu-dropdown');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('main-menu-btn');
    if (!sidebar) return;

    clearPendingSidebarClose();

    // Ensure starting off-screen state before triggering slide-in transition
    sidebar.classList.remove('hidden', 'is-dragging', 'is-open');
    sidebar.style.transform = '';
    sidebar.style.opacity = '';
    if (backdrop) {
        backdrop.classList.remove('hidden', 'is-dragging', 'opacity-100');
        backdrop.classList.add('opacity-0');
        backdrop.style.opacity = '';
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    setMenuIconState(true);

    // Force reflow so Chromium commits the closed translate3d before sliding to 0
    void sidebar.offsetWidth;

    requestAnimationFrame(() => {
        sidebar.classList.add('is-open');
        if (backdrop) {
            backdrop.classList.remove('opacity-0');
            backdrop.classList.add('opacity-100');
        }
    });

    syncSidebarStatus();
}

function closeSidebar(restoreFocus = false) {
    const sidebar = document.getElementById('main-menu-dropdown');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('main-menu-btn');
    if (!sidebar) return;

    clearPendingSidebarClose();

    sidebar.classList.remove('is-dragging', 'is-open');
    sidebar.style.transform = '';
    sidebar.style.opacity = '';
    if (backdrop) {
        backdrop.classList.remove('is-dragging', 'opacity-100');
        backdrop.classList.add('opacity-0');
        backdrop.style.opacity = '';
    }
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    setMenuIconState(false);

    const finalizeClose = () => {
        clearPendingSidebarClose();
        sidebar.classList.add('hidden');
        if (backdrop) backdrop.classList.add('hidden');
    };

    if (sidebar.classList.contains('hidden')) {
        finalizeClose();
    } else {
        sidebarCloseTransitionHandler = (event) => {
            if (event.target === sidebar && event.propertyName === 'transform') {
                finalizeClose();
            }
        };
        sidebar.addEventListener('transitionend', sidebarCloseTransitionHandler);
        // Fallback ensures `hidden` is always restored so `.modal:not(.hidden)` never blocks quiz Enter key
        sidebarCloseTimer = setTimeout(finalizeClose, 340);
    }

    if (restoreFocus && menuBtn && menuBtn.isConnected && !menuBtn.disabled && !menuBtn.classList.contains('hidden')) {
        menuBtn.focus();
    }
}

/**
 * Configures 1:1 touch drag gestures (left-edge swipe-to-open, swipe-to-close)
 * with strict safeguards for remedial lock, active dialogs/modals, KaTeX, calculator, and inputs.
 */
function setupSidebarSwipeGestures() {
    if (window.__sidebarSwipeBound) return;
    window.__sidebarSwipeBound = true;

    const hasHorizontalScrollAncestor = (target) => {
        let el = target && target.nodeType === 1 ? target : target?.parentElement;
        while (el && el !== document.body && el !== document.documentElement) {
            try {
                const cs = getComputedStyle(el);
                const ovx = cs.overflowX;
                if ((ovx === 'auto' || ovx === 'scroll' || ovx === 'overlay') && el.scrollWidth > el.clientWidth + 4) {
                    return true;
                }
            } catch (e) {
                // Ignore detached nodes
            }
            el = el.parentElement;
        }
        return false;
    };

    const hasActiveTextSelection = () => {
        try {
            const sel = window.getSelection ? window.getSelection() : null;
            return Boolean(sel && String(sel.toString() || '').trim().length > 0);
        } catch (e) {
            return false;
        }
    };

    const canStartSwipeGesture = (target) => {
        if (isRemedialLocked || prefersReducedMotion()) return false;
        if (document.querySelector('dialog[open]')) return false;
        if (hasActiveTextSelection()) return false;
        const otherOpenModal = Array.from(document.querySelectorAll('.modal:not(.hidden)')).some(
            (el) => el.id !== 'main-menu-dropdown'
        );
        if (otherOpenModal) return false;
        if (target && typeof target.closest === 'function') {
            if (target.closest('.katex-display, #scientific-calculator-modal, input, textarea, select, [role="slider"], [contenteditable="true"], table, canvas')) {
                return false;
            }
        }
        return true;
    };

    let lastPointerType = 'touch';
    let dragState = null;

    window.addEventListener('pointerdown', (e) => {
        lastPointerType = e.pointerType || 'touch';
    }, { passive: true });

    window.addEventListener('touchstart', (e) => {
        if (lastPointerType === 'mouse' || lastPointerType === 'pen') return;
        if (!e.touches || e.touches.length !== 1) return;
        const sidebar = document.getElementById('main-menu-dropdown');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (!sidebar || !backdrop) return;
        if (!canStartSwipeGesture(e.target)) return;

        const touch = e.touches[0];
        const openNow = isSidebarOpen();

        if (!openNow && touch.clientX <= window.innerWidth * 0.55) {
            // Block opening swipe if starting inside an element that actually scrolls horizontally
            if (hasHorizontalScrollAncestor(e.target)) return;
            dragState = {
                mode: 'open',
                locked: false,
                startX: touch.clientX,
                startY: touch.clientY,
                lastX: touch.clientX,
                lastTime: Date.now(),
                velocity: 0,
                panelWidth: 305,
                progress: 0,
            };
        } else if (openNow && e.target && typeof e.target.closest === 'function' && e.target.closest('#main-menu-dropdown, #sidebar-backdrop')) {
            dragState = {
                mode: 'close',
                locked: false,
                startX: touch.clientX,
                startY: touch.clientY,
                lastX: touch.clientX,
                lastTime: Date.now(),
                velocity: 0,
                panelWidth: sidebar.offsetWidth || 305,
                progress: 1,
            };
        }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!dragState || !e.touches || e.touches.length !== 1) return;
        const sidebar = document.getElementById('main-menu-dropdown');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (!sidebar || !backdrop) return;

        const touch = e.touches[0];
        const dx = touch.clientX - dragState.startX;
        const dy = touch.clientY - dragState.startY;

        if (!dragState.locked) {
            if (dragState.mode === 'open') {
                // Mid-screen open intent guard: must drag right > 24px and clearly horizontal
                if (dx < 0) {
                    dragState = null;
                    return;
                }
                if (dx < 24) {
                    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
                        dragState = null;
                    }
                    return;
                }
                if (dx <= Math.abs(dy) * 1.8) {
                    dragState = null;
                    return;
                }
            } else {
                if (Math.hypot(dx, dy) < 8) return;
                if (Math.abs(dx) <= Math.abs(dy) * 1.35 || dx >= 0) {
                    dragState = null;
                    return;
                }
            }
            if (hasActiveTextSelection()) {
                dragState = null;
                return;
            }
            dragState.locked = true;
            clearPendingSidebarClose();
            if (dragState.mode === 'open') {
                sidebar.classList.remove('hidden');
                backdrop.classList.remove('hidden');
                dragState.panelWidth = sidebar.offsetWidth || 305;
            }
            sidebar.classList.add('is-dragging');
            backdrop.classList.add('is-dragging');
        }

        if (e.cancelable) e.preventDefault();

        const now = Date.now();
        const dt = Math.max(1, now - dragState.lastTime);
        dragState.velocity = (touch.clientX - dragState.lastX) / dt;
        dragState.lastX = touch.clientX;
        dragState.lastTime = now;

        const width = dragState.panelWidth + 16;
        const rawProgress = dragState.mode === 'open'
            ? dx / width
            : 1 + (dx / width);
        const progress = Math.max(0, Math.min(1, rawProgress));
        dragState.progress = progress;

        const translateX = -width * (1 - progress);
        sidebar.style.transform = `translate3d(${translateX}px, 0, 0)`;
        sidebar.style.opacity = String(Math.max(0.15, progress));
        backdrop.style.opacity = String(progress);
    }, { passive: false });

    const finishDrag = () => {
        if (!dragState) return;
        const state = dragState;
        dragState = null;
        if (!state.locked) return;

        const sidebar = document.getElementById('main-menu-dropdown');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (sidebar) {
            sidebar.classList.remove('is-dragging');
            sidebar.style.transform = '';
            sidebar.style.opacity = '';
        }
        if (backdrop) {
            backdrop.classList.remove('is-dragging');
            backdrop.style.opacity = '';
        }

        const shouldOpen = state.mode === 'open'
            ? (state.progress > 0.35 || state.velocity > 0.45)
            : !(state.progress < 0.65 || state.velocity < -0.45);

        if (shouldOpen) {
            openSidebar();
        } else {
            closeSidebar(false);
        }
    };

    window.addEventListener('touchend', finishDrag, { passive: true });
    window.addEventListener('touchcancel', finishDrag, { passive: true });
}

/**
 * Syncs RPG strip (coins/streak), user title, quest notification dot,
 * account status indicator dot, and teacher-only tools shortcut.
 * Read-only with respect to gamification.js and auth-manager.js.
 */
async function syncSidebarStatus() {
    const coinsEl = document.getElementById('sidebar-rpg-coins');
    const streakEl = document.getElementById('sidebar-rpg-streak');
    const titleEl = document.getElementById('sidebar-user-title');
    const questDot = document.getElementById('sidebar-quest-dot');
    const statusDot = document.getElementById('sidebar-account-status-dot');
    const teacherLink = document.getElementById('sidebar-teacher-tools-link');

    const user = authManager.currentUser || null;

    // 1. Account status dot & top-left #main-menu-btn guest/logged-in capsule sync
    const guestBadge = document.getElementById('sidebar-menu-guest-badge');
    const miniAvatar = document.getElementById('sidebar-menu-avatar');
    if (guestBadge) guestBadge.classList.toggle('hidden', Boolean(user));
    if (miniAvatar) miniAvatar.classList.toggle('hidden', !user);

    if (statusDot) {
        statusDot.classList.remove('bg-emerald-500', 'bg-sky-500', 'bg-slate-400');
        if (user && isSchoolEmail(user)) {
            statusDot.classList.add('bg-emerald-500');
            statusDot.title = 'บัญชีโรงเรียน (@promma.ac.th)';
        } else if (user) {
            statusDot.classList.add('bg-sky-500');
            statusDot.title = 'บัญชี Google ทั่วไป';
        } else {
            statusDot.classList.add('bg-slate-400');
            statusDot.title = 'ผู้เยี่ยมชม';
        }
    }

    // 2. Gamification RPG strip & unclaimed quest indicator (safe read-only;
    //    never overwrite #user-hub-card-level / xp-fill / xp-text — let gamification.js own them)
    try {
        const gam = getGamification();
        if (typeof gam?.updateHeaderAvatar === 'function') {
            gam.updateHeaderAvatar();
        }
        const state = gam?.state || {};
        const levelInfo = typeof gam?.getCurrentLevel === 'function' ? gam.getCurrentLevel() : null;
        const rpgTitleEl = document.getElementById('sidebar-rpg-title');

        // Mirror updated user avatar into top-left #main-menu-btn mini avatar
        if (miniAvatar && user) {
            const cardAvatarEl = document.getElementById('user-hub-card-avatar');
            const avatarImg = cardAvatarEl?.querySelector('img');
            const imgSrc = avatarImg?.getAttribute('src');
            if (imgSrc) {
                miniAvatar.innerHTML = `<img src="${escapeHtml(imgSrc)}" alt="" class="h-full w-full object-cover">`;
            } else {
                const textAvatar = cardAvatarEl?.textContent?.trim();
                miniAvatar.textContent = textAvatar || state.avatar || '🧑‍🎓';
            }
        }

        if (coinsEl) {
            coinsEl.textContent = Number(state.xp || 0).toLocaleString();
        }
        if (streakEl) {
            streakEl.textContent = String(Number(state.streak || 0));
        }
        const resolvedTitle = state.selectedTitle || levelInfo?.title || (user ? 'ผู้เรียน' : 'ผู้เยี่ยมชม');
        if (titleEl) {
            titleEl.textContent = resolvedTitle;
        }
        if (rpgTitleEl) {
            rpgTitleEl.textContent = resolvedTitle;
        }
        if (questDot) {
            const hasUnclaimedQuest = Array.isArray(state.activeQuests) && state.activeQuests.some(q =>
                q && !q.claimed && (q.completed || (Number(q.target) > 0 && Number(q.progress || 0) >= Number(q.target)))
            );
            questDot.classList.toggle('hidden', !hasUnclaimedQuest);
        }
    } catch (e) {
        console.warn('Sidebar RPG sync skipped:', e);
    }

    // 3. Teacher tools shortcut visibility
    if (teacherLink) {
        if (!user) {
            teacherLink.classList.add('hidden');
        } else {
            try {
                const isTeacher = await isTeacherAccount(user);
                teacherLink.classList.toggle('hidden', !isTeacher);
            } catch (e) {
                teacherLink.classList.add('hidden');
            }
        }
    }
}

/**
 * Automatically locks/hides the sidebar menu button while an active timed remedial exam is in progress.
 */
function setupRemedialMenuLock() {
    const isQuizPage = window.location.pathname.includes('/quiz/');
    if (!isQuizPage) return;

    const urlParams = new URLSearchParams(window.location.search);
    const quizId = urlParams.get('id') || '';
    const isRemedialPage = quizId.startsWith('remedial_');
    if (!isRemedialPage) return;

    const applyLinkLock = (link, locked) => {
        if (!link) return;
        if (!link.dataset.remedialLockBound) {
            link.dataset.remedialLockBound = 'true';
            link.addEventListener('click', (e) => {
                if (isRemedialLocked) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            });
        }
        link.classList.toggle('pointer-events-none', locked);
        link.classList.toggle('opacity-75', locked);
        link.classList.toggle('cursor-default', locked);
        if (locked) {
            link.setAttribute('aria-disabled', 'true');
            link.setAttribute('tabindex', '-1');
        } else {
            link.removeAttribute('aria-disabled');
            link.removeAttribute('tabindex');
        }
    };

    const updateLock = () => {
        const menuBtn = document.getElementById('main-menu-btn');
        const quizScreen = document.getElementById('quiz-screen');
        const shouldLock = Boolean(quizScreen && !quizScreen.classList.contains('hidden'));
        isRemedialLocked = shouldLock;

        if (shouldLock) {
            closeSidebar(false);
        }
        if (menuBtn) {
            menuBtn.classList.toggle('hidden', shouldLock);
            menuBtn.disabled = shouldLock;
            menuBtn.setAttribute('aria-disabled', shouldLock ? 'true' : 'false');
        }
        applyLinkLock(document.getElementById('main-header-brand-link'), shouldLock);
        document.querySelectorAll('footer a').forEach((link) => applyLinkLock(link, shouldLock));
    };

    updateLock();

    const quizScreen = document.getElementById('quiz-screen');
    if (quizScreen && !remedialObserver) {
        remedialObserver = new MutationObserver(updateLock);
        remedialObserver.observe(quizScreen, { attributes: true, attributeFilter: ['class'] });
    }
}

/**
 * Applies real-time search filtering across lesson categories and quiz items.
 */
function applySidebarSearchFilter(rawQuery) {
    const container = document.getElementById('menu-quiz-list');
    const clearBtn = document.getElementById('sidebar-quiz-search-clear');
    const emptyEl = document.getElementById('sidebar-search-empty');
    if (!container) return;

    const query = String(rawQuery || '').trim().toLowerCase();
    const isSearching = query.length > 0;
    if (clearBtn) clearBtn.classList.toggle('hidden', !isSearching);

    // Mobile & focus search UX: temporarily hide Hero Zone and primary capsule nav
    const heroZone = document.getElementById('sidebar-hero-zone');
    const primaryNav = document.getElementById('sidebar-primary-nav');
    if (heroZone) heroZone.classList.toggle('hidden', isSearching);
    if (primaryNav) primaryNav.classList.toggle('hidden', isSearching);

    if (isSimulationsPage()) {
        const simItems = container.querySelectorAll('.sim-sidebar-item');
        const catJumps = container.querySelectorAll('.sim-sidebar-cat-jump');
        const labHeading = container.querySelector('#sim-sidebar-labs-heading');
        let visibleSimCount = 0;

        simItems.forEach((item) => {
            const haystack = `${item.dataset.simSearch || ''} ${item.textContent || ''}`.toLowerCase();
            const match = isSearching && haystack.includes(query);
            item.classList.toggle('hidden', !match);
            if (match) visibleSimCount += 1;
        });
        catJumps.forEach((btn) => btn.classList.toggle('hidden', isSearching));
        if (labHeading) labHeading.classList.toggle('hidden', !isSearching || visibleSimCount === 0);
        if (emptyEl) {
            emptyEl.classList.toggle('hidden', !isSearching || visibleSimCount > 0);
        }

        window.dispatchEvent(new CustomEvent('sim-sidebar-search', { detail: { query: rawQuery } }));
        return;
    }

    const categories = container.querySelectorAll('details.menu-category-item');
    let totalVisibleItems = 0;

    categories.forEach((details) => {
        const summaryText = (details.querySelector('summary')?.textContent || '').toLowerCase();
        const categoryMatches = query.length > 0 && summaryText.includes(query);
        const chapterBlocks = details.querySelectorAll('.sidebar-chapter-block');
        const items = details.querySelectorAll('.quiz-menu-item');
        let categoryVisibleCount = 0;

        if (query.length === 0) {
            items.forEach((item) => item.classList.remove('hidden'));
            chapterBlocks.forEach((block) => block.classList.remove('hidden'));
            details.classList.remove('hidden');
            details.open = false;
            return;
        }

        if (chapterBlocks.length > 0) {
            chapterBlocks.forEach((block) => {
                const headingText = (block.dataset.chapterTitle || '').toLowerCase();
                const blockItems = block.querySelectorAll('.quiz-menu-item');
                let blockVisible = 0;
                blockItems.forEach((item) => {
                    const itemText = `${item.dataset.quizTitle || ''} ${item.textContent || ''}`.toLowerCase();
                    const match = categoryMatches || headingText.includes(query) || itemText.includes(query);
                    item.classList.toggle('hidden', !match);
                    if (match) blockVisible += 1;
                });
                block.classList.toggle('hidden', blockVisible === 0);
                categoryVisibleCount += blockVisible;
            });
        } else {
            items.forEach((item) => {
                const itemText = `${item.dataset.quizTitle || ''} ${item.textContent || ''}`.toLowerCase();
                const match = categoryMatches || itemText.includes(query);
                item.classList.toggle('hidden', !match);
                if (match) categoryVisibleCount += 1;
            });
        }

        details.classList.toggle('hidden', categoryVisibleCount === 0);
        details.open = categoryVisibleCount > 0;
        totalVisibleItems += categoryVisibleCount;
    });

    if (emptyEl) {
        emptyEl.classList.toggle('hidden', query.length === 0 || totalVisibleItems > 0);
    }
}

/**
 * Highlights the active Zone 3 primary capsule link matching the current page URL.
 */
function highlightActiveNavLink() {
    const sidebar = document.getElementById('main-menu-dropdown');
    if (!sidebar) return;

    const pathname = window.location.pathname || '/';
    const isQuizSubdir = pathname.includes('/quiz/');
    const normalizedPath = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    const currentFile = isQuizSubdir ? '' : (normalizedPath.split('/').filter(Boolean).pop() || 'index.html');

    sidebar.querySelectorAll('a.nav-link').forEach((link) => {
        if (link.id === 'sidebar-mode-switch-link' && isSimulationsPage()) {
            link.classList.remove('sidebar-nav-active');
            link.removeAttribute('aria-current');
            return;
        }
        const rawHref = (link.getAttribute('href') || '').trim();
        if (!rawHref || rawHref === '#' || rawHref.startsWith('#')) {
            link.classList.remove('sidebar-nav-active');
            link.removeAttribute('aria-current');
            return;
        }
        const hrefPath = rawHref.split(/[?#]/)[0];
        const normalizedHref = hrefPath.endsWith('/') ? `${hrefPath}index.html` : hrefPath;
        const hrefFile = normalizedHref.split('/').filter(Boolean).pop() || 'index.html';
        const isMatch = Boolean(currentFile) && hrefFile === currentFile;
        link.classList.toggle('sidebar-nav-active', isMatch);
        if (isMatch) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

/**
 * Automatically opens the Custom Quiz Hub modal on index.html when navigated via #custom-quiz-hub hash,
 * then cleans the hash with history.replaceState.
 */
function handleCustomQuizHubHash() {
    if (window.location.hash !== '#custom-quiz-hub') return;
    if (window.location.pathname.includes('/quiz/')) return;
    if (window.__customQuizHubHashHandled) return;
    window.__customQuizHubHashHandled = true;

    let attempts = 0;
    const maxAttempts = 10;
    const tryOpen = () => {
        attempts += 1;
        const createBtn = document.getElementById('create-custom-quiz-btn');
        const hubModal = document.getElementById('custom-quiz-hub-modal');
        if (createBtn || hubModal) {
            try {
                window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
            } catch (e) {
                // Ignore history errors in restricted environments
            }
            if (createBtn) {
                createBtn.click();
            } else if (hubModal) {
                new ModalHandler('custom-quiz-hub-modal').open();
            }
            return;
        }
        if (attempts < maxAttempts) {
            setTimeout(tryOpen, 150);
        }
    };
    tryOpen();
}

/**
 * Binds sidebar open/close controls, backdrop, Escape shortcut, search input,
 * custom-hub fallback button, and remedial lock once per page load.
 */
function initializeSidebarControls() {
    const sidebar = document.getElementById('main-menu-dropdown');
    const menuBtn = document.getElementById('main-menu-btn');
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    const backdrop = document.getElementById('sidebar-backdrop');
    const searchInput = document.getElementById('sidebar-quiz-search');
    const searchClear = document.getElementById('sidebar-quiz-search-clear');
    const customHubBtn = document.getElementById('sidebar-custom-hub-btn');
    const challengeBtn = document.getElementById('header-challenge-menu-btn');
    const aboutLink = document.getElementById('open-about-modal-btn');

    if (menuBtn && menuBtn.dataset.sidebarBound !== 'true') {
        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (isSidebarOpen()) closeSidebar(false);
            else openSidebar();
        });
        menuBtn.dataset.sidebarBound = 'true';
    }

    if (collapseBtn && collapseBtn.dataset.sidebarBound !== 'true') {
        collapseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            closeSidebar(true);
        });
        collapseBtn.dataset.sidebarBound = 'true';
    }

    if (backdrop && backdrop.dataset.sidebarBound !== 'true') {
        backdrop.addEventListener('click', () => closeSidebar(false));
        backdrop.dataset.sidebarBound = 'true';
    }

    if (searchInput && searchInput.dataset.sidebarBound !== 'true') {
        searchInput.addEventListener('input', () => applySidebarSearchFilter(searchInput.value));
        searchInput.dataset.sidebarBound = 'true';
    }

    if (searchClear && searchClear.dataset.sidebarBound !== 'true') {
        searchClear.addEventListener('click', () => {
            if (searchInput) {
                searchInput.value = '';
                searchInput.focus();
            }
            applySidebarSearchFilter('');
        });
        searchClear.dataset.sidebarBound = 'true';
    }

    if (customHubBtn && customHubBtn.dataset.sidebarBound !== 'true') {
        customHubBtn.addEventListener('click', () => {
            closeSidebar(false);
            const createBtn = document.getElementById('create-custom-quiz-btn');
            const hubModal = document.getElementById('custom-quiz-hub-modal');
            if (createBtn) {
                createBtn.click();
            } else if (hubModal) {
                new ModalHandler('custom-quiz-hub-modal').open(customHubBtn);
            } else {
                window.location.href = `${getBasePath()}index.html#custom-quiz-hub`;
            }
        });
        customHubBtn.dataset.sidebarBound = 'true';
    }

    if (challengeBtn && challengeBtn.dataset.sidebarBound !== 'true') {
        challengeBtn.addEventListener('click', () => closeSidebar(false));
        challengeBtn.dataset.sidebarBound = 'true';
    }

    if (aboutLink && aboutLink.dataset.sidebarBound !== 'true') {
        aboutLink.addEventListener('click', (e) => {
            const aboutModal = document.getElementById('about-modal');
            closeSidebar(false);
            if (!aboutModal) {
                e.preventDefault();
                window.location.href = `${getBasePath()}about.html`;
            }
        });
        aboutLink.dataset.sidebarBound = 'true';
    }

    // Escape closes sidebar without blocking Enter/Space (<details>) or search typing inside sidebar
    if (!window.__sidebarKeydownBound) {
        window.__sidebarKeydownBound = true;
        window.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && isSidebarOpen()) {
                event.preventDefault();
                event.stopPropagation();
                closeSidebar(true);
            }
        });
    }

    if (sidebar && sidebar.dataset.sidebarLinksBound !== 'true') {
        sidebar.addEventListener('click', (event) => {
            const navLink = event.target.closest('a.nav-link, #user-hub-boss-link, #sidebar-teacher-tools-link, a[href*="profile.html"]');
            if (navLink && !event.defaultPrevented && navLink.id !== 'open-about-modal-btn') {
                closeSidebar(false);
            }
        });
        sidebar.dataset.sidebarLinksBound = 'true';
    }

    applySidebarPageMode();
    highlightActiveNavLink();
    handleCustomQuizHubHash();
    setupRemedialMenuLock();
    setupSidebarSwipeGestures();

    // Always keep top-left #main-menu-btn synced after Firebase Auth hydrates
    if (!window.__sidebarAuthUserBound && typeof authManager?.onUserChange === 'function') {
        window.__sidebarAuthUserBound = true;
        authManager.onUserChange(() => syncSidebarStatus());
    }

    // Mount monochrome useAnimations Lottie icons on header & sidebar (dynamic import)
    const headerEl = document.getElementById('main-header');
    if (headerEl) initAnimatedIcons(headerEl);
    if (sidebar) initAnimatedIcons(sidebar);
}

/**
 * Creates the HTML string for a single quiz menu item, including progress.
 * @param {object} quiz - The quiz data object (standard or custom).
 * @param {function} getQuizUrl - Function to generate the correct URL for the quiz.
 * @param {string|null} currentQuizId - The ID of the quiz currently being viewed, if any.
 * @param {string} basePath - The base path for resolving assets (e.g., './' or '../').
 * @returns {string} The HTML string for the menu item.
 */
function createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath = './') {
    const totalQuestions = quiz.amount || quiz.questions?.length || 0;
    if (totalQuestions === 0) return '';

    const storageKey = quiz.storageKey || `quizState-${quiz.id || quiz.customId}`;
    const quizId = quiz.id || quiz.customId;
    const linkUrl = getQuizUrl(quizId);
    const iconUrl = (quiz.icon || './assets/icons/dices.png').replace(/^\.\//, basePath);
    const iconAlt = quiz.altText || 'ไอคอนแบบทดสอบ';

    const progress = getQuizProgress(storageKey, totalQuestions);
    const resolvedLinkUrl = (!progress.isFinished && progress.hasProgress && progress.answeredCount > 0 && !/[?&]action=/.test(linkUrl))
        ? `${linkUrl}${linkUrl.includes('?') ? '&' : '?'}action=resume`
        : linkUrl;
    let progressHtml = '';
    let activeClass = '';
    let titlePrefix = '';
    let titleFontClass = 'font-medium';
    let iconContainerExtraClass = '';

    if (progress.isFinished) {
        progressHtml = `
            <div class="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                ทำเสร็จแล้ว (${progress.score}/${progress.totalQuestions})
            </div>`;
    } else if (progress.hasProgress && progress.answeredCount > 0) {
        progressHtml = `
            <div class="text-[10px] font-medium text-blue-600 dark:text-blue-400 mt-0.5">
                ทำต่อ (${progress.answeredCount}/${progress.totalQuestions} ข้อ)
            </div>`;
    }

    if (quizId === currentQuizId) {
        activeClass = 'bg-blue-100/80 dark:bg-blue-900/45 border border-blue-400/50';
        titlePrefix = '<span class="inline-block h-1.5 w-1.5 mr-1.5 bg-blue-500 rounded-full align-middle" aria-hidden="true"></span>';
        titleFontClass = 'font-bold';
        iconContainerExtraClass = 'scale-105 shadow-md shadow-blue-500/30';
    }

    const safeLinkUrl = escapeHtml(resolvedLinkUrl);
    const safeStorageKey = escapeHtml(storageKey);
    const safeTitle = escapeHtml(quiz.title || '');
    const safeIconUrl = escapeHtml(iconUrl);
    const safeIconAlt = escapeHtml(iconAlt);

    return `
        <a href="${safeLinkUrl}" data-storage-key="${safeStorageKey}" data-total-questions="${totalQuestions}" data-quiz-title="${safeTitle}" class="quiz-menu-item sidebar-tree-item group block px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10 rounded-xl transition-colors duration-150 ${activeClass}">
            <div class="flex items-center gap-2.5">
                <div class="h-7 w-7 rounded-full flex items-center justify-center shrink-0 bg-white/90 dark:bg-slate-200 p-1 transition-all duration-200 group-hover:scale-105 ${iconContainerExtraClass} overflow-hidden" style="min-width: 1.75rem; min-height: 1.75rem;">
                    <img src="${safeIconUrl}" alt="${safeIconAlt}" class="h-full w-full object-contain">
                </div>
                <div class="flex-grow min-w-0">
                    <span class="${titleFontClass} whitespace-normal leading-snug group-hover:text-indigo-700 dark:group-hover:text-indigo-300">${titlePrefix}${safeTitle}</span>
                    ${progressHtml}
                </div>
            </div>
        </a>
    `;
}

/**
 * Helper to wrap a section of lesson items in a collapsible tree-branch <details> block.
 */
function buildCollapsibleCategoryHTML({ iconHtml, title, badgeCount = 0, innerHTML }) {
    const countBadge = badgeCount > 0
        ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">${badgeCount}</span>`
        : '';

    return `
        <details class="group menu-category-item">
            <summary class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl cursor-pointer hover:bg-white/70 dark:hover:bg-white/10 transition-colors select-none">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="shrink-0 h-5 w-5 flex items-center justify-center">${iconHtml}</span>
                    <span class="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">${title}</span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    ${countBadge}
                    <span class="inline-block text-xs text-slate-400 dark:text-slate-400 transition-transform duration-200 group-open:rotate-90" aria-hidden="true">▸</span>
                </div>
            </summary>
            <div class="sidebar-tree-branch pt-1 pb-1.5 space-y-1">
                ${innerHTML}
            </div>
        </details>
    `;
}

/**
 * Initializes the main navigation Floating Aurora Glass Sidebar.
 */
export async function initializeMenu() {
    initializeSidebarControls();
    syncSidebarStatus();

    const runMenuInit = async () => {
        const menuDropdown = document.getElementById('main-menu-dropdown');
        const menuQuizListContainer = document.getElementById('menu-quiz-list');

        if (!menuDropdown || !menuQuizListContainer) {
            return false;
        }

        if (menuQuizListContainer.dataset.menuInitialized === 'true') return true;
        menuQuizListContainer.dataset.menuInitialized = 'true';

        if (isSimulationsPage()) {
            try {
                const { SIM_CATEGORIES, getSimsByCategory } = await import('./sims-catalog.js');
                const basePath = getBasePath();
                const allSims = getSimsByCategory('all');

                const categoryButtonsHtml = SIM_CATEGORIES.map((cat) => {
                    const catSims = getSimsByCategory(cat.id);
                    const iconUrl = escapeHtml(cat.icon.replace(/^\.\//, basePath));
                    return `
                        <button type="button" data-sim-sidebar-jump="${escapeHtml(cat.id)}"
                            class="sim-sidebar-cat-jump w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-white/70 dark:hover:bg-white/10 text-left cursor-pointer sidebar-interactive">
                            <span class="flex items-center gap-2 min-w-0">
                                <span class="shrink-0 h-5 w-5 flex items-center justify-center">
                                    <img src="${iconUrl}" alt="" class="h-full w-full object-contain">
                                </span>
                                <span class="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">${escapeHtml(cat.nameTh)} (${escapeHtml(cat.nameEn)})</span>
                            </span>
                            <span class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">${catSims.length}</span>
                        </button>
                    `;
                }).join('');

                const simItemsHtml = allSims.map((sim) => {
                    const iconUrl = escapeHtml(sim.icon.replace(/^\.\//, basePath));
                    const searchMeta = escapeHtml([sim.titleTh, sim.shortTitleTh, sim.titleEn, sim.descriptionTh, ...(sim.topics || [])].join(' '));
                    return `
                        <a href="${escapeHtml(sim.standaloneUrl)}" target="_blank" rel="noopener noreferrer"
                            data-sim-search="${searchMeta}"
                            class="sim-sidebar-item hidden block px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-white/75 dark:hover:bg-white/10 rounded-xl sidebar-interactive">
                            <span class="flex items-center gap-2.5">
                                <span class="h-7 w-7 rounded-full flex items-center justify-center shrink-0 bg-white/90 dark:bg-slate-200 p-1 overflow-hidden">
                                    <img src="${iconUrl}" alt="" class="h-full w-full object-contain">
                                </span>
                                <span class="min-w-0 flex-1">
                                    <span class="block font-semibold whitespace-normal leading-snug">${escapeHtml(sim.titleTh)}</span>
                                    <span class="block text-[10px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml(sim.titleEn)}</span>
                                </span>
                            </span>
                        </a>
                    `;
                }).join('');

                menuQuizListContainer.innerHTML = `
                    <div class="space-y-1">
                        <p class="px-2.5 pt-1 pb-0.5 text-[10px] font-bold font-kanit text-slate-500 dark:text-slate-400 uppercase tracking-wider">หมวดห้องปฏิบัติการ (${SIM_CATEGORIES.length} หมวด · ${allSims.length} แล็บ)</p>
                        ${categoryButtonsHtml}
                        <p id="sim-sidebar-labs-heading" class="hidden px-2.5 pt-2 pb-0.5 text-[10px] font-bold font-kanit text-slate-500 dark:text-slate-400 uppercase tracking-wider">ผลการค้นหาแล็บ</p>
                        <div class="space-y-0.5">${simItemsHtml}</div>
                    </div>
                `;

                menuQuizListContainer.querySelectorAll('[data-sim-sidebar-jump]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const categoryId = btn.dataset.simSidebarJump;
                        closeSidebar(false);
                        window.dispatchEvent(new CustomEvent('sim-sidebar-jump', { detail: { categoryId } }));
                    });
                });

                const searchInput = document.getElementById('sidebar-quiz-search');
                if (searchInput && searchInput.value.trim().length > 0) {
                    applySidebarSearchFilter(searchInput.value);
                }
            } catch (e) {
                console.warn('Failed to render simulations sidebar categories:', e);
            }
            return true;
        }

        // --- Modal Setup & State ---
        const completedModal = new ModalHandler('completed-quiz-modal');
        const urlParams = new URLSearchParams(window.location.search);
        const currentQuizId = urlParams.get('id');

        // --- Pathing Logic ---
        const isSubdirectory = window.location.pathname.includes('/quiz/');
        const basePath = isSubdirectory ? '../' : './';
        const getQuizUrl = (id) => `${isSubdirectory ? '' : './quiz/'}index.html?id=${id}`;

        // --- Get All Quizzes and Progress ---
        const customQuizzesPromise = getSavedCustomQuizzes();
        const quizListPromise = getQuizzesList();

        const timeoutPromise = new Promise(resolve => setTimeout(() => resolve([]), 3000));
        let customQuizzesList = [];
        let quizList = [];
        try {
            const result = await Promise.race([Promise.all([customQuizzesPromise, quizListPromise]), timeoutPromise]);
            if (Array.isArray(result) && result.length === 2) {
                [customQuizzesList, quizList] = result;
            }
        } catch (e) {
            console.warn("Failed to load quizzes for menu:", e);
        }
        if (!Array.isArray(customQuizzesList)) customQuizzesList = [];
        if (!Array.isArray(quizList)) quizList = [];

        const allQuizzes = [...quizList, ...customQuizzesList];
        const quizzesWithProgress = allQuizzes.map(quiz => {
            const totalQuestions = quiz.amount || quiz.questions?.length || 0;
            if (totalQuestions === 0) return null;
            const storageKey = quiz.storageKey || `quizState-${quiz.id || quiz.customId}`;
            const progress = getQuizProgress(storageKey, totalQuestions);
            return { ...quiz, ...progress, storageKey };
        }).filter(Boolean);

        // --- Exclude remedial quizzes from the sidebar completely (access via Custom Quiz Hub only) ---
        const isRemedialEntry = (q) => Boolean(
            q && (
                q.isRemedial ||
                q.isRemedialOnly ||
                String(q.customId || q.id || '').startsWith('remedial_') ||
                String(q.storageKey || '').includes('remedial_')
            )
        );

        // --- Identify and sort recent quizzes (max 3, non-remedial) ---
        const recentQuizzes = quizzesWithProgress
            .filter(q => !isRemedialEntry(q) && q.hasProgress && q.answeredCount > 0)
            .sort((a, b) => b.lastAttemptTimestamp - a.lastAttemptTimestamp)
            .slice(0, 3);
        const recentQuizIds = new Set(recentQuizzes.map(q => q.id || q.customId));

        // --- Non-remedial custom quizzes & standard quizzes ---
        const customQuizzes = quizzesWithProgress.filter(q => q.customId && !isRemedialEntry(q) && !recentQuizIds.has(q.customId));
        const standardQuizzes = quizzesWithProgress.filter(q => q.id && !recentQuizIds.has(q.id) && !isRemedialEntry(q));

        // --- Group Standard Quizzes by Category ---
        const groupedByCategory = standardQuizzes.reduce((acc, quiz) => {
            const category = quiz.category || "Uncategorized";
            if (!acc[category]) acc[category] = [];
            acc[category].push(quiz);
            return acc;
        }, {});

        const sortedCategories = Object.keys(groupedByCategory).sort((a, b) => {
            const orderA = allCategoryDetails[a]?.order || 99;
            const orderB = allCategoryDetails[b]?.order || 99;
            return orderA - orderB;
        });

        // --- Build Collapsible Tree-Branch Menu HTML ---
        let menuHTML = '';

        // 1. Recent Quizzes (collapsed by default)
        if (recentQuizzes.length > 0) {
            const recentInner = recentQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('');
            menuHTML += buildCollapsibleCategoryHTML({
                iconHtml: '<span class="text-sm leading-none" aria-hidden="true">🕒</span>',
                title: 'ทำล่าสุด',
                badgeCount: recentQuizzes.length,
                innerHTML: recentInner
            });
        }

        // 2. Standard Quizzes (Physics, Earth-Space Science, etc.)
        sortedCategories.forEach(categoryKey => {
            const quizzesInCategory = groupedByCategory[categoryKey];
            const details = allCategoryDetails[categoryKey];
            if (!details || !quizzesInCategory || quizzesInCategory.length === 0) return;

            const categoryIconUrl = (details.icon || './assets/icons/study.png').replace(/^\.\//, basePath);
            let categoryInner = '';

            const syllabus = getSyllabusForCategory(categoryKey);
            const chapters = syllabus?.units
                ? syllabus.units.flatMap(unit => unit.chapters)
                : syllabus?.chapters;

            if (Array.isArray(chapters)) {
                const specialCategoryName = 'แนวข้อสอบ';
                const specialQuizzes = quizzesInCategory.filter(q => q.subCategory === specialCategoryName);
                const regularQuizzes = quizzesInCategory.filter(q => q.subCategory !== specialCategoryName);
                const matchedIds = new Set();

                chapters.forEach(chapter => {
                    const chapterTitleFromSyllabus = chapter.title;
                    const chapterQuizzes = regularQuizzes.filter(quiz => {
                        const isMatch = quiz.subCategory === chapterTitleFromSyllabus;
                        if (isMatch) matchedIds.add(quiz.id);
                        return isMatch;
                    });

                    if (chapterQuizzes.length > 0) {
                        let displayTitle = chapterTitleFromSyllabus;
                        if (categoryKey === 'EarthSpaceScienceBasic') {
                            displayTitle = `บทที่ ${chapter.chapterId}: ${chapterTitleFromSyllabus}`;
                        } else if (categoryKey === 'EarthSpaceScienceAdvance') {
                            const firstQuiz = chapterQuizzes[0];
                            if (firstQuiz?.description) {
                                const match = firstQuiz.description.match(/บทที่\s*(\d+)/);
                                if (match?.[1]) {
                                    displayTitle = `บทที่ ${match[1]}: ${chapterTitleFromSyllabus}`;
                                }
                            }
                        }
                        const safeChapterTitle = escapeHtml(displayTitle);
                        categoryInner += `
                            <div class="sidebar-chapter-block space-y-0.5" data-chapter-title="${safeChapterTitle}">
                                <p class="px-2 pt-1.5 pb-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">${safeChapterTitle}</p>
                                ${chapterQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('')}
                            </div>
                        `;
                    }
                });

                const unmatchedQuizzes = regularQuizzes.filter(quiz => !matchedIds.has(quiz.id));
                if (unmatchedQuizzes.length > 0) {
                    unmatchedQuizzes.sort((a, b) => a.title.localeCompare(b.title, 'th', { numeric: true }));
                    categoryInner += `
                        <div class="sidebar-chapter-block space-y-0.5" data-chapter-title="ชุดข้อสอบทั่วไป">
                            <p class="px-2 pt-1.5 pb-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">ชุดข้อสอบทั่วไป</p>
                            ${unmatchedQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('')}
                        </div>
                    `;
                }

                if (specialQuizzes.length > 0) {
                    const getSortKey = (quiz) => {
                        const title = quiz.title || '';
                        let term = 99;
                        let examType = 99;
                        let set = 99;
                        if (title.includes('เทอม 1') || title.includes('ภาค 1')) term = 1;
                        else if (title.includes('เทอม 2') || title.includes('ภาค 2')) term = 2;
                        if (title.includes('กลางภาค')) examType = 1;
                        else if (title.includes('ปลายภาค')) examType = 2;
                        const setMatch = title.match(/ชุดที่\s*(\d+)/);
                        if (setMatch) set = parseInt(setMatch[1], 10);
                        return `${String(term).padStart(2, '0')}-${String(examType).padStart(2, '0')}-${String(set).padStart(2, '0')}`;
                    };
                    specialQuizzes.sort((a, b) => getSortKey(a).localeCompare(getSortKey(b)));
                    const safeSpecialTitle = escapeHtml(specialCategoryName);
                    categoryInner += `
                        <div class="sidebar-chapter-block space-y-0.5" data-chapter-title="${safeSpecialTitle}">
                            <p class="px-2 pt-1.5 pb-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">${safeSpecialTitle}</p>
                            ${specialQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('')}
                        </div>
                    `;
                }
            } else {
                categoryInner = quizzesInCategory.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('');
            }

            menuHTML += buildCollapsibleCategoryHTML({
                iconHtml: `<img src="${escapeHtml(categoryIconUrl)}" alt="" class="h-full w-full object-contain">`,
                title: details.title,
                badgeCount: quizzesInCategory.length,
                innerHTML: categoryInner
            });
        });

        // 3. Custom Quizzes (collapsed by default)
        if (customQuizzes.length > 0) {
            const customInner = customQuizzes
                .sort((a, b) => (b.lastAttemptTimestamp || 0) - (a.lastAttemptTimestamp || 0))
                .map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath))
                .join('');
            menuHTML += buildCollapsibleCategoryHTML({
                iconHtml: '<span class="text-sm leading-none" aria-hidden="true">✨</span>',
                title: 'แบบทดสอบที่สร้างเอง',
                badgeCount: customQuizzes.length,
                innerHTML: customInner
            });
        }

        menuQuizListContainer.innerHTML = menuHTML;

        // Re-apply active search query after background refresh
        const searchInput = document.getElementById('sidebar-quiz-search');
        if (searchInput && searchInput.value.trim().length > 0) {
            applySidebarSearchFilter(searchInput.value);
        }

        // --- Event Delegation for Quiz Menu Items ---
        if (!menuDropdown.dataset.hasListener) {
            menuDropdown.addEventListener('click', (event) => {
                const link = event.target.closest('a');
                if (!link) return;

                if (link.classList.contains('quiz-menu-item')) {
                    const storageKey = link.dataset.storageKey;
                    const totalQuestions = parseInt(link.dataset.totalQuestions, 10) || 0;
                    if (!storageKey || totalQuestions === 0) return;

                    const progress = getQuizProgress(storageKey, totalQuestions);

                    if (progress.isFinished) {
                        event.preventDefault();
                        closeSidebar(false);
                        if (storageKey.includes('remedial_') || link.href.includes('id=remedial_')) {
                            const sep = link.href.includes('?') ? '&' : '?';
                            window.location.href = `${link.href}${sep}action=view_results`;
                            return;
                        }
                        const quizTitle = link.dataset.quizTitle || 'แบบทดสอบ';
                        openCompletedQuizModal({
                            title: quizTitle,
                            url: link.href,
                            storageKey,
                            triggerElement: link,
                            modal: completedModal,
                            onStartOver: (k) => authManager.deleteQuizHistoryItem(k),
                        });
                    }
                }
            });
            menuDropdown.dataset.hasListener = 'true';
        }

        return true;
    };

    const success = await runMenuInit();
    if (!success) {
        console.warn("⚠️ MenuHandler: initializeMenu failed (elements not found). Ensure header is loaded first.");
    } else if (!window.__menuAuthSyncBound) {
        window.__menuAuthSyncBound = true;
        let isRefreshingMenu = false;
        let pendingMenuRefresh = false;

        const refreshMenu = () => {
            syncSidebarStatus();
            if (isRefreshingMenu) {
                pendingMenuRefresh = true;
                return;
            }
            const container = document.getElementById('menu-quiz-list');
            if (!container) return;
            isRefreshingMenu = true;
            container.dataset.menuInitialized = 'false';
            runMenuInit()
                .catch(e => console.warn("Menu refresh after update failed:", e))
                .finally(() => {
                    isRefreshingMenu = false;
                    if (pendingMenuRefresh) {
                        pendingMenuRefresh = false;
                        refreshMenu();
                    }
                });
        };

        window.addEventListener('auth-synced', refreshMenu);
        window.addEventListener('quiz-progress-changed', refreshMenu);
        if (typeof authManager?.onUserChange === 'function') {
            authManager.onUserChange(() => syncSidebarStatus());
        }
    }
}
