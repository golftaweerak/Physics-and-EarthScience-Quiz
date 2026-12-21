import { ModalHandler } from './modal-handler.js';
import { getQuizProgress, categoryDetails as allCategoryDetails, getQuizzesList } from './data-manager.js';
// Removed static import of quizList here
import { getSavedCustomQuizzes } from './custom-quiz-handler.js';
import { getSyllabusForCategory } from './syllabus-manager.js';
import { authManager } from './auth-manager.js';
import { openCompletedQuizModal } from './ui-utils.js';
import { escapeHtml } from './utils.js';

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
    if (totalQuestions === 0) return ''; // Don't render items with no questions

    const storageKey = quiz.storageKey || `quizState-${quiz.id || quiz.customId}`;
    const quizId = quiz.id || quiz.customId;
    const linkUrl = getQuizUrl(quizId); // This will be relative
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
    let iconContainerExtraClass = ''; // New variable for extra classes

    if (progress.isFinished) {
        progressHtml = `
            <div class="text-[11px] font-medium text-green-600 dark:text-green-400 mt-0.5">
                ทำเสร็จแล้ว (${progress.score}/${progress.totalQuestions})
            </div>`;
    } else if (progress.hasProgress && progress.answeredCount > 0) {
        progressHtml = `
            <div class="text-[11px] font-medium text-blue-600 dark:text-blue-400 mt-0.5">
                ทำต่อ (${progress.answeredCount}/${progress.totalQuestions} ข้อ)
            </div>`;
    }

    // Check if this is the currently active quiz
    if (quizId === currentQuizId) {
        activeClass = 'bg-blue-100 dark:bg-blue-900/50 border-blue-500';
        titlePrefix = '<span class="inline-block h-2 w-2 mr-2 bg-blue-500 rounded-full" aria-hidden="true"></span>';
        titleFontClass = 'font-bold';
        // Add classes for glow and scale
        iconContainerExtraClass = 'scale-110 shadow-lg shadow-blue-500/40';
    }

    const safeLinkUrl = escapeHtml(resolvedLinkUrl);
    const safeStorageKey = escapeHtml(storageKey);
    const safeTitle = escapeHtml(quiz.title || '');
    const safeIconUrl = escapeHtml(iconUrl);
    const safeIconAlt = escapeHtml(iconAlt);

    return `
        <a href="${safeLinkUrl}" data-storage-key="${safeStorageKey}" data-total-questions="${totalQuestions}" data-quiz-title="${safeTitle}" class="quiz-menu-item group block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors duration-200 border-l-2 border-transparent hover:border-blue-400 ${activeClass}">
            <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-full flex items-center justify-center shrink-0 bg-white dark:bg-gray-200 p-1 transition-all duration-300 group-hover:scale-110 ${iconContainerExtraClass} overflow-hidden" style="min-width: 2rem; min-height: 2rem;">
                    <img src="${safeIconUrl}" alt="${safeIconAlt}" class="h-full w-full object-contain">
                </div>
                <div class="flex-grow min-w-0">
                    <span class="${titleFontClass} whitespace-normal group-hover:text-blue-600 dark:group-hover:text-blue-400">${titlePrefix}${safeTitle}</span>
                    ${progressHtml}
                </div>
            </div>
        </a>
    `;
}
/**
 * Initializes the main navigation menu.
 * - Populates it with standard and custom quizzes.
 * - Shows progress for each quiz.
 * - Highlights the currently active quiz.
 * - Handles clicks on completed quizzes to show a modal.
 */
