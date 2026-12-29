import { ModalHandler } from "./modal-handler.js";
import { getQuizProgress, categoryDetails } from "./data-manager.js";
import { quizList } from "../data/quizzes-list.js";
import { getSyllabusForCategory } from "./syllabus-manager.js";
import { authManager } from "./auth-manager.js";
import { bindConfirmModalAction, openCompletedQuizModal } from "./ui-utils.js";
import { escapeHtml } from "./utils.js";

/**
 * Builds a quiz URL that resumes an in-progress attempt directly.
 * @param {string} url
 * @returns {string}
 */
export function buildResumeQuizUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return './index.html';
  const hashIndex = raw.indexOf('#');
  const beforeHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : '';
  if (/[?&]action=/.test(beforeHash)) {
    return `${beforeHash.replace(/([?&]action=)[^&]*/, '$1resume')}${hash}`;
  }
  const separator = beforeHash.includes('?') ? '&' : '?';
  return `${beforeHash}${separator}action=resume${hash}`;
}

/**
 * Maps a quiz progress object to a discovery filter status.
 * @param {{ isFinished?: boolean, hasProgress?: boolean, answeredCount?: number } | null | undefined} progress
 * @returns {'completed' | 'in_progress' | 'not_started'}
 */
export function getQuizDiscoveryStatus(progress) {
  if (progress?.isFinished) return 'completed';
  if (progress?.hasProgress && (progress.answeredCount || 0) > 0) return 'in_progress';
  return 'not_started';
}

/**
 * Finds standard in-progress quizzes across all tracks, sorted newest-first.
 * @param {Array<object>} list
 * @param {(storageKey: string, totalQuestions: number) => object} progressFn
 * @returns {Array<{ quiz: object, progress: object }>}
 */
export function findContinueLearningQuizzes(list, progressFn) {
  return (Array.isArray(list) ? list : [])
    .filter((q) => q && !q.isRemedialOnly && q.storageKey)
    .map((quiz) => ({ quiz, progress: progressFn(quiz.storageKey, quiz.amount || 0) }))
    .filter(({ progress }) => getQuizDiscoveryStatus(progress) === 'in_progress')
    .sort((a, b) => (b.progress?.lastAttemptTimestamp || 0) - (a.progress?.lastAttemptTimestamp || 0));
}

/**
 * Filters quizzes for a track using search text and status filter.
 * @param {Array<object>} list
 * @param {{ query?: string, status?: string, trackCategories?: string[], progressFn?: Function, categoryTitles?: Record<string, string> }} options
 * @returns {Array<object>}
 */