export async function initializeMenu() {
    const runMenuInit = async () => {
        const menuDropdown = document.getElementById('main-menu-dropdown');
        const menuQuizListContainer = document.getElementById('menu-quiz-list');

        if (!menuDropdown || !menuQuizListContainer) {
            return false; // Indicating not ready
        }

        // Prevent double init if already populated (simple check)
        if (menuQuizListContainer.dataset.menuInitialized === 'true') return true;
        menuQuizListContainer.dataset.menuInitialized = 'true';

        // --- Modal Setup & State ---
        const completedModal = new ModalHandler('completed-quiz-modal');
        const urlParams = new URLSearchParams(window.location.search);
        const currentQuizId = urlParams.get('id');

        // --- Pathing Logic ---
        const isSubdirectory = window.location.pathname.includes('/quiz/');
        const basePath = isSubdirectory ? '../' : './';
        const getQuizUrl = (id) => `${isSubdirectory ? '' : './quiz/'}index.html?id=${id}`;

        // --- Get All Quizzes and Progress ---
        // Add timeout to prevent menu from hanging if auth fails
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

        // --- Exclude remedial quizzes from the hamburger menu completely (access via Custom Quiz Hub only) ---
        const isRemedialEntry = (q) => Boolean(
            q && (
                q.isRemedial ||
                q.isRemedialOnly ||
                String(q.customId || q.id || '').startsWith('remedial_') ||
                String(q.storageKey || '').includes('remedial_')
            )
        );

        // --- Identify and sort recent quizzes ---
        const recentQuizzes = quizzesWithProgress
            .filter(q => !isRemedialEntry(q) && q.hasProgress && q.answeredCount > 0)
            .sort((a, b) => b.lastAttemptTimestamp - a.lastAttemptTimestamp)
            .slice(0, 3);
        const recentQuizIds = new Set(recentQuizzes.map(q => q.id || q.customId));

        // --- Get ALL non-remedial custom quizzes, regardless of recency ---
        const customQuizzes = quizzesWithProgress.filter(q => q.customId && !isRemedialEntry(q) && !recentQuizIds.has(q.customId));
        // --- Get standard quizzes that are NOT recent and NOT remedial-only ---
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

        // --- Build Menu HTML ---
        let menuHTML = '';

        // 1. Recent Quizzes Section
        if (recentQuizzes.length > 0) {
            menuHTML += `
                <div class="px-4 pt-2 pb-1 flex items-center gap-2">
                    <svg class="h-4 w-4 text-gray-400 shrink-0" width="16" height="16" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.415L11 9.586V6z" clip-rule="evenodd" /></svg>
                    <h4 class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">ทำล่าสุด</h4>
                </div>
            `;
            recentQuizzes.forEach(quiz => {
                menuHTML += createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath);
            });
            menuHTML += `<hr class="my-2 border-gray-200 dark:border-gray-600">`;
        }

        // 2. Standard Quizzes (with new chapter grouping)
        sortedCategories.forEach(categoryKey => {
            const quizzesInCategory = groupedByCategory[categoryKey];
            const details = allCategoryDetails[categoryKey];
            if (!details || !quizzesInCategory || quizzesInCategory.length === 0) return;

            const categoryIconUrl = (details.icon || './assets/icons/study.png').replace(/^\.\//, basePath);

            // Start of <details> element for the main category
            menuHTML += `
                <details class="group menu-category-item">
                    <summary class="flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <div class="flex items-center gap-2">
                            <div class="shrink-0 h-5 w-5" style="min-width: 1.25rem; min-height: 1.25rem;">
                                <img src="${escapeHtml(categoryIconUrl)}" alt="" class="h-full w-full object-contain">
                            </div>
                            <span class="font-semibold text-sm text-gray-800 dark:text-gray-200">${details.title}</span>
                        </div>
                        <svg class="h-5 w-5 text-gray-500 dark:text-gray-400 transition-transform duration-200 group-open:rotate-90 shrink-0" width="20" height="20" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" /></svg>
                    </summary>
                    <div class="pl-4 pt-1 pb-2 space-y-1">
            `;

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
                        menuHTML += `<p class="px-2 pt-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">${displayTitle}</p>`;
                        const quizLinksContainerHTML = chapterQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('');
                        menuHTML += `<div class="space-y-px pl-2">${quizLinksContainerHTML}</div>`;
                    }
                });

                const unmatchedQuizzes = regularQuizzes.filter(quiz => !matchedIds.has(quiz.id));
                if (unmatchedQuizzes.length > 0) {
                    unmatchedQuizzes.sort((a, b) => a.title.localeCompare(b.title, 'th', { numeric: true }));
                    menuHTML += `<p class="px-2 pt-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">ชุดข้อสอบทั่วไป</p>`;
                    menuHTML += `<div class="space-y-px pl-2">${unmatchedQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('')}</div>`;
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
                    menuHTML += `<p class="px-2 pt-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">${specialCategoryName}</p>`;
                    menuHTML += `<div class="space-y-px pl-2">${specialQuizzes.map(quiz => createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath)).join('')}</div>`;
                }
            } else { // Fallback for non-syllabus categories
                quizzesInCategory.forEach(quiz => {
                    menuHTML += createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath);
                });
            }

            // End of <details> element
            menuHTML += `
                    </div>
                </details>
            `;
        });

        // 3. Custom Quizzes
        if (customQuizzes.length > 0) {
            menuHTML += `<hr class="my-2 border-gray-200 dark:border-gray-600">`;
            menuHTML += `
                <div class="px-4 pt-2 pb-1 flex items-center gap-2">
                    <svg class="h-4 w-4 text-gray-400 shrink-0" width="16" height="16" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M5 4a1 1 0 00-2 0v7.268a2 2 0 000 3.464V16a1 1 0 102 0v-1.268a2 2 0 000-3.464V4zM11 4a1 1 0 10-2 0v1.268a2 2 0 000 3.464V16a1 1 0 102 0V8.732a2 2 0 000-3.464V4zM16 3a1 1 0 011 1v7.268a2 2 0 010 3.464V16a1 1 0 11-2 0v-1.268a2 2 0 010-3.464V4a1 1 0 011-1z" /></svg>
                    <h4 class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">แบบทดสอบที่สร้างเอง</h4>
                </div>
            `;
            customQuizzes.sort((a, b) => (b.lastAttemptTimestamp || 0) - (a.lastAttemptTimestamp || 0)).forEach(quiz => {
                menuHTML += createMenuItemHTML(quiz, getQuizUrl, currentQuizId, basePath);
            });
        }

        menuQuizListContainer.innerHTML = menuHTML;

        // --- Event Delegation for Menu Items ---
        // Ensure we don't attach duplicate listeners if we re-run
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

    // Attempt to run init immediately.
    // App-loader calls this AFTER the header is loaded, so it should succeed.
    const success = await runMenuInit();
    if (!success) {
        console.warn("⚠️ MenuHandler: initializeMenu failed (elements not found). Ensure header is loaded first.");
    } else if (!window.__menuAuthSyncBound) {
        window.__menuAuthSyncBound = true;
        let isRefreshingMenu = false;
        let pendingMenuRefresh = false;

        const refreshMenu = () => {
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
    }
}