export function filterQuizzesForDiscovery(list, {
  query = '',
  status = 'all',
  trackCategories = null,
  progressFn = () => ({}),
  categoryTitles = {},
} = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  return (Array.isArray(list) ? list : []).filter((quiz) => {
    if (!quiz || quiz.isRemedialOnly) return false;
    if (Array.isArray(trackCategories) && !trackCategories.includes(quiz.category)) return false;
    if (status && status !== 'all') {
      const progress = progressFn(quiz.storageKey, quiz.amount || 0);
      if (getQuizDiscoveryStatus(progress) !== status) return false;
    }
    if (normalizedQuery) {
      const catTitle = categoryTitles[quiz.category] || '';
      const haystack = [quiz.title, quiz.description, quiz.subCategory, catTitle, quiz.category]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });
}

// Complete literal Tailwind class map so Tailwind v4 JIT emits all category theme utilities.
const COLOR_THEMES = {
  red: {
    cardBorder: "hover:border-red-400 dark:hover:border-red-500",
    cardIconBg: "bg-red-100 dark:bg-red-900/30",
    cardIconShadow: "group-hover:shadow-red-500/20",
    cardTitleHover: "group-hover:text-red-600 dark:group-hover:text-red-300",
    subHeader: "bg-red-100/40 dark:bg-red-900/20 hover:bg-red-100/70 dark:hover:bg-red-900/40",
    subTitle: "text-red-800 dark:text-red-300",
    subBadge: "text-red-700 bg-red-200/80 dark:text-red-200 dark:bg-red-800/60",
    sectionHeader: "bg-red-50/30 dark:bg-red-900/10 hover:bg-red-100/50 dark:hover:bg-red-900/20",
    iconBg: "bg-red-100 dark:bg-red-400/20",
    iconBorder: "border-red-300 dark:border-red-400",
    iconShadow: "shadow-red-400/30",
    navContainer: "bg-red-50/80 dark:bg-red-950/70 border-red-200 dark:border-red-800",
    navBtn: "bg-red-100/80 dark:bg-red-900/60 hover:bg-red-200/90 dark:hover:bg-red-800/70 border-red-300 dark:border-red-600 text-red-800 dark:text-red-200",
    ringClass: "ring-red-500",
  },
  orange: {
    cardBorder: "hover:border-orange-400 dark:hover:border-orange-500",
    cardIconBg: "bg-orange-100 dark:bg-orange-900/30",
    cardIconShadow: "group-hover:shadow-orange-500/20",
    cardTitleHover: "group-hover:text-orange-600 dark:group-hover:text-orange-300",
    subHeader: "bg-orange-100/40 dark:bg-orange-900/20 hover:bg-orange-100/70 dark:hover:bg-orange-900/40",
    subTitle: "text-orange-800 dark:text-orange-300",
    subBadge: "text-orange-700 bg-orange-200/80 dark:text-orange-200 dark:bg-orange-800/60",
    sectionHeader: "bg-orange-50/30 dark:bg-orange-900/10 hover:bg-orange-100/50 dark:hover:bg-orange-900/20",
    iconBg: "bg-orange-100 dark:bg-orange-400/20",
    iconBorder: "border-orange-300 dark:border-orange-400",
    iconShadow: "shadow-orange-400/30",
    navContainer: "bg-orange-50/80 dark:bg-orange-950/70 border-orange-200 dark:border-orange-800",
    navBtn: "bg-orange-100/80 dark:bg-orange-900/60 hover:bg-orange-200/90 dark:hover:bg-orange-800/70 border-orange-300 dark:border-orange-600 text-orange-800 dark:text-orange-200",
    ringClass: "ring-orange-500",
  },
  amber: {
    cardBorder: "hover:border-amber-400 dark:hover:border-amber-500",
    cardIconBg: "bg-amber-100 dark:bg-amber-900/30",
    cardIconShadow: "group-hover:shadow-amber-500/20",
    cardTitleHover: "group-hover:text-amber-600 dark:group-hover:text-amber-300",
    subHeader: "bg-amber-100/40 dark:bg-amber-900/20 hover:bg-amber-100/70 dark:hover:bg-amber-900/40",
    subTitle: "text-amber-800 dark:text-amber-300",
    subBadge: "text-amber-700 bg-amber-200/80 dark:text-amber-200 dark:bg-amber-800/60",
    sectionHeader: "bg-amber-50/30 dark:bg-amber-900/10 hover:bg-amber-100/50 dark:hover:bg-amber-900/20",
    iconBg: "bg-amber-100 dark:bg-amber-400/20",
    iconBorder: "border-amber-300 dark:border-amber-400",
    iconShadow: "shadow-amber-400/30",
    navContainer: "bg-amber-50/80 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800",
    navBtn: "bg-amber-100/80 dark:bg-amber-900/60 hover:bg-amber-200/90 dark:hover:bg-amber-800/70 border-amber-300 dark:border-amber-600 text-amber-800 dark:text-amber-200",
    ringClass: "ring-amber-500",
  },
  green: {
    cardBorder: "hover:border-green-400 dark:hover:border-green-500",
    cardIconBg: "bg-green-100 dark:bg-green-900/30",
    cardIconShadow: "group-hover:shadow-green-500/20",
    cardTitleHover: "group-hover:text-green-600 dark:group-hover:text-green-300",
    subHeader: "bg-green-100/40 dark:bg-green-900/20 hover:bg-green-100/70 dark:hover:bg-green-900/40",
    subTitle: "text-green-800 dark:text-green-300",
    subBadge: "text-green-700 bg-green-200/80 dark:text-green-200 dark:bg-green-800/60",
    sectionHeader: "bg-green-50/30 dark:bg-green-900/10 hover:bg-green-100/50 dark:hover:bg-green-900/20",
    iconBg: "bg-green-100 dark:bg-green-400/20",
    iconBorder: "border-green-300 dark:border-green-400",
    iconShadow: "shadow-green-400/30",
    navContainer: "bg-green-50/80 dark:bg-green-950/70 border-green-200 dark:border-green-800",
    navBtn: "bg-green-100/80 dark:bg-green-900/60 hover:bg-green-200/90 dark:hover:bg-green-800/70 border-green-300 dark:border-green-600 text-green-800 dark:text-green-200",
    ringClass: "ring-green-500",
  },
  indigo: {
    cardBorder: "hover:border-indigo-400 dark:hover:border-indigo-500",
    cardIconBg: "bg-indigo-100 dark:bg-indigo-900/30",
    cardIconShadow: "group-hover:shadow-indigo-500/20",
    cardTitleHover: "group-hover:text-indigo-600 dark:group-hover:text-indigo-300",
    subHeader: "bg-indigo-100/40 dark:bg-indigo-900/20 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40",
    subTitle: "text-indigo-800 dark:text-indigo-300",
    subBadge: "text-indigo-700 bg-indigo-200/80 dark:text-indigo-200 dark:bg-indigo-800/60",
    sectionHeader: "bg-indigo-50/30 dark:bg-indigo-900/10 hover:bg-indigo-100/50 dark:hover:bg-indigo-900/20",
    iconBg: "bg-indigo-100 dark:bg-indigo-400/20",
    iconBorder: "border-indigo-300 dark:border-indigo-400",
    iconShadow: "shadow-indigo-400/30",
    navContainer: "bg-indigo-50/80 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800",
    navBtn: "bg-indigo-100/80 dark:bg-indigo-900/60 hover:bg-indigo-200/90 dark:hover:bg-indigo-800/70 border-indigo-300 dark:border-indigo-600 text-indigo-800 dark:text-indigo-200",
    ringClass: "ring-indigo-500",
  },
  teal: {
    cardBorder: "hover:border-teal-400 dark:hover:border-teal-500",
    cardIconBg: "bg-teal-100 dark:bg-teal-900/30",
    cardIconShadow: "group-hover:shadow-teal-500/20",
    cardTitleHover: "group-hover:text-teal-600 dark:group-hover:text-teal-300",
    subHeader: "bg-teal-100/40 dark:bg-teal-900/20 hover:bg-teal-100/70 dark:hover:bg-teal-900/40",
    subTitle: "text-teal-800 dark:text-teal-300",
    subBadge: "text-teal-700 bg-teal-200/80 dark:text-teal-200 dark:bg-teal-800/60",
    sectionHeader: "bg-teal-50/30 dark:bg-teal-900/10 hover:bg-teal-100/50 dark:hover:bg-teal-900/20",
    iconBg: "bg-teal-100 dark:bg-teal-400/20",
    iconBorder: "border-teal-300 dark:border-teal-400",
    iconShadow: "shadow-teal-400/30",
    navContainer: "bg-teal-50/80 dark:bg-teal-950/70 border-teal-200 dark:border-teal-800",
    navBtn: "bg-teal-100/80 dark:bg-teal-900/60 hover:bg-teal-200/90 dark:hover:bg-teal-800/70 border-teal-300 dark:border-teal-600 text-teal-800 dark:text-teal-200",
    ringClass: "ring-teal-500",
  },
  purple: {
    cardBorder: "hover:border-purple-400 dark:hover:border-purple-500",
    cardIconBg: "bg-purple-100 dark:bg-purple-900/30",
    cardIconShadow: "group-hover:shadow-purple-500/20",
    cardTitleHover: "group-hover:text-purple-600 dark:group-hover:text-purple-300",
    subHeader: "bg-purple-100/40 dark:bg-purple-900/20 hover:bg-purple-100/70 dark:hover:bg-purple-900/40",
    subTitle: "text-purple-800 dark:text-purple-300",
    subBadge: "text-purple-700 bg-purple-200/80 dark:text-purple-200 dark:bg-purple-800/60",
    sectionHeader: "bg-purple-50/30 dark:bg-purple-900/10 hover:bg-purple-100/50 dark:hover:bg-purple-900/20",
    iconBg: "bg-purple-100 dark:bg-purple-400/20",
    iconBorder: "border-purple-300 dark:border-purple-400",
    iconShadow: "shadow-purple-400/30",
    navContainer: "bg-purple-50/80 dark:bg-purple-950/70 border-purple-200 dark:border-purple-800",
    navBtn: "bg-purple-100/80 dark:bg-purple-900/60 hover:bg-purple-200/90 dark:hover:bg-purple-800/70 border-purple-300 dark:border-purple-600 text-purple-800 dark:text-purple-200",
    ringClass: "ring-purple-500",
  },
  pink: {
    cardBorder: "hover:border-pink-400 dark:hover:border-pink-500",
    cardIconBg: "bg-pink-100 dark:bg-pink-900/30",
    cardIconShadow: "group-hover:shadow-pink-500/20",
    cardTitleHover: "group-hover:text-pink-600 dark:group-hover:text-pink-300",
    subHeader: "bg-pink-100/40 dark:bg-pink-900/20 hover:bg-pink-100/70 dark:hover:bg-pink-900/40",
    subTitle: "text-pink-800 dark:text-pink-300",
    subBadge: "text-pink-700 bg-pink-200/80 dark:text-pink-200 dark:bg-pink-800/60",
    sectionHeader: "bg-pink-50/30 dark:bg-pink-900/10 hover:bg-pink-100/50 dark:hover:bg-pink-900/20",
    iconBg: "bg-pink-100 dark:bg-pink-400/20",
    iconBorder: "border-pink-300 dark:border-pink-400",
    iconShadow: "shadow-pink-400/30",
    navContainer: "bg-pink-50/80 dark:bg-pink-950/70 border-pink-200 dark:border-pink-800",
    navBtn: "bg-pink-100/80 dark:bg-pink-900/60 hover:bg-pink-200/90 dark:hover:bg-pink-800/70 border-pink-300 dark:border-pink-600 text-pink-800 dark:text-pink-200",
    ringClass: "ring-pink-500",
  },
  yellow: {
    cardBorder: "hover:border-yellow-400 dark:hover:border-yellow-500",
    cardIconBg: "bg-yellow-100 dark:bg-yellow-900/30",
    cardIconShadow: "group-hover:shadow-yellow-500/20",
    cardTitleHover: "group-hover:text-yellow-600 dark:group-hover:text-yellow-300",
    subHeader: "bg-yellow-100/40 dark:bg-yellow-900/20 hover:bg-yellow-100/70 dark:hover:bg-yellow-900/40",
    subTitle: "text-yellow-800 dark:text-yellow-300",
    subBadge: "text-yellow-700 bg-yellow-200/80 dark:text-yellow-200 dark:bg-yellow-800/60",
    sectionHeader: "bg-yellow-50/30 dark:bg-yellow-900/10 hover:bg-yellow-100/50 dark:hover:bg-yellow-900/20",
    iconBg: "bg-yellow-100 dark:bg-yellow-400/20",
    iconBorder: "border-yellow-300 dark:border-yellow-400",
    iconShadow: "shadow-yellow-400/30",
    navContainer: "bg-yellow-50/80 dark:bg-yellow-950/70 border-yellow-200 dark:border-yellow-800",
    navBtn: "bg-yellow-100/80 dark:bg-yellow-900/60 hover:bg-yellow-200/90 dark:hover:bg-yellow-800/70 border-yellow-300 dark:border-yellow-600 text-yellow-800 dark:text-yellow-200",
    ringClass: "ring-yellow-500",
  },
  default: {
    cardBorder: "hover:border-gray-400 dark:hover:border-gray-500",
    cardIconBg: "bg-gray-100 dark:bg-gray-900/30",
    cardIconShadow: "group-hover:shadow-gray-500/20",
    cardTitleHover: "group-hover:text-gray-600 dark:group-hover:text-gray-300",
    subHeader: "bg-gray-100/40 dark:bg-gray-900/20 hover:bg-gray-100/70 dark:hover:bg-gray-900/40",
    subTitle: "text-gray-800 dark:text-gray-300",
    subBadge: "text-gray-700 bg-gray-200/80 dark:text-gray-200 dark:bg-gray-800/60",
    sectionHeader: "bg-gray-50/30 dark:bg-gray-900/10 hover:bg-gray-100/50 dark:hover:bg-gray-900/20",
    iconBg: "bg-gray-100 dark:bg-gray-400/20",
    iconBorder: "border-gray-300 dark:border-gray-400",
    iconShadow: "shadow-gray-400/30",
    navContainer: "bg-white/60 dark:bg-gray-900/60 border-gray-200 dark:border-gray-700",
    navBtn: "bg-gray-200/80 dark:bg-gray-800/90 hover:bg-gray-300 dark:hover:bg-gray-700/90 border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200",
    ringClass: "ring-blue-500",
  },
};

function getColorTheme(colorName) {
  return COLOR_THEMES[colorName] || COLOR_THEMES.default;
}

/**
 * Toggles the state of an accordion section (expands or collapses it).
 * @param {HTMLElement} toggleElement The header element of the accordion section.
 * @param {'open'|'close'|undefined} forceState - Force the accordion to open, close, or toggle.
 */
export const toggleAccordion = (toggleElement, forceState) => {
  const content = toggleElement.nextElementSibling;
  const icon = toggleElement.querySelector(".chevron-icon");
  const innerContent = content && content.querySelector(".inner-content-wrapper");
  const iconContainer = toggleElement.querySelector(".section-icon-container");
  const mainIcon = iconContainer && iconContainer.querySelector(".section-main-icon");
  if (!content || !icon) return;

  const isCurrentlyOpen = toggleElement.getAttribute('aria-expanded') === 'true';
  // Determine the target state. If forceState is provided, use it. Otherwise, toggle.
  const shouldBeOpen = forceState !== undefined ? forceState === 'open' : !isCurrentlyOpen;

  // If the state is already what we want, do nothing.
  if (shouldBeOpen === isCurrentlyOpen) return;

  toggleElement.setAttribute("aria-expanded", shouldBeOpen);
  icon.classList.toggle("rotate-180", shouldBeOpen);

  if (iconContainer) {
    iconContainer.classList.toggle("scale-105", shouldBeOpen);
    iconContainer.classList.toggle("shadow-lg", shouldBeOpen);
  }
  if (mainIcon) {
    mainIcon.classList.toggle("rotate-12", shouldBeOpen);
  }

  // The grid-rows trick is a clever way to animate height with Tailwind.
  content.classList.toggle("grid-rows-[1fr]", shouldBeOpen);
  content.classList.toggle("grid-rows-[0fr]", !shouldBeOpen);
  content.inert = !shouldBeOpen;

  // Animate inner content opacity and transform for a smoother "fade and slide in" effect.
  if (innerContent) {
    // The delay helps the fade-in feel more natural as the container expands.
    innerContent.style.transitionDelay = shouldBeOpen ? "150ms" : "0ms";
    innerContent.classList.toggle("opacity-100", shouldBeOpen);
    innerContent.classList.toggle("translate-y-0", shouldBeOpen);
    innerContent.classList.toggle("opacity-0", !shouldBeOpen);
    innerContent.classList.toggle("-translate-y-2", !shouldBeOpen);
  }
};

/**
 * Groups quizzes within a main category into a structured format for rendering,
 * especially for categories that require nested accordions.
 * @param {Array<object>} quizzes - The list of quizzes in the main category.
 * @param {string} categoryKey - The key of the main category (e.g., 'AstronomyPOSN').
 * @returns {Array<object>} A structured array of groups to be rendered.
 */
function groupQuizzesForCategory(quizzes, categoryKey) {
  const syllabus = getSyllabusForCategory(categoryKey);

  // Determine if the syllabus is structured with units or a flat chapter list
  // This flattens the structure for unified processing but preserves unit-specific data.
  const chapters = (syllabus && syllabus.units)
    ? syllabus.units.flatMap(unit =>
      unit.chapters.map(ch => ({ ...ch, standard: unit.standard }))
    )
    : (syllabus && syllabus.chapters);

  if (Array.isArray(chapters)) {
    // 1. Separate special categories like "Final Review" from regular chapter quizzes.
    const specialCategoryName = "แนวข้อสอบ";
    const specialQuizzes = quizzes.filter(quiz => quiz.subCategory === specialCategoryName);
    const regularQuizzes = quizzes.filter(quiz => quiz.subCategory !== specialCategoryName);

    // 2. Group the regular quizzes based on the syllabus structure.
    const matchedQuizIds = new Set();
    const chapterGroups = chapters.map(chapter => {
      const chapterQuizzes = regularQuizzes.filter(quiz => {
        const isMatch = quiz.subCategory === chapter.title;
        if (isMatch) matchedQuizIds.add(quiz.id);
        return isMatch;
      });

      if (chapterQuizzes.length === 0) return null;

      let displayTitle = chapter.title;
      if (categoryKey === 'EarthSpaceScienceBasic') {
        displayTitle = `บทที่ ${chapter.chapterId}: ${chapter.title}`;
      } else if (categoryKey === 'EarthSpaceScienceAdvance') {
        const firstQuiz = chapterQuizzes[0];
        if (firstQuiz && firstQuiz.description) {
          const match = firstQuiz.description.match(/บทที่\s*(\d+)/);
          if (match && match[1]) {
            displayTitle = `บทที่ ${match[1]}: ${chapter.title}`;
          }
        }
      }

      return {
        title: displayTitle,
        quizzes: chapterQuizzes,
        level: 1,
        shortTitle: chapter.shortTitle || chapter.title.substring(0, 6)
      };
    }).filter(Boolean);

    // 2.5 Group unmatched quizzes
    const unmatchedQuizzes = regularQuizzes.filter(quiz => !matchedQuizIds.has(quiz.id));
    if (unmatchedQuizzes.length > 0) {
      // Sort unmatched quizzes by title/id if possible
      unmatchedQuizzes.sort((a, b) => {
        return a.title.localeCompare(b.title, 'th', { numeric: true });
      });

      chapterGroups.push({
        title: "ชุดข้อสอบทั่วไป",
        quizzes: unmatchedQuizzes,
        level: 1,
        shortTitle: "ทั่วไป"
      });
    }

    // 3. Create a separate group for the final review quizzes if they exist.
    let specialGroup = null;
    if (specialQuizzes.length > 0) {
      // ... (rest of sorting logic)
      const getSortKey = (quiz) => {
        const title = quiz.title;
        let term = 99;
        let examType = 99; // 1 for midterm, 2 for final
        let set = 99;

        // Extract term number (e.g., from "เทอม 1" or "ปลายภาค 1")
        if (title.includes('เทอม 1') || title.includes('ภาค 1')) {
          term = 1;
        } else if (title.includes('เทอม 2') || title.includes('ภาค 2')) {
          term = 2;
        }

        // Extract exam type
        if (title.includes('กลางภาค')) {
          examType = 1;
        } else if (title.includes('ปลายภาค')) {
          examType = 2;
        }

        // Extract set number
        const setMatch = title.match(/ชุดที่\s*(\d+)/);
        if (setMatch) {
          set = parseInt(setMatch[1], 10);
        }
        // Create a sortable string: term-examType-set
        return `${String(term).padStart(2, '0')}-${String(examType).padStart(2, '0')}-${String(set).padStart(2, '0')}`;
      };

      specialQuizzes.sort((a, b) => {
        const keyA = getSortKey(a);
        const keyB = getSortKey(b);
        return keyA.localeCompare(keyB);
      });

      specialGroup = {
        title: "แนวข้อสอบ",
        description: "รวมแนวข้อสอบสำหรับทบทวนทั้งกลางภาคและปลายภาค",
        quizzes: specialQuizzes,
        level: 1,
        shortTitle: "แนวข้อสอบ"
      };
    }

    // 4. Combine the chapter groups and the special group, with the special group at the end.
    return specialGroup ? [...chapterGroups, specialGroup] : chapterGroups;
  }

  // --- Fallback grouping logic for categories without a defined syllabus structure ---
  const fallbackGroups = [];
  const groupedBySubCategory = quizzes.reduce((acc, quiz) => {
    // Use the quiz.subCategory as the grouping key.
    const groupTitle = quiz.subCategory || 'บทเรียนทั่วไป';
    if (!acc[groupTitle]) {
      acc[groupTitle] = [];
    }
    acc[groupTitle].push(quiz);
    return acc;
  }, {});

  Object.keys(groupedBySubCategory).sort((a, b) => a.localeCompare(b, 'th')).forEach(groupTitle => {
    fallbackGroups.push({ title: groupTitle, quizzes: groupedBySubCategory[groupTitle], level: 1, shortTitle: groupTitle.substring(0, 6) });
  });

  return fallbackGroups;
}


// A function to get all the toggles, so we don't expose the variable directly
export const getSectionToggles = () =>
  document.querySelectorAll(".section-toggle");

export function initializePage() {
  console.log("🚀 main.js: initializePage STARTED");
  // Constants for animation timings to avoid "magic numbers"
  const ACCORDION_ANIMATION_DURATION = 500; // Corresponds to `duration-500` in Tailwind
  const SCROLL_DELAY = ACCORDION_ANIMATION_DURATION + 50; // Buffer for smooth scrolling after animation

  try {
    // The rest of the function's logic will be wrapped in this try block.
    // This ensures that if any part of the page initialization fails (e.g., data loading, element finding, rendering),
    // a user-friendly error message is displayed instead of a blank or broken page.

    // Use the new ModalHandler for accessible, reusable modals.
    const confirmModal = new ModalHandler("confirm-action-modal");
    const completedModal = new ModalHandler("completed-quiz-modal");

    // Confirm modal & completed modal action bindings use shared helpers in ui-utils.js.
    const confirmModalTitle = document.getElementById("confirm-modal-title");
    const confirmModalDesc = document.getElementById("confirm-modal-description");

    /**
     * Creates the HTML for the progress bar section of a quiz card.
     * @param {object} progress - The progress object from getQuizProgress.
     * @param {object} quiz - The full quiz object.
     * @returns {string} The HTML string for the progress section.
     */
    function createProgressHTML(progress, quiz) {
      // The progress object now contains totalQuestions, answeredCount, etc. from data-manager
      if (!progress.totalQuestions || progress.totalQuestions <= 0) return "";

      let progressText, progressTextColor, progressBarColor, progressDetails;

      if (progress.isFinished) {
        progressText = `<span class="inline-flex items-center"><svg class="h-3.5 w-3.5 mr-1 flex-shrink-0" width="14" height="14" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>ทำเสร็จแล้ว</span>`;
        progressTextColor = "text-green-600 dark:text-green-400";
        progressBarColor = "bg-gradient-to-r from-green-400 to-emerald-500 shadow-[0_0_8px_rgba(74,222,128,0.4)]";
        progressDetails = `คะแนน: ${progress.score}/${progress.totalQuestions}`;
      } else if (progress.hasProgress) {
        progressText = `<span class="inline-flex items-center"><svg class="h-3.5 w-3.5 mr-1 flex-shrink-0" width="14" height="14" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>ทำต่อ</span>`;
        progressTextColor = "text-blue-600 dark:text-blue-400";
        progressBarColor = "bg-gradient-to-r from-blue-400 to-indigo-500 shadow-[0_0_8px_rgba(96,165,250,0.4)]";
        progressDetails = `คะแนน: ${progress.score} | ${progress.answeredCount}/${progress.totalQuestions} ข้อ`;
      } else {
        progressText = "ยังไม่เริ่ม";
        progressTextColor = "text-gray-500 dark:text-gray-400";
        progressBarColor = "bg-gray-300 dark:bg-gray-600";
        progressDetails = `0/${progress.totalQuestions} ข้อ`;
      }

      const actions = [];
      if (progress.hasProgress) {
        actions.push(`
            <button type="button" data-storage-key="${escapeHtml(quiz.storageKey)}" class="reset-progress-btn relative z-10 text-[11px] text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-colors duration-200 inline-flex items-center font-medium">
                <svg class="h-3 w-3 mr-1 flex-shrink-0" width="12" height="12" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                ล้างข้อมูล
            </button>`);
      }

      const footerActionsHTML = actions.join(
        '<span class="text-gray-300 dark:text-gray-600">|</span>'
      );

      return `<div class="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700/60">
                <div class="flex justify-between items-center mb-1">
                    <span class="text-xs font-semibold ${progressTextColor}">${progressText}</span>
                    <span class="text-xs font-medium text-gray-500 dark:text-gray-400">${progress.percentage}%</span>
                </div>
                <div class="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                    <div class="${progressBarColor} h-1.5 rounded-full" style="width: ${progress.percentage}%"></div>
                </div>
                <div class="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
                    <span>${progressDetails}</span>
                    <div class="flex items-center gap-2">${footerActionsHTML}</div>
                </div>
            </div>`;
    }

    let subAccordionCounter = 0;

    /**
     * Creates a single quiz card element.
     * @param {object} quiz - The quiz data object.
     * @param {number} index - The index for animation delay.
     * @param {'h3'|'h4'} [headingTag='h3'] - Heading tag matching parent section depth.
     * @returns {HTMLElement} The created card container element.
     */
    function createQuizCard(quiz, index, headingTag = 'h3') {
      const categoryDetail = categoryDetails[quiz.category];
      const borderColorClass = (categoryDetail && categoryDetail.color) || "border-gray-400";
      const colorName = borderColorClass.split('-')[1] || 'gray';
      const theme = getColorTheme(colorName);

      const card = document.createElement("div");
      const totalQuestions = quiz.amount || 0;

      card.dataset.quizUrl = quiz.url;
      card.dataset.storageKey = quiz.storageKey;
      card.dataset.totalQuestions = totalQuestions;

      // NEW: More modern card styling using static theme lookup (uses stretched inner anchor so reset button is not nested inside <a>)
      card.className = `quiz-card relative group flex flex-col h-full bg-white dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700/60 shadow-sm hover:shadow-lg ${theme.cardBorder} transition-all duration-300 transform hover:-translate-y-1 anim-card-pop-in overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 dark:focus-within:ring-offset-gray-900`;
      card.style.animationDelay = `${index * 50}ms`;

      const progress = getQuizProgress(quiz.storageKey, totalQuestions);
      const progressHTML = createProgressHTML(progress, quiz);

      const iconBgClass = theme.cardIconBg;
      const titleHoverClass = theme.cardTitleHover;
      const safeTitle = escapeHtml(quiz.title || 'แบบทดสอบ');
      const safeDescription = escapeHtml(quiz.description || '');
      const safeUrl = escapeHtml(quiz.url || '#');
      const safeIcon = escapeHtml(quiz.icon || './assets/icons/physics.png');
      const safeAltText = escapeHtml(quiz.altText || quiz.title || 'ไอคอนแบบทดสอบ');

      // Generate Badges based on title keywords
      const badges = [];
      if (quiz.title.includes('กลางภาค')) badges.push({ text: 'กลางภาค', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800' });
      if (quiz.title.includes('ปลายภาค')) badges.push({ text: 'ปลายภาค', color: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 border-red-200 dark:border-red-800' });
      if (quiz.title.includes('เทอม 1') || quiz.title.includes('ภาค 1')) badges.push({ text: 'เทอม 1', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 border-blue-200 dark:border-blue-800' });
      if (quiz.title.includes('เทอม 2') || quiz.title.includes('ภาค 2')) badges.push({ text: 'เทอม 2', color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800' });

      const badgesHTML = badges.length > 0 ? `<div class="flex flex-wrap gap-1 mt-1.5 mb-0.5">${badges.map(b => `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${b.color}">${b.text}</span>`).join('')}</div>` : '';

      card.innerHTML = `
       <div class="flex-grow flex items-start gap-4">
         <div class="shrink-0 h-12 w-12 rounded-lg flex items-center justify-center ${iconBgClass} p-2 transition-all duration-300 group-hover:shadow-lg ${theme.cardIconShadow} overflow-hidden" 
              style="height: 3rem; width: 3rem; min-width: 3rem; min-height: 3rem; flex: 0 0 auto;">
           <img src="${safeIcon}" alt="${safeAltText}" ${index > 6 ? 'loading="lazy"' : ''} decoding="async"
                class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110 shrink-0"
                style="display: block;">
         </div>
         
         <div class="flex-grow min-w-0 overflow-hidden">
           <${headingTag} class="text-base font-bold text-gray-800 dark:text-gray-100 font-kanit leading-tight transition-colors ${titleHoverClass} line-clamp-2" title="${safeTitle}">
             <a href="${safeUrl}" class="quiz-card-link after:absolute after:inset-0 focus:outline-none">${safeTitle}</a>
           </${headingTag}>
           ${badgesHTML}
           <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">จำนวน ${totalQuestions} ข้อ</p>
         </div>
       </div>
       <p class="text-gray-600 dark:text-gray-400 text-xs leading-relaxed mt-3 flex-grow line-clamp-2">
         ${safeDescription}
       </p>
       <div class="progress-footer-wrapper mt-auto pt-3">${progressHTML}</div>
     `;
      return card;
    }

    /**
     * Creates a nested accordion element for a sub-category.
     * @param {object} groupData - The group object containing title, quizzes, level, and shortTitle.
     * @param {string} colorName - The base color name (e.g., 'blue') for styling.
     * @param {string} [categoryKey] - Parent category key.
     * @returns {HTMLElement} The created accordion element.
     */
    function createSubCategoryAccordion(groupData, colorName, categoryKey) {
      const theme = getColorTheme(colorName);
      const accordion = document.createElement('div');
      accordion.className = 'sub-accordion py-1';

      const subPanelId = `sub-content-${categoryKey || 'cat'}-${++subAccordionCounter}`;
      const toggleHeader = document.createElement('button');
      toggleHeader.type = 'button';
      // A slightly different style for the sub-header
      toggleHeader.className = `sub-section-toggle w-full text-left flex justify-between items-center cursor-pointer p-3 rounded-lg ${theme.subHeader} transition-colors`;
      toggleHeader.setAttribute('aria-expanded', 'false');
      toggleHeader.setAttribute('aria-controls', subPanelId);
      toggleHeader.dataset.level = groupData.level;
      toggleHeader.dataset.shortTitle = groupData.shortTitle; // Add short title to dataset
      toggleHeader.innerHTML = `
        <div class="flex-grow min-w-0">
            <h3 class="font-bold text-sm ${theme.subTitle} truncate pr-2">${escapeHtml(groupData.title)}</h3>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
            <span class="px-2 py-0.5 text-xs font-semibold ${theme.subBadge} rounded-full">${groupData.quizzes.length} ชุด</span>
            <svg class="chevron-icon h-5 w-5 text-gray-500 dark:text-gray-400 transition-transform duration-300 flex-shrink-0" width="20" height="20" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
        </div>
    `;

      const contentDiv = document.createElement("div");
      contentDiv.id = subPanelId;
      contentDiv.setAttribute('role', 'region');
      contentDiv.className = "sub-section-content grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-in-out";
      contentDiv.inert = true;

      const innerContentWrapper = document.createElement("div");
      innerContentWrapper.className = "inner-content-wrapper overflow-hidden";

      const quizGrid = document.createElement("div");
      quizGrid.className = `quiz-grid-container pt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2`;

      // Only create quiz cards if there are quizzes to display.
      if (groupData.quizzes && groupData.quizzes.length > 0) {
        groupData.quizzes.forEach((quiz, index) => {
          const card = createQuizCard(quiz, index, 'h4');
          quizGrid.appendChild(card);
        });
      }
      innerContentWrapper.appendChild(quizGrid);
      contentDiv.appendChild(innerContentWrapper);
      accordion.append(toggleHeader, contentDiv);

      toggleHeader.addEventListener('click', () => {
        const wasOpen = toggleHeader.getAttribute('aria-expanded') === 'true';
        toggleAccordion(toggleHeader);

        // If the accordion was closed and is now opening, scroll to it.
        if (!wasOpen) {
          setTimeout(() => {
            scrollToElement(toggleHeader);
          }, 150); // A short delay for a better visual experience.
        }
      });
      return accordion;
    }

    /**
     * Creates a full category section element, including its header and quiz cards.
     * @param {string} categoryKey - The key for the category (e.g., 'Senior').
     * @param {Array<object>} quizzes - An array of quiz objects for this category.
     * @returns {HTMLElement} The created section element.
     */
    function createCategorySection(categoryKey, quizzes) {
      const details = categoryDetails[categoryKey];
      if (!details) {
        console.warn(
          `Details for category "${categoryKey}" not found. Skipping.`
        );
        return null;
      }

      const sectionBorderColor = details.color || "border-blue-600";
      const colorName = sectionBorderColor.split('-')[1] || 'gray';
      const theme = getColorTheme(colorName);

      const section = document.createElement("section");
      section.id = `category-${categoryKey}`;
      // Added a thick top border with the category color for better visual grouping.
      section.className = `section-accordion bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm rounded-2xl border shadow-md overflow-hidden border-t-4 ${sectionBorderColor}`;

      const toggleHeader = document.createElement("button");
      toggleHeader.type = "button";
      toggleHeader.id = `toggle-${categoryKey}`; // Add unique ID for targeting
      // Dynamic background color for header based on category, with even more subtle opacity in dark mode.
      toggleHeader.className = `section-toggle w-full text-left flex justify-between items-center cursor-pointer p-4 ${theme.sectionHeader} transition-colors duration-200`;

      // Handle titles with parentheses for better wrapping on small screens.
      const titleMatch = details.title.match(/(.+)\s+\((.+)\)/);
      let titleContent;

      if (titleMatch) {
        const mainTitle = escapeHtml(titleMatch[1]);
        const subTitle = escapeHtml(titleMatch[2]);
        titleContent = `
        <h2 class="text-xl font-bold text-gray-800 dark:text-gray-200 font-kanit flex flex-wrap items-baseline gap-x-2 leading-tight">
          <span>${mainTitle}</span>
          <span class="text-base font-normal text-gray-500 dark:text-gray-400">(${subTitle})</span>
        </h2>
      `;
      } else {
        titleContent = `<h2 class="text-xl font-bold text-gray-800 dark:text-gray-200 font-kanit">${escapeHtml(details.title)}</h2>`;
      }

      const iconBgClass = theme.iconBg; // Lighter, glowing background for dark mode
      const iconBorderClass = theme.iconBorder;

      toggleHeader.innerHTML = `
      <div class="flex items-center min-w-0 gap-4">
        <div class="section-icon-container shrink-0 h-12 w-12 rounded-full flex items-center justify-center border-2 ${iconBorderClass} ${iconBgClass} transition-all duration-300 shadow-md ${theme.iconShadow} overflow-hidden" style="height: 3rem; width: 3rem; min-width: 3rem; min-height: 3rem; flex: 0 0 auto;">
          <img src="${escapeHtml(details.icon)}" alt="${escapeHtml(details.title)} Icon" class="section-main-icon h-8 w-8 transition-transform duration-300 ease-in-out" style="height: 2rem; width: 2rem; display: block;">
        </div>
        <div class="min-w-0">
          ${titleContent}
          <p class="text-xs font-normal text-gray-500 dark:text-gray-400 -mt-1">${quizzes.length} ชุด</p>
        </div>
      </div>
      <svg class="chevron-icon h-6 w-6 text-gray-500 dark:text-gray-400 transition-transform duration-300 flex-shrink-0" width="24" height="24" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
    `;
      // Accessibility: Add ARIA attributes for the accordion header
      toggleHeader.setAttribute("aria-expanded", "false");
      toggleHeader.setAttribute("aria-controls", `content-${categoryKey}`);

      const contentDiv = document.createElement("div");
      contentDiv.className =
        "section-content grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-in-out";
      const innerContentWrapper = document.createElement("div"); // This wrapper will be animated
      // The inner wrapper handles the fade/slide, while the parent handles the height expansion.
      innerContentWrapper.className = "inner-content-wrapper overflow-hidden transition-all duration-300 ease-out opacity-0 -translate-y-2";
      // Accessibility: Add ID and ARIA attributes for the content panel
      contentDiv.id = `content-${categoryKey}`;
      contentDiv.setAttribute("role", "region");
      contentDiv.setAttribute("aria-labelledby", `toggle-${categoryKey}`);
      contentDiv.inert = true;

      const hasSubCategories = ['PosnEarthScience', 'PosnAstroJunior', 'PosnAstroSenior', 'ChallengePOSN', 'AstronomyReview', 'PhysicsM4', 'PhysicsM5', 'PhysicsM6', 'EarthSpaceScienceBasic', 'EarthSpaceScienceAdvance'].includes(categoryKey);

      if (hasSubCategories) {
        const groupedData = groupQuizzesForCategory(quizzes, categoryKey);

        // If there's only one sub-group and it's not nested, show quizzes directly to avoid redundant accordions
        if (groupedData.length === 1 && !groupedData[0].isNested) {
          const quizGrid = document.createElement("div");
          quizGrid.className = "quiz-grid-container p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2";
          groupedData[0].quizzes.forEach((quiz, index) => {
            const card = createQuizCard(quiz, index, 'h3');
            quizGrid.appendChild(card);
          });
          innerContentWrapper.appendChild(quizGrid);
        } else {
          const subCategoryContainer = document.createElement('div');
          subCategoryContainer.className = 'p-2 md:p-4 space-y-2';

          groupedData.forEach(group => {
            if (group.isNested) {
              // Create a container accordion for nested groups
              const containerAccordion = createSubCategoryAccordion({ title: group.title, quizzes: [], level: group.level, shortTitle: group.shortTitle }, colorName);
              const contentWrapper = containerAccordion.querySelector('.inner-content-wrapper');
              contentWrapper.innerHTML = ''; // Clear default grid
              contentWrapper.classList.remove('quiz-grid-container');
              contentWrapper.classList.add('space-y-2', 'p-2');

              group.subGroups.forEach(subGroup => {
                const nestedAccordion = createSubCategoryAccordion(subGroup, colorName, categoryKey);
                contentWrapper.appendChild(nestedAccordion);
              });
              subCategoryContainer.appendChild(containerAccordion);
            } else {
              // Create a standard sub-category accordion
              const accordion = createSubCategoryAccordion(group, colorName, categoryKey);
              subCategoryContainer.appendChild(accordion);
            }
          });
          innerContentWrapper.appendChild(subCategoryContainer);
        }
      } else {
        const quizGrid = document.createElement("div");
        quizGrid.className = "quiz-grid-container p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2";
        quizzes.forEach((quiz, index) => {
          const card = createQuizCard(quiz, index, 'h3');
          quizGrid.appendChild(card);
        });
        innerContentWrapper.appendChild(quizGrid);
      }

      contentDiv.appendChild(innerContentWrapper);
      section.append(toggleHeader, contentDiv);
      return section;
    }

    /**
     * Scrolls the page smoothly to a target element, respecting the CSS `scroll-padding-top`.
     * @param {HTMLElement} targetElement The element to scroll to.
     */
    function scrollToElement(targetElement) {
      targetElement.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }

    /**
     * Updates the floating navigation bar based on the currently active section.
     * @param {HTMLElement|null} activeToggle - The toggle element of the currently open section, or null to hide.
     * @param {NodeListOf<Element>} allToggles - A collection of all section toggle elements.
     */
    function updateFloatingNav(activeToggle, allToggles) {
      const floatingNavContainer = document.getElementById('floating-nav-container');
      const floatingNavButtons = document.getElementById('floating-nav-buttons');
      if (!floatingNavContainer || !floatingNavButtons) return;

      // --- 1. Determine theme and clean up old theme classes ---
      const previousColor = floatingNavContainer.dataset.themeColor || 'default';
      let colorName = 'default';

      const activeSection = activeToggle ? activeToggle.closest('section') : null;
      if (activeToggle) {
        const activeCategoryKey = activeSection ? activeSection.id.replace('category-', '') : null;
        const activeCategoryDetails = activeCategoryKey ? categoryDetails[activeCategoryKey] : null;
        if (activeCategoryDetails && activeCategoryDetails.color) {
          const extractedColor = activeCategoryDetails.color.split('-')[1];
          if (extractedColor) colorName = extractedColor;
        }
      }

      if (previousColor !== colorName) {
        const oldTheme = getColorTheme(previousColor);
        floatingNavContainer.classList.remove(...oldTheme.navContainer.split(' '));
      }

      // --- 2. Define and apply new theme classes to the container ---
      const theme = getColorTheme(colorName);
      floatingNavContainer.classList.add(...theme.navContainer.split(' '));
      floatingNavContainer.dataset.themeColor = colorName;

      // --- 3. Handle visibility and button generation ---
      if (!activeToggle) {
        floatingNavContainer.classList.add('opacity-0', 'pointer-events-none', 'translate-y-full');
        floatingNavContainer.inert = true;
        document.body.dataset.floatingNavActive = 'false';
        window.dispatchEvent(new CustomEvent('floating-nav-change'));
        return;
      }

      const btnThemeClasses = theme.navBtn;
      // --- 4. Rebuild buttons with the new theme ---
      floatingNavButtons.innerHTML = ''; // Clear old buttons first
      const fragment = document.createDocumentFragment();
      let animationDelay = 0;
      const delayIncrement = 50; // 50ms between each button

      const createFloatingButton = (options) => {
        const button = document.createElement("button");
        const baseClasses = 'floating-nav-btn-base anim-nav-btn-pop-in transform transition-all duration-200 hover:scale-110';
        const layoutClasses = options.classList || `flex items-center justify-center h-8 w-8 rounded-full flex-shrink-0 ${btnThemeClasses} shadow-md border overflow-hidden`;

        button.className = `${baseClasses} ${layoutClasses}`;
        button.setAttribute("aria-label", options.ariaLabel);
        button.innerHTML = options.innerHTML;
        button.style.animationDelay = `${animationDelay}ms`;
        animationDelay += delayIncrement;
        button.addEventListener("click", options.onClick);
        return button;
      };

      // Close Category Button
      const closeBtn = createFloatingButton({
        ariaLabel: "ปิดหมวดหมู่",
        innerHTML: `<svg class="h-5 w-5" width="20" height="20" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>`,
        onClick: () => { if (activeToggle) activeToggle.click(); },
      });
      fragment.appendChild(closeBtn);

      // Scroll to Top Button
      const scrollToTopBtn = createFloatingButton({
        ariaLabel: "กลับไปด้านบนสุด",
        innerHTML: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>`,
        onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }),
      });
      fragment.appendChild(scrollToTopBtn);

      // Add a separator if there are other buttons to navigate to.
      if (allToggles.length > 1) {
        const separator = document.createElement("div");
        separator.className = `h-6 w-px mx-1.5 bg-gray-300 dark:bg-gray-600`;
        fragment.appendChild(separator);
      }

      allToggles.forEach((toggle) => {
        if (toggle === activeToggle) return; // Skip the active one

        const section = toggle.closest('section');
        if (!section) return;

        const categoryKey = section.id.replace('category-', '');
        const details = categoryDetails[categoryKey];
        if (!details) return;

        const mainTitle = details.title.split('(')[0].trim();
        const button = createFloatingButton({
          ariaLabel: `ไปที่หมวดหมู่ ${mainTitle}`,
          innerHTML: `<img src="${escapeHtml(details.icon)}" alt="${escapeHtml(mainTitle)} icon" class="h-5 w-5" style="height: 1.25rem; width: 1.25rem;">`,
          onClick: (e) => {
            const targetToggle = document.getElementById(toggle.id); // Use closure to get the correct toggle
            if (targetToggle) {
              const targetSection = targetToggle.closest("section");
              targetToggle.click();
              if (targetSection) {
                setTimeout(() => scrollToElement(targetSection), SCROLL_DELAY);
              }
            }
          }
        });

        fragment.appendChild(button);
      });

      // --- NEW: Add Sub-category buttons if applicable, AFTER main category buttons ---
      const activeCategoryKey = activeSection ? activeSection.id.replace('category-', '') : null;
      if (['PosnEarthScience', 'PosnAstroJunior', 'PosnAstroSenior', 'ChallengePOSN', 'AstronomyReview', 'PhysicsM4', 'PhysicsM5', 'PhysicsM6', 'EarthSpaceScienceBasic', 'EarthSpaceScienceAdvance'].includes(activeCategoryKey) && activeSection) {
        const subToggles = activeSection.querySelectorAll('.sub-section-toggle[data-level="1"]');
        if (subToggles.length > 0) {
          const subSeparator = document.createElement("div");
          subSeparator.className = `h-5 w-px mx-1.5 bg-gray-300 dark:bg-gray-600`;
          fragment.appendChild(subSeparator);

          subToggles.forEach(subToggle => {
            const headingEl = subToggle.querySelector('h3, h4');
            const subTitle = headingEl ? headingEl.textContent : '';

            // Extract "บทที่ X" for the button text, otherwise use a short title.
            let buttonText;
            const match = subTitle.match(/บทที่\s*([\d\.]+)/);
            if (match && match[1]) {
              buttonText = `บทที่ ${match[1]}`;
            } else {
              buttonText = subToggle.dataset.shortTitle || subTitle;
            }

            const subButton = createFloatingButton({
              ariaLabel: `ไปที่ ${subTitle}`,
              innerHTML: `<span class="text-xs font-bold whitespace-nowrap">${escapeHtml(buttonText)}</span>`,
              classList: `flex items-center justify-center h-7 px-3 rounded-lg ${btnThemeClasses} shadow-sm border`,
              onClick: () => {
                const isAlreadyOpen = subToggle.getAttribute('aria-expanded') === 'true';
                if (!isAlreadyOpen) {
                  toggleAccordion(subToggle, 'open');
                }
                setTimeout(() => {
                  scrollToElement(subToggle); // Use the consistent scroll function
                  subToggle.classList.add('ring-2', 'ring-offset-2', theme.ringClass, 'dark:ring-offset-gray-900');
                  setTimeout(() => subToggle.classList.remove('ring-2', 'ring-offset-2', theme.ringClass, 'dark:ring-offset-gray-900'), 2000);
                }, isAlreadyOpen ? 0 : 150); // No delay if already open, small delay if just opened.
              }
            });
            fragment.appendChild(subButton);
          });
        }
      }

      floatingNavButtons.appendChild(fragment);

      // Show the nav (the container's transition will handle the fade/slide)
      floatingNavContainer.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-full');
      floatingNavContainer.inert = false;
      document.body.dataset.floatingNavActive = 'true';
      window.dispatchEvent(new CustomEvent('floating-nav-change'));
      // No specific button animation needed here as requested.
    }

    // --- Main Rendering Logic ---

    // Display total quiz count in the new header for the list
    const quizListHeader = document.getElementById("quiz-list-header");
    const quizCountDisplay = document.getElementById("quiz-count-display");

    const TRACK_MAPPING = {
      'high_school': [
        'PhysicsM4', 'PhysicsM5', 'PhysicsM6',
        'EarthSpaceScienceBasic', 'EarthSpaceScienceAdvance'
      ],
      'posn': [
        'PosnEarthScience',
        'PosnAstroJunior',
        'PosnAstroSenior',
        'AstronomyReview',
        'ChallengePOSN'
      ]
    };

    const getStandardQuizzes = () => quizList.filter(q => !q.isRemedialOnly);
    const getCategoryTitleMap = () => {
      const map = {};
      Object.keys(categoryDetails || {}).forEach((k) => {
        map[k] = categoryDetails[k]?.title || categoryDetails[k]?.displayName || k;
      });
      return map;
    };

    let searchQuery = '';
    let statusFilter = 'all';
    let searchDebounceTimer = null;

    function isDiscoveryFiltering() {
      return searchQuery.trim().length > 0 || statusFilter !== 'all';
    }

    function updateStatusChipStyles() {
      document.querySelectorAll('.status-filter-chip').forEach((chip) => {
        const isActive = chip.dataset.statusFilter === statusFilter;
        chip.setAttribute('aria-pressed', String(isActive));
        chip.className = isActive
          ? 'status-filter-chip shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold font-kanit bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 tabular-nums'
          : 'status-filter-chip shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold font-kanit text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 tabular-nums';
      });
    }

    function updateStatusChipCounts(track) {
      const targetCategories = TRACK_MAPPING[track] || [];
      const trackQuizzes = getStandardQuizzes().filter(q => targetCategories.includes(q.category));
      const counts = { all: trackQuizzes.length, in_progress: 0, not_started: 0, completed: 0 };
      trackQuizzes.forEach((quiz) => {
        const st = getQuizDiscoveryStatus(getQuizProgress(quiz.storageKey, quiz.amount || 0));
        counts[st] += 1;
      });
      Object.entries(counts).forEach(([key, val]) => {
        const badge = document.querySelector(`[data-status-count="${key}"]`);
        if (badge) {
          badge.textContent = String(val);
          badge.classList.remove('status-count-loading', 'animate-pulse');
          badge.removeAttribute('aria-label');
        }
      });
    }

    function renderContinueLearningCard() {
      const section = document.getElementById('continue-learning-container');
      if (!section) return;
      const allInProgress = findContinueLearningQuizzes(quizList, getQuizProgress);
      if (allInProgress.length === 0) {
        section.classList.add('hidden');
        return;
      }

      const activeCategories = TRACK_MAPPING[currentTrack] || [];
      const trackInProgress = allInProgress.filter(({ quiz }) => activeCategories.includes(quiz.category));
      const otherInProgress = allInProgress.filter(({ quiz }) => !activeCategories.includes(quiz.category));
      const otherTrack = currentTrack === 'high_school' ? 'posn' : 'high_school';
      const otherLabel = otherTrack === 'posn' ? 'สอวน.' : 'ม.ปลาย';

      const { quiz, progress } = trackInProgress.length > 0 ? trackInProgress[0] : allInProgress[0];
      const catInfo = categoryDetails[quiz.category] || {};
      const total = progress.totalQuestions || quiz.amount || 0;
      const answered = progress.answeredCount || 0;
      const correct = progress.correctCount ?? progress.score ?? null;
      const pct = total > 0 ? Math.min(100, Math.round((answered / total) * 100)) : 0;

      const iconEl = document.getElementById('continue-quiz-icon');
      if (iconEl) iconEl.src = quiz.icon || catInfo.icon || './assets/icons/physicsm4.png';
      const badgeEl = document.getElementById('continue-quiz-category-badge');
      if (badgeEl) badgeEl.textContent = catInfo.displayName || catInfo.title || quiz.category || '';
      const titleEl = document.getElementById('continue-quiz-title');
      if (titleEl) titleEl.textContent = quiz.title || 'แบบฝึกหัด';
      const barEl = document.getElementById('continue-quiz-bar');
      if (barEl) barEl.style.width = `${pct}%`;
      const metaEl = document.getElementById('continue-quiz-meta');
      if (metaEl) {
        metaEl.textContent = correct !== null && Number.isFinite(Number(correct))
          ? `ทำแล้ว ${answered}/${total} ข้อ (ถูก ${correct})`
          : `ทำแล้ว ${answered}/${total} ข้อ`;
      }
      const ctaEl = document.getElementById('continue-quiz-cta');
      if (ctaEl) ctaEl.href = buildResumeQuizUrl(quiz.url);
      const ctaTextEl = document.getElementById('continue-quiz-cta-text');
      if (ctaTextEl) ctaTextEl.textContent = `ทำต่อข้อที่ ${Math.min(answered + 1, Math.max(total, answered + 1))}`;

      const viewAllBtn = document.getElementById('view-all-inprogress-btn');
      if (viewAllBtn) {
        const activateFilter = (targetTrack) => {
          if (targetTrack && targetTrack !== currentTrack) {
            currentTrack = targetTrack;
            try { localStorage.setItem('selectedTrack', targetTrack); } catch { /* ignore */ }
            updateTrackButtonStyles();
          }
          statusFilter = 'in_progress';
          updateStatusChipStyles();
          renderContinueLearningCard();
          updateHeaderStats(currentTrack);
          renderCategories();
          document.getElementById('quiz-discovery-bar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };

        if (trackInProgress.length > 1) {
          viewAllBtn.textContent = `ดูที่ค้างในสายนี้ (${trackInProgress.length} ชุด)`;
          viewAllBtn.classList.remove('hidden');
          viewAllBtn.onclick = () => activateFilter(currentTrack);
        } else if (trackInProgress.length === 1 && otherInProgress.length > 0) {
          viewAllBtn.textContent = `ค้างสาย ${otherLabel} อีก ${otherInProgress.length} ชุด`;
          viewAllBtn.classList.remove('hidden');
          viewAllBtn.onclick = () => activateFilter(otherTrack);
        } else if (trackInProgress.length === 0 && otherInProgress.length > 1) {
          viewAllBtn.textContent = `ดูที่ค้างสาย ${otherLabel} (${otherInProgress.length} ชุด)`;
          viewAllBtn.classList.remove('hidden');
          viewAllBtn.onclick = () => activateFilter(otherTrack);
        } else {
          viewAllBtn.classList.add('hidden');
          viewAllBtn.onclick = null;
        }
      }

      section.classList.remove('hidden');
    }

    // Update status chip counts and announce search result count for screen readers
    function updateHeaderStats(track, visibleQuizzesOverride = null) {
      updateStatusChipCounts(track);
      if (!quizCountDisplay) return;

      const targetCategories = TRACK_MAPPING[track];
      const filteredQuizzes = visibleQuizzesOverride ?? filterQuizzesForDiscovery(quizList, {
        query: searchQuery,
        status: statusFilter,
        trackCategories: targetCategories,
        progressFn: getQuizProgress,
        categoryTitles: getCategoryTitleMap(),
      });

      const totalQuizCount = filteredQuizzes.length;
      const filtering = isDiscoveryFiltering();
      quizCountDisplay.textContent = filtering
        ? `ผลการค้นหา ${totalQuizCount} ชุด`
        : `แบบฝึกหัดทั้งหมด ${totalQuizCount} ชุด`;
    }
    // --- TRACK SWITCHER & CATEGORY RENDERING ---

    const container = document.getElementById("quiz-categories-container");
    let currentlyOpenSectionToggle = null;
    let currentTrack = 'high_school';
    try {
      const savedTrack = localStorage.getItem('selectedTrack');
      if (savedTrack && TRACK_MAPPING[savedTrack]) {
        currentTrack = savedTrack;
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }

    function updateTrackButtonStyles() {
      const btnHighSchool = document.getElementById('track-btn-high-school');
      const btnPosn = document.getElementById('track-btn-posn');

      if (!btnHighSchool || !btnPosn) return;

      // Base classes for layout and transition
      const baseClasses = "relative flex-1 flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-900";

      // Reset base classes
      btnHighSchool.className = baseClasses;
      btnPosn.className = baseClasses;

      // Active & Inactive Styles
      // HS: Blue Gradient
      const activeHS = "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/30 z-10 ring-2 ring-white/20";
      // POSN: Purple Gradient
      const activePOSN = "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/30 z-10 ring-2 ring-white/20";

      const inactive = "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:text-gray-900 dark:hover:text-gray-200";

      if (currentTrack === 'high_school') {
        btnHighSchool.classList.add(...activeHS.split(" "));
        btnPosn.classList.add(...inactive.split(" "));
        btnHighSchool.setAttribute('aria-pressed', 'true');
        btnPosn.setAttribute('aria-pressed', 'false');
      } else {
        btnPosn.classList.add(...activePOSN.split(" "));
        btnHighSchool.classList.add(...inactive.split(" "));
        btnPosn.setAttribute('aria-pressed', 'true');
        btnHighSchool.setAttribute('aria-pressed', 'false');
      }
    }

    function renderTrackSwitcher() {
      const switcherContainer = document.getElementById('track-switcher-container');
      if (!switcherContainer) return;

      // Improved container with glass effect and padding
      switcherContainer.innerHTML = `
        <div class="relative flex p-1.5 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm max-w-lg mx-auto" role="group" aria-label="เลือกสายการเรียน">
           <!-- High School Button -->
           <button 
              type="button"
              id="track-btn-high-school"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z" />
              </svg>
              <span>ฟิสิกส์ & วิทย์โลก ม.ปลาย</span>
           </button>
           
           <!-- POSN Button -->
           <button 
              type="button"
              id="track-btn-posn"
           >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clip-rule="evenodd" />
              </svg>
              <span>สอวน. วิทย์โลก & ดาราศาสตร์</span>
           </button>
        </div>
      `;
      switcherContainer.querySelector('#track-btn-high-school')?.addEventListener('click', () => window.switchTrack('high_school'));
      switcherContainer.querySelector('#track-btn-posn')?.addEventListener('click', () => window.switchTrack('posn'));
      updateTrackButtonStyles();
    }

    // Expose to window
    window.switchTrack = (track) => {
      if (!TRACK_MAPPING[track] || currentTrack === track) return;
      currentTrack = track;
      try {
        localStorage.setItem('selectedTrack', track);
      } catch {
        // Ignore storage write failures.
      }
      updateTrackButtonStyles();
      renderContinueLearningCard();
      updateHeaderStats(track); // Update stats when track changes
      renderCategories();
    };

    function renderCategories() {
      const container = document.getElementById("quiz-categories-container");
      if (!container) return;
      currentlyOpenSectionToggle = null;

      const filtering = isDiscoveryFiltering();
      const targetCategories = TRACK_MAPPING[currentTrack];
      const categoryTitles = getCategoryTitleMap();

      const matchingQuizzes = filterQuizzesForDiscovery(quizList, {
        query: searchQuery,
        status: statusFilter,
        trackCategories: targetCategories,
        progressFn: getQuizProgress,
        categoryTitles,
      });

      updateHeaderStats(currentTrack, matchingQuizzes);

      // Group matching quizzes by category
      const groupedQuizzes = matchingQuizzes.reduce((acc, quiz) => {
        const category = quiz.category || "Uncategorized";
        if (!acc[category]) acc[category] = [];
        acc[category].push(quiz);
        return acc;
      }, {});

      Object.keys(groupedQuizzes).forEach(cat => {
        groupedQuizzes[cat].sort((a, b) => a.title.localeCompare(b.title, 'th', { numeric: true, sensitivity: 'base' }));
      });

      const availableCategories = Object.keys(groupedQuizzes);
      const sortedCategories = availableCategories.sort((a, b) => {
        if (a === 'AstronomyReview' && b !== 'AstronomyReview') return -1;
        if (a !== 'AstronomyReview' && b === 'AstronomyReview') return 1;
        const orderA = (categoryDetails[a] && categoryDetails[a].order) || 99;
        const orderB = (categoryDetails[b] && categoryDetails[b].order) || 99;
        return orderA - orderB;
      });

      // Render
      const fragment = document.createDocumentFragment();

      if (sortedCategories.length === 0) {
        const tpl = document.getElementById('quiz-empty-search-template');
        if (tpl && 'content' in tpl) {
          const clone = tpl.content.cloneNode(true);
          const resetBtn = clone.querySelector('#reset-discovery-filters-btn');
          if (resetBtn) {
            resetBtn.addEventListener('click', () => {
              searchQuery = '';
              statusFilter = 'all';
              const searchInputEl = document.getElementById('quiz-search-input');
              const clearBtnEl = document.getElementById('quiz-search-clear-btn');
              const kbdHintEl = document.getElementById('quiz-search-kbd');
              if (searchInputEl) searchInputEl.value = '';
              if (clearBtnEl) clearBtnEl.classList.add('hidden');
              if (kbdHintEl) kbdHintEl.classList.add('md:inline-flex');
              updateStatusChipStyles();
              renderCategories();
            });
          }

          const otherTrack = currentTrack === 'high_school' ? 'posn' : 'high_school';
          const otherMatches = filterQuizzesForDiscovery(quizList, {
            query: searchQuery,
            status: statusFilter,
            trackCategories: TRACK_MAPPING[otherTrack],
            progressFn: getQuizProgress,
            categoryTitles,
          });
          const switchBtn = clone.querySelector('#switch-track-match-btn');
          if (switchBtn && otherMatches.length > 0) {
            const otherLabel = otherTrack === 'posn' ? 'สอวน.' : 'ม.ปลาย';
            switchBtn.textContent = `พบ ${otherMatches.length} ชุดในสาย ${otherLabel} — สลับไปดูทันที`;
            switchBtn.classList.remove('hidden');
            switchBtn.classList.add('inline-flex');
            switchBtn.addEventListener('click', () => {
              window.switchTrack(otherTrack);
            });
          }

          container.innerHTML = '';
          container.appendChild(clone);
        } else {
          container.innerHTML = `
            <div class="text-center py-16 text-gray-400 dark:text-gray-500">
                <p>ไม่พบรายการแบบฝึกหัดในหมวดนี้</p>
                <p class="text-sm mt-2">โปรดลองเลือกหมวดอื่น</p>
            </div>
          `;
        }
        updateFloatingNav(null, []);
        return;
      } else {
        sortedCategories.forEach((categoryKey) => {
          const quizzes = groupedQuizzes[categoryKey];
          const section = createCategorySection(categoryKey, quizzes);
          if (section) fragment.appendChild(section);
        });
        container.innerHTML = "";
        container.appendChild(fragment);
      }

      // Bind section toggle listeners synchronously now that DOM is attached.
      const sectionToggles = getSectionToggles();
      sectionToggles.forEach((toggle) => {
        toggle.addEventListener("click", () => {
          const isThisTheCurrentlyOpen = currentlyOpenSectionToggle === toggle;
          if (isThisTheCurrentlyOpen) {
            toggleAccordion(toggle, "close");
            currentlyOpenSectionToggle = null;
          } else {
            if (currentlyOpenSectionToggle && !isDiscoveryFiltering()) toggleAccordion(currentlyOpenSectionToggle, "close");
            toggleAccordion(toggle, "open");
            currentlyOpenSectionToggle = toggle;
          }
          if (!isDiscoveryFiltering()) {
            updateFloatingNav(currentlyOpenSectionToggle, sectionToggles);
          }
        });
      });

      if (filtering) {
        // Smart accordion auto-expand for matching sections & sub-sections
        sectionToggles.forEach((toggle) => toggleAccordion(toggle, "open"));
        container.querySelectorAll('.sub-section-toggle').forEach((subToggle) => toggleAccordion(subToggle, "open"));
        updateFloatingNav(null, sectionToggles);
      } else {
        updateFloatingNav(null, sectionToggles);
      }
    }

    function bindDiscoveryControls() {
      const searchInputEl = document.getElementById('quiz-search-input');
      const clearBtnEl = document.getElementById('quiz-search-clear-btn');
      const kbdHintEl = document.getElementById('quiz-search-kbd');

      const syncClearBtn = () => {
        const hasText = Boolean(searchInputEl && searchInputEl.value.length > 0);
        if (clearBtnEl) clearBtnEl.classList.toggle('hidden', !hasText);
        if (kbdHintEl) kbdHintEl.classList.toggle('md:inline-flex', !hasText);
      };

      if (searchInputEl && !searchInputEl.dataset.boundDiscovery) {
        searchInputEl.dataset.boundDiscovery = 'true';
        searchInputEl.addEventListener('input', () => {
          syncClearBtn();
          clearTimeout(searchDebounceTimer);
          searchDebounceTimer = setTimeout(() => {
            searchQuery = searchInputEl.value || '';
            renderCategories();
          }, 120);
        });
        searchInputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && searchInputEl.value) {
            e.preventDefault();
            e.stopPropagation();
            clearTimeout(searchDebounceTimer);
            searchInputEl.value = '';
            searchQuery = '';
            syncClearBtn();
            renderCategories();
          }
        });
      }

      if (clearBtnEl && !clearBtnEl.dataset.boundDiscovery) {
        clearBtnEl.dataset.boundDiscovery = 'true';
        clearBtnEl.addEventListener('click', () => {
          clearTimeout(searchDebounceTimer);
          if (searchInputEl) {
            searchInputEl.value = '';
            searchInputEl.focus();
          }
          searchQuery = '';
          syncClearBtn();
          renderCategories();
        });
      }

      document.querySelectorAll('.status-filter-chip').forEach((chip) => {
        if (chip.dataset.boundDiscovery) return;
        chip.dataset.boundDiscovery = 'true';
        chip.addEventListener('click', () => {
          statusFilter = chip.dataset.statusFilter || 'all';
          updateStatusChipStyles();
          renderCategories();
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        const target = e.target;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
        if (document.querySelector('.modal:not(.hidden)')) return;
        const input = document.getElementById('quiz-search-input');
        if (input) {
          e.preventDefault();
          input.focus();
        }
      });
    }

    // --- INITIALIZE UI ---
    renderTrackSwitcher();
    bindDiscoveryControls();
    updateStatusChipStyles();
    renderContinueLearningCard();
    updateHeaderStats(currentTrack); // Initial stats render
    renderCategories();

    // Create and append the floating navigation container (with subtle right-edge fade mask cue)
    const floatingNavContainer = document.createElement('div');
    floatingNavContainer.id = 'floating-nav-container';
    floatingNavContainer.className = 'fixed bottom-4 left-1/2 p-2 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm shadow-xl rounded-xl transform -translate-x-1/2 opacity-0 pointer-events-none translate-y-full transition-all duration-300 z-30 border border-gray-200 dark:border-gray-700 max-w-[95vw] overflow-x-auto overflow-y-hidden no-scrollbar';
    floatingNavContainer.style.maskImage = 'linear-gradient(to right, black 92%, transparent 100%)';
    floatingNavContainer.style.webkitMaskImage = 'linear-gradient(to right, black 92%, transparent 100%)';
    floatingNavContainer.inert = true;
    floatingNavContainer.innerHTML = `<div id="floating-nav-buttons" class="flex flex-row flex-nowrap items-center gap-2 pr-3"></div>`;
    document.body.appendChild(floatingNavContainer);

    /**
     * Switches track if needed, expands a category section matching a `#category-...` hash, and scrolls to it.
     * @param {string} targetId
     */
    function openCategoryByHash(targetId) {
      if (!targetId || !targetId.startsWith('#category-')) return;

      let targetSection = null;
      try {
        targetSection = document.querySelector(targetId);
      } catch {
        return;
      }

      // If category belongs to the inactive track, switch tracks first before opening
      if (!targetSection) {
        const categoryKey = targetId.replace(/^#category-/, '');
        const targetTrack = Object.keys(TRACK_MAPPING).find(t => TRACK_MAPPING[t].includes(categoryKey));
        if (targetTrack && targetTrack !== currentTrack && typeof window.switchTrack === 'function') {
          window.switchTrack(targetTrack);
          let newSection = null;
          try {
            newSection = document.querySelector(targetId);
          } catch {
            return;
          }
          const newToggle = newSection?.querySelector('.section-toggle');
          if (newToggle) newToggle.click();
          if (newSection) setTimeout(() => scrollToElement(newSection), SCROLL_DELAY);
        }
        return;
      }

      const targetToggle = targetSection.querySelector('.section-toggle');
      if (targetToggle) {
        const isAlreadyOpen = targetToggle.getAttribute('aria-expanded') === 'true';
        if (!isAlreadyOpen) {
          targetToggle.click();
        } else {
          updateFloatingNav(targetToggle, getSectionToggles());
        }
        setTimeout(() => scrollToElement(targetSection), SCROLL_DELAY);
      }
    }

    /**
     * Handles clicks on navigation links (e.g., in the header) that point to category sections.
     * This allows opening a specific accordion section from anywhere on the page.
     * @param {MouseEvent} event
     */
    function handleCategoryNavigation(event) {
      const navLink = event.target.closest('a[href^="#category-"]');
      if (!navLink) return;

      event.preventDefault();
      openCategoryByHash(navLink.hash);
    }
    document.addEventListener('click', handleCategoryNavigation);
    window.addEventListener('hashchange', () => openCategoryByHash(window.location.hash));
    if (window.location.hash && window.location.hash.startsWith('#category-')) {
      openCategoryByHash(window.location.hash);
    }

    /**
     * Handles the logic when a reset progress button is clicked.
     * @param {Event} event The click event.
     * @param {HTMLElement} card The parent quiz card element.
     * @param {HTMLElement} resetButton The reset button that was clicked.
     */
    function handleResetButtonClick(event, card, resetButton) {
      event.preventDefault();
      event.stopPropagation();
      const key = resetButton.dataset.storageKey;
      const totalQuestions = parseInt(card.dataset.totalQuestions, 10);
      const quiz = quizList.find(q => q.storageKey === key);

      const onConfirm = () => {
        authManager.deleteQuizHistoryItem(key);
        window.dispatchEvent(new CustomEvent("quiz-progress-changed"));
        const progressWrapper = card.querySelector(".progress-footer-wrapper");
        if (!progressWrapper) return;
        const newProgress = getQuizProgress(key, totalQuestions);
        const newProgressHTML = createProgressHTML(newProgress, quiz);
        progressWrapper.style.transition = "opacity 0.2s ease-out";
        progressWrapper.style.opacity = "0";
        setTimeout(() => {
          progressWrapper.innerHTML = newProgressHTML;
          progressWrapper.style.transition = "opacity 0.3s ease-in";
          progressWrapper.style.opacity = "1";
        }, 200);
      };
      showConfirmModal(
        "ยืนยันการล้างข้อมูล",
        'คุณแน่ใจหรือไม่ว่าต้องการล้างความคืบหน้าของแบบทดสอบนี้?<br><strong class="text-red-600 dark:text-red-500">การกระทำนี้ไม่สามารถย้อนกลับได้</strong>',
        onConfirm,
        resetButton
      );
    }

    // --- Random Quiz Button Functionality ---
    const randomQuizBtn = document.getElementById("random-quiz-btn");
    if (randomQuizBtn) {
      randomQuizBtn.addEventListener("click", () => {
        const standardQuizzes = getStandardQuizzes();
        const targetCategories = TRACK_MAPPING[currentTrack] || [];
        const trackPool = standardQuizzes.filter(q => targetCategories.includes(q.category));
        const pool = trackPool.length > 0 ? trackPool : standardQuizzes;
        if (pool.length > 0) {
          const randomIndex = Math.floor(Math.random() * pool.length);
          window.location.href = pool[randomIndex].url;
        }
      });
    }

    /**
     * Shows a generic confirmation modal.
     * @param {string} title The title for the confirmation dialog.
     * @param {string} description The descriptive text for the dialog, can contain HTML.
     * @param {Function} onConfirm The callback function to execute if the user confirms.
     * @param {HTMLElement} triggerElement The element that triggered the modal.
     */
    function showConfirmModal(title, description, onConfirm, triggerElement) {
      if (confirmModalTitle) confirmModalTitle.textContent = title;
      if (confirmModalDesc) confirmModalDesc.innerHTML = description;
      bindConfirmModalAction(onConfirm, () => confirmModal.close());
      confirmModal.open(triggerElement);
    }

    // --- Event Delegation Listener ---
    if (container) {
      container.addEventListener("click", (event) => {
        const card = event.target.closest(".quiz-card");
        if (!card) return; // Exit if the click was not inside a card

        const resetButton = event.target.closest(".reset-progress-btn");

        // Handle reset button click
        if (resetButton) {
          handleResetButtonClick(event, card, resetButton);
          return; // Stop further processing
        }

        // Handle card click (for completed quizzes)
        const storageKey = card.dataset.storageKey;
        const totalQuestions = parseInt(card.dataset.totalQuestions, 10);
        const currentProgress = getQuizProgress(storageKey, totalQuestions);

        if (currentProgress.isFinished) {
          event.preventDefault();
          const cardTitleEl = card.querySelector("h3, h4");
          openCompletedQuizModal({
            title: cardTitleEl ? cardTitleEl.textContent.trim() : "แบบทดสอบ",
            url: card.dataset.quizUrl || card.href,
            storageKey,
            triggerElement: card.querySelector("a.quiz-card-link") || card,
            modal: completedModal,
            onStartOver: (k) => authManager.deleteQuizHistoryItem(k),
          });
        }
      });
    }

    window.addEventListener("quiz-progress-changed", () => {
      renderContinueLearningCard();
      updateStatusChipCounts(currentTrack);
      if (statusFilter !== 'all') {
        renderCategories();
      }
    });

    window.addEventListener("auth-synced", () => {
      renderContinueLearningCard();
      updateStatusChipCounts(currentTrack);
      if (!container) return;
      container.querySelectorAll(".quiz-card").forEach((card) => {
        const key = card.dataset.storageKey;
        const totalQuestions = parseInt(card.dataset.totalQuestions, 10);
        const progressWrapper = card.querySelector(".progress-footer-wrapper");
        const quiz = quizList.find((q) => q.storageKey === key);
        if (!key || !progressWrapper || !quiz) return;
        progressWrapper.innerHTML = createProgressHTML(getQuizProgress(key, totalQuestions), quiz);
      });
      if (statusFilter !== 'all') {
        renderCategories();
      }
    });

  } catch (error) {
    console.error("Failed to initialize main page:", error);
    const container = document.getElementById('quiz-categories-container');
    if (container) {
      container.innerHTML = `
                <div class="text-center py-16 px-6 bg-white dark:bg-gray-800/50 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60">
                    <h3 class="text-xl font-semibold text-red-500 dark:text-red-400 font-kanit">เกิดข้อผิดพลาด</h3>
                    <p class="mt-2 text-base text-gray-500 dark:text-gray-400">ไม่สามารถโหลดรายการแบบทดสอบได้ในขณะนี้<br>กรุณาลองรีเฟรชหน้าอีกครั้ง</p>
                </div>
            `;
    }
  }
}
