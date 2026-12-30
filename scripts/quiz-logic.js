import { ModalHandler } from './modal-handler.js';
import { shuffleArray, findNextUnansweredIndex, isSchoolEmail } from './utils.js';
import { Gamification, SHOP_ITEMS, PROFICIENCY_GROUPS, calculateQuizXPBreakdown, getFeverMultiplier } from './gamification.js';
import { showToast } from './toast.js';
import { db } from './firebase-config.js';
import { doc, updateDoc, onSnapshot, serverTimestamp, runTransaction } from "firebase/firestore";
import { authManager } from './auth-manager.js';
import { enhanceZoomableImages, enhanceScrollableMath, closeImageLightbox } from './image-lightbox.js';
import { createSimEmbedCard, teardownSimEmbeds } from './sim-embed.js';
import { initSimGamificationSync } from './sim-gamification-sync.js';
import { evaluateRemedialStatus, getRemedialEffectiveDeadline } from './data-manager.js';
import { setStarfieldStaticMode } from './cosmic-starfield.js';

/**
 * Resolves a desktop keyboard shortcut action on the quiz page.
 * Pure helper for testability and predictable guard ordering.
 * @param {string} key
 * @param {object} ctx
 * @returns {null|{type: string, index?: number}}
 */
export function resolveQuizShortcutAction(key, ctx = {}) {
  const {
    isStartScreen = false,
    isQuizScreen = false,
    ctrlOrMetaOrAlt = false,
    isEditableTarget = false,
    isInsideCalculator = false,
    isButtonFocused = false,
    isModalOpen = false,
    isCalculatorOpen = false,
    isSplitOverlayOpen = false,
    isMcqUnanswered = false,
    optionCount = 0,
    canNextOrSubmit = false,
    canToggleHint = false,
    hasCalculatorButton = false,
  } = ctx;

  if (ctrlOrMetaOrAlt || isModalOpen || isSplitOverlayOpen) return null;

  if (isStartScreen) {
    if (key === 'Enter' && !isEditableTarget) {
      return { type: 'start_quiz' };
    }
    return null;
  }

  if (!isQuizScreen) return null;

  const lower = String(key || '').toLowerCase();
  if (lower === 'c' && !isEditableTarget && !isInsideCalculator && hasCalculatorButton) {
    return { type: 'toggle_calculator' };
  }

  if (isCalculatorOpen) {
    if (key === 'Enter' && isEditableTarget && !isInsideCalculator && canNextOrSubmit) {
      return { type: 'next_or_submit' };
    }
    return null;
  }

  if (/^[1-4]$/.test(key) && !isEditableTarget && isMcqUnanswered) {
    const index = Number(key) - 1;
    if (index >= 0 && index < optionCount) {
      return { type: 'select_option', index };
    }
    return null;
  }

  if (lower === 'h' && !isEditableTarget && canToggleHint) {
    return { type: 'toggle_hint' };
  }

  if (key === 'Enter' && canNextOrSubmit) {
    return { type: 'next_or_submit' };
  }

  if (key === ' ' && !isEditableTarget && !isButtonFocused && canNextOrSubmit) {
    return { type: 'next_or_submit' };
  }

  return null;
}

export const REMEDIAL_MAX_TAB_SWITCHES = 3;
export const REMEDIAL_HINT_COST = 10;
export const REMEDIAL_TAB_CLOSE_GRACE_SECONDS = 10;
export const REMEDIAL_MAX_AWAY_SECONDS = 45;
export const REMEDIAL_BLUR_CONFIRM_MS = 2000;
export const REMEDIAL_VIOLATION_COOLDOWN_MS = 2500;
export const REMEDIAL_SPLIT_DEBOUNCE_MS = 350;

/**
 * Determines whether a desktop window blur event (while document is still visible)
 * should count as a remedial exam violation.
 * @param {object} [params={}]
 * @returns {boolean}
 */
export function shouldCountWindowBlurViolation({
  isTouchDevice = false,
  isDocumentHidden = false,
  hasFocus = false,
  isAway = false,
  isSplitBlocked = false,
  now = Date.now(),
  lastNonHiddenViolationAt = 0,
} = {}) {
  if (hasFocus || isDocumentHidden || isAway || isSplitBlocked) return false;
  if (isTouchDevice) return false;
  if (lastNonHiddenViolationAt > 0 && (now - lastNonHiddenViolationAt) < REMEDIAL_VIOLATION_COOLDOWN_MS) {
    return false;
  }
  return true;
}

/**
 * Computes away seconds between unload and returning to the quiz page,
 * excluding slow page-load/auth initialization time when navigationStartTimestamp is known.
 * @param {number} unloadTimestamp
 * @param {number} [now=Date.now()]
 * @param {number|null} [navigationStartTimestamp=null]
 * @returns {number}
 */
export function computeUnloadAwaySeconds(unloadTimestamp, now = Date.now(), navigationStartTimestamp = null) {
  const unloadTs = Number(unloadTimestamp) || 0;
  if (unloadTs <= 0) return 0;
  const navStart = Number(navigationStartTimestamp);
  const referenceTime = (Number.isFinite(navStart) && navStart >= unloadTs)
    ? Math.min(now, navStart)
    : now;
  return Math.max(0, Math.round((referenceTime - unloadTs) / 1000));
}

export function isLikelyTouchDevice(env = null) {
  const win = env?.window ?? (typeof window !== 'undefined' ? window : null);
  const nav = env?.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (!win && !nav) return false;
  try {
    if (win && typeof win.matchMedia === 'function') {
      if (win.matchMedia('(pointer: coarse)').matches || win.matchMedia('(hover: none)').matches) {
        return true;
      }
    }
    const ua = String(nav?.userAgent || '');
    if (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua)) {
      return true;
    }
    // iPadOS Safari defaults to MacIntel platform with multi-touch (> 1 touch points)
    const platform = String(nav?.platform || '');
    const maxTouchPoints = Number(nav?.maxTouchPoints) || 0;
    if (platform === 'MacIntel' && maxTouchPoints > 1) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Computes remaining countdown seconds from a wall-clock deadline timestamp.
 * Respects an active freeze window (`freezeEndsAt > now`) without draining countdown time.
 * @param {number|null} deadlineTimestamp
 * @param {number} [now=Date.now()]
 * @param {number|null} [freezeEndsAt=null]
 * @returns {number}
 */
export function computeRemainingSeconds(deadlineTimestamp, now = Date.now(), freezeEndsAt = null) {
  if (!deadlineTimestamp || !Number.isFinite(deadlineTimestamp)) return 0;
  const effectiveNow = (freezeEndsAt && Number.isFinite(freezeEndsAt) && freezeEndsAt > now)
    ? freezeEndsAt
    : now;
  return Math.max(0, Math.ceil((deadlineTimestamp - effectiveNow) / 1000));
}

/**
 * Detects whether the current viewport indicates a split-screen / side-by-side window
 * (e.g., iPad Split View, Stage Manager, Android Split-Screen, or narrow Desktop side-by-side)
 * while avoiding false positives from mobile virtual keyboards.
 * @param {{ innerWidth?: number, innerHeight?: number, outerHeight?: number, screenWidth?: number, screenHeight?: number, orientationType?: string }} [metrics={}]
 * @returns {{ isSplit: boolean, reason: string|null, ratio: number }}
 */
export function detectSplitScreenViewport(metrics = {}) {
  if (Boolean(metrics.isFullscreen)) {
    return { isSplit: false, reason: null, ratio: 1 };
  }

  const visualViewportScale = Number(metrics.visualViewportScale) || 1;
  if (visualViewportScale > 1.05) {
    return { isSplit: false, reason: null, ratio: 1 };
  }

  const innerWidth = Number(metrics.innerWidth) || 0;
  const innerHeight = Number(metrics.innerHeight) || 0;
  const outerWidth = Number(metrics.outerWidth) || 0;
  const outerHeight = Number(metrics.outerHeight) || 0;
  const screenWidth = Number(metrics.screenWidth) || 0;
  const screenHeight = Number(metrics.screenHeight) || 0;
  const availWidth = Number(metrics.availWidth) || 0;
  const availHeight = Number(metrics.availHeight) || 0;
  const devicePixelRatio = Number(metrics.devicePixelRatio) || 1;
  const baseDevicePixelRatio = Number(metrics.baseDevicePixelRatio) || 0;
  const isEditingInput = Boolean(metrics.isEditingInput);

  if (screenWidth < 320 || screenHeight < 320 || innerWidth <= 0 || innerHeight <= 0) {
    return { isSplit: false, reason: null, ratio: 1 };
  }

  // Use available screen dimensions when OS taskbar/dock trims a small portion (>= 80% of raw screen)
  const effectiveScreenWidth = (availWidth > 0 && availWidth < screenWidth && (availWidth / screenWidth) >= 0.80)
    ? availWidth
    : screenWidth;
  const effectiveScreenHeight = (availHeight > 0 && availHeight < screenHeight && (availHeight / screenHeight) >= 0.80)
    ? availHeight
    : screenHeight;

  const maxDim = Math.max(effectiveScreenWidth, effectiveScreenHeight);
  const minDim = Math.min(effectiveScreenWidth, effectiveScreenHeight);

  // Geometry-first orientation check avoids false positives on natural-landscape tablets
  // (e.g., Samsung Galaxy Tab with One UI Taskbar) when screen.orientation.type desyncs.
  const orient = String(metrics.orientationType || '').toLowerCase();
  let isLandscape;
  if (innerHeight > minDim * 1.02) {
    isLandscape = false;
  } else if (innerWidth > minDim * 1.02) {
    isLandscape = true;
  } else if (orient.startsWith('landscape')) {
    isLandscape = true;
  } else if (orient.startsWith('portrait')) {
    isLandscape = false;
  } else {
    isLandscape = innerWidth > innerHeight;
  }

  const expectedFullWidth = isLandscape ? maxDim : minDim;
  const expectedFullHeight = isLandscape ? minDim : maxDim;

  // Dynamic browser zoom detection: when DPR increases after load, un-zoom innerWidth
  // so zoomed full-screen passes while zoomed 50/50 split-screen is still caught.
  const zoomFactor = (baseDevicePixelRatio > 0 && devicePixelRatio > baseDevicePixelRatio * 1.08)
    ? (devicePixelRatio / baseDevicePixelRatio)
    : 1;
  const unzoomedInnerWidth = innerWidth * zoomFactor;
  const unzoomedWidthRatio = unzoomedInnerWidth / expectedFullWidth;
  const widthRatio = innerWidth / expectedFullWidth;
  const heightRatio = innerHeight / expectedFullHeight;

  const isOuterWindowFull = outerWidth > 0
    && (outerWidth / expectedFullWidth) >= 0.90
    && devicePixelRatio > 1.05
    && (outerWidth / innerWidth) >= 1.1;

  const isProportionalPageZoom = heightRatio < 0.72
    && devicePixelRatio >= 1.15
    && Math.abs(widthRatio - heightRatio) <= 0.16
    && (widthRatio / Math.max(heightRatio, 0.01)) >= 0.80
    && (widthRatio / Math.max(heightRatio, 0.01)) <= 1.35;

  // Phone / zoomed small-tablet (shortest side < 600px)
  if (minDim < 600) {
    if (isLandscape) {
      if (unzoomedWidthRatio < 0.72 && !isOuterWindowFull && !isProportionalPageZoom) {
        return { isSplit: true, reason: 'mobile_landscape_split', ratio: Number(unzoomedWidthRatio.toFixed(3)) };
      }
      return { isSplit: false, reason: null, ratio: Number(unzoomedWidthRatio.toFixed(3)) };
    }
    if (!isEditingInput && outerHeight > 0 && outerHeight <= expectedFullHeight) {
      const outerHeightRatio = outerHeight / expectedFullHeight;
      if (outerHeightRatio < 0.58) {
        return { isSplit: true, reason: 'mobile_vertical_split', ratio: Number(outerHeightRatio.toFixed(3)) };
      }
    }
    return { isSplit: false, reason: null, ratio: Number(unzoomedWidthRatio.toFixed(3)) };
  }

  // Tablet / iPad / Desktop: check width ratio (immune to virtual keyboard height changes and all browser zoom)
  if (unzoomedWidthRatio < 0.72 && !isOuterWindowFull && !isProportionalPageZoom) {
    return { isSplit: true, reason: 'width_ratio', ratio: Number(unzoomedWidthRatio.toFixed(3)) };
  }
  return { isSplit: false, reason: null, ratio: Number(unzoomedWidthRatio.toFixed(3)) };
}

const INITIAL_DEVICE_PIXEL_RATIO = (typeof window !== 'undefined' && Number(window.devicePixelRatio) > 0)
  ? Number(window.devicePixelRatio)
  : 1;

function getCurrentViewportMetrics() {
  if (typeof window === 'undefined') return {};
  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  const isEditingInput = Boolean(
    activeEl && typeof activeEl.closest === 'function' &&
    activeEl.closest('input, textarea, math-field, [contenteditable="true"]')
  );
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    outerWidth: window.outerWidth,
    outerHeight: window.outerHeight,
    screenWidth: window.screen?.width || 0,
    screenHeight: window.screen?.height || 0,
    availWidth: window.screen?.availWidth || 0,
    availHeight: window.screen?.availHeight || 0,
    orientationType: window.screen?.orientation?.type || '',
    devicePixelRatio: window.devicePixelRatio || 1,
    baseDevicePixelRatio: INITIAL_DEVICE_PIXEL_RATIO,
    visualViewportScale: Number(window.visualViewport?.scale) || 1,
    isFullscreen: Boolean(typeof document !== 'undefined' && (document.fullscreenElement || document.webkitFullscreenElement)),
    isEditingInput,
  };
}

let remedialProctorCleanup = null;
let remedialStartSplitCleanup = null;
let remedialBlurCheckTimer = null;
let remedialSplitCheckTimer = null;

// state: Stores all dynamic data of the quiz
let state = {};
// elements: Caches all DOM elements for quick access
let elements = {};
// handler: A dedicated handler for the resume modal
let resumeModalHandler;
// handler: For power-up buy modal
let powerupBuyModalHandler;
let resultCategoryChartInstance = null;
let resultChartThemeObserver = null;
const screenHideTimers = new WeakMap();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
// config: Stores all static configuration and constants
const config = {
  soundOnIcon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>`,
  soundOffIcon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clip-rule="evenodd" /><path stroke-linecap="round" stroke-linejoin="round" d="M17 14l-2-2m0 0l-2-2m2 2l-2 2m2-2l2-2" /></svg>`,
  resultMessages: {
    perfect: {
      title: "คะแนนเต็มสุดยอด!",
      message: "ทำได้เต็ม 100% ความเข้าใจแม่นยำเป็นเลิศ!",
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M8 21h8M12 17v4M7 4h10v4a5 5 0 01-10 0V4zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3" /></svg>`,
      colorClass: "text-yellow-400",
    },
    excellent: {
      title: "ยอดเยี่ยมมาก!",
      message: "คะแนนระดับท็อป ความเข้าใจเรื่องนี้แม่นยำมาก!",
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15l-3.5 2 1-4-3-2.6 4-.3L12 6.5l1.5 3.6 4 .3-3 2.6 1 4L12 15z" /><path stroke-linecap="round" stroke-linejoin="round" d="M9 19l-1 3 4-2 4 2-1-3" /></svg>`,
      colorClass: "text-amber-500",
    },
    great: {
      title: "เก่งมาก!",
      message: "พื้นฐานความรู้แน่นและแม่นยำมาก",
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>`,
      colorClass: "text-blue-500",
    },
    good: {
      title: "ทำได้ดี!",
      message: "ทบทวนจุดที่พลาดอีกนิดจะสมบูรณ์แบบเลย",
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.085c-.5 0-.975.335-1.175.808l-2 5m7 5h2.833l3.5-7A2 2 0 0017.263 5h-4.017c-.163 0-.326-.02-.485-.06L7 6" /></svg>`,
      colorClass: "text-green-500",
    },
    effort: {
      title: "พยายามได้ดีมาก!",
      message: "ลองทบทวนเฉลยข้อที่ผิดแล้วกลับมาลองใหม่อีกครั้งนะ!",
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.25 22l-.648-1.437a3.375 3.375 0 00-2.456-2.456L12 18.25l1.438-.648a3.375 3.375 0 002.456-2.456L16.25 14l.648 1.437a3.375 3.375 0 002.456 2.456L20.75 18.25l-1.438.648a3.375 3.375 0 00-2.456 2.456z" /></svg>`,
      colorClass: "text-gray-500",
    },
  },
  icons: {
    next: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>`,
    prev: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" /></svg>`,
    submit: `<svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>`,
  },
  timerDefaults: {
    perQuestion: 90, // 90 วินาทีต่อข้อ
    overallMultiplier: 75, // 75 วินาที * จำนวนข้อ สำหรับเวลาทั้งชุด
  },
};

/**
 * Parses the subCategory property from a question object and returns a standardized format.
 * This centralizes the logic for handling both old (string) and new (object) formats.
 * @param {object|string} subCategory - The subCategory property from a question.
 * @returns {{main: string, specific: string|null}} An object with main and specific category names.
 */
function getCategoryNames(subCategory) {
  if (!subCategory) {
    return { main: 'ไม่มีหมวดหมู่', specific: null };
  }
  if (typeof subCategory === 'object' && subCategory.main) {
    return {
      main: subCategory.main,
      specific: subCategory.specific || null // Return null if not present
    };
  }
  if (typeof subCategory === 'string') {
    // Legacy format or simple string
    return { main: subCategory, specific: null };
  }
  return { main: 'ไม่มีหมวดหมู่', specific: null };
}

/**
 * Splits a long string into an array of strings for multiline display in Chart.js.
 * @param {string} str - The string to wrap.
 * @param {number} maxLen - Maximum length of each line.
 * @returns {string[]} An array of strings.
 */
function wrapLabel(str, maxLen = 30) {
  if (!str) return '';
  if (str.length <= maxLen) return str;

  const words = str.split(' ');
  const lines = [];
  let currentLine = '';

  // For Thai text which might not have spaces, we need a smarter approach
  if (words.length === 1 && str.length > maxLen) {
    // Split by length for Thai/unspaced text
    for (let i = 0; i < str.length; i += maxLen) {
      lines.push(str.substring(i, i + maxLen));
    }
    return lines;
  }

  words.forEach(word => {
    if ((currentLine + word).length <= maxLen) {
      currentLine += (currentLine ? ' ' : '') + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  });
  if (currentLine) lines.push(currentLine);
  return lines;
}

function ensurePowerUpModalExists() {
  if (document.getElementById('powerup-buy-modal')) return;
  const modalHTML = `
    <div id="powerup-buy-modal" class="modal hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75" role="dialog" aria-modal="true" aria-labelledby="powerup-modal-title">
        <div class="modal-container bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm p-6 transform transition-all scale-100 relative">
            <button data-modal-close aria-label="ปิด" class="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div class="flex flex-col items-center text-center">
                <div id="powerup-modal-icon" class="text-6xl mb-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-full"></div>
                <h3 id="powerup-modal-title" class="text-2xl font-bold text-gray-900 dark:text-white font-kanit mb-2"></h3>
                <p id="powerup-modal-desc" class="text-gray-600 dark:text-gray-300 mb-4 text-sm"></p>
                
                <div class="flex items-center gap-4 mb-6 text-sm">
                    <div class="bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded-full text-blue-700 dark:text-blue-300 font-bold">
                        มี: <span id="powerup-user-xp">0 XP</span>
                    </div>
                    <div class="text-gray-400">→</div>
                    <div class="bg-red-100 dark:bg-red-900/30 px-3 py-1 rounded-full text-red-700 dark:text-red-300 font-bold">
                        จ่าย: <span id="powerup-item-cost">0 XP</span>
                    </div>
                </div>

                <div class="w-full flex gap-3">
                    <button data-modal-close class="flex-1 py-2 rounded-xl bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition">ยกเลิก</button>
                    <button id="powerup-confirm-buy-btn" class="flex-1 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition shadow-md">ยืนยัน</button>
                </div>
            </div>
        </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

/**
 * Initializes the entire quiz application.
 * This function is the main entry point for the quiz logic, called by quiz-loader.js.
 * @param {Array} quizData - The array of question objects for the quiz.
 * @param {string} storageKey - The key for storing progress in localStorage.
 * @param {string} quizTitle - The title of the current quiz.
 * @param {number|null} customTime - Custom time in seconds, if provided.
 * @param {string} action - Action from URL (e.g. 'view_results')
 * @param {boolean} isChallenge - Whether this is a challenge/multiplayer session
 * @param {number} lives - Initial lives for Survival mode
 * @param {string} timerMode - Timer mode from custom quiz settings (optional)
 */
export function init(quizData, storageKey, quizTitle, customTime, action, isChallenge = false, lives = 1, timerMode = null, options = {}) {
  // Ensure the power-up modal exists in the DOM
  ensurePowerUpModalExists();
  initSimGamificationSync();

  // --- 1. Element Caching ---
  elements = {
    // Screens
    startScreen: document.getElementById("start-screen"),
    quizScreen: document.getElementById("quiz-screen"),
    resultScreen: document.getElementById("result-screen"),
    reviewScreen: document.getElementById("review-screen"),
    quizNav: document.getElementById("quiz-nav"),
    // Buttons
    startBtn: document.getElementById("start-btn"),
    skipBtn: document.getElementById("skip-btn"),
    nextBtn: document.getElementById("next-btn"),
    prevBtn: document.getElementById("prev-btn"),
    restartBtn: document.getElementById("restart-btn"),
    reviewBtn: document.getElementById("review-btn"),
    backToResultBtn: document.getElementById("back-to-result-btn"),
    // Quiz UI
    questionCounter: document.getElementById("question-counter"),
    scoreCounter: document.getElementById("score-counter"),
    question: document.getElementById("question"),
    options: document.getElementById("options"),
    feedback: document.getElementById("feedback"),
    feedbackContent: document.querySelector("#feedback .feedback-content"),
    progressBar: document.getElementById("progress-bar"),
    // Result & Review UI
    reviewContainer: document.getElementById("review-container"),
    // Modal & Sound
    resumeModal: document.getElementById("resume-modal"),
    resumeConfirmBtn: document.getElementById("resume-confirm-btn"),
    resumeRejectBtn: document.getElementById("resume-reject-btn"),
    soundToggleBtn: document.getElementById("sound-toggle-btn"),
    timerDisplay: document.getElementById("timer-display"),
    timerValue: document.getElementById("timer-value"),
    // Cache the container for the main action buttons (Next/Prev)
    // Cache the container for the main action buttons (Next/Prev)
    actionContainer: document.getElementById("next-btn")?.parentElement,
    quizTitleDisplay: document.getElementById("quiz-title-display"),
    // New hint elements
    hintBtn: document.getElementById("hint-btn"),
    hintSection: document.getElementById("hint-area"), // Matches HTML ID 'hint-area'
    hintText: document.getElementById("hint-text"),    // Matches HTML ID 'hint-text'
    // Power-up container (will be created dynamically)
    powerUpContainer: null,
    // Power-up Modal Elements
    powerupModalIcon: document.getElementById("powerup-modal-icon"),
    powerupModalTitle: document.getElementById("powerup-modal-title"),
    powerupModalDesc: document.getElementById("powerup-modal-desc"),
    powerupUserXp: document.getElementById("powerup-user-xp"),
    powerupItemCost: document.getElementById("powerup-item-cost"),
    powerupConfirmBtn: document.getElementById("powerup-confirm-buy-btn"),
    // New: Back to Lobby Button
    backToLobbyBtn: document.getElementById("back-to-lobby-btn"),
    // New: Multiplayer UI
    multiplayerHearts: document.getElementById("multiplayer-hearts"),
    quizStatusBar: document.getElementById("quiz-status-bar"),
  };
  // --- 2. State Initialization ---
  state = {
    quizData: quizData, // Use data passed from the loader
    storageKey: storageKey, // Use key passed from the loader
    quizTitle: quizTitle || "แบบทดสอบ",
    customTime: customTime, // Store custom time
    currentQuestionIndex: 0,
    score: 0,
    shuffledQuestions: [],
    userAnswers: [],
    isSoundEnabled: true, // This will be initialized properly later
    correctSound: new Audio("../assets/audio/correct.mp3"),
    incorrectSound: new Audio("../assets/audio/incorrect.mp3"),
    levelUpSound: new Audio("../assets/audio/level-up.mp3"), // Added missing sound
    badgeSound: new Audio("../assets/audio/badge-unlock.mp3"), // Added missing sound
    timerMode: timerMode || "none", // Initialize with passed mode or default
    timeLeft: 0,
    timerId: null,
    freezeTimeoutId: null,
    isTimeFrozen: false,
    initialTime: 0,
    activeScreen: null,
    isFloatingNav: false, // To track the nav state
    game: new Gamification(), // Initialize game instance
    xpMultiplier: 1, // Default multiplier
    used5050: false,
    usedCut1: false,
    usedRangeHint: false,
    usedTolerance: false,
    isCustomQuiz: false,
    questionCount: 0,
    // --- NEW: Multiplayer/Challenge State ---
    isChallenge: isChallenge,
    lobbyId: null,
    mode: 'classic',
    initialLives: lives,
    lives: lives,
    currentTeamScore: 0,
    lobbyUnsubscribe: null,
    isEliminated: false,
    hasWon: false
  };

  // --- 3. Initial Setup ---
  resumeModalHandler = new ModalHandler('resume-modal');
  powerupBuyModalHandler = new ModalHandler('powerup-buy-modal');
  bindEventListeners();
  initializeSound();
  // NEW: Set quiz metadata
  state.isCustomQuiz = storageKey.startsWith('quizState-custom_') || storageKey.startsWith('quizState-remedial_');
  state.isRemedial = Boolean(options?.isRemedial) || storageKey.includes('remedial_') || Boolean(quizTitle && quizTitle.includes('สอบซ่อม'));
  state.passingScore = Number(options?.passingScore) || 3;
  state.remedialRule = options?.remedialRule || null;
  state.customId = options?.customId || null;
  state.startedAtTimestamp = null;
  state.deadlineTimestamp = null;
  state.freezeEndsAt = null;
  state.finishedAtTimestamp = null;
  state.tabSwitchCount = 0;
  state.awaySeconds = 0;
  state.splitScreenCount = 0;
  state.lastUnloadTimestamp = null;
  state.wasAwayOnUnload = false;
  state.isAway = false;
  state.awayStartedAt = null;
  state.lastNonHiddenViolationAt = 0;
  state.isSplitBlocked = false;
  state.remedialFailedReason = null;
  state.unlockedHints = {};
  state.remedialXpSpent = 0;
  state.remedialItemsUsed = [];
  state.isFinished = false;
  state.questionCount = quizData.length;

  // Configure start-screen timer / remedial rules banner
  const timerOptionsEl = document.getElementById('timer-options');
  const remedialRulesBanner = document.getElementById('remedial-rules-banner');
  if (state.isRemedial) {
    state.timerMode = 'overall';
    state.customTime = (customTime && customTime > 0) ? customTime : 600;
    if (timerOptionsEl) timerOptionsEl.classList.add('hidden');
    if (remedialRulesBanner) {
      remedialRulesBanner.classList.remove('hidden');
      const totalEl = document.getElementById('remedial-total-q');
      const timeMinEl = document.getElementById('remedial-time-min');
      const passEl = document.getElementById('remedial-pass-q');
      if (state.remedialRule?.mode === 'split') {
        const mcqTotal = Number(state.remedialRule.mcqTotal) || 5;
        const fillInTotal = Number(state.remedialRule.fillInTotal) || 5;
        const mcqPass = Number(state.remedialRule.mcqPass) || 3;
        const fillInPass = Number(state.remedialRule.fillInPass) || 3;
        if (totalEl && totalEl.parentElement) {
          totalEl.parentElement.innerHTML = `ข้อสอบทั้งหมด <strong id="remedial-total-q">${mcqTotal + fillInTotal}</strong> ข้อ (ข้อกา ${mcqTotal} ข้อ + ข้อเขียน ${fillInTotal} ข้อ · ไม่เปิดเฉลยระหว่างสอบ ดูเฉลยได้หลังสอบเสร็จ)`;
        }
        if (passEl && passEl.parentElement) {
          passEl.parentElement.innerHTML = `ผ่านเกณฑ์เมื่อทำข้อกาถูก <strong id="remedial-pass-q">${mcqPass}/${mcqTotal}</strong> ข้อ และ ข้อเขียนถูก <strong>${fillInPass}/${fillInTotal}</strong> ข้อ (ตัดจบทันทีเมื่อครบเกณฑ์ทั้งสองส่วน · ตอบถูกไม่เพิ่ม XP)`;
        }
      } else {
        if (totalEl) totalEl.textContent = String(state.questionCount);
        if (passEl) passEl.textContent = String(state.passingScore);
      }
      if (timeMinEl) timeMinEl.textContent = String(Math.max(1, Math.round(state.customTime / 60)));
    }
  } else {
    if (remedialRulesBanner) remedialRulesBanner.classList.add('hidden');
    if (timerOptionsEl) timerOptionsEl.classList.remove('hidden');
    if (timerMode === 'overall' || timerMode === 'perQuestion' || timerMode === 'none') {
      const radio = document.querySelector(`input[name="timer-mode"][value="${timerMode}"]`);
      if (radio) radio.checked = true;
    }
  }

  // --- NEW: Parse Challenge Params ---
  const urlParams = new URLSearchParams(window.location.search);
  state.lobbyId = urlParams.get('lobbyId');
  state.mode = urlParams.get('mode') || 'classic';

  if (state.isChallenge && state.lobbyId) {
    setupMultiplayerUI();
    setTimeout(() => updateLobbyScore(), 500);
  }

  // NEW: Appy Dynamic Theme
  applyLocalTheme();
  setupPowerUpUI(); // Setup the power-up bar
  showQuestionCountWarning();
  updateHearts(); // Initial hearts rendering (for Survival)

  checkForSavedQuiz(action); // This will check localStorage and either show the start screen or a resume prompt.
}

/**
 * Applies the user's selected theme (from localStorage/Gamification) to the Quiz UI.
 * This function injects the specific theme class into the HTML body.
 */
function applyLocalTheme() {
  try {
    const stored = localStorage.getItem('app_gamification_data');
    if (stored) {
      const data = JSON.parse(stored);
      const theme = data.selectedTheme;
      // Theme values are like 'theme-forest', 'theme-sunset', etc.
      if (theme && theme.startsWith('theme-')) {
        console.log("Applying Theme:", theme);
        document.body.classList.add(theme);

        // Optional: Update meta theme-color for mobile browsers
        // This is a nice-to-have polishing touch
        updateMetaThemeColor(theme);
      }
    }
  } catch (e) {
    console.warn("Failed to apply theme:", e);
  }
}

function updateMetaThemeColor(themeClass) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;

  // Map theme classes to hex colors for the browser address bar
  const themeColors = {
    'theme-forest': '#16a34a',
    'theme-sunset': '#ea580c',
    'theme-ocean': '#0284c7',
    'theme-berry': '#c026d3',
    'theme-midnight': '#4f46e5',
    'theme-sakura': '#db2777'
  };

  if (themeColors[themeClass]) {
    meta.setAttribute('content', themeColors[themeClass]);
  }
}

/**
 * Shows a warning on the start screen if the quiz has fewer than 20 questions,
 * as it won't count for certain daily quests.
 */
function showQuestionCountWarning() {
  if (state.isRemedial) return;
  if (state.questionCount > 0 && state.questionCount < 20) {
    const startScreen = elements.startScreen;
    const startBtn = elements.startBtn;

    if (startScreen && startBtn) {
      // Check if warning already exists to avoid duplication
      if (document.getElementById('quest-requirement-warning')) return;

      const warningDiv = document.createElement('div');
      warningDiv.id = 'quest-requirement-warning';
      warningDiv.className = 'mb-8 p-4 bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 rounded-r-lg text-sm text-amber-800 dark:text-amber-200 text-left max-w-md mx-auto anim-fade-in shadow-sm';
      warningDiv.innerHTML = `
        <div class="flex gap-3">
          <span class="text-xl flex-shrink-0">📜</span>
          <div>
            <p class="font-bold mb-1">ข้อแนะนำสำหรับภารกิจ</p>
            <p>แบบทดสอบนี้มี <span class="font-bold underline">${state.questionCount} ข้อ</span> ซึ่งไม่ถึงเกณฑ์ 20 ข้อ จึงจะไม่ถูกนับในภารกิจประจำวันบางประเภท (เช่น ภารกิจทำคะแนนเต็ม หรือภารกิจจบชุดแบบทดสอบ)</p>
          </div>
        </div>
      `;
      startBtn.parentNode.insertBefore(warningDiv, startBtn);
    }
  }
}

/**
 * Updates the appearance of the "Next" button (icon and title) based on its required action.
 * @param {'next' | 'submit'} action - The action the button should perform.
 */
function disableHintButtonAfterAnswer() {
  if (!elements.hintBtn) return;
  elements.hintBtn.disabled = true;
  elements.hintBtn.classList.add('cursor-not-allowed', 'opacity-50');
}

function handleAnswerComboAndBoss(isCorrect, answerObj) {
  if (isCorrect) {
    state.inQuizCombo = (state.inQuizCombo || 0) + 1;
    if (answerObj) answerObj.comboAtAnswer = state.inQuizCombo;

    if (state.game) {
      const bossRes = state.game.dealDamageToBoss(5);
      updateBossHpDisplay(bossRes?.dmg || 5);
    }

    const feverLvl = state.game?.getPerkLevel?.('fever_boost') || 0;
    const mult = getFeverMultiplier(state.inQuizCombo, feverLvl);
    if (state.inQuizCombo === 3) {
      showToast('Combo x1.25! ⚡', 'ตอบถูก 3 ข้อติด! (โบนัส XP +25%)', '🔥', 'gold');
    } else if (state.inQuizCombo === 5) {
      showToast('Combo x1.5! 🚀', 'ตอบถูก 5 ข้อติด! (โบนัส XP +50%)', '✨', 'gold');
    } else if (state.inQuizCombo >= 8) {
      const perkTag = feverLvl > 0 ? ' (Perk active)' : '';
      showToast('Fever Mode! 🌟', `Super Fever Mode x${mult.toFixed(1)}! 👑${perkTag}`, '👑', 'gold');
    }
  } else {
    state.inQuizCombo = 0;
    if (answerObj) answerObj.comboAtAnswer = 0;
  }
}

function updateNextButtonAppearance(action) {
  if (!elements.nextBtn) return;

  const isLastQuestion = state.currentQuestionIndex === state.shuffledQuestions.length - 1;
  const isAnswered = state.userAnswers[state.currentQuestionIndex] !== null;

  let buttonText = 'ข้อต่อไป';
  let buttonIcon = config.icons.next;
  let buttonTitle = 'ข้อต่อไป';

  // Base classes that are always present (wait, don't include hidden here)
  const baseClasses = ['w-full', 'sm:w-auto', 'px-10', 'py-4', 'text-white', 'font-black', 'rounded-2xl', 'shadow-xl', 'transition-all', 'transform', 'hover:-translate-y-1', 'active:scale-95', 'btn-quiz-next'];

  // Theme classes
  const nextClasses = ['theme-bg-primary', 'hover:shadow-indigo-500/20'];
  const submitClasses = ['theme-bg-gradient', 'shimmer-effect', 'hover:shadow-emerald-500/30'];

  // Reset theme-specific classes first
  elements.nextBtn.classList.remove(...nextClasses, ...submitClasses);

  // Ensure base classes (like text-white) are always present
  if (state.isFloatingNav) {
    elements.nextBtn.classList.add('text-white', 'btn-floating');
  } else {
    elements.nextBtn.classList.add(...baseClasses);
  }

  if (action === 'submit') {
    buttonText = 'ส่งคำตอบ';
    buttonIcon = config.icons.submit;
    buttonTitle = 'ส่งคำตอบ';
    elements.nextBtn.classList.add(...submitClasses);
  } else if ((isLastQuestion || (state.isRemedial && evaluateRemedialStatus({
    shuffledQuestions: state.shuffledQuestions,
    userAnswers: state.userAnswers,
    score: state.score,
    passingScore: state.passingScore || 3,
    remedialRule: state.remedialRule,
    remedialFailedReason: state.remedialFailedReason,
  }).isPassed)) && isAnswered) {
    buttonText = 'ดูผลสรุป';
    buttonIcon = config.icons.submit;
    buttonTitle = 'ดูผลสรุป';
    elements.nextBtn.classList.add(...submitClasses);
  } else {
    elements.nextBtn.classList.add(...nextClasses);
  }

  if (state.isFloatingNav) {
    elements.nextBtn.innerHTML = buttonIcon;
    elements.nextBtn.title = buttonTitle;
    elements.nextBtn.setAttribute('aria-label', buttonTitle);
  } else {
    elements.nextBtn.innerHTML = '';
    elements.nextBtn.textContent = buttonText;
    elements.nextBtn.removeAttribute('title');
    elements.nextBtn.setAttribute('aria-label', buttonText);
  }
}

/**
 * Toggles the floating state for the main quiz action buttons.
 * This changes the Next/Previous buttons from standard text buttons to floating
 * circular icon buttons in the bottom-right corner of the screen.
 * @param {boolean} active - Whether to activate or deactivate the floating navigation.
 */
let actionContainerOrigin = null;

function setFloatingNav(active) {
  if (!elements.actionContainer || !elements.nextBtn || !elements.prevBtn) return;

  state.isFloatingNav = active;

  const containerFloatingClasses = ['fixed', 'bottom-6', 'left-1/2', '-translate-x-1/2', 'z-50', 'flex', 'flex-row', 'items-center', 'gap-3', 'p-2', 'rounded-full', 'bg-white/80', 'dark:bg-gray-900/80', 'backdrop-blur-xl', 'border', 'border-white/20', 'shadow-2xl'];
  const buttonFloatingClasses = ['w-12', 'h-12', 'sm:w-14', 'sm:h-14', 'rounded-full', 'flex', 'items-center', 'justify-center', 'shadow-lg', 'hover:shadow-xl', 'transition-all', 'p-0', 'border-0', 'active:scale-90', 'text-white', 'btn-floating'];

  if (active) {
    // Portal to document.body so position:fixed escapes #quiz-container's backdrop-filter
    // and #quiz-screen's .anim-fade-in transform containing blocks.
    if (elements.actionContainer.parentNode && elements.actionContainer.parentNode !== document.body) {
      actionContainerOrigin = {
        parent: elements.actionContainer.parentNode,
        nextSibling: elements.actionContainer.nextSibling,
      };
      document.body.appendChild(elements.actionContainer);
    }

    // --- 1. Configure Container ---
    elements.actionContainer.classList.remove('justify-between', 'mt-8', 'mt-12');
    elements.actionContainer.classList.add(...containerFloatingClasses);

    // Hide the flex-1 spacer in floating mode
    const spacer = elements.actionContainer.querySelector('.flex-1');
    if (spacer) spacer.classList.add('hidden');

    // Style the skip button for floating mode
    if (elements.skipBtn) {
      elements.skipBtn.classList.add('floating-skip');
    }

    // --- 2. Configure Buttons ---
    const prevBaseClasses = ['w-full', 'sm:w-auto', 'px-8', 'py-3', 'bg-white', 'dark:bg-gray-800', 'text-gray-600', 'dark:text-gray-300', 'font-bold', 'rounded-2xl', 'hover:bg-gray-200', 'dark:hover:bg-gray-700', 'transition-all', 'active:scale-95', 'border', 'border-transparent', 'dark:border-gray-700'];
    elements.prevBtn.classList.remove(...prevBaseClasses);
    elements.prevBtn.classList.add(...buttonFloatingClasses);
    elements.prevBtn.innerHTML = config.icons.prev;
    elements.prevBtn.title = "ข้อก่อนหน้า";
    elements.prevBtn.setAttribute('aria-label', 'ข้อก่อนหน้า');

    const nextBaseClasses = ['w-full', 'sm:w-auto', 'px-10', 'py-4', 'text-white', 'font-black', 'rounded-2xl', 'shadow-xl', 'transition-all', 'transform', 'hover:-translate-y-1', 'active:scale-95', 'btn-quiz-next'];
    elements.nextBtn.classList.remove(...nextBaseClasses);
    elements.nextBtn.classList.add(...buttonFloatingClasses);
    updateNextButtonAppearance('next'); // Set default icon

    // Add padding to the bottom of the quiz screen to prevent content overlap
    if (elements.quizScreen) {
      elements.quizScreen.style.paddingBottom = '8rem';
    }
  } else {
    // --- 1. Revert Container ---
    elements.actionContainer.classList.remove(...containerFloatingClasses);
    elements.actionContainer.classList.add('justify-between', 'mt-12');

    // Show the flex-1 spacer back
    const spacer = elements.actionContainer.querySelector('.flex-1');
    if (spacer) spacer.classList.remove('hidden');

    // Revert skip button style
    if (elements.skipBtn) {
      elements.skipBtn.classList.remove('floating-skip');
    }

    // --- 2. Revert Buttons ---
    elements.prevBtn.classList.remove(...buttonFloatingClasses);
    // Add back original classes
    const prevBaseClasses = ['w-full', 'sm:w-auto', 'px-8', 'py-3', 'bg-white', 'dark:bg-gray-800', 'text-gray-600', 'dark:text-gray-300', 'font-bold', 'rounded-2xl', 'hover:bg-gray-200', 'dark:hover:bg-gray-700', 'transition-all', 'active:scale-95', 'border', 'border-transparent', 'dark:border-gray-700'];
    elements.prevBtn.classList.add(...prevBaseClasses);
    elements.prevBtn.innerHTML = "ข้อก่อนหน้า";
    elements.prevBtn.title = "";

    elements.nextBtn.classList.remove(...buttonFloatingClasses);
    updateNextButtonAppearance('next'); // Revert to text

    // Reset padding
    if (elements.quizScreen) {
      elements.quizScreen.style.paddingBottom = '';
    }

    // Restore #action-buttons to its original container in the DOM
    if (actionContainerOrigin?.parent && elements.actionContainer.parentNode === document.body) {
      const refNode = actionContainerOrigin.nextSibling;
      if (refNode && refNode.parentNode === actionContainerOrigin.parent) {
        actionContainerOrigin.parent.insertBefore(elements.actionContainer, refNode);
      } else {
        actionContainerOrigin.parent.appendChild(elements.actionContainer);
      }
      actionContainerOrigin = null;
    }
  }
}

// --- UI / Rendering Functions ---

/**
 * Handles smooth transitions between different screens (e.g., start, quiz, results).
 * @param {HTMLElement} toScreen The screen to show.
 */
function switchScreen(toScreen) {
  const transitionDuration = 300; // ms, should match CSS animation duration
  const fromScreen = state.activeScreen;

  if (toScreen && toScreen !== elements.quizScreen) {
    teardownSimEmbeds(elements.feedbackContent);
  }
  if (toScreen && toScreen !== elements.reviewScreen) {
    teardownSimEmbeds(elements.reviewContainer);
  }

  if (toScreen && toScreen !== elements.quizScreen && state.isFloatingNav) {
    setFloatingNav(false);
  }
  // Keep background starfield static during active quiz to save mobile/tablet battery
  setStarfieldStaticMode(Boolean(toScreen && toScreen === elements.quizScreen));

  if (toScreen) {
    if (toScreen === elements.startScreen) {
      document.documentElement.classList.remove('quiz-skip-start-screen');
    }
    const pendingToTimer = screenHideTimers.get(toScreen);
    if (pendingToTimer) {
      clearTimeout(pendingToTimer);
      screenHideTimers.delete(toScreen);
    }
    toScreen.classList.remove("anim-fade-out", "hidden");
    toScreen.classList.add("anim-fade-in");
    state.activeScreen = toScreen;
  }

  if (fromScreen && fromScreen !== toScreen) {
    const pendingFromTimer = screenHideTimers.get(fromScreen);
    if (pendingFromTimer) {
      clearTimeout(pendingFromTimer);
    }
    fromScreen.classList.remove("anim-fade-in");
    fromScreen.classList.add("anim-fade-out");
    const hideTimer = setTimeout(() => {
      screenHideTimers.delete(fromScreen);
      if (state.activeScreen !== fromScreen) {
        fromScreen.classList.add("hidden");
      }
      fromScreen.classList.remove("anim-fade-out");
    }, transitionDuration);
    screenHideTimers.set(fromScreen, hideTimer);
  }
}

/**
 * Renders mathematical formulas in a specific element using KaTeX.
 * @param {HTMLElement} element The element to render math in.
 */
function renderMath(element) {
  if (!element) return;
  if (window.renderMathInElement) {
    const html = element.innerHTML || '';
    if (html.includes('\\(') || html.includes('$$') || html.includes('$') || html.includes('\\[')) {
      window.renderMathInElement(element, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
          { left: "\\[", right: "\\]", display: true },
        ],
        throwOnError: false,
      });
    }
  }
  enhanceScrollableMath(element);
  enhanceZoomableImages(element);
}

function updateScoreCounterDisplay() {
  if (!elements.scoreCounter) return;
  const pill = document.getElementById('score-counter-pill') || elements.scoreCounter.parentElement;
  if (state.isRemedial) {
    const status = evaluateRemedialStatus({
      shuffledQuestions: state.shuffledQuestions,
      userAnswers: state.userAnswers,
      score: state.score,
      passingScore: state.passingScore || 3,
      remedialRule: state.remedialRule,
      remedialFailedReason: state.remedialFailedReason,
    });
    if (status.isSplit) {
      elements.scoreCounter.textContent = `กา ${status.mcqCorrect}/${status.mcqPass} · เขียน ${status.fillInCorrect}/${status.fillInPass}`;
    } else {
      elements.scoreCounter.textContent = `ผ่านเกณฑ์: ${state.score}/${status.passingScore}`;
    }
    if (pill) {
      if (status.isPassed) {
        pill.classList.remove('bg-blue-500/10', 'dark:bg-blue-400/10', 'text-blue-600', 'dark:text-blue-400', 'border-blue-500/20');
        pill.classList.add('bg-emerald-500/15', 'dark:bg-emerald-400/15', 'text-emerald-700', 'dark:text-emerald-300', 'border-emerald-500/30');
      } else {
        pill.classList.remove('bg-emerald-500/15', 'dark:bg-emerald-400/15', 'text-emerald-700', 'dark:text-emerald-300', 'border-emerald-500/30');
        pill.classList.add('bg-blue-500/10', 'dark:bg-blue-400/10', 'text-blue-600', 'dark:text-blue-400', 'border-blue-500/20');
      }
    }
  } else {
    elements.scoreCounter.textContent = `คะแนน: ${state.score}`;
  }
}

function updateProgressBar() {
  if (!elements.progressBar) return;
  const progressPercentage =
    ((state.currentQuestionIndex + 1) / state.shuffledQuestions.length) * 100;
  elements.progressBar.style.width = `${progressPercentage}%`;

  if (elements.questionCounter) {
    elements.questionCounter.textContent = `${state.currentQuestionIndex + 1} / ${state.shuffledQuestions.length}`;
  }
}

/**
 * Updates the display of lives (hearts) for Survival mode.
 */
function updateHearts() {
  if (!elements.multiplayerHearts) return;

  if (state.mode === 'survival') {
    elements.multiplayerHearts.classList.remove('hidden');
    let heartsHtml = '';
    for (let i = 0; i < state.initialLives; i++) {
      if (i < state.lives) {
        heartsHtml += '<span class="text-red-500 transform hover:scale-110 transition-transform cursor-default" title="ชีวิต">❤️</span>';
      } else {
        heartsHtml += '<span class="text-gray-300 dark:text-gray-600 grayscale opacity-40 transform scale-90" title="เสียชีวิตแล้ว">❤️</span>';
      }
    }
    elements.multiplayerHearts.innerHTML = heartsHtml;
  } else {
    elements.multiplayerHearts.classList.add('hidden');
  }
}

/**
 * Creates a single option button element.
 * @param {string} optionText - The text content for the option.
 * @param {object|null} previousAnswer - The user's previously recorded answer for this question, if any.
 * @returns {HTMLElement} The created button element.
 */
function formatHintButtonHTML(label, badgeText = '', badgeTone = 'amber') {
  const badgeHtml = badgeText
    ? (badgeTone === 'muted'
        ? `<span class="px-2 py-0.5 rounded-full bg-slate-900/[0.08] dark:bg-white/[0.10] text-slate-600 dark:text-slate-300 text-[10px] font-bold">${badgeText}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-mono font-bold tabular-nums">${badgeText}</span>`)
    : '';
  return `<span>${label}</span>${badgeHtml}<kbd class="hidden lg:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-600 dark:text-slate-300 border border-slate-900/[0.08] dark:border-white/[0.10]">H</kbd>`;
}

function createOptionButton(optionText, previousAnswer, optionIndex = null) {
  const button = document.createElement("button");
  const keyBadgeHtml = Number.isInteger(optionIndex) && optionIndex >= 0 && optionIndex < 4
    ? `<kbd class="quiz-kbd-hint hidden lg:inline-flex items-center justify-center w-6 h-6 text-[11px] font-mono font-bold rounded-md bg-gray-100 dark:bg-gray-700/80 text-gray-500 dark:text-gray-300 border border-gray-200 dark:border-gray-600 shrink-0 mr-3 mt-0.5">${optionIndex + 1}</kbd>`
    : '';
  button.innerHTML = `<span class="flex items-start w-full">${keyBadgeHtml}<span class="flex-1 min-w-0">${optionText.replace(/\n/g, "<br>")}</span></span>`;
  button.dataset.optionValue = optionText; // Store raw value
  button.className = "option-btn quiz-glass-choice w-full p-5 border-2 border-gray-100 dark:border-gray-700/50 rounded-2xl text-left hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-lg font-medium shadow-sm";

  if (previousAnswer) {
    // This is a revisited question, so we disable the button and show its state.
    button.disabled = true;
    const isCorrectOption = optionText.trim() === previousAnswer.correctAnswer.trim();
    const wasSelected = optionText.trim() === previousAnswer.selectedAnswer.trim();

    if (isCorrectOption && (!state.isRemedial || wasSelected)) {
      button.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300');
    } else if (wasSelected) {
      // Only mark as incorrect if it was selected and is not the correct answer.
      button.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400');
    } else {
      button.classList.add('opacity-60');
    }
  } else {
    // This is a new, unanswered question.
    button.addEventListener("click", selectAnswer);
  }

  return button;
}

/**
 * Creates a single checkbox option element for multiple-select questions.
 * The entire element is a label, making it fully clickable for better UX.
 * @param {string} optionText - The text content for the option.
 * @param {object|null} previousAnswer - The user's previously recorded answer.
 * @returns {HTMLElement} The created label element which acts as a fully clickable wrapper.
 */
function createCheckboxOption(optionText, previousAnswer) {
  const wrapperLabel = document.createElement('label');
  // The entire element is now a label, making it fully clickable.
  // Added cursor-pointer to the wrapper itself and a smooth transition.
  wrapperLabel.className = 'option-checkbox-wrapper quiz-glass-choice flex items-center w-full p-5 border-2 border-gray-100 dark:border-gray-700/50 rounded-2xl hover:border-blue-500 dark:hover:border-blue-400 cursor-pointer shadow-sm';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.value = optionText.trim();
  // The checkbox itself doesn't need a pointer cursor and we prevent double-toggling.
  checkbox.className = 'h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 pointer-events-none';

  const textSpan = document.createElement('span');
  textSpan.innerHTML = optionText.replace(/\n/g, "<br>");
  // The text span doesn't need a pointer cursor either.
  textSpan.className = 'ml-3 text-gray-800 dark:text-gray-200 w-full';

  wrapperLabel.appendChild(checkbox);
  wrapperLabel.appendChild(textSpan);

  if (previousAnswer) {
    checkbox.disabled = true;
    // When disabled, the wrapper should not look clickable.
    wrapperLabel.classList.remove('cursor-pointer', 'hover:bg-gray-100', 'dark:hover:bg-gray-700', 'hover:border-blue-500', 'dark:hover:border-blue-500');
    wrapperLabel.classList.add('cursor-default');

    const selectedAnswers = new Set(previousAnswer.selectedAnswer || []);
    const correctAnswersSet = new Set(previousAnswer.correctAnswer || []);
    if (selectedAnswers.has(optionText.trim())) {
      checkbox.checked = true;
    }

    if (correctAnswersSet.has(optionText.trim())) {
      wrapperLabel.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'anim-correct-pop');
    } else if (selectedAnswers.has(optionText.trim())) {
      wrapperLabel.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'anim-shake');
    } else {
      wrapperLabel.classList.add('opacity-60');
    }
  }
  return wrapperLabel;
}

/**
 * Sets up the Power-up UI elements.
 */
function setupPowerUpUI() {
  // Container already exists in modern HTML, but we cache it here
  elements.powerUpContainer = document.getElementById('power-up-bar');
}

/**
 * Renders the power-up buttons based on current inventory.
 */
function renderPowerUps(animateItemId = null) {
  if (!elements.powerUpContainer) return;

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  const isNumberQuestion = currentQuestion && currentQuestion.type === 'fill-in-number';
  const hasOptions = currentQuestion && (currentQuestion.options || currentQuestion.choices);

  const consumables = SHOP_ITEMS.filter(i => i.type === 'consumable');

  elements.powerUpContainer.innerHTML = consumables.map(item => {
    // Filter items based on question type
    if (item.id === 'item_5050' || item.id === 'item_cut_1') {
      if (!hasOptions) return '';
    }
    if (item.id === 'item_range_hint' || item.id === 'item_tolerance') {
      if (!isNumberQuestion) return '';
    }

    // NEW: Filter items based on Quiz Mode
    if (item.id === 'item_time_freeze' && state.timerMode === 'none') {
      return ''; // Hide time freeze if no timer
    }
    if (item.id === 'item_xp_2x' && state.isRemedial) {
      return ''; // Remedial Mode awards 0 XP; prevent wasting 250 XP
    }
    if (item.id === 'item_streak_freeze') {
      return ''; // Never show streak freeze in quiz (it's for profile)
    }

    const count = state.game.getItemCount(item.id);
    let isUsed = false;
    if (item.id === 'item_xp_2x') isUsed = state.xpMultiplier > 1;
    else if (item.id === 'item_5050') isUsed = state.used5050;
    else if (item.id === 'item_cut_1') isUsed = state.usedCut1;
    else if (item.id === 'item_range_hint') isUsed = state.usedRangeHint;
    else if (item.id === 'item_tolerance') isUsed = state.usedTolerance;
    // item_undo and item_time_freeze are instant effects, not toggle states

    // Check if item should be disabled (e.g., Time Freeze when no timer)
    const isTimeFreeze = item.id === 'item_time_freeze';
    const isTimerDisabled = state.timerMode === 'none';
    const isDisabled = isUsed || (isTimeFreeze && isTimerDisabled);

    let btnClass = "relative group flex items-center justify-center lg:justify-start gap-0 lg:gap-2 p-2.5 lg:px-4 lg:py-2 rounded-xl lg:rounded-full transition-all shadow-sm border-2 backdrop-blur-sm ";

    if (item.id === animateItemId) {
      btnClass += "anim-item-pop ";
    }

    if (isUsed) {
      btnClass += "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-500/50 cursor-default opacity-90";
    } else if (isTimeFreeze && isTimerDisabled) {
      // Style for unavailable item
      btnClass += "bg-gray-100/50 dark:bg-gray-800/20 text-gray-400 dark:text-gray-600 border-transparent cursor-not-allowed opacity-50 grayscale";
    } else if (count > 0) {
      btnClass += "bg-white/60 dark:bg-gray-800/60 text-blue-600 dark:text-blue-400 border-blue-200/50 dark:border-blue-700/50 hover:bg-white dark:hover:bg-gray-800 hover:border-blue-400 cursor-pointer transform hover:scale-105";
    } else {
      btnClass += "bg-gray-100/80 dark:bg-slate-800/75 text-gray-600 dark:text-slate-300 border-gray-300/70 dark:border-slate-600/70 cursor-pointer hover:bg-gray-200/80 dark:hover:bg-slate-700/80";
    }

    return `
            <button class="power-up-btn ${btnClass}" data-id="${item.id}" ${isDisabled ? 'disabled' : ''} title="${item.name}">
                <span class="text-xl lg:text-base leading-none">${item.icon}</span>
                <span class="hidden lg:inline text-sm font-bold">${item.name}</span>
                <span class="absolute -top-2 -right-2 lg:static lg:top-auto lg:right-auto bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-gray-200 px-1.5 py-0.5 rounded-full text-[10px] lg:text-xs font-bold min-w-[1.25rem] text-center border border-gray-200 dark:border-gray-500 shadow-sm z-10">
                    ${isUsed ? '✓' : count}
                </span>
            </button>
        `;
  }).join('');

  // Bind events
  elements.powerUpContainer.querySelectorAll('.power-up-btn').forEach(btn => {
    btn.addEventListener('click', (e) => handlePowerUpClick(e.currentTarget.dataset.id));
  });
}

function handlePowerUpClick(itemId) {
  if (itemId === 'item_xp_2x' && state.isRemedial) {
    showToast('ใช้ไม่ได้ในโหมดสอบซ่อม', 'โหมดสอบซ่อมไม่คิดแต้ม XP จึงไม่สามารถใช้คูณ XP x2 ได้', 'ℹ️', 'info');
    return;
  }
  const count = state.game.getItemCount(itemId);

  if (count <= 0) {
    // Show buy modal
    const item = SHOP_ITEMS.find(i => i.id === itemId);

    // Populate Modal Data
    if (elements.powerupModalIcon) elements.powerupModalIcon.textContent = item.icon;
    if (elements.powerupModalTitle) elements.powerupModalTitle.textContent = item.name;
    if (elements.powerupModalDesc) elements.powerupModalDesc.textContent = item.desc;
    if (elements.powerupUserXp) elements.powerupUserXp.textContent = `${state.game.state.xp.toLocaleString()} XP`;
    if (elements.powerupItemCost) {
      const netCost = typeof state.game.getItemPrice === 'function' ? state.game.getItemPrice(item) : item.cost;
      if (netCost < item.cost) {
        elements.powerupItemCost.innerHTML = `<span class="line-through text-gray-400 mr-1">${item.cost}</span><span>${netCost} XP</span>`;
      } else {
        elements.powerupItemCost.textContent = `${item.cost} XP`;
      }
    }

    // Setup Confirm Button
    if (elements.powerupConfirmBtn) {
      // Clone to remove old listeners
      const newBtn = elements.powerupConfirmBtn.cloneNode(true);
      elements.powerupConfirmBtn.parentNode.replaceChild(newBtn, elements.powerupConfirmBtn);
      elements.powerupConfirmBtn = newBtn;

      elements.powerupConfirmBtn.onclick = () => {
        const itemCost = typeof state.game.getItemPrice === 'function' ? state.game.getItemPrice(item) : item.cost;
        const result = state.game.buyItem(itemId);
        if (result.success) {
          if (state.isRemedial) {
            state.remedialXpSpent = (state.remedialXpSpent || 0) + itemCost;
            saveQuizState();
          }
          state.game.updateHeaderAvatar?.();
          showToast('ซื้อสำเร็จ', result.message, '🛒');
          renderPowerUps(itemId);
          powerupBuyModalHandler.close();
        } else {
          showToast('ซื้อไม่สำเร็จ', result.message, '❌', 'error');
          powerupBuyModalHandler.close();
        }
      };
    }

    powerupBuyModalHandler.open();
    return;
  }

  const recordRemedialItemUse = (usedItemId) => {
    if (!state.isRemedial) return;
    const usedItem = SHOP_ITEMS.find(i => i.id === usedItemId);
    if (!Array.isArray(state.remedialItemsUsed)) state.remedialItemsUsed = [];
    state.remedialItemsUsed.push(usedItem ? usedItem.name : usedItemId);
    saveQuizState();
  };

  // Use Item Logic
  if (itemId === 'item_5050') {
    if (state.used5050) return;
    if (state.userAnswers[state.currentQuestionIndex]) return; // Cannot use if already answered
    if (state.game.useItem(itemId)) {
      apply5050();
      state.used5050 = true;
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      recordRemedialItemUse(itemId);
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      showToast('ใช้ตัวช่วยสำเร็จ', 'ตัดตัวเลือกผิดออก 2 ข้อ', '✂️');
    }
  } else if (itemId === 'item_xp_2x') {
    if (state.xpMultiplier > 1) return;
    if (state.game.useItem(itemId)) {
      state.xpMultiplier = 2;
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      showToast('ใช้ตัวช่วยสำเร็จ', 'XP คูณ 2 สำหรับการสอบครั้งนี้!', '✨', 'gold');
    }
  } else if (itemId === 'item_cut_1') {
    if (state.usedCut1 || state.used5050) return; // Don't stack with 50/50 easily
    if (state.userAnswers[state.currentQuestionIndex]) return;
    if (state.game.useItem(itemId)) {
      applyCut1();
      state.usedCut1 = true;
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      recordRemedialItemUse(itemId);
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      showToast('ใช้ตัวช่วยสำเร็จ', 'ตัดตัวเลือกผิดออก 1 ข้อ', '🔪');
    }
  } else if (itemId === 'item_undo') {
    const currentAns = state.userAnswers[state.currentQuestionIndex];
    if (currentAns && !currentAns.isCorrect) {
      if (state.game.useItem(itemId)) {
        undoLastAnswer();
        state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
        recordRemedialItemUse(itemId);
        state.game.updateHeaderAvatar?.();
        renderPowerUps(itemId);
        showToast('ใช้ตัวช่วยสำเร็จ', 'เริ่มตอบข้อนี้ใหม่ได้เลย!', '↩️');
      }
    } else {
      showToast('ไม่สามารถใช้ได้', 'ใช้ได้เฉพาะเมื่อตอบผิดเท่านั้น', '⚠️', 'error');
    }
  } else if (itemId === 'item_time_freeze') {
    if (state.timerMode === 'none' || state.isTimeFrozen) {
      // This case should be handled by the disabled button, but keep as fallback
      return;
    }
    if (state.game.useItem(itemId)) {
      freezeTime();
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      recordRemedialItemUse(itemId);
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      showToast('ใช้ตัวช่วยสำเร็จ', 'หยุดเวลา 30 วินาที!', '❄️', 'info');
    }
  } else if (itemId === 'item_range_hint') {
    if (state.usedRangeHint) return;
    if (state.userAnswers[state.currentQuestionIndex]) return;
    if (state.game.useItem(itemId)) {
      applyRangeHint();
      state.usedRangeHint = true;
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      recordRemedialItemUse(itemId);
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      // Toast handled in applyRangeHint to show the range
    }
  } else if (itemId === 'item_tolerance') {
    if (state.usedTolerance) return;
    if (state.userAnswers[state.currentQuestionIndex]) return;
    if (state.game.useItem(itemId)) {
      state.usedTolerance = true;
      state.itemsUsedInQuiz = (state.itemsUsedInQuiz || 0) + 1;
      recordRemedialItemUse(itemId);
      state.game.updateHeaderAvatar?.();
      renderPowerUps(itemId);
      showToast('ใช้ตัวช่วยสำเร็จ', 'ขยายเป้าคำตอบให้กว้างขึ้น +/- 20%', '⭕', 'success');
    }
  }
}

function showQuestion() {
  // Only stop the timer if it's a per-question timer.
  // The overall timer should continue running across questions.
  if (state.timerMode === "perQuestion") {
    stopTimer();
  }
  resetState();
  state.used5050 = false; // Reset 50/50 flag for new question
  state.usedCut1 = false; // Reset Cut 1 flag
  state.usedRangeHint = false;
  state.usedTolerance = false;
  state.hintUsed = false;
  renderPowerUps(); // Update UI

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  if (!currentQuestion) {
    console.error("Invalid question index:", state.currentQuestionIndex);
    showResults(); // Or handle error appropriately
    return;
  }

  // Update Status Bar
  updateHearts();
  updateProgressBar();

  // Safely replace newlines, guarding against undefined/null questions
  const questionHtml = (currentQuestion?.question || "").replace(/\n/g, "<br>");

  elements.questionCounter.textContent = `ข้อที่ ${state.currentQuestionIndex + 1
    } / ${state.shuffledQuestions.length}`;
  elements.question.innerHTML = questionHtml;
  elements.question.classList.toggle('select-none', Boolean(state.isRemedial));

  // Show the hint section container (which contains the button) if a hint exists.
  if (currentQuestion.hint && elements.hintSection) {
    elements.hintSection.classList.remove('hidden');
  }

  const previousAnswer = state.userAnswers?.[state.currentQuestionIndex];
  // Ensure options is an array before spreading
  const shuffledOptions = shuffleArray([...(currentQuestion?.options || [])]);

  // Check the question type to render the correct input
  if (currentQuestion.type === 'multiple-select') {
    shuffledOptions.forEach((option) => {
      elements.options.appendChild(createCheckboxOption(option, previousAnswer));
    });
    // For multi-select, show a "Submit" button immediately
    if (!previousAnswer) {
      updateNextButtonAppearance('submit');
      elements.nextBtn.classList.remove('hidden');
    }
  } else if (currentQuestion.type === 'fill-in') {
    const inputHtml = `
        <div class="mt-4">
            <label for="fill-in-answer" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">กรุณาพิมพ์คำตอบของคุณ:</label>
            <input type="text" id="fill-in-answer" enterkeyhint="send" class="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" placeholder="ใส่คำตอบ...">
        </div>
      `;
    elements.options.innerHTML = inputHtml;
    const answerInput = document.getElementById('fill-in-answer');
    if (previousAnswer && answerInput) {
      const prevVal = previousAnswer.selectedAnswer;
      answerInput.value = (prevVal === 'ไม่ได้ตอบ (หมดเวลา)' || prevVal === 'ไม่ได้ตอบ') ? '' : (prevVal ?? '');
      answerInput.disabled = true;
      answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
      if (previousAnswer.isCorrect) {
        answerInput.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300');
      } else {
        answerInput.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400');
      }
    } else if (!previousAnswer) {
      updateNextButtonAppearance('submit');
      elements.nextBtn.classList.remove('hidden');
    }
  } else if (currentQuestion.type === 'fill-in-number') {
    const placeholderText = currentQuestion.decimalPlaces ? `ทศนิยม ${currentQuestion.decimalPlaces} ตำแหน่ง` : 'กรอกคำตอบตัวเลข';
    const unitDisplay = currentQuestion.unit ? `<span class="ml-2 text-gray-600 dark:text-gray-400">${currentQuestion.unit}</span>` : '';
    const inputHtml = `
        <div class="mt-4 flex items-center">
            <input type="number" id="fill-in-number-answer" step="any" enterkeyhint="send" class="w-full p-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" placeholder="${placeholderText}">
            ${unitDisplay}
        </div>
      `;
    elements.options.innerHTML = inputHtml;
    const answerInput = document.getElementById('fill-in-number-answer');
    if (previousAnswer && answerInput) {
      const prevVal = previousAnswer.selectedAnswer;
      answerInput.value = (prevVal === 'ไม่ได้ตอบ (หมดเวลา)' || prevVal === 'ไม่ได้ตอบ') ? '' : (prevVal ?? '');
      answerInput.disabled = true;
      answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
      if (previousAnswer.isCorrect) {
        answerInput.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300');
      } else {
        answerInput.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400');
      }
    } else if (!previousAnswer) {
      updateNextButtonAppearance('submit');
      elements.nextBtn.classList.remove('hidden');
    }
  } else {
    // Default single-choice button behavior
    shuffledOptions.forEach((option, idx) => {
      elements.options.appendChild(createOptionButton(option, previousAnswer, idx));
    });
    enhanceZoomableImages(elements.options);
  }

  if (previousAnswer) {
    // If we are revisiting a question, show the feedback panel without altering the score.
    showFeedback(previousAnswer.isCorrect, previousAnswer.explanation, previousAnswer.correctAnswer);
    updateNextButtonAppearance('next'); // Ensure button is in 'next' state
    elements.nextBtn.classList.remove("hidden");
  } else {
    // Only show the skip button for new, unanswered questions
    if (elements.skipBtn) {
      elements.skipBtn.classList.remove("hidden");
    }
  }

  if (state.currentQuestionIndex > 0) {
    elements.prevBtn.classList.remove("hidden");
  }

  updateProgressBar();
  updateBossHpDisplay(0);

  // Start per-question timer if the mode is selected
  if (state.timerMode === "perQuestion" && !previousAnswer) {
    startTimer();
  }

  renderMath(elements.quizScreen); // Render math and enhance diagrams/scroll hints
  enhanceZoomableImages(elements.question);

  // --- Hint System Reset ---
  if (state.shuffledQuestions[state.currentQuestionIndex].hint) {
    // Show the wrapper (hintSection / hint-area)
    if (elements.hintSection) elements.hintSection.classList.remove('hidden');

    const hintAlreadyPaid = Boolean(state.unlockedHints?.[state.currentQuestionIndex]) || Boolean(previousAnswer?.hintUsed);

    // Ensure button is visible and reset state
    if (elements.hintBtn) {
      elements.hintBtn.classList.remove('hidden');
      if (state.isRemedial) {
        elements.hintBtn.innerHTML = hintAlreadyPaid
          ? formatHintButtonHTML('แสดงคำใบ้', 'จ่ายแล้ว', 'muted')
          : formatHintButtonHTML('แสดงคำใบ้', `-${REMEDIAL_HINT_COST} XP ทันที`, 'amber');
      } else {
        elements.hintBtn.innerHTML = formatHintButtonHTML('แสดงคำใบ้', '-10 XP', 'amber');
      }
      elements.hintBtn.disabled = false;
      elements.hintBtn.classList.remove('cursor-not-allowed', 'opacity-50');
    }
    // Hide hint text initially
    if (elements.hintText) {
      elements.hintText.classList.add('hidden');
      elements.hintText.innerHTML = '';
    }
    // Reset usage flag for new question (unless revisiting or already paid in remedial mode)
    if (!previousAnswer) {
      state.hintUsed = state.isRemedial ? hintAlreadyPaid : false;
    } else {
      disableHintButtonAfterAnswer();
      if (previousAnswer.hintUsed || (state.isRemedial && hintAlreadyPaid)) {
        state.hintUsed = true;
        // Restore "Hint Used" state button
        if (elements.hintBtn) {
          elements.hintBtn.innerHTML = state.isRemedial
            ? formatHintButtonHTML('แสดงคำใบ้', 'จ่ายแล้ว', 'muted')
            : formatHintButtonHTML('แสดงคำใบ้', 'เปิดแล้ว', 'muted');
        }
      }
    }
  } else {
    // Hide if no hint
    if (elements.hintSection) elements.hintSection.classList.add('hidden');
  }
}

function apply5050() {
  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  const correctAnswer = String(currentQuestion.answer).trim();

  // Get all option buttons/checkboxes
  const optionElements = Array.from(elements.options.children);
  const wrongOptions = optionElements.filter(el => {
    const val = el.tagName === 'BUTTON' ? el.dataset.optionValue : el.querySelector('input').value;
    return val.trim() !== correctAnswer;
  });

  // Shuffle and pick 2 to hide
  shuffleArray(wrongOptions);
  const toHide = wrongOptions.slice(0, 2);

  toHide.forEach(el => {
    el.style.opacity = '0.3';
    el.style.pointerEvents = 'none';
    if (el.tagName === 'BUTTON') el.disabled = true;
    else el.querySelector('input').disabled = true;
  });
}

function applyCut1() {
  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  const correctAnswer = String(currentQuestion.answer).trim();

  const optionElements = Array.from(elements.options.children);
  const wrongOptions = optionElements.filter(el => {
    const val = el.tagName === 'BUTTON' ? el.dataset.optionValue : el.querySelector('input').value;
    return val.trim() !== correctAnswer && el.style.opacity !== '0.3';
  });

  if (wrongOptions.length > 0) {
    shuffleArray(wrongOptions);
    const toHide = wrongOptions[0];

    toHide.style.opacity = '0.3';
    toHide.style.pointerEvents = 'none';
    if (toHide.tagName === 'BUTTON') toHide.disabled = true;
    else toHide.querySelector('input').disabled = true;
  }
}

function applyRangeHint() {
  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  const correctAnswer = parseFloat(currentQuestion.answer);

  if (isNaN(correctAnswer)) return;

  // Generate a range that includes the answer
  // Range width approx 40-60% of value
  const rangeWidth = Math.abs(correctAnswer * 0.5) || 10;
  const offset = (Math.random() - 0.5) * (rangeWidth * 0.5); // Random offset so answer isn't always center

  let min = correctAnswer - (rangeWidth / 2) + offset;
  let max = correctAnswer + (rangeWidth / 2) + offset;

  // Round for cleaner display (preserve decimal precision if answer has decimals)
  const fracDigits = (String(correctAnswer).split('.')[1] || '').length;
  const decimals = Math.max(currentQuestion.decimalPlaces || 0, Math.min(2, fracDigits));
  showToast('สโคปคำตอบ', `คำตอบอยู่ระหว่าง ${min.toFixed(decimals)} ถึง ${max.toFixed(decimals)}`, '🎯', 'info');
}

function undoLastAnswer() {
  // --- Animation ---
  const quizScreen = elements.quizScreen;
  if (quizScreen) {
    quizScreen.classList.remove('anim-rewind');
    // Force reflow to allow re-triggering the animation
    void quizScreen.offsetWidth;
    quizScreen.classList.add('anim-rewind');
  }
  // Reset answer state
  state.userAnswers[state.currentQuestionIndex] = null;
  // Note: Score was not incremented for wrong answer, so no need to decrement.

  // --- NEW: Restore life in Survival Mode ---
  if (state.mode === 'survival' && !state.isEliminated) {
    state.lives = Math.min(state.initialLives || 1, state.lives + 1);
    updateHearts();
    showToast('แก้ตัวใหม่!', `ได้รับชีวิตคืน! (เหลือ ${state.lives} ❤️)`, '💖', 'success');
  }

  saveQuizState();

  // Reset UI
  elements.feedback.classList.add("hidden");
  elements.nextBtn.classList.add("hidden");

  const resultStateClasses = [
    "correct", "incorrect",
    "bg-green-100", "dark:bg-green-900/30", "border-green-500", "dark:border-green-600", "text-green-800", "dark:text-green-300",
    "bg-red-100", "dark:bg-red-900/30", "border-red-500", "dark:border-red-600", "text-red-800", "dark:text-red-400",
    "opacity-60", "anim-correct-pop", "anim-shake", "cursor-default"
  ];

  // Re-enable buttons and remove result state classes
  Array.from(elements.options.children).forEach((child) => {
    const button = child.tagName === 'BUTTON' ? child : child.querySelector('input');
    const wrapper = child.tagName === 'BUTTON' ? child : child;

    if (button) {
      button.disabled = false;
      if (button.type === 'checkbox') button.checked = false;
    }
    wrapper.classList.remove(...resultStateClasses);
    if (wrapper.classList.contains('option-checkbox-wrapper')) {
      wrapper.classList.add('cursor-pointer', 'hover:border-blue-500', 'dark:hover:border-blue-400');
    } else if (wrapper.tagName === 'BUTTON') {
      wrapper.classList.add('hover:bg-white', 'dark:hover:bg-gray-700/60', 'hover:border-blue-500', 'dark:hover:border-blue-400', 'hover:shadow-lg');
    }
    // Keep 50/50 or Cut1 effects if they were used
    if (wrapper.style.opacity !== '0.3') {
      wrapper.style.pointerEvents = "auto";
    }
  });

  // Handle text inputs
  const textInput = document.getElementById('fill-in-answer') || document.getElementById('fill-in-number-answer');
  if (textInput) {
    textInput.disabled = false;
    textInput.value = '';
    textInput.classList.remove(...resultStateClasses);
    textInput.classList.add('border-gray-300', 'dark:border-gray-600');
    textInput.focus();
  }

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  if (currentQuestion && ['multiple-select', 'fill-in', 'fill-in-number'].includes(currentQuestion.type)) {
    updateNextButtonAppearance('submit');
    elements.nextBtn.classList.remove('hidden');
  }

  const unansweredCount = state.shuffledQuestions.length - state.userAnswers.filter(a => a).length;
  if (elements.skipBtn && unansweredCount > 1) {
    elements.skipBtn.classList.remove('hidden');
  }

  // If per-question timer, maybe restart it? 
  // For simplicity, we don't restart the timer to avoid exploiting time.
}

/**
 * Skips the current question by moving it to the end of the quiz array.
 * The user will encounter the question again later.
 */
function skipQuestion() {
  // Prevent skipping if it's the last unanswered question or if it's already answered.
  const unansweredQuestions = state.shuffledQuestions.length - state.userAnswers.filter(a => a).length;
  if (unansweredQuestions <= 1) {
    return;
  }

  const questionToSkip = state.shuffledQuestions[state.currentQuestionIndex];
  const answerSlotToSkip = state.userAnswers[state.currentQuestionIndex];

  // Remove from current position
  state.shuffledQuestions.splice(state.currentQuestionIndex, 1);
  state.userAnswers.splice(state.currentQuestionIndex, 1);

  // Add to the end
  state.shuffledQuestions.push(questionToSkip);
  state.userAnswers.push(answerSlotToSkip); // This should be null

  // UX Fix: หากอยู่ที่ข้อสุดท้าย การย้ายไปต่อท้ายจะทำให้เจอข้อเดิม
  // ให้วนกลับไปที่ข้อแรกแทนเพื่อให้เจอข้ออื่น
  if (state.currentQuestionIndex >= state.shuffledQuestions.length - 1) {
    state.currentQuestionIndex = 0;
  }

  // Re-render the new question at the same index
  showQuestion();
  saveQuizState(); // Save the new order
}
/**
 * Displays the hint for the current question.
 */
function showHint() {
  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  if (!currentQuestion || !currentQuestion.hint || !elements.hintContainer || !elements.hintBtn) return;

  elements.hintContainer.innerHTML = currentQuestion.hint;
  renderMath(elements.hintContainer);
  elements.hintContainer.classList.remove('hidden');
  elements.hintBtn.classList.add('hidden'); // Hide the button after it's clicked
}
/**
 * Evaluates the answer for a multiple-select question.
 */
function evaluateMultipleAnswer() {
  if (elements.skipBtn) elements.skipBtn.classList.add("hidden");
  if (state.timerMode === "perQuestion") {
    stopTimer();
  }

  const selectedCheckboxes = elements.options.querySelectorAll('input[type="checkbox"]:checked');
  const selectedValues = Array.from(selectedCheckboxes).map(cb => cb.value.trim());

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  // Ensure the answer is an array, default to empty array if not defined
  const correctAnswers = Array.isArray(currentQuestion.answer)
    ? currentQuestion.answer.map(a => String(a).trim())
    : [String(currentQuestion.answer).trim()];

  // Use Sets for robust comparison (order doesn't matter)
  const selectedSet = new Set(selectedValues);
  const correctSet = new Set(correctAnswers);

  const isCorrect = selectedSet.size === correctSet.size &&
    [...selectedSet].every(value => correctSet.has(value));

  // Store answer
  state.userAnswers[state.currentQuestionIndex] = {
    question: currentQuestion.question,
    selectedAnswer: selectedValues, // Store as array
    correctAnswer: correctAnswers, // Store as array
    isCorrect: isCorrect,
    explanation: currentQuestion.explanation || "",
    subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
    sourceQuizTitle: currentQuestion.sourceQuizTitle,
    sourceQuizCategory: currentQuestion.sourceQuizCategory,
    sim: currentQuestion.sim || null,
    hintUsed: state.hintUsed || false
  };

  if (isCorrect) {
    state.score++;
    updateScoreCounterDisplay();
    if (!state.isRemedial) {
      state.game.incrementCorrectStreak();
      handleAnswerComboAndBoss(true, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.correctSound.play().catch(e => console.error("Error playing sound:", e));
  } else {
    if (!state.isRemedial) {
      state.game.resetCorrectStreak();
      handleAnswerComboAndBoss(false, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.incorrectSound.play().catch(e => console.error("Error playing sound:", e));

    // --- NEW: Survival Mode Lives ---
    if (state.mode === 'survival' && !state.isEliminated) {
      state.lives--;
      updateHearts();
      showToast('ระวัง!', `เหลืออีก ${state.lives} ❤️`, '⚠️', 'error');
      if (state.lives <= 0) {
        state.isEliminated = true;
        showToast('Game Over', 'คุณเลือกใช้ชีวิตหมดแล้ว รอสรุปผลการแข่งขัน', '💀', 'error');
        setTimeout(() => showResults(), 1500);
      }
    }
  }

  disableHintButtonAfterAnswer();
  saveQuizState();

  // --- NEW: Update Lobby Score ---
  updateLobbyScore();

  // Show feedback and disable options
  showFeedback(isCorrect, currentQuestion.explanation, correctAnswers);

  Array.from(elements.options.querySelectorAll('.option-checkbox-wrapper')).forEach(wrapper => {
    const checkbox = wrapper.querySelector('input');
    const optionValue = checkbox.value.trim();
    checkbox.disabled = true;
    // Remove hover effects
    wrapper.classList.remove('hover:bg-gray-100', 'dark:hover:bg-gray-700', 'hover:border-blue-500', 'dark:hover:border-blue-500', 'cursor-pointer');
    wrapper.classList.add('cursor-default');

    if (correctSet.has(optionValue)) {
      // Add a class to highlight all correct answers
      wrapper.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'anim-correct-pop');
    } else if (selectedSet.has(optionValue)) {
      // Add a class to highlight incorrectly selected answers
      wrapper.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'anim-shake');
    } else {
      // For other incorrect, unselected options, make them faded
      wrapper.classList.add('opacity-60');
    }
  });

  updateNextButtonAppearance('next');
  renderMath(elements.feedback);
}

/**
 * Evaluates the answer for a fill-in-the-blank question.
 */
function evaluateFillInAnswer() {
  const answerInput = document.getElementById('fill-in-answer');
  if (!answerInput) return;

  const rawAnswerText = answerInput.value.trim();
  if (!rawAnswerText) {
    showToast('กรุณากรอกคำตอบ', 'พิมพ์คำตอบก่อนกดส่งคำตอบ', '⚠️', 'warning');
    answerInput.focus();
    return;
  }

  if (elements.skipBtn) elements.skipBtn.classList.add("hidden");
  if (state.timerMode === "perQuestion") {
    stopTimer();
  }

  const userAnswer = rawAnswerText.toLowerCase();
  answerInput.disabled = true; // Disable input after submission

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  // Ensure answer is treated as array even if string provided
  const rawAnswer = currentQuestion.answer;
  const answerArray = Array.isArray(rawAnswer) ? rawAnswer : [rawAnswer];
  const correctAnswers = answerArray.map(ans => (ans ?? "").toString().trim().toLowerCase());

  const isCorrect = correctAnswers.includes(userAnswer);

  // Store answer
  state.userAnswers[state.currentQuestionIndex] = {
    question: currentQuestion.question,
    selectedAnswer: answerInput.value, // Store the original typed answer
    correctAnswer: currentQuestion.answer, // Store the array of correct answers
    isCorrect: isCorrect,
    explanation: currentQuestion.explanation || "",
    subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
    sourceQuizTitle: currentQuestion.sourceQuizTitle,
    sourceQuizCategory: currentQuestion.sourceQuizCategory,
    sim: currentQuestion.sim || null,
    hintUsed: state.hintUsed || false
  };

  if (isCorrect) {
    state.score++;
    updateScoreCounterDisplay();
    if (!state.isRemedial) {
      state.game.incrementCorrectStreak();
      handleAnswerComboAndBoss(true, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.correctSound.play().catch(e => console.error("Error playing sound:", e));
  } else {
    if (!state.isRemedial) {
      state.game.resetCorrectStreak();
      handleAnswerComboAndBoss(false, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.incorrectSound.play().catch(e => console.error("Error playing sound:", e));

    // --- NEW: Survival Mode Lives ---
    if (state.mode === 'survival' && !state.isEliminated) {
      state.lives--;
      updateHearts();
      showToast('ระวัง!', `เหลืออีก ${state.lives} ❤️`, '⚠️', 'error');
      if (state.lives <= 0) {
        state.isEliminated = true;
        showToast('Game Over', 'คุณเลือกใช้ชีวิตหมดแล้ว รอสรุปผลการแข่งขัน', '💀', 'error');
        setTimeout(() => showResults(), 1500);
      }
    }
  }

  disableHintButtonAfterAnswer();
  saveQuizState();

  // --- NEW: Update Lobby Score ---
  updateLobbyScore();

  // Show feedback
  // Show feedback
  showFeedback(isCorrect, currentQuestion.explanation, Array.isArray(currentQuestion.answer) ? currentQuestion.answer.join(' หรือ ') : currentQuestion.answer);

  // Visually indicate correctness on the input field
  if (isCorrect) {
    answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
    answerInput.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300', 'anim-correct-pop');
  } else {
    answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
    answerInput.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400', 'anim-shake');
  }

  updateNextButtonAppearance('next');
  renderMath(elements.feedback);
}

/**
 * Evaluates the answer for a fill-in-the-blank question with a numerical answer.
 */
function evaluateFillInNumberAnswer() {
  const answerInput = document.getElementById('fill-in-number-answer');
  if (!answerInput) return;

  const rawValue = answerInput.value.trim();
  const userAnswer = Number(rawValue);
  if (rawValue === '' || Number.isNaN(userAnswer)) {
    showToast('กรุณากรอกตัวเลข', 'ระบุคำตอบเป็นตัวเลขก่อนกดส่งคำตอบ', '⚠️', 'warning');
    answerInput.focus();
    return;
  }

  if (elements.skipBtn) elements.skipBtn.classList.add("hidden");
  if (state.timerMode === "perQuestion") {
    stopTimer();
  }

  answerInput.disabled = true;

  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
  const correctAnswer = parseFloat(currentQuestion.answer);

  // Calculate tolerance: Base tolerance OR Boosted tolerance (20% of answer)
  let tolerance = currentQuestion.tolerance || 0;
  if (state.usedTolerance) {
    const boostedTolerance = Math.abs(correctAnswer * 0.2); // 20%
    tolerance = Math.max(tolerance, boostedTolerance);
  }

  const isCorrect = Math.abs(userAnswer - correctAnswer) <= tolerance;

  const formattedCorrectAnswer = `${correctAnswer} ${currentQuestion.unit || ''}`.trim();

  state.userAnswers[state.currentQuestionIndex] = {
    question: currentQuestion.question,
    selectedAnswer: isNaN(userAnswer) ? "ไม่ได้ตอบ" : answerInput.value,
    correctAnswer: formattedCorrectAnswer,
    isCorrect: isCorrect,
    explanation: currentQuestion.explanation || "",
    subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
    sourceQuizTitle: currentQuestion.sourceQuizTitle,
    sourceQuizCategory: currentQuestion.sourceQuizCategory,
    sim: currentQuestion.sim || null,
    // NEW: Track hint usage for Fill-in
    hintUsed: state.hintUsed || false
  };

  if (isCorrect) {
    state.score++;
    updateScoreCounterDisplay();
    answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
    answerInput.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300', 'anim-correct-pop');
    if (!state.isRemedial) {
      state.game.incrementCorrectStreak();
      handleAnswerComboAndBoss(true, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.correctSound.play().catch(e => console.error("Error playing sound:", e));
  } else {
    answerInput.classList.remove('border-gray-300', 'dark:border-gray-600');
    answerInput.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400', 'anim-shake');
    if (!state.isRemedial) {
      state.game.resetCorrectStreak();
      handleAnswerComboAndBoss(false, state.userAnswers[state.currentQuestionIndex]);
    }
    if (state.isSoundEnabled) state.incorrectSound.play().catch(e => console.error("Error playing sound:", e));

    // --- NEW: Survival Mode Lives ---
    if (state.mode === 'survival' && !state.isEliminated) {
      state.lives--;
      updateHearts();
      showToast('ระวัง!', `เหลืออีก ${state.lives} ❤️`, '⚠️', 'error');
      if (state.lives <= 0) {
        state.isEliminated = true;
        showToast('Game Over', 'คุณเลือกใช้ชีวิตหมดแล้ว รอสรุปผลการแข่งขัน', '💀', 'error');
        setTimeout(() => showResults(), 1500);
      }
    }
  }

  disableHintButtonAfterAnswer();
  saveQuizState();

  // --- NEW: Update Lobby Score ---
  updateLobbyScore();

  showFeedback(isCorrect, currentQuestion.explanation, formattedCorrectAnswer);
  updateNextButtonAppearance('next');
  renderMath(elements.feedback);
}

function resetState() {
  teardownSimEmbeds(elements.feedbackContent);
  elements.nextBtn.classList.add("hidden");
  elements.skipBtn.classList.add("hidden");
  elements.feedback.classList.add("hidden");
  elements.feedbackContent.innerHTML = "";
  elements.feedback.className = "hidden mt-8 p-6 rounded-[2rem] anim-feedback-in shadow-lg border-2";
  elements.prevBtn.classList.add("hidden");
  while (elements.options.firstChild) {
    elements.options.removeChild(elements.options.firstChild);
  }
  // New: Hide hint section on reset
  if (elements.hintSection) elements.hintSection.classList.add("hidden");
  if (elements.hintText) {
    elements.hintText.classList.add("hidden");
    elements.hintText.innerHTML = "";
  }
  if (elements.hintBtn) {
    elements.hintBtn.classList.remove("hidden");
    elements.hintBtn.innerHTML = formatHintButtonHTML('แสดงคำใบ้');
  }
}

function selectAnswer(e) {
  if (elements.skipBtn) elements.skipBtn.classList.add("hidden");
  // Only stop the timer if it's a per-question timer.
  // The overall timer should keep running.
  if (state.timerMode === "perQuestion") {
    stopTimer();
  }
  const selectedBtn = e.currentTarget;
  const selectedValue = selectedBtn.dataset.optionValue.trim();
  // Safely get and trim the correct answer to prevent errors if it's not a string (e.g., null, undefined, number)
  const correctAnswerValue =
    state.shuffledQuestions[state.currentQuestionIndex]?.answer;
  const correctAnswer = (correctAnswerValue ?? "").toString().trim();
  const correct = selectedValue === correctAnswer;

  // Store the user's answer. This is the only time an answer is recorded for a question.
  state.userAnswers[state.currentQuestionIndex] = {
    question: state.shuffledQuestions[state.currentQuestionIndex]?.question,
    selectedAnswer: selectedValue,
    correctAnswer: correctAnswer,
    isCorrect: correct,
    explanation: state.shuffledQuestions[state.currentQuestionIndex]?.explanation || "",
    subCategory: state.shuffledQuestions[state.currentQuestionIndex]?.subCategory || 'ไม่มีหมวดหมู่',
    sourceQuizTitle: state.shuffledQuestions[state.currentQuestionIndex]?.sourceQuizTitle,
    sourceQuizCategory: state.shuffledQuestions[state.currentQuestionIndex]?.sourceQuizCategory,
    sim: state.shuffledQuestions[state.currentQuestionIndex]?.sim || null,
    // NEW: Track hint usage
    hintUsed: state.hintUsed || false
  };

  if (correct) {
    // SCORING UPDATE: Check if hint was used
    let points = 1;
    if (state.hintUsed) {
      points = -10; // Penalty for using hint (-10 XP)
      // Wait, user said "score reduced by 2".
      // Usually, a correct answer gives +1 score in this simple counter.
      // If the user means "points for this question", we need to know the base points.
      // But state.score is a simple counter of correct answers?
      // Let's check: elements.scoreCounter.textContent = `คะแนน: ${state.score}`;
      // Ah, elsewhere (gamification) it calculates XP based on correctness.
      // But here, state.score seems to be just "Number of Correct Answers".
      // If the user wants to reduce THE SCORE, maybe they mean XP?
      // "เพิ่มเงื่อนไขว่าถ้าใช้คำใบ้แล้วคะแนนที่ได้ของข้อนั้นจะลดลง 2 คะแนน"
      // If base score (count) is 1, reducing by 2 means -1? That's weird for a "Correct Count".
      // Let's assume they mean GAMIFICATION XP.
      // Standard points = 4 or 5 XP.
      // Penalty = -2 XP from that.

      // BUT, if they mean the simple `state.score` (which acts like a counter), maybe they want it to count less?
      // Let's assume they mean XP mostly, but for the visual counter, maybe just don't increment?
      // No, user said "score of that question reduced by 2".
      // Let's check gamification logic in `showResults`.
      // It calculates XP there.
      // So we need to store `hintUsed` in `state.userAnswers`.

    }
    state.score++; // Still counts as correct
    updateScoreCounterDisplay();
    if (!state.isRemedial) {
      state.game.incrementCorrectStreak();
      handleAnswerComboAndBoss(true, state.userAnswers[state.currentQuestionIndex]);
    }

    if (state.isSoundEnabled)
      state.correctSound
        .play()
        .catch((e) => console.error("Error playing sound:", e));
  } else {
    if (!state.isRemedial) {
      handleAnswerComboAndBoss(false, state.userAnswers[state.currentQuestionIndex]);
      state.game.resetCorrectStreak();
    }
    if (state.isSoundEnabled)
      state.incorrectSound
        .play()
        .catch((e) => console.error("Error playing sound:", e));

    // --- NEW: Survival Mode Lives ---
    if (state.mode === 'survival' && !state.isEliminated) {
      state.lives--;
      showToast('ระวัง!', `เหลืออีก ${state.lives} ❤️`, '⚠️', 'error');
      if (state.lives <= 0) {
        state.isEliminated = true;
        showToast('Game Over', 'คุณเลือกใช้ชีวิตหมดแล้ว รอสรุปผลการแข่งขัน', '💀', 'error');
        setTimeout(() => showResults(), 1500);
      }
    }
  }

  disableHintButtonAfterAnswer();
  saveQuizState();

  // --- NEW: Update Lobby Score ---
  updateLobbyScore();

  // Show feedback and disable all options
  showFeedback(
    correct,
    state.shuffledQuestions[state.currentQuestionIndex]?.explanation,
    correctAnswer
  );

  Array.from(elements.options.children).forEach((button) => {
    const isCorrectAnswer = button.dataset.optionValue.trim() === correctAnswer;
    const wasSelected = button === selectedBtn;

    // Remove hover effects since it's disabled
    button.classList.remove('hover:bg-white', 'dark:hover:bg-gray-700/60', 'hover:border-blue-500', 'dark:hover:border-blue-400', 'hover:shadow-lg', 'hover:bg-gray-100', 'dark:hover:bg-gray-700', 'dark:hover:border-blue-500');

    if (isCorrectAnswer && (!state.isRemedial || wasSelected)) {
      // Always highlight the correct answer in green (except wrong MCQ in remedial no-spoiler mode)
      button.classList.add('bg-green-100', 'dark:bg-green-900/30', 'border-green-500', 'dark:border-green-600', 'text-green-800', 'dark:text-green-300', 'anim-correct-pop');
    } else if (wasSelected) {
      // If this button was selected and it's not the correct one, highlight in red
      button.classList.add('bg-red-100', 'dark:bg-red-900/30', 'border-red-500', 'dark:border-red-600', 'text-red-800', 'dark:text-red-400', 'anim-shake');
    } else {
      // For other incorrect, unselected options, make them faded
      button.classList.add('opacity-60');
    }
    button.disabled = true;
  });

  elements.nextBtn.classList.remove("hidden");
  updateNextButtonAppearance('next');
  renderMath(elements.feedback); // Render math only in the new feedback element
}

function showFeedback(isCorrect, explanation, correctAnswer, userSelectedAnswer = null) {
  if (state.isRemedial) {
    if (isCorrect) {
      elements.feedbackContent.innerHTML = `<div class="flex items-center gap-3 mb-1"><span class="text-2xl">✅</span> <h3 class="font-black text-xl text-green-800 dark:text-green-300">บันทึกคำตอบแล้ว — ถูกต้อง!</h3></div><p class="text-sm text-green-700 dark:text-green-400 font-medium">เฉลยและคำอธิบายจะแสดงหลังจบการสอบซ่อม</p>`;
      elements.feedback.className = "mt-8 p-6 rounded-[2rem] anim-feedback-in shadow-xl border-2 bg-green-500/10 dark:bg-green-500/10 border-green-500/30 block";
    } else {
      elements.feedbackContent.innerHTML = `<div class="flex items-center gap-3 mb-1"><span class="text-2xl">❌</span> <h3 class="font-black text-xl text-red-800 dark:text-red-300">บันทึกคำตอบแล้ว — ยังไม่ถูกต้อง</h3></div><p class="text-sm text-red-700 dark:text-red-400 font-medium">ไม่แสดงเฉลยระหว่างสอบ (ดูเฉลยทั้งหมดได้หลังสอบเสร็จ · ใช้ไอเทมย้อนกลับเพื่อตอบใหม่ได้)</p>`;
      elements.feedback.className = "mt-8 p-6 rounded-[2rem] anim-feedback-in shadow-xl border-2 bg-red-500/10 dark:bg-red-500/10 border-red-500/30 block";
    }
    elements.feedback.classList.remove("hidden");
    return;
  }

  const explanationHtml = explanation
    ? explanation.replace(/\n/g, "<br>")
    : "";

  // Handle both string and array for correct answer display
  const correctAnswerDisplay = Array.isArray(correctAnswer) ? correctAnswer.join(', ') : (correctAnswer ?? '');

  if (isCorrect) {
    elements.feedbackContent.innerHTML = `<div class="flex items-center gap-3 mb-2"><span class="text-2xl">✨</span> <h3 class="font-black text-xl text-green-800 dark:text-green-300">ถูกต้องที่สุด!</h3></div>${explanationHtml ? `<div class="explanation-body text-green-800 dark:text-green-300 font-medium leading-relaxed mt-2">${explanationHtml}</div>` : ''}`;
    elements.feedback.className = "mt-8 p-6 rounded-[2rem] anim-feedback-in shadow-xl border-2 bg-green-500/10 dark:bg-green-500/10 border-green-500/30 block";
  } else {
    const selectedRaw = userSelectedAnswer ?? state.userAnswers[state.currentQuestionIndex]?.selectedAnswer;
    const rawSelectedDisplay = Array.isArray(selectedRaw)
      ? (selectedRaw.length > 0 ? selectedRaw.join(', ') : 'ไม่ได้ตอบ')
      : (selectedRaw !== null && selectedRaw !== undefined && String(selectedRaw).trim() !== '' ? String(selectedRaw) : 'ไม่ได้ตอบ');
    const currentQType = state.shuffledQuestions?.[state.currentQuestionIndex]?.type;
    const isFillInQuestion = currentQType === 'fill-in' || currentQType === 'fill-in-number';
    const selectedDisplay = isFillInQuestion ? escapeHtml(rawSelectedDisplay) : rawSelectedDisplay;

    const comparisonHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3 text-left">
        <div class="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
          <div class="text-[11px] font-black uppercase tracking-wide text-rose-600 dark:text-rose-300 mb-1">❌ คำตอบของคุณ</div>
          <div class="text-sm font-bold text-rose-900 dark:text-rose-100 break-words">${selectedDisplay}</div>
        </div>
        <div class="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
          <div class="text-[11px] font-black uppercase tracking-wide text-emerald-700 dark:text-emerald-300 mb-1">✅ คำตอบที่ถูกต้อง</div>
          <div class="text-sm font-bold text-emerald-900 dark:text-emerald-100 break-words">${correctAnswerDisplay}</div>
        </div>
      </div>`;

    elements.feedbackContent.innerHTML = `<div class="flex items-center gap-3 mb-2"><span class="text-2xl">💡</span> <h3 class="font-black text-xl text-rose-800 dark:text-rose-300">เกือบถูกแล้ว!</h3></div>${comparisonHtml}${explanationHtml ? `<div class="explanation-body text-gray-700 dark:text-gray-200 font-medium leading-relaxed mt-3 pt-3 border-t border-rose-200/70 dark:border-rose-800/40">${explanationHtml}</div>` : ''}`;
    elements.feedback.className = "mt-8 p-6 rounded-[2rem] anim-feedback-in shadow-xl border-2 bg-rose-500/10 dark:bg-rose-500/10 border-rose-500/30 block";
  }
  elements.feedback.classList.remove("hidden");
  renderMath(elements.feedbackContent);
  enhanceZoomableImages(elements.feedbackContent);

  if (!state.isRemedial) {
    const simConfig = state.shuffledQuestions?.[state.currentQuestionIndex]?.sim
      || state.userAnswers?.[state.currentQuestionIndex]?.sim
      || null;
    const simCard = simConfig ? createSimEmbedCard(simConfig, { isRemedial: false }) : null;
    if (simCard) {
      const qObj = state.shuffledQuestions?.[state.currentQuestionIndex] || state.userAnswers?.[state.currentQuestionIndex];
      simCard.dataset.simQuestionId = `${state.storageKey || 'quiz'}:${qObj?.number ?? state.currentQuestionIndex}`;
      simCard.dataset.simContext = 'feedback';
      elements.feedbackContent.appendChild(simCard);
    }
  }
}

function showNextQuestion() {
  // This function is now only called when we are certain there IS a next question.
  state.currentQuestionIndex++;
  showQuestion();
  saveQuizState();
}

/**
 * Central handler for the main action button (Next/Submit).
 */
function handleNextButtonClick() {
  const isAnswered = state.userAnswers[state.currentQuestionIndex] !== null;

  // If the current question is not answered, it must be a 'submit' action.
  if (!isAnswered) {
    const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];
    if (!currentQuestion) {
      showResults(); // Fallback
      return;
    }
    // Evaluate the answer based on type
    switch (currentQuestion.type) {
      case 'multiple-select':
        evaluateMultipleAnswer();
        break;
      case 'fill-in':
        evaluateFillInAnswer();
        break;
      case 'fill-in-number':
        evaluateFillInNumberAnswer();
        break;
      default:
        // This case should not be reached for a 'submit' button.
        // As a safe fallback, we'll just move on.
        console.warn(`handleNextButtonClick called for an unanswered question of unhandled type: ${currentQuestion.type}`);
        showNextQuestion();
        break;
    }
    return;
  }

  // If we reach here, the question has been answered.
  const isLastQuestion = state.currentQuestionIndex === state.shuffledQuestions.length - 1;

  const remedialPassedNow = state.isRemedial && evaluateRemedialStatus({
    shuffledQuestions: state.shuffledQuestions,
    userAnswers: state.userAnswers,
    score: state.score,
    passingScore: state.passingScore || 3,
    remedialRule: state.remedialRule,
    remedialFailedReason: state.remedialFailedReason,
  }).isPassed;
  if (isLastQuestion || remedialPassedNow) {
    showResults();
  } else {
    showNextQuestion();
  }
}

// --- New Previous Question Function ---
function showPreviousQuestion() {
  if (state.currentQuestionIndex > 0) {
    // We don't change the score here. The score is final once answered.
    state.currentQuestionIndex--;
    showQuestion();
    saveQuizState();
  }
}

// --- NEW: Function to display the final results screen ---
function showResults(isViewOnly = false) {
  stopTimer(); // Stop any running timers.
  detachRemedialProctoring();
  hideRemedialSplitOverlay();
  if (elements.question) elements.question.classList.remove('select-none');

  // --- NEW: Cleanup Lobby Listener ---
  // FIX: Don't remove listener yet if we are in Challenge Mode!
  // We need to keep listening for 'waiting' status to auto-restart.
  if (state.lobbyUnsubscribe && !state.isChallenge) {
    state.lobbyUnsubscribe();
    state.lobbyUnsubscribe = null;
  }

  // Release Wake Lock
  if (state.wakeLock) {
    state.wakeLock.release().then(() => {
      state.wakeLock = null;
    }).catch(e => console.warn('Wake Lock Release Error:', e));
  }

  setFloatingNav(false); // Deactivate the floating navigation bar

  // ROBUST SCORING: Calculate correct answers directly from the answers array
  // to ensure consistency with the chapter performance breakdown.
  const totalQuestions = state.shuffledQuestions.length;
  const answeredCount = state.userAnswers.filter(ans => ans !== null).length;
  const correctAnswers = state.userAnswers.filter(ans => ans && ans.isCorrect).length;
  const remedialStatus = state.isRemedial
    ? evaluateRemedialStatus({
        shuffledQuestions: state.shuffledQuestions,
        userAnswers: state.userAnswers,
        score: correctAnswers,
        passingScore: state.passingScore || 3,
        remedialRule: state.remedialRule,
        remedialFailedReason: state.remedialFailedReason,
      })
    : { isSplit: false, isPassed: false, passingScore: state.passingScore || 3 };
  const passTarget = remedialStatus.passingScore;
  const effectiveTotalForStats = (state.isRemedial && remedialStatus.isPassed && answeredCount > 0) ? answeredCount : totalQuestions;
  const incorrectAnswersCount = Math.max(0, effectiveTotalForStats - correctAnswers);
  const percentage = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

  state.isFinished = true;
  if (!isViewOnly || !state.finishedAtTimestamp) {
    state.finishedAtTimestamp = state.finishedAtTimestamp || Date.now();
  }

  // Sync state.score just in case it's used elsewhere
  state.score = correctAnswers;

  // Persist finished status immediately before gamification/DOM work so leaving early
  // or a downstream error can never leave a completed remedial exam stuck in-progress.
  if (!isViewOnly) {
    saveQuizState();
  }

  // Sync final scores to the multiplayer lobby
  updateLobbyScore();

  // --- REVISED Time Calculation ---
  // This new logic accurately tracks time spent, even across browser sessions.
  let timeTakenInSeconds;

  if (state.timerMode === 'overall' && state.initialTime > 0) {
    // For 'overall' mode, this is the most accurate measure.
    timeTakenInSeconds = state.initialTime - state.timeLeft;
  } else {
    // For other modes, use the accumulated time.
    const lastSessionDuration = state.sessionStartTime ? (Date.now() - state.sessionStartTime) / 1000 : 0;
    timeTakenInSeconds = (state.totalTimeSpent || 0) + lastSessionDuration;
  }

  timeTakenInSeconds = Math.max(0, timeTakenInSeconds); // Ensure no negative time

  const minutes = Math.floor(timeTakenInSeconds / 60);
  const seconds = Math.floor(timeTakenInSeconds % 60);
  const formattedTime = `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;

  const averageTimePerQuestion = effectiveTotalForStats > 0 ? (timeTakenInSeconds / effectiveTotalForStats).toFixed(1) : 0;
  const formattedAverageTime = `${averageTimePerQuestion} วิ/ข้อ`;

  // Calculate score by subcategory
  const categoryStats = state.userAnswers.reduce((acc, answer) => {
    if (!answer) return acc;
    const { main: mainCategory, specific: specificName } = getCategoryNames(answer.subCategory);

    // Ensure main category exists
    if (!acc[mainCategory]) {
      acc[mainCategory] = { correct: 0, total: 0, subcategories: {} };
    }

    // Increment total for the main category
    acc[mainCategory].total++;
    if (answer.isCorrect) {
      acc[mainCategory].correct++;
    }

    // Handle specific learning outcomes
    if (specificName) {
      if (!acc[mainCategory].subcategories[specificName]) {
        acc[mainCategory].subcategories[specificName] = { correct: 0, total: 0 };
      }
      acc[mainCategory].subcategories[specificName].total++;
      if (answer.isCorrect) {
        acc[mainCategory].subcategories[specificName].correct++;
      }
    } else {
      // Fallback for when there is no specific name
      const fallback = '—';
      if (!acc[mainCategory].subcategories[fallback]) {
        acc[mainCategory].subcategories[fallback] = { correct: 0, total: 0 };
      }
      acc[mainCategory].subcategories[fallback].total++;
      if (answer.isCorrect) {
        acc[mainCategory].subcategories[fallback].correct++;
      }
    }

    return acc;
  }, {});

  // --- Performance Analysis ---
  const performanceSummary = { best: null, worst: null };
  // Create a flat list of all specific subcategories with their stats.
  const allSubcategories = [];
  Object.values(categoryStats).forEach(mainCatData => {
    Object.entries(mainCatData.subcategories).forEach(([subName, subData]) => {
      // We only want to analyze specific, named subcategories.
      // The '—' is a placeholder for questions that only had a main category.
      if (subName !== '—' && subData.total > 0) {
        allSubcategories.push({
          name: subName,
          correct: subData.correct,
          total: subData.total,
        });
      }
    });
  });

  if (allSubcategories.length > 1) {
    // Calculate scores and sort subcategories by performance.
    const scoredSubcategories = allSubcategories.map(subCat => ({
      name: subCat.name,
      score: (subCat.correct / subCat.total) * 100,
    })).sort((a, b) => a.score - b.score);

    // Only populate the summary if the scores are actually different.
    if (scoredSubcategories[scoredSubcategories.length - 1].score > scoredSubcategories[0].score) {
      performanceSummary.best = scoredSubcategories[scoredSubcategories.length - 1].name;
      performanceSummary.worst = scoredSubcategories[0].name;
    }
  }

  // Get the appropriate message and icon based on the score (or remedial pass/fail)
  const resultInfo = getResultInfo(percentage, {
    isRemedial: state.isRemedial,
    correctAnswers,
    answeredCount,
    totalQuestions,
    passingScore: passTarget,
    remedialRule: state.remedialRule,
    remedialSplit: remedialStatus.isSplit ? remedialStatus : null,
    formattedTime,
    remedialFailedReason: state.remedialFailedReason,
    tabSwitchCount: state.tabSwitchCount || 0,
    awaySeconds: state.awaySeconds || 0,
  });

  // --- GAMIFICATION: Calculate XP and Check Badges ---
  let xpEarned = 0;
  let levelResult = null;

  let newBadges = [];
  let completedQuests = [];
  let newAchievements = [];
  let physicsXP = 0;
  let earthXP = 0;
  let hintPenaltyTotal = 0;
  let physicsHintPenalty = 0;
  let earthHintPenalty = 0;
  const topicXPs = {}; // NEW: Initialize topicXPs explicitly

  let xpBreakdown = null;
  // Only process Gamification if NOT in view-only mode
  if (!isViewOnly) {
    // NEW: Calculate correct answer types and XP via pure breakdown engine
    let correctTheory = 0;
    let correctCalculation = 0;
    const xpAnswerEntries = [];

    try {
      const game = state.game; // Use the instance from state
      const perkLevels = game?.state?.perkLevels || {};
      const theoryLvl = game?.getPerkLevel?.('theory_scholar') || 0;
      const calcLvl = game?.getPerkLevel?.('calc_master') || 0;
      const feverLvl = game?.getPerkLevel?.('fever_boost') || 0;

      state.userAnswers.forEach((ans, index) => {
        if (!ans) return;
        const question = state.shuffledQuestions[index];
        const qType = question?.type || '';
        const isComplex = Boolean(question && (qType === 'multiple-select' || qType === 'fill-in-number' || question.category === 'calculation'));

        // Calculate Topic XP & subject attribution
        let subCatStr = '';
        if (ans.subCategory) {
          if (typeof ans.subCategory === 'string') subCatStr = ans.subCategory;
          else if (ans.subCategory.main) {
            subCatStr = ans.subCategory.main + ' ' + (ans.subCategory.specific || '');
          }
        }
        subCatStr = subCatStr.toLowerCase();

        let isPhysics = false;
        let isEarth = false;

        if (ans.isCorrect) {
          const points = (qType === 'multiple-select' || qType === 'fill-in-number') ? 6 : 4;
          const comboMult = getFeverMultiplier(ans.comboAtAnswer || 0, feverLvl);
          const perkPct = isComplex
            ? (calcLvl >= 5 ? 30 : calcLvl * 5)
            : (theoryLvl >= 5 ? 30 : theoryLvl * 5);
          const scaledTopicPoints = Math.round(points * (comboMult + perkPct / 100) * (state.xpMultiplier || 1));

          if (isComplex) correctCalculation++;
          else correctTheory++;

          for (const [groupKey, groupDef] of Object.entries(PROFICIENCY_GROUPS)) {
            const keywords = groupDef.keywords || [];
            if (keywords.some(k => subCatStr.includes(k.toLowerCase()))) {
              topicXPs[groupDef.field] = (topicXPs[groupDef.field] || 0) + scaledTopicPoints;
              if (!topicXPs.groupCounts) topicXPs.groupCounts = {};
              topicXPs.groupCounts[groupKey] = (topicXPs.groupCounts[groupKey] || 0) + 1;
              if (groupDef.track === 'physics') isPhysics = true;
              if (groupDef.track === 'earth') isEarth = true;
            }
          }
        }

        // Determine primary subject (for physics/earth/hint attribution)
        let qCategory = 'General';
        if (ans.sourceQuizCategory) {
          qCategory = ans.sourceQuizCategory;
        } else if (ans.subCategory) {
          qCategory = typeof ans.subCategory === 'object' ? ans.subCategory.main : ans.subCategory;
        }
        const lowerCat = String(qCategory).toLowerCase();

        if (!isPhysics && (lowerCat.includes('physics') || lowerCat.includes('ฟิสิกส์') || lowerCat.includes('phy_') || lowerCat.includes('กลศาสตร์') || lowerCat.includes('ไฟฟ้า'))) {
          isPhysics = true;
        }
        if (!isEarth && (lowerCat.includes('earth') || lowerCat.includes('astronomy') || lowerCat.includes('space') || lowerCat.includes('โลก') || lowerCat.includes('ดาราศาสตร์') || lowerCat.includes('วิทย์โลก') || lowerCat.includes('ess_') || lowerCat.includes('ดารา'))) {
          isEarth = true;
        }
        if (isPhysics && isEarth) {
          if (lowerCat.includes('earth') || lowerCat.includes('โลก') || lowerCat.includes('dara') || lowerCat.includes('astro') || lowerCat.includes('ess_') || lowerCat.includes('geo') || lowerCat.includes('meteo') || lowerCat.includes('ocean')) {
            isPhysics = false;
          } else if (lowerCat.includes('physics') || lowerCat.includes('ฟิสิกส์') || lowerCat.includes('phy_') || lowerCat.includes('mechanic') || lowerCat.includes('electric')) {
            isEarth = false;
          }
        }

        xpAnswerEntries.push({
          isCorrect: Boolean(ans.isCorrect),
          isCalc: isComplex,
          type: qType,
          hintUsed: Boolean(ans.hintUsed),
          comboAtAnswer: ans.comboAtAnswer || 0,
          subject: isPhysics ? 'physics' : (isEarth ? 'earth' : 'general'),
        });
      });

      // Compute XP Breakdown BEFORE submit (no double-scaling on replay/cap)
      const preSubmitBreakdown = calculateQuizXPBreakdown({
        answers: xpAnswerEntries,
        perkLevels,
        xpMultiplier: state.xpMultiplier || 1,
        replayMultiplier: 1,
        dailyCustomCapReached: false,
      });

      // --- Prepare quest stats object ---
      const firstAnswer = state.userAnswers.find(a => a);
      let questCategory = 'General';
      if (firstAnswer) {
        if (firstAnswer.sourceQuizCategory) {
          questCategory = firstAnswer.sourceQuizCategory;
        } else if (firstAnswer.subCategory) {
          questCategory = typeof firstAnswer.subCategory === 'object' ? firstAnswer.subCategory.main : firstAnswer.subCategory;
        }
      }
      const questStats = {
        correctAnswers: correctAnswers,
        totalQuestions: totalQuestions,
        category: questCategory,
        percentage: percentage,
        correctTheory: correctTheory,
        correctCalculation: correctCalculation,
        theoryXP: preSubmitBreakdown.theoryXP,
        calculationXP: preSubmitBreakdown.calculationXP,
        itemsUsedCount: state.itemsUsedInQuiz || 0,
        quizId: state.storageKey,
        questionCount: totalQuestions,
        groupCounts: topicXPs.groupCounts || {},
        isCustomQuiz: state.isCustomQuiz
      };

      let result = null;
      if (!state.isRemedial) {
        result = game.submitQuizResult(preSubmitBreakdown.netXP, percentage, totalQuestions, state.isCustomQuiz, topicXPs, questStats);
        levelResult = { overall: result.overall, physics: result.physics, earth: result.earth };
        newBadges = result.newBadges || [];
        newAchievements = result.newAchievements || [];
        completedQuests = result.completedQuests || [];

        // Final display breakdown reflecting actual replay multiplier / daily custom cap
        xpBreakdown = calculateQuizXPBreakdown({
          answers: xpAnswerEntries,
          perkLevels,
          xpMultiplier: state.xpMultiplier || 1,
          replayMultiplier: result?.appliedReplayMultiplier ?? 1,
          dailyCustomCapReached: Boolean(result?.dailyCustomCapReached),
        });
        xpEarned = xpBreakdown.netXP;
        physicsXP = xpBreakdown.physicsXP;
        earthXP = xpBreakdown.earthXP;
      }

      // Play Sounds for Gamification
      if (state.isSoundEnabled && levelResult) {
        if (levelResult.overall?.leveledUp || levelResult.physics?.leveledUp || levelResult.earth?.leveledUp) {
          if (state.levelUpSound) {
            state.levelUpSound.currentTime = 0;
            state.levelUpSound.play().catch(e => console.warn("Could not play level up sound", e));
          }
        } else if (newBadges.length > 0) {
          if (state.badgeSound) {
            state.badgeSound.currentTime = 0;
            state.badgeSound.play().catch(e => console.warn("Could not play badge sound", e));
          }
        }
      }
    } catch (error) {
      console.error("Gamification error:", error);
    }
  } // Close if (!isViewOnly)

  // --- Show Toast Notifications ---
  if (levelResult?.overall?.leveledUp) {
    showToast('Level Up!', `ยินดีด้วย! เลเวลรวมของคุณคือ ${levelResult.overall.info.level}: ${levelResult.overall.info.title}`, '🎉', 'gold');
  }

  if (completedQuests.length > 0) {
    completedQuests.forEach(res => {
      showToast('ภารกิจประจำวันสำเร็จ!', `${res.quest.desc} (+${res.quest.xp} XP)`, '📜', 'gold');
    });
  }

  if (newAchievements.length > 0) {
    newAchievements.forEach(ach => {
      showToast('ปลดล็อกความสำเร็จ!', `${ach.title}: ${ach.desc}`, ach.icon, 'success');
    });
  }

  if (newBadges.length > 0) {
    newBadges.forEach(badge => {
      showToast('ได้รับเหรียญรางวัลใหม่', `${badge.name}`, badge.icon, 'success');
    });
  }

  // Prepare stats object for the layout builder
  const stats = {
    totalQuestions,
    answeredCount,
    totalScore: state.quizData.length,
    correctAnswers,
    incorrectAnswersCount,
    percentage,
    passingScore: passTarget,
    formattedTime,
    formattedAverageTime,
    performanceSummary,
    categoryStats,
    xpEarned,
    xpBreakdown,
    levelResult,
    newBadges,
    physicsXP,
    earthXP,
    remedialFailedReason: state.remedialFailedReason,
    tabSwitchCount: state.tabSwitchCount || 0,
    awaySeconds: state.awaySeconds || 0,
    splitScreenCount: state.splitScreenCount || 0,
    remedialXpSpent: state.remedialXpSpent || 0,
    remedialItemsUsed: state.remedialItemsUsed || [],
  };

  // Clean up old results and build the new layout
  cleanupResultsScreen();
  buildResultsLayout(resultInfo, stats);

  // Toggle Action Buttons based on Mode
  if (state.isChallenge) {
    elements.backToLobbyBtn?.classList.remove('hidden');
    // Bind click handler dynamically
    if (elements.backToLobbyBtn) {
      elements.backToLobbyBtn.onclick = async () => {
        try {
          const { challengeManager } = await import('./challenge-manager.js');
          challengeManager.reopenLobby();
          elements.resultScreen.classList.add('hidden');
        } catch (e) {
          console.error("Failed to re-open lobby:", e);
          if (state.lobbyId) window.location.href = `../index.html?lobby=${state.lobbyId}`;
        }
      };
    }

    // NEW: Host "Play Again" Button
    if (state.isHost) {
      const restartBtn = elements.restartBtn;
      if (restartBtn) {
        restartBtn.classList.remove('hidden');
        restartBtn.textContent = '🔄 เริ่มใหม่ทั้งห้อง (Host Reset)';
        // Change color to differentiate
        restartBtn.className = "w-full sm:w-auto flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-3 px-6 rounded-lg text-lg transition duration-300 shadow-md hover:shadow-lg";

        restartBtn.onclick = async () => {
          if (confirm('คุณต้องการรีเซ็ตห้องเพื่อเริ่มเล่นใหม่หรือไม่? ผู้เล่นทุกคนจะถูกดึงกลับไปที่ห้อง Lobby')) {
            try {
              const { challengeManager } = await import('./challenge-manager.js');
              await challengeManager.resetLobby();
              elements.resultScreen.classList.add('hidden');
            } catch (e) {
              console.error(e);
              showToast('Error', 'Failed to reset lobby', '❌');
            }
          }
        };
      }
    } else {
      // Client: Hide restart button strictly
      elements.restartBtn?.classList.add('hidden');
    }

  } else {
    if (state.isRemedial) {
      // Never allow retrying the exact same 5 remedial questions after viewing solutions
      elements.restartBtn?.classList.add('hidden');
    } else {
      elements.restartBtn?.classList.remove('hidden');
      // Restore default text and style matching quiz/index.html
      if (elements.restartBtn) {
        elements.restartBtn.textContent = 'ทำแบบทดสอบอีกครั้ง';
        elements.restartBtn.className = "w-full sm:w-auto flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black py-4 px-6 rounded-2xl text-lg transition duration-300 shadow-xl shadow-blue-500/20 active:scale-95";
        elements.restartBtn.onclick = null; // Remove dynamic handler to fallback to default or re-bind default in bindEventListeners
      }
    }
    elements.backToLobbyBtn?.classList.add('hidden');
  }

  // Switch to the result screen
  switchScreen(elements.resultScreen);

  // Celebrate only on strong scores or passing remedial mode (and never if disqualified)
  const shouldCelebrate = state.isRemedial
    ? remedialStatus.isPassed
    : (percentage >= 75);
  if (shouldCelebrate) {
    triggerConfetti();
  }

  // Save the final state. This is important for the 'view results' feature.
  saveQuizState();

  // Update timestamp to invalidate profile chart cache
  localStorage.setItem('last_quiz_completed_timestamp', new Date().getTime());
}

/**
 * Triggers a celebratory confetti effect for 3 seconds.
 * This creates a festive explosion of confetti from both sides of the screen.
 */
let confettiLoadPromise = null;

function ensureConfettiLoaded() {
  if (typeof window !== 'undefined' && typeof window.confetti === 'function') {
    return Promise.resolve(window.confetti);
  }
  if (typeof confetti === 'function') {
    return Promise.resolve(confetti);
  }
  if (!confettiLoadPromise) {
    confettiLoadPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-confetti-loader="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.confetti), { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.2/dist/confetti.browser.min.js';
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.dataset.confettiLoader = 'true';
      script.onload = () => resolve(window.confetti);
      script.onerror = (err) => reject(err);
      document.head.appendChild(script);
    });
  }
  return confettiLoadPromise;
}

async function triggerConfetti() {
  let confettiFn = typeof confetti === 'function' ? confetti : (typeof window !== 'undefined' ? window.confetti : null);
  if (typeof confettiFn !== 'function') {
    try {
      confettiFn = await ensureConfettiLoaded();
    } catch (e) {
      console.warn("Confetti library failed to load.", e);
      return;
    }
  }
  if (typeof confettiFn !== 'function') return;

  const duration = 3 * 1000; // 3 seconds
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

  function randomInRange(min, max) {
    return Math.random() * (max - min) + min;
  }

  const interval = setInterval(function () {
    const timeLeft = animationEnd - Date.now();

    if (timeLeft <= 0) {
      return clearInterval(interval);
    }

    const particleCount = 50 * (timeLeft / duration);
    // shoot from the left and right
    confettiFn(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
    confettiFn(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
  }, 250);
}

// --- Result Screen Helpers ---

/**
 * Determines the appropriate result message object based on score percentage or remedial pass/fail criteria.
 * @param {number} percentage The user's score percentage.
 * @param {object} [options] Optional remedial mode details.
 * @returns {object} The result message object with optional circle overrides.
 */
export function getResultInfo(percentage, options = {}) {
  if (options && options.isRemedial) {
    const passingScore = Number(options.passingScore) || 3;
    const correct = Number(options.correctAnswers ?? 0);
    const answered = Number(options.answeredCount ?? 0);
    const total = Number(options.totalQuestions ?? 5);
    const timeSuffix = options.formattedTime ? ` · ใช้เวลา ${options.formattedTime}` : '';

    if (options.remedialFailedReason === 'abandoned') {
      return {
        title: "ไม่ผ่านการสอบซ่อม (ยุติการสอบก่อนกำหนด)",
        message: "คุณได้ยุติรอบการสอบซ่อมนี้ก่อนกำหนดเพื่อเริ่มต้นรอบใหม่ (ไม่เปิดเฉลยข้อที่ยังไม่ได้ทำ)",
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>`,
        colorClass: "text-rose-600",
        circlePercent: 0,
        circleMainText: "ไม่ผ่าน",
        circleSubText: "ยุติก่อนกำหนด",
        circleColorClass: "text-rose-600",
        isPassed: false,
      };
    }

    if (options.remedialFailedReason === 'away_time_limit') {
      const awaySec = Math.round(Number(options.awaySeconds) || 0);
      return {
        title: "ไม่ผ่านการสอบซ่อม (ออกนอกหน้าจอนานเกินกำหนด)",
        message: `ระบบตรวจพบการออกนอกหน้าจอ/ปิดแท็บสะสม ${awaySec} วินาที (เกินเกณฑ์ ${REMEDIAL_MAX_AWAY_SECONDS} วินาที) จึงปรับเป็นไม่ผ่านอัตโนมัติ กรุณาสร้างชุดสอบซ่อมใหม่`,
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>`,
        colorClass: "text-rose-600",
        circlePercent: 0,
        circleMainText: "ไม่ผ่าน",
        circleSubText: `ออกนอกจอเกิน ${REMEDIAL_MAX_AWAY_SECONDS} วิ`,
        circleColorClass: "text-rose-600",
        isPassed: false,
      };
    }

    if (options.remedialFailedReason === 'tab_switch_limit') {
      const switchCount = Number(options.tabSwitchCount) || (REMEDIAL_MAX_TAB_SWITCHES + 1);
      return {
        title: "ไม่ผ่านการสอบซ่อม (สลับหน้าจอเกินกำหนด)",
        message: `ระบบตรวจพบการสลับหน้าจอ/แบ่งจอ ${switchCount} ครั้ง (เกินเกณฑ์ ${REMEDIAL_MAX_TAB_SWITCHES} ครั้ง) จึงปรับเป็นไม่ผ่านอัตโนมัติ กรุณาสร้างชุดสอบซ่อมใหม่`,
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>`,
        colorClass: "text-rose-600",
        circlePercent: 0,
        circleMainText: "ไม่ผ่าน",
        circleSubText: `สลับหน้าจอเกิน ${REMEDIAL_MAX_TAB_SWITCHES} ครั้ง`,
        circleColorClass: "text-rose-600",
        isPassed: false,
      };
    }

    const isSplit = Boolean(options.remedialRule?.mode === 'split' || options.remedialSplit?.isSplit);
    const split = options.remedialSplit || null;
    const isPassed = isSplit && split
      ? (split.mcqCorrect >= split.mcqPass && split.fillInCorrect >= split.fillInPass)
      : correct >= passingScore;

    if (isPassed) {
      const msgText = isSplit && split
        ? `ผ่านเกณฑ์ครบทั้งสองส่วน: ข้อกา ${split.mcqCorrect}/${split.mcqTotal} (เกณฑ์ ${split.mcqPass}) · ข้อเขียน ${split.fillInCorrect}/${split.fillInTotal} (เกณฑ์ ${split.fillInPass})${timeSuffix}`
        : `ตอบถูกครบเกณฑ์ ${correct}/${passingScore} ข้อ (ทำไป ${answered} จาก ${total} ข้อ${timeSuffix})`;
      const subText = isSplit && split
        ? `กา ${split.mcqCorrect}/${split.mcqPass} · เขียน ${split.fillInCorrect}/${split.fillInPass} (ครบเกณฑ์)`
        : `${correct}/${passingScore} ข้อ (ครบเกณฑ์)`;
      return {
        title: "ผ่านการสอบซ่อมแล้ว!",
        message: msgText,
        icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>`,
        colorClass: "text-emerald-500",
        circlePercent: 100,
        circleMainText: "ผ่าน",
        circleSubText: subText,
        circleColorClass: "text-emerald-500",
        isPassed: true,
      };
    }

    const failMsgText = isSplit && split
      ? `ข้อกา ${split.mcqCorrect}/${split.mcqTotal} (ต้องการ ≥ ${split.mcqPass}) · ข้อเขียน ${split.fillInCorrect}/${split.fillInTotal} (ต้องการ ≥ ${split.fillInPass}) ลองทบทวนเฉลยแล้วสอบใหม่อีกครั้งนะ`
      : `ทำถูก ${correct}/${total} ข้อ (ต้องการอย่างน้อย ${passingScore} ข้อ) ลองทบทวนเฉลยแล้วสอบใหม่อีกครั้งนะ`;
    const failMainText = isSplit && split
      ? `${split.mcqCorrect}/${split.mcqPass} | ${split.fillInCorrect}/${split.fillInPass}`
      : `${correct}/${passingScore}`;
    const failPct = isSplit && split
      ? Math.min(100, Math.round(((Math.min(split.mcqCorrect, split.mcqPass) + Math.min(split.fillInCorrect, split.fillInPass)) / (split.mcqPass + split.fillInPass)) * 100))
      : Math.min(100, Math.round((correct / passingScore) * 100));
    return {
      title: "ยังไม่ผ่านเกณฑ์สอบซ่อม",
      message: failMsgText,
      icon: `<svg xmlns="http://www.w3.org/2000/svg" class="h-14 w-14 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>`,
      colorClass: "text-rose-500",
      circlePercent: failPct,
      circleMainText: failMainText,
      circleSubText: isSplit ? "ยังไม่ครบเกณฑ์ทั้ง 2 ส่วน" : "ยังไม่ถึงเกณฑ์ผ่าน",
      circleColorClass: "text-rose-500",
      isPassed: false,
    };
  }

  if (percentage >= 100) {
    return config.resultMessages.perfect;
  } else if (percentage >= 90) {
    return config.resultMessages.excellent;
  } else if (percentage >= 75) {
    return config.resultMessages.great;
  } else if (percentage >= 50) {
    return config.resultMessages.good;
  }
  return config.resultMessages.effort;
}

/**
 * Cleans up the result screen by hiding static elements and removing old dynamic layouts.
 * This prevents element duplication when restarting a quiz.
 */
function cleanupResultsScreen() {
  if (resultChartThemeObserver) {
    resultChartThemeObserver.disconnect();
    resultChartThemeObserver = null;
  }
  if (resultCategoryChartInstance) {
    resultCategoryChartInstance.destroy();
    resultCategoryChartInstance = null;
  }
  // Remove any previously generated layouts to prevent duplication.
  document.getElementById("modern-results-layout")?.remove();
}

/**
 * Creates a compact, icon-based stat item for the results screen.
 * @param {string|number} value The main value to display.
 * @param {string} label The text label for the stat.
 * @param {string} icon SVG string for the icon.
 * @param {string} theme The color theme ('green', 'red', 'blue', 'gray').
 * @returns {HTMLElement} The stat item element.
 */
function createStatItem(value, label, icon, theme) {
  const themeClasses = {
    green: {
      bg: "bg-green-100 dark:bg-green-900/40",
      text: "text-green-700 dark:text-green-300",
    },
    red: {
      bg: "bg-red-100 dark:bg-red-900/40",
      text: "text-red-700 dark:text-red-300",
    },
    blue: {
      bg: "bg-blue-100 dark:bg-blue-900/40",
      text: "text-blue-700 dark:text-blue-300",
    },
    purple: {
      bg: "bg-purple-100 dark:bg-purple-900/40",
      text: "text-purple-700 dark:text-purple-400",
    },
    gray: {
      bg: "bg-gray-100 dark:bg-gray-700/60",
      text: "text-gray-700 dark:text-gray-300",
    },
  };
  const classes = themeClasses[theme] || themeClasses.gray;

  const item = document.createElement("div");
  item.className = "flex items-center gap-3";
  item.innerHTML = `
        <div class="flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${classes.bg} ${classes.text} shadow-inner">
            ${icon}
        </div>
        <div>
            <p class="text-lg font-bold text-gray-800 dark:text-gray-200">${value}</p>
            <p class="text-sm text-gray-500 dark:text-gray-400">${label}</p>
        </div>
    `;
  return item;
}

let chartJsLoadPromise = null;

function ensureChartJsLoaded() {
  if (typeof Chart !== 'undefined') return Promise.resolve(window.Chart);
  if (!chartJsLoadPromise) {
    chartJsLoadPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-chartjs-loader="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.Chart), { once: true });
        existing.addEventListener('error', reject, { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.dataset.chartjsLoader = 'true';
      script.onload = () => resolve(window.Chart);
      script.onerror = (err) => reject(err);
      document.head.appendChild(script);
    });
  }
  return chartJsLoadPromise;
}

/**
 * Renders a horizontal bar chart showing the score for each main category in the results.
 * @param {object} categoryStats - The stats object grouped by category.
 */
async function renderResultCategoryChart(categoryStats) {
  const chartCanvas = document.getElementById('result-category-chart');
  if (!chartCanvas) return;

  if (typeof Chart === 'undefined') {
    try {
      await ensureChartJsLoaded();
    } catch (e) {
      console.warn("Chart.js failed to load. Skipping chart rendering.", e);
      return;
    }
  }

  if (typeof Chart === 'undefined' || !document.body.contains(chartCanvas)) {
    return;
  }

  if (resultChartThemeObserver) {
    resultChartThemeObserver.disconnect();
    resultChartThemeObserver = null;
  }
  if (resultCategoryChartInstance) {
    resultCategoryChartInstance.destroy();
    resultCategoryChartInstance = null;
  }

  const getChartThemeColors = () => {
    const isDark = document.documentElement.classList.contains('dark');
    return {
      text: isDark ? '#d1d5db' : '#374151',
      grid: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)'
    };
  };

  try {
    const ctx = chartCanvas.getContext('2d');
    const themeColors = getChartThemeColors();

    const chartData = [];
    Object.entries(categoryStats).forEach(([mainName, mainData]) => {
      // Use Main Category (Chapter) stats directly
      chartData.push({ label: mainName, correct: mainData.correct, total: mainData.total });
    });

    const sortedData = chartData.sort((a, b) => a.label.localeCompare(b.label, 'th'));

    // Wrap labels for better display
    const labels = sortedData.map(d => wrapLabel(d.label, 35));
    const scores = sortedData.map(d => d.total > 0 ? (d.correct / d.total) * 100 : 0);

    resultCategoryChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'คะแนน (%)',
          data: scores,
          backgroundColor: scores.map(score => score >= 75 ? 'rgba(34, 197, 94, 0.7)' : score >= 50 ? 'rgba(245, 158, 11, 0.7)' : 'rgba(239, 68, 68, 0.7)'),
          borderColor: scores.map(score => score >= 75 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626'),
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            grid: {
              color: themeColors.grid
            },
            ticks: {
              color: themeColors.text,
              callback: value => value + '%'
            }
          },
          y: {
            grid: {
              color: themeColors.grid
            },
            ticks: {
              color: themeColors.text,
              font: { family: "'Kanit', sans-serif", size: 11 },
              autoSkip: false,
              maxRotation: 0,
              padding: 5
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: context => {
                const data = sortedData[context.dataIndex];
                return `คะแนน: ${context.raw.toFixed(1)}% (${data.correct}/${data.total} ข้อ)`;
              }
            }
          }
        }
      }
    });

    if (typeof MutationObserver !== 'undefined') {
      resultChartThemeObserver = new MutationObserver(() => {
        if (!resultCategoryChartInstance || !document.body.contains(chartCanvas)) return;
        const nextColors = getChartThemeColors();
        const { x, y } = resultCategoryChartInstance.options.scales;
        if (x?.ticks) x.ticks.color = nextColors.text;
        if (x?.grid) x.grid.color = nextColors.grid;
        if (y?.ticks) y.ticks.color = nextColors.text;
        if (y?.grid) y.grid.color = nextColors.grid;
        resultCategoryChartInstance.update('none');
      });
      resultChartThemeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
  } catch (error) {
    console.error("Error rendering chart:", error);
  }
}

/**
 * Builds the modern, responsive layout for the result screen.
 * @param {object} resultInfo The object containing the title, message, and icon for the result.
 * @param {object} stats An object with all calculated statistics (scores, percentage, time).
 */
function buildResultsLayout(resultInfo, stats) {
  const layoutContainer = document.createElement("div");
  layoutContainer.id = "modern-results-layout";
  layoutContainer.className =
    "w-full max-w-4xl mx-auto flex flex-col items-center gap-8 mt-8 mb-6 px-4";

  // --- 1. Message Area (Icon, Title, Message) ---
  const messageContainer = document.createElement("div");
  messageContainer.className = "text-center";
  messageContainer.innerHTML = `
        <div class="w-16 h-16 mx-auto mb-3 flex items-center justify-center ${resultInfo.colorClass}">${resultInfo.icon}</div>
        <h2 class="text-3xl font-bold text-gray-800 dark:text-gray-100">${resultInfo.title}</h2>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">จากชุดข้อสอบ: <span class="font-semibold">${escapeHtml(state.quizTitle)}</span></p>
        <p class="mt-2 text-lg text-gray-600 dark:text-gray-300">${resultInfo.message}</p>
    `;

  layoutContainer.appendChild(messageContainer);

  // --- 2. Data Container (for Circle + Stats) ---
  const dataContainer = document.createElement("div");
  dataContainer.className =
    "w-full grid grid-cols-1 md:grid-cols-2 items-center gap-8 p-6 bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700";

  // --- 2a. Progress Circle ---
  const circlePercent = resultInfo.circlePercent ?? stats.percentage;
  const circleMainText = resultInfo.circleMainText ?? `${stats.percentage}%`;
  const circleSubText = resultInfo.circleSubText ?? "คะแนนรวม";
  const circleColorClass = resultInfo.circleColorClass ?? "text-blue-500";
  const progressContainer = document.createElement("div");
  progressContainer.className = "relative w-40 h-40 mx-auto flex-shrink-0";
  progressContainer.innerHTML = `
        <svg class="w-full h-full" viewBox="0 0 36 36">
            <path class="text-gray-200 dark:text-gray-700"
                stroke="currentColor" stroke-width="2.5" fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            <path data-role="progress-ring" class="${circleColorClass}"
                stroke="currentColor" stroke-width="2.5" fill="none"
                stroke-linecap="round"
                stroke-dasharray="0, 100"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span class="text-3xl sm:text-4xl font-bold text-gray-700 dark:text-gray-200 tabular-nums">${escapeHtml(circleMainText)}</span>
            <span class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">${escapeHtml(circleSubText)}</span>
        </div>
    `;
  dataContainer.appendChild(progressContainer);

  // Animate the circle
  setTimeout(() => {
    const circlePath = progressContainer.querySelector('path[data-role="progress-ring"]');
    if (circlePath) {
      circlePath.style.transition = "stroke-dasharray 1s ease-out";
      circlePath.style.strokeDasharray = `${circlePercent}, 100`;
    }
  }, 100);

  // --- 2b. Stats List ---
  const statsContainer = document.createElement("div");
  statsContainer.className = "grid grid-cols-2 gap-x-4 gap-y-5 w-full";

  // Define icons for stats
  const icons = {
    correct: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>`,
    incorrect: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>`,
    time: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd" /></svg>`,
    total: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a1 1 0 100 2h16a1 1 0 100-2H2zM5 15a1 1 0 110 2h10a1 1 0 110-2H5z" /></svg>`,
  };

  // Programmatically create and append stat items
  statsContainer.appendChild(
    createStatItem(stats.correctAnswers, "คำตอบถูก", icons.correct, "green")
  );
  statsContainer.appendChild(
    createStatItem(
      stats.incorrectAnswersCount,
      "คำตอบผิด",
      icons.incorrect,
      "red"
    )
  );

  statsContainer.appendChild(
    createStatItem(stats.formattedTime, "เวลาที่ใช้", icons.time, "blue")
  );
  statsContainer.appendChild(
    createStatItem(stats.formattedAverageTime, "เฉลี่ยต่อข้อ", icons.time, "purple")
  );

  dataContainer.appendChild(statsContainer);
  layoutContainer.appendChild(dataContainer);

  // --- Remedial Proof Card (screenshot-friendly for teacher verification) ---
  if (state.isRemedial) {
    const isPassed = Boolean(resultInfo.isPassed);
    const isDisqualified = stats.remedialFailedReason === 'tab_switch_limit' || stats.remedialFailedReason === 'away_time_limit';
    const user = authManager?.currentUser || null;
    const verifiedSchool = isSchoolEmail(user);
    const identityText = user
      ? `${user.displayName || 'ผู้เรียน'} (${user.email || 'ไม่มีอีเมล'})`
      : 'ผู้ใช้งานทั่วไป (Guest — ยังไม่ได้ล็อกอิน @promma.ac.th)';
    const finishedAt = new Date(state.finishedAtTimestamp || Date.now()).toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const refId = state.customId || state.storageKey || '-';
    const tabSwitches = Number(stats.tabSwitchCount ?? state.tabSwitchCount) || 0;
    const awaySeconds = Math.round(Number(stats.awaySeconds ?? state.awaySeconds) || 0);
    const splitCount = Number(stats.splitScreenCount ?? state.splitScreenCount) || 0;
    const xpSpent = Number(stats.remedialXpSpent ?? state.remedialXpSpent) || 0;
    const itemsUsedArr = Array.isArray(stats.remedialItemsUsed) ? stats.remedialItemsUsed : (state.remedialItemsUsed || []);
    const statusLabel = stats.remedialFailedReason === 'abandoned'
      ? 'ไม่ผ่านเกณฑ์ (ยุติการสอบก่อนกำหนด)'
      : (stats.remedialFailedReason === 'away_time_limit'
        ? 'ไม่ผ่านเกณฑ์ (ออกนอกจอนานเกินกำหนด)'
        : (stats.remedialFailedReason === 'tab_switch_limit'
          ? 'ไม่ผ่านเกณฑ์ (สลับหน้าจอเกินกำหนด)'
          : (isPassed ? 'ผ่านเกณฑ์' : 'ยังไม่ผ่านเกณฑ์')));

    const proofCard = document.createElement('div');
    proofCard.id = 'remedial-proof-card';
    proofCard.className = `w-full max-w-2xl mx-auto p-5 rounded-xl border-2 shadow-sm text-left ${
      isPassed
        ? 'bg-emerald-50/90 dark:bg-emerald-900/20 border-emerald-400 dark:border-emerald-600/60'
        : 'bg-rose-50/90 dark:bg-rose-900/20 border-rose-300 dark:border-rose-600/60'
    }`;
    proofCard.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span class="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">บัตรหลักฐานผลการสอบซ่อม</span>
        <span class="px-3 py-0.5 rounded-full text-xs font-extrabold ${
          isPassed
            ? 'bg-emerald-600 text-white'
            : 'bg-rose-600 text-white'
        }">${statusLabel}</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-800 dark:text-gray-100">
        <div><span class="text-gray-500 dark:text-gray-400">ชุดสอบซ่อม:</span> <span class="font-semibold">${escapeHtml(state.quizTitle)}</span></div>
        <div><span class="text-gray-500 dark:text-gray-400">รหัสอ้างอิง:</span> <span class="font-mono text-xs font-semibold">${escapeHtml(refId)}</span></div>
        <div class="sm:col-span-2"><span class="text-gray-500 dark:text-gray-400">ผู้สอบ:</span> <span class="font-semibold ${verifiedSchool ? '' : 'text-amber-700 dark:text-amber-300'}">${escapeHtml(identityText)}</span></div>
        <div><span class="text-gray-500 dark:text-gray-400">ผลการทำ:</span> <span class="font-semibold tabular-nums">ทำไป ${stats.answeredCount ?? stats.correctAnswers}/${stats.totalQuestions} ข้อ · ถูก ${stats.correctAnswers} ข้อ</span></div>
        <div><span class="text-gray-500 dark:text-gray-400">เวลาที่ใช้:</span> <span class="font-semibold tabular-nums">${escapeHtml(stats.formattedTime)}</span></div>
        <div class="sm:col-span-2"><span class="text-gray-500 dark:text-gray-400">บันทึกเมื่อ:</span> <span class="font-semibold">${escapeHtml(finishedAt)}</span></div>
        <div class="sm:col-span-2"><span class="text-gray-500 dark:text-gray-400">ประวัติการคุมสอบ:</span> <span class="font-semibold tabular-nums ${tabSwitches > 0 || awaySeconds > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}">สลับหน้าจอ ${tabSwitches}/${REMEDIAL_MAX_TAB_SWITCHES} ครั้ง (หายไป ${awaySeconds}/${REMEDIAL_MAX_AWAY_SECONDS} วิ) · แบ่งจอ ${splitCount} ครั้ง</span></div>
        <div class="sm:col-span-2"><span class="text-gray-500 dark:text-gray-400">ตัวช่วยและ XP:</span> <span class="font-semibold tabular-nums">ใช้ไอเทม ${itemsUsedArr.length} ชิ้น · หัก XP จริง ${xpSpent} XP (ตอบถูกไม่เพิ่ม XP)</span></div>
      </div>
      <p class="mt-3 pt-2 border-t border-gray-300/60 dark:border-gray-600/50 text-xs text-gray-600 dark:text-gray-300">
        โหมดสอบซ่อมไม่เปิดเฉลยระหว่างสอบและไม่เพิ่ม XP เมื่อตอบถูก — สามารถกด "ทบทวนข้อที่ผิด" เพื่อดูเฉลยทั้งหมดได้หลังสอบเสร็จ
      </p>
    `;
    layoutContainer.appendChild(proofCard);
  }

  // --- NEW: XP Breakdown Section with Animation ---
  const showXpPanel = !state.isRemedial && (stats.xpEarned > 0 || (stats.xpBreakdown && (stats.xpBreakdown.baseXP > 0 || stats.xpBreakdown.hintPenaltyXP > 0)));
  if (showXpPanel) {
    const xpSection = document.createElement('div');
    xpSection.className = "w-full max-w-2xl mx-auto p-4 bg-white dark:bg-gray-800/50 rounded-xl border border-blue-100 dark:border-gray-700 shadow-sm overflow-hidden";
    xpSection.innerHTML = `<h3 class="text-center text-gray-500 dark:text-gray-400 font-kanit mb-4 text-sm">ค่าประสบการณ์ที่ได้รับ (XP)</h3>`;

    const xpGrid = document.createElement('div');
    xpGrid.className = "flex justify-center items-start gap-4 sm:gap-8";

    const items = [
      {
        label: 'รวม',
        value: stats.xpEarned,
        color: 'text-blue-600 dark:text-blue-400',
        progress: stats.levelResult?.overall?.info,
        progressColor: 'bg-blue-500',
        delay: 0
      },
    ];

    if (stats.physicsXP > 0) items.push({
      label: 'สายฟิสิกส์',
      value: stats.physicsXP,
      color: 'text-purple-600 dark:text-purple-400',
      progress: stats.levelResult?.physics?.info || stats.levelResult?.physics, // Robustness check
      progressColor: 'bg-purple-500',
      delay: 150
    });
    if (stats.earthXP > 0) items.push({
      label: 'สายวิทย์โลก',
      value: stats.earthXP,
      color: 'text-teal-600 dark:text-teal-400',
      progress: stats.levelResult?.earth?.info || stats.levelResult?.earth,
      progressColor: 'bg-teal-500',
      delay: 300
    });

    items.forEach(item => {
      const el = document.createElement('div');
      el.className = "flex flex-col items-center transform scale-0 transition-transform duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) w-28";

      let progressBarHtml = '';
      if (item.progress && item.progress.nextLevelXP) {
        const xpNeeded = item.progress.nextLevelXP - item.progress.currentXP;
        progressBarHtml = `
                <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-2">
                    <div class="${item.progressColor} h-1.5 rounded-full" style="width: ${item.progress.progressPercent}%"></div>
                </div>
                <span class="text-[10px] text-gray-400 dark:text-gray-500 mt-1">อีก ${xpNeeded.toLocaleString()} XP</span>
            `;
      } else if (item.progress) { // Max level case
        progressBarHtml = `
                <div class="w-full bg-yellow-400 rounded-full h-1.5 mt-2"></div>
                <span class="text-[10px] text-yellow-500 mt-1 font-bold">MAX LEVEL</span>
            `;
      }

      el.innerHTML = `
            <span class="text-3xl font-bold ${item.color}">+${item.value}</span>
            <span class="text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">${item.label}</span>
            ${progressBarHtml}
        `;
      xpGrid.appendChild(el);

      // Trigger animation
      setTimeout(() => el.classList.remove('scale-0'), 100 + item.delay);
    });

    xpSection.appendChild(xpGrid);

    if (stats.xpBreakdown) {
      const b = stats.xpBreakdown;
      const rows = [
        { label: 'แต้มพื้นฐาน', value: `+${b.baseXP} XP`, cls: 'text-gray-700 dark:text-gray-200' },
      ];
      if (b.comboBonusXP > 0) {
        rows.push({ label: `โบนัส Combo Fever (สูงสุด ${b.maxCombo} ข้อ)`, value: `+${b.comboBonusXP} XP`, cls: 'text-amber-700 dark:text-amber-400' });
      }
      if (b.perkBonusXP > 0) {
        rows.push({ label: 'โบนัสสกิลติดตัว (Perks)', value: `+${b.perkBonusXP} XP`, cls: 'text-purple-700 dark:text-purple-400' });
      }
      if (b.itemBonusXP > 0) {
        rows.push({ label: `ตัวคูณไอเทม x${b.xpMultiplier}`, value: `+${b.itemBonusXP} XP`, cls: 'text-cyan-700 dark:text-cyan-400' });
      }
      if (b.hintPenaltyXP > 0) {
        rows.push({ label: 'หักค่าเปิดคำใบ้', value: `-${b.hintPenaltyXP} XP`, cls: 'text-red-700 dark:text-red-400' });
      }
      if (b.dailyCustomCapReached) {
        rows.push({ label: 'ครบโควตาควิซสร้างเองรายวัน (0%)', value: `-${b.replayReductionXP} XP`, cls: 'text-red-700 dark:text-red-400' });
      } else if (b.replayMultiplier < 1) {
        const pct = Math.round(b.replayMultiplier * 100);
        rows.push({ label: `อัตราทำซ้ำรายวัน (${pct}%)`, value: `-${b.replayReductionXP} XP`, cls: 'text-orange-700 dark:text-orange-400' });
      }

      const detailList = document.createElement('div');
      detailList.id = 'xp-breakdown-details';
      detailList.className = 'mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/70 space-y-1.5 text-xs font-sarabun tabular-nums';
      detailList.innerHTML = rows.map(r => `
        <div class="flex items-center justify-between gap-2">
          <span class="text-gray-600 dark:text-gray-400">${r.label}</span>
          <span class="font-bold ${r.cls}">${r.value}</span>
        </div>
      `).join('') + `
        <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-gray-200 dark:border-gray-700 text-sm font-kanit">
          <span class="font-bold text-gray-800 dark:text-gray-100">รวม XP สุทธิ</span>
          <span class="font-extrabold text-blue-700 dark:text-blue-400">+${b.netXP} XP</span>
        </div>
      `;
      xpSection.appendChild(detailList);
    }

    layoutContainer.appendChild(xpSection);
  }

  // --- 3. Category Performance Chart ---
  if (stats.categoryStats && Object.keys(stats.categoryStats).length > 0) {
    const chartContainer = document.createElement('div');
    chartContainer.className = 'w-full p-6 bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700';
    chartContainer.innerHTML = `
            <h3 class="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 font-kanit text-center">คะแนนตามบท</h3>
            <div class="relative h-96">
                <canvas id="result-category-chart"></canvas>
            </div>
        `;
    layoutContainer.appendChild(chartContainer);
  }

  // --- NEW: Granular Syllabus Breakdown ---
  if (stats.categoryStats && Object.keys(stats.categoryStats).length > 0) {
    const breakdownContainer = document.createElement('div');
    breakdownContainer.className = 'w-full p-6 bg-white dark:bg-gray-800/50 rounded-xl shadow-md border border-gray-200 dark:border-gray-700';
    breakdownContainer.innerHTML = `<h3 class="text-xl font-bold text-gray-800 dark:text-gray-200 mb-6 font-kanit text-center">รายละเอียดตามจุดประสงค์การเรียนรู้</h3>`;

    const categoryList = document.createElement('div');
    categoryList.className = 'space-y-6';

    Object.entries(stats.categoryStats).forEach(([mainCat, data]) => {
      const catDiv = document.createElement('div');
      catDiv.className = 'border-l-4 border-blue-500 pl-4 py-1';

      const mainCatTitle = document.createElement('h4');
      mainCatTitle.className = 'text-lg font-bold text-gray-700 dark:text-gray-300 flex justify-between items-center';
      mainCatTitle.innerHTML = `
        <span>${mainCat}</span>
        <span class="text-sm font-medium px-2 py-0.5 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg">เฉลี่ย ${((data.correct / data.total) * 100).toFixed(0)}%</span>
      `;
      catDiv.appendChild(mainCatTitle);

      const subList = document.createElement('div');
      subList.className = 'mt-3 space-y-3';

      Object.entries(data.subcategories).forEach(([subName, subData]) => {
        const subItem = document.createElement('div');
        subItem.className = 'bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg flex flex-col gap-2';

        const percent = (subData.correct / subData.total) * 100;
        const color = percent >= 75 ? 'bg-green-500' : percent >= 50 ? 'bg-yellow-500' : 'bg-red-500';

        subItem.innerHTML = `
          <div class="flex justify-between items-start gap-4">
            <span class="text-sm text-gray-600 dark:text-gray-400 leading-relaxed flex-grow">${subName}</span>
            <span class="text-xs font-bold whitespace-nowrap ${percent >= 75 ? 'text-green-600' : percent >= 50 ? 'text-yellow-600' : 'text-red-600'}">${subData.correct} / ${subData.total}</span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1 overflow-hidden">
            <div class="${color} h-1.5 rounded-full" style="width: ${percent}%"></div>
          </div>
        `;
        subList.appendChild(subItem);
      });

      catDiv.appendChild(subList);
      categoryList.appendChild(catDiv);
    });

    breakdownContainer.appendChild(categoryList);
    layoutContainer.appendChild(breakdownContainer);
  }

  // --- 4. Performance Summary ---
  if (stats.performanceSummary && (stats.performanceSummary.best || stats.performanceSummary.worst)) {
    const summaryContainer = document.createElement('div');
    summaryContainer.className = 'w-full max-w-2xl mx-auto mt-6 p-4 bg-white dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm';
    summaryContainer.innerHTML = `<h3 class="text-lg font-bold text-gray-800 dark:text-gray-200 mb-3 font-kanit">สรุปผลการทำแบบทดสอบ</h3>`;

    const summaryList = document.createElement('ul');
    summaryList.className = 'space-y-2 text-sm';

    if (stats.performanceSummary.best) {
      const bestItem = document.createElement('li');
      bestItem.className = 'flex items-start gap-3';
      bestItem.innerHTML = `
                <svg class="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
                <span class="text-gray-700 dark:text-gray-300">ทำได้ดีมากในหมวดหมู่: <strong class="font-semibold text-green-600 dark:text-green-400">${stats.performanceSummary.best}</strong></span>
            `;
      summaryList.appendChild(bestItem);
    }

    if (stats.performanceSummary.worst) {
      const worstItem = document.createElement('li');
      worstItem.className = 'flex items-start gap-3';
      worstItem.innerHTML = `
                <svg class="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.21 3.03-1.742 3.03H4.42c-1.532 0-2.492-1.696-1.742-3.03l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-8a1 1 0 00-1 1v3a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                <span class="text-gray-700 dark:text-gray-300">หมวดหมู่ที่ควรทบทวนเพิ่มเติม: <strong class="font-semibold text-yellow-600 dark:text-yellow-500">${stats.performanceSummary.worst}</strong></span>
            `;
      summaryList.appendChild(worstItem);
    }

    summaryContainer.appendChild(summaryList);
    layoutContainer.appendChild(summaryContainer);
  }

  // --- 6. Assemble and Inject ---
  // Prepend to the result screen so it appears before the buttons
  elements.resultScreen.prepend(layoutContainer);

  // --- 7. Render Chart ---
  renderResultCategoryChart(stats.categoryStats);

  // --- 8. Final UI Updates ---
  // Show or hide the review button based on incorrect answers
  const incorrectAnswers = getIncorrectAnswers();
  if (incorrectAnswers.length > 0) {
    elements.reviewBtn.classList.remove("hidden");
  } else {
    elements.reviewBtn.classList.add("hidden");
  }

  renderMath(layoutContainer); // Render math only in the new results layout
}
function getIncorrectAnswers() {
  // Add a check for `answer` to prevent errors if some questions were not answered
  return state.userAnswers.filter((answer) => answer && !answer.isCorrect);
}
// --- Core Quiz Logic ---

function startQuiz() {
  if (state.isRemedial) {
    const splitCheck = detectSplitScreenViewport(getCurrentViewportMetrics());
    if (splitCheck.isSplit) {
      updateRemedialStartSplitGuard();
      showToast('ไม่สามารถเริ่มสอบได้', 'กรุณาขยายหน้าต่างให้เต็มหน้าจอก่อนเริ่มสอบซ่อม', '⚠️', 'error');
      return;
    }
    if (remedialStartSplitCleanup) {
      remedialStartSplitCleanup();
      remedialStartSplitCleanup = null;
    }
  }

  stopTimer();
  setFloatingNav(true); // Activate the floating navigation bar
  clearSavedState();
  state.sessionStartTime = Date.now(); // Record start time for the session
  state.startedAtTimestamp = Date.now();
  state.finishedAtTimestamp = null;
  state.freezeEndsAt = null;
  state.totalTimeSpent = 0; // Reset total time spent for a new quiz
  state.itemsUsedInQuiz = 0; // NEW: Track items used
  state.inQuizCombo = 0; // Reset in-quiz combo for new attempt
  state.xpMultiplier = 1; // Reset active x2 XP item multiplier for new attempt
  state.tabSwitchCount = 0;
  state.awaySeconds = 0;
  state.splitScreenCount = 0;
  state.lastUnloadTimestamp = null;
  state.wasAwayOnUnload = false;
  state.isAway = false;
  state.awayStartedAt = null;
  state.lastNonHiddenViolationAt = 0;
  state.isSplitBlocked = false;
  state.remedialFailedReason = null;
  state.unlockedHints = {};
  state.remedialXpSpent = 0;
  state.remedialItemsUsed = [];

  // Only read timer mode if the controls are visible (i.e., on the start screen and not remedial).
  // On restart or remedial mode, reuse the locked/previous timer mode.
  const timerOptionsEl = document.getElementById('timer-options');
  const timerModeSelector = document.querySelector(
    'input[name="timer-mode"]:checked'
  );
  if (
    !state.isRemedial &&
    timerOptionsEl &&
    !timerOptionsEl.classList.contains('hidden') &&
    timerModeSelector &&
    state.activeScreen === elements.startScreen
  ) {
    state.timerMode = timerModeSelector.value;
  }
  // Else: keep the existing state.timerMode (which might have been passed in init)

  // Filter out any potential null or undefined questions from the source data
  // to prevent errors during the quiz, especially in the results analysis.
  const validQuizData = state.quizData.filter(q => q);
  if (state.isRemedial && state.remedialRule?.mode === 'split') {
    const isFill = (q) => q.type === 'fill-in-number' || q.type === 'fill-in';
    state.shuffledQuestions = [
      ...shuffleArray(validQuizData.filter(q => !isFill(q))),
      ...shuffleArray(validQuizData.filter(q => isFill(q))),
    ];
  } else {
    state.shuffledQuestions = shuffleArray([...validQuizData]);
  }

  switchScreen(elements.quizScreen);
  elements.quizTitleDisplay.textContent = state.quizTitle;
  // Initialize and start timer based on mode
  if (state.timerMode === "overall") {
    // Use custom time if provided, otherwise calculate based on defaults
    state.initialTime = (state.customTime && state.customTime > 0)
      ? state.customTime
      : state.shuffledQuestions.length * config.timerDefaults.overallMultiplier;
    state.timeLeft = state.initialTime;
    state.deadlineTimestamp = Date.now() + state.initialTime * 1000;
    startTimer();
  } else if (state.timerMode === "perQuestion") {
    state.deadlineTimestamp = null;
    // Timer will be started in showQuestion(), which calls startTimer() to set initial values.
  }

  state.score = 0;
  state.isFinished = false;
  state.currentQuestionIndex = 0;
  state.userAnswers = new Array(state.shuffledQuestions.length).fill(null); // Pre-allocate array for answers
  updateScoreCounterDisplay();
  updateRemedialProctorBadge();

  if (state.isRemedial) {
    attachRemedialProctoring();
  }

  showQuestion();
  saveQuizState();

  // NEW: Request Wake Lock only for timed or remedial exams (save battery in casual practice)
  if ((state.isRemedial || state.timerMode !== 'none') && 'wakeLock' in navigator) {
    navigator.wakeLock.request('screen')
      .then(lock => {
        state.wakeLock = lock;
        console.log('Wake Lock active');
      })
      .catch(err => console.warn('Wake Lock error:', err));
  }
}

// --- New Review Functions ---
function showReview() {
  teardownSimEmbeds(elements.reviewContainer);
  switchScreen(elements.reviewScreen);
  elements.reviewContainer.innerHTML = ""; // Clear previous review

  // Get both incorrect and all answers to allow for toggling
  const allUserAnswers = state.userAnswers.filter(answer => answer); // Filter out any null entries
  const incorrectAnswers = allUserAnswers.filter(answer => !answer.isCorrect);

  const reviewScreenHeader = elements.reviewScreen.querySelector('h2');

  if (reviewScreenHeader) {
    const headerContainer = reviewScreenHeader.parentElement;
    // Clear previous dynamic elements to prevent duplication
    headerContainer.querySelectorAll('.dynamic-review-element').forEach(el => el.remove());

    const subtitle = document.createElement('p');
    subtitle.className = 'quiz-subtitle text-md text-gray-600 dark:text-gray-400 mt-1 dynamic-review-element font-kanit';
    subtitle.innerHTML = `จากชุดข้อสอบ: <span class="font-semibold text-gray-700 dark:text-gray-300">${escapeHtml(state.quizTitle)}</span>`;
    reviewScreenHeader.after(subtitle);

    // --- Filter UI ---
    const filterContainer = document.createElement('div');
    filterContainer.className = 'mt-4 dynamic-review-element hidden';
    filterContainer.innerHTML = `
                <label for="review-filter" class="block text-sm font-medium text-gray-700 dark:text-gray-300">กรองตามหมวดหมู่:</label>
                <select id="review-filter" class="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md">
                    <option value="all">ทุกหมวดหมู่</option>
                </select>
            `;
    subtitle.after(filterContainer);

    // --- "Show All" Toggle ---
    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'mt-3 dynamic-review-element flex items-center';
    toggleContainer.innerHTML = `
            <input type="checkbox" id="show-all-toggle" class="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500">
            <label for="show-all-toggle" class="ml-2 block text-sm text-gray-900 dark:text-gray-300">แสดงข้อสอบทั้งหมด (รวมข้อที่ตอบถูก)</label>
        `;
    filterContainer.after(toggleContainer);

    const countDisplay = document.createElement('p');
    countDisplay.id = 'review-count-display';
    countDisplay.className = 'text-sm text-gray-500 dark:text-gray-400 mt-3 dynamic-review-element';
    headerContainer.appendChild(countDisplay);

    // --- Event Listeners for Filters ---
    const filterSelect = document.getElementById('review-filter');
    const showAllToggle = document.getElementById('show-all-toggle');

    const populateCategoryFilter = (sourceData) => {
      if (!filterSelect) return;
      const previousValue = filterSelect.value || 'all';
      const subCategories = [...new Set(sourceData.map(a => getCategoryNames(a.subCategory).main))];
      if (subCategories.length > 1) {
        let optionsHTML = '<option value="all">ทุกหมวดหมู่</option>';
        subCategories.sort().forEach(cat => {
          const safeCat = escapeHtml(cat);
          optionsHTML += `<option value="${safeCat}">${safeCat}</option>`;
        });
        filterSelect.innerHTML = optionsHTML;
        filterSelect.value = subCategories.includes(previousValue) ? previousValue : 'all';
        filterContainer.classList.remove('hidden');
      } else {
        filterSelect.innerHTML = '<option value="all">ทุกหมวดหมู่</option>';
        filterSelect.value = 'all';
        filterContainer.classList.add('hidden');
      }
    };

    const updateReviewDisplay = () => {
      const showAll = Boolean(showAllToggle?.checked);
      const sourceData = showAll ? allUserAnswers : incorrectAnswers;
      populateCategoryFilter(sourceData);
      const category = filterSelect ? filterSelect.value : 'all';
      renderReviewItems(sourceData, category, incorrectAnswers.length, showAll);
    };

    if (filterSelect) filterSelect.addEventListener('change', updateReviewDisplay);
    if (showAllToggle) showAllToggle.addEventListener('change', updateReviewDisplay);

    // Initial render
    updateReviewDisplay();
  }
}

/**
 * Renders the list of incorrect answers, optionally filtered by category.
 * @param {Array} sourceAnswers - The array of answers to display (can be all or just incorrect).
 * @param {string} filterCategory - The category to filter by, or 'all' to show all.
 */
function renderReviewItems(sourceAnswers, filterCategory, totalIncorrect, isShowAll = false) {
  teardownSimEmbeds(elements.reviewContainer);
  elements.reviewContainer.innerHTML = ""; // Clear previous items

  const filteredAnswers = sourceAnswers.filter(answer => {
    if (filterCategory === 'all') return true;
    return getCategoryNames(answer.subCategory).main === filterCategory;
  });

  const countDisplay = document.getElementById('review-count-display');
  if (countDisplay) {
    countDisplay.textContent = isShowAll
      ? `แสดง ${filteredAnswers.length} ข้อ (จากทั้งหมด ${sourceAnswers.length} ข้อ)`
      : `แสดง ${filteredAnswers.length} ข้อ (จากทั้งหมด ${totalIncorrect} ข้อที่ตอบผิด)`;
  }

  if (filteredAnswers.length === 0) {
    elements.reviewContainer.innerHTML = `<p class="text-center text-gray-500 dark:text-gray-400 py-4">ไม่พบข้อที่ตรงตามเงื่อนไขในหมวดหมู่นี้</p>`;
    return;
  }

  const formatReviewAnswer = (value, shouldEscape = false) => {
    const formatted = Array.isArray(value) ? value.join(', ') : (value ?? '');
    return shouldEscape ? escapeHtml(formatted) : formatted;
  };

  filteredAnswers.forEach((answer, index) => {
    const reviewItem = document.createElement("div");
    reviewItem.className = "bg-white dark:bg-gray-800 shadow-md rounded-lg p-5 mb-6 border border-gray-200 dark:border-gray-700";

    // Add a visual indicator for correct answers when "Show All" is active
    if (answer.isCorrect) {
      reviewItem.classList.add('border-l-4', 'border-green-500');
    } else {
      reviewItem.classList.add('border-l-4', 'border-red-500');
    }
    const questionHtml = (answer.question || "").replace(/\n/g, "<br>");
    const explanationHtml = answer.explanation ? answer.explanation.replace(/\n/g, "<br>") : "";

    // --- Improved Tag Generation ---
    const { main: mainCategory, specific: specificName } = getCategoryNames(answer.subCategory);
    const tags = [];
    if (mainCategory && mainCategory !== 'ไม่มีหมวดหมู่') {
      if (specificName) {
        tags.push(`${escapeHtml(mainCategory)} &gt; ${escapeHtml(specificName)}`);
      } else {
        tags.push(escapeHtml(mainCategory));
      }
    }

    const tagsHtml = tags
      .map(tag => `<span class="inline-block mt-2 px-2.5 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 text-xs font-semibold rounded-full">${tag}</span>`)
      .join('');

    const isFillInReview = answer.type === 'fill-in' || answer.type === 'fill-in-number' || state.shuffledQuestions?.find(q => q.question === answer.question)?.type?.startsWith('fill-in');

    reviewItem.innerHTML = `
            <div class="flex items-start gap-4">
                <span class="flex-shrink-0 h-8 w-8 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-full text-gray-600 dark:text-gray-300 font-bold">${index + 1}</span>
                <div class="flex-grow min-w-0">
                    <div class="text-lg font-semibold text-gray-800 dark:text-gray-200 break-words">${questionHtml}</div>
                    ${tagsHtml ? `<div class="mt-1">${tagsHtml}</div>` : ''}
                </div>
            </div>
            <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${!answer.isCorrect ? `
                    <div class="flex items-start gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0 text-rose-500 dark:text-rose-400 mt-0.5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" /></svg>
                        <div class="min-w-0">
                            <p class="text-sm font-medium text-rose-800 dark:text-rose-300">คำตอบของคุณ</p>
                            <p class="text-rose-700 dark:text-rose-200 font-mono break-words whitespace-pre-wrap">${formatReviewAnswer(answer.selectedAnswer, isFillInReview)}</p>
                        </div>
                    </div>
                ` : ''}
                <div class="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 ${answer.isCorrect ? 'sm:col-span-2' : ''}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0 text-emerald-500 dark:text-emerald-400 mt-0.5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg>
                    <div class="min-w-0">
                        <p class="text-sm font-medium text-emerald-800 dark:text-emerald-300">คำตอบที่ถูกต้อง</p>
                        <p class="text-emerald-700 dark:text-emerald-200 font-mono break-words whitespace-pre-wrap">${formatReviewAnswer(answer.correctAnswer)}</p>
                    </div>
                </div>
            </div>
            ${explanationHtml ? `
            <div class="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div class="flex items-start gap-3">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0 text-blue-500 dark:text-blue-400 mt-0.5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 100 2h1z" /></svg>
                    <div class="min-w-0 flex-1">
                        <p class="text-sm font-medium text-blue-800 dark:text-blue-300">คำอธิบาย</p>
                        <div class="explanation-body text-gray-600 dark:text-gray-300 mt-1 break-words">${explanationHtml}</div>
                    </div>
                </div>
            </div>` : ""}
        `;
    elements.reviewContainer.appendChild(reviewItem);
    if (!state.isRemedial) {
      const simConfig = answer.sim
        || state.shuffledQuestions?.find(q => q && q.question === answer.question)?.sim
        || null;
      const simCard = simConfig ? createSimEmbedCard(simConfig, { isRemedial: false }) : null;
      if (simCard) {
        const qNum = answer.questionNumber ?? answer.number ?? state.shuffledQuestions?.find(q => q && q.question === answer.question)?.number ?? index;
        simCard.dataset.simQuestionId = `${state.storageKey || 'quiz'}:${qNum}`;
        simCard.dataset.simContext = 'review';
        reviewItem.appendChild(simCard);
      }
    }
  });

  renderMath(elements.reviewContainer);
  enhanceZoomableImages(elements.reviewContainer);
}

function backToResult() {
  switchScreen(elements.resultScreen);
}

// --- State Management (LocalStorage) ---

function loadStateFromSave(savedState) {
  state.currentQuestionIndex = savedState.currentQuestionIndex || 0;
  state.score = savedState.score || 0;
  // Filter the loaded questions to ensure data integrity, in case the saved state is from an older version or has corrupt data.
  state.shuffledQuestions = Array.isArray(savedState.shuffledQuestions)
    ? savedState.shuffledQuestions.filter(q => q)
    : [];
  state.userAnswers = savedState.userAnswers || [];
  state.timerMode = savedState.timerMode || "none";
  state.timeLeft = savedState.timeLeft || 0;
  state.initialTime = savedState.initialTime || 0;
  state.totalTimeSpent = savedState.totalTimeSpent || 0; // Load accumulated time
  state.startedAtTimestamp = savedState.startedAtTimestamp || null;
  state.deadlineTimestamp = savedState.deadlineTimestamp || null;
  state.freezeEndsAt = savedState.freezeEndsAt || null;
  state.finishedAtTimestamp = savedState.finishedAtTimestamp || null;
  state.tabSwitchCount = Number(savedState.tabSwitchCount) || 0;
  state.awaySeconds = Number(savedState.awaySeconds) || 0;
  state.splitScreenCount = Number(savedState.splitScreenCount) || 0;
  state.lastUnloadTimestamp = savedState.lastUnloadTimestamp || null;
  state.wasAwayOnUnload = Boolean(savedState.wasAwayOnUnload);
  state.isAway = false;
  state.awayStartedAt = null;
  state.lastNonHiddenViolationAt = 0;
  state.remedialFailedReason = savedState.remedialFailedReason || null;
  state.unlockedHints = (savedState.unlockedHints && typeof savedState.unlockedHints === 'object') ? { ...savedState.unlockedHints } : {};
  state.remedialXpSpent = Number(savedState.remedialXpSpent) || 0;
  state.remedialItemsUsed = Array.isArray(savedState.remedialItemsUsed) ? [...savedState.remedialItemsUsed] : [];
  state.isFinished = Boolean(savedState.isFinished);
  if (typeof savedState.isRemedial === 'boolean') {
    state.isRemedial = state.isRemedial || savedState.isRemedial;
  }
  if (savedState.remedialRule) {
    state.remedialRule = savedState.remedialRule;
  }

  // Update the score display on the UI to reflect the loaded score.
  updateScoreCounterDisplay();
  updateRemedialProctorBadge();
}

function saveQuizState() {
  // Only save the necessary parts of the state to avoid saving large objects like audio elements
  // --- Update total time spent before saving ---
  if (state.sessionStartTime) {
    const sessionDurationInSeconds = (Date.now() - state.sessionStartTime) / 1000;
    // Ensure totalTimeSpent is a number before adding to it
    state.totalTimeSpent = (state.totalTimeSpent || 0) + sessionDurationInSeconds;
    state.sessionStartTime = Date.now(); // Reset session start time for the next interval
  }

  // This is more explicit and safer than spreading the whole state object.
  const stateToSave = {
    currentQuestionIndex: state.currentQuestionIndex,
    score: state.score,
    shuffledQuestions: state.shuffledQuestions,
    userAnswers: state.userAnswers,
    timerMode: state.timerMode,
    timeLeft: state.timeLeft,
    initialTime: state.initialTime,
    totalTimeSpent: state.totalTimeSpent,
    startedAtTimestamp: state.startedAtTimestamp || null,
    deadlineTimestamp: state.deadlineTimestamp || null,
    freezeEndsAt: state.freezeEndsAt || null,
    finishedAtTimestamp: state.finishedAtTimestamp || null,
    tabSwitchCount: Number(state.tabSwitchCount) || 0,
    awaySeconds: Number(state.awaySeconds) || 0,
    splitScreenCount: Number(state.splitScreenCount) || 0,
    lastUnloadTimestamp: state.lastUnloadTimestamp || null,
    wasAwayOnUnload: Boolean(state.wasAwayOnUnload),
    remedialFailedReason: state.remedialFailedReason || null,
    unlockedHints: state.unlockedHints || {},
    remedialXpSpent: Number(state.remedialXpSpent) || 0,
    remedialItemsUsed: Array.isArray(state.remedialItemsUsed) ? state.remedialItemsUsed : [],
    isFinished: Boolean(state.isFinished),
    isRemedial: Boolean(state.isRemedial),
    passingScore: state.passingScore || 3,
    remedialRule: state.remedialRule || null,
    lastAttemptTimestamp: Date.now(), // Add timestamp for recency tracking
  };
  try {
    localStorage.setItem(state.storageKey, JSON.stringify(stateToSave));
  } catch (e) {
    console.error("Error saving quiz state to local storage:", e);
  }

  // NEW: Sync to Cloud if logged in (immediate only when quiz is finished; debounced otherwise)
  if (state.game && state.game.authManager) {
    state.game.authManager.saveQuizHistoryItem(state.storageKey, stateToSave, {
      immediate: Boolean(stateToSave.isFinished),
    });
  }
}

function clearSavedState() {
  // NEW: Use AuthManager to delete from both local and cloud
  if (state.game && state.game.authManager) {
    state.game.authManager.deleteQuizHistoryItem(state.storageKey);
  } else {
    // Fallback for when authManager is not available
    localStorage.removeItem(state.storageKey);
  }
}

// --- NEW: Multiplayer/Challenge Utility Functions ---

function setupMultiplayerUI() {
  const scoreCounter = elements.scoreCounter;
  if (!scoreCounter) return;

  // Create Team Score Element (Only for Co-op)
  if (state.mode === 'coop') {
    const teamScoreEl = document.createElement('div');
    teamScoreEl.id = 'team-score-counter';
    teamScoreEl.className = "font-kanit text-sm sm:text-lg font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg border border-indigo-200 dark:border-indigo-800 ml-2 flex-shrink-0 animate-fade-in";
    teamScoreEl.innerHTML = `🤝 ทีม: 0`;
    if (scoreCounter.parentNode) {
      scoreCounter.parentNode.insertBefore(teamScoreEl, scoreCounter.nextSibling);
    }
    elements.teamScoreDisplay = teamScoreEl;
  }

  // Create Players List Container
  if (!document.getElementById('quiz-players-list')) {
    const playersListEl = document.createElement('div');
    playersListEl.id = 'quiz-players-list';
    playersListEl.className = "fixed top-24 right-4 z-30 flex flex-col gap-2 max-w-[200px] pointer-events-none transition-all duration-300";
    document.body.appendChild(playersListEl);
  }

  // Create Team Progress Bar
  if (!document.getElementById('team-progress-container')) {
    const container = document.createElement('div');
    container.id = 'team-progress-container';
    container.className = "fixed top-0 left-0 w-full h-1 z-[60] bg-gray-200 dark:bg-gray-800";
    const bar = document.createElement('div');
    bar.id = 'team-progress-bar';
    const gradient = state.mode === 'coop' ? "bg-gradient-to-r from-green-400 to-blue-500" : "bg-gradient-to-r from-orange-400 to-red-500";
    bar.className = `h-full ${gradient} transition-all duration-700 ease-out`;
    bar.style.width = '0%';
    container.appendChild(bar);
    document.body.appendChild(container);
    elements.teamProgressBar = bar;
  }

  const lobbyRef = doc(db, 'lobbies', state.lobbyId);
  state.lobbyUnsubscribe = onSnapshot(lobbyRef, (docSnapshot) => {
    if (docSnapshot.exists()) {
      const data = docSnapshot.data();
      if (data.status === 'finished') {
        if (state.lobbyUnsubscribe) {
          state.lobbyUnsubscribe();
          state.lobbyUnsubscribe = null;
        }
        if (state.activeScreen !== elements.resultScreen) {
          const winnerName = data.winnerName || 'ผู้เล่นอื่น';
          showToast('จบเกม!', data.mode === 'time-attack' ? `${winnerName} เข้าเส้นชัยแล้ว!` : 'การแข่งขันสิ้นสุดลงแล้ว', '🏁');
          setTimeout(() => showResults(), 1000);
        }
      }
      return;
    }

    // NEW: Auto-Redirect to Lobby if status becomes 'waiting' (Host Reset)
    if (data.status === 'waiting' && state.activeScreen === elements.resultScreen) {
      showToast('เริ่มเกมใหม่', 'หัวหน้าห้องได้รีเซ็ตห้องแล้ว', '🔄');

      if (state.lobbyUnsubscribe) {
        state.lobbyUnsubscribe(); // Clean up this listener as reopenLobby will attach a new one via CM
        state.lobbyUnsubscribe = null;
      }

      import('./challenge-manager.js').then(({ challengeManager }) => {
        challengeManager.reopenLobby();
        elements.resultScreen.classList.add('hidden');
      });
      return;
    }

    const players = data.players || [];
    const totalScore = players.reduce((sum, p) => sum + (p.score || 0), 0);
    state.currentTeamScore = totalScore;

    if (state.mode === 'coop' && elements.teamScoreDisplay) {
      animateValue(elements.teamScoreDisplay, parseInt(elements.teamScoreDisplay.dataset.score || 0), totalScore, 1000, '🤝 ทีม: ');
      elements.teamScoreDisplay.dataset.score = totalScore;
    }

    if (elements.teamProgressBar) {
      let progressPercent = 0;
      const totalQ = state.questionCount || 1;
      if (state.mode === 'coop') {
        const totalProgress = players.reduce((sum, p) => sum + (p.progress || 0), 0);
        progressPercent = (totalProgress / (totalQ * players.length)) * 100;
      } else if (state.mode === 'time-attack') {
        const maxScore = Math.max(...players.map(p => p.score || 0));
        progressPercent = (maxScore / 10) * 100;
      } else {
        const maxProgress = Math.max(...players.map(p => p.progress || 0));
        progressPercent = (maxProgress / totalQ) * 100;
      }
      elements.teamProgressBar.style.width = `${Math.min(100, progressPercent)}%`;
    }

    updatePlayersListUI(players);
  });
}

function updatePlayersListUI(players) {
  const container = document.getElementById('quiz-players-list');
  if (!container) return;

  const myUid = authManager.currentUser?.uid;
  const otherPlayers = players.filter(p => p.uid !== myUid);

  // 1. Get existing rows to track what to keep
  const existingRows = container.querySelectorAll('[data-uid]');
  const existingUids = new Set();
  existingRows.forEach(row => existingUids.add(row.dataset.uid));

  // 2. Update existing or create new
  otherPlayers.forEach(p => {
    existingUids.delete(p.uid); // Mark as kept
    const progress = Math.min(100, ((p.progress || 0) / (state.questionCount || 1)) * 100);
    const isEliminated = p.eliminated;

    let row = container.querySelector(`[data-uid="${p.uid}"]`);

    if (row) {
      // IN-PLACE UPDATE (avoids resetting animations)
      const progressBar = row.querySelector('.progress-fill');
      if (progressBar) progressBar.style.width = `${progress}%`;

      const scoreEl = row.querySelector('.score-text');
      if (scoreEl && scoreEl.textContent !== String(p.score)) {
        scoreEl.textContent = p.score || 0;
        scoreEl.classList.add('text-green-500', 'scale-125'); // Quick pop animation
        setTimeout(() => scoreEl.classList.remove('text-green-500', 'scale-125'), 300);
      }

      if (isEliminated && !row.classList.contains('opacity-50')) {
        row.classList.add('opacity-50', 'grayscale');
        const avatarContainer = row.querySelector('.avatar-container');
        if (avatarContainer && !avatarContainer.querySelector('.skull-icon')) {
          avatarContainer.innerHTML += '<span class="skull-icon absolute -top-1 -right-1 text-[10px]">💀</span>';
        }
      }
    } else {
      // CREATE NEW ROW
      row = document.createElement('div');
      row.dataset.uid = p.uid;
      row.className = `bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-2 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-2 anim-slide-in-right transition-all duration-300 ${isEliminated ? 'opacity-50 grayscale' : ''}`;

      row.innerHTML = `
        <div class="relative avatar-container">
          <div class="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-sm border border-gray-200 dark:border-gray-600 overflow-hidden">
              ${p.avatar && (p.avatar.includes('/') || p.avatar.includes('.')) ? `<img src="${p.avatar}" class="w-full h-full object-cover">` : (p.avatar || '🧑‍🎓')}
          </div>
          ${isEliminated ? '<span class="skull-icon absolute -top-1 -right-1 text-[10px]">💀</span>' : ''}
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-[10px] font-bold truncate dark:text-gray-300 name-text">${p.name}</div>
          <div class="w-full bg-gray-100 dark:bg-gray-700 h-1 rounded-full mt-0.5">
            <div class="progress-fill bg-blue-500 h-full rounded-full transition-all duration-500" style="width: ${progress}%"></div>
          </div>
        </div>
        <div class="score-text text-[10px] font-bold text-blue-600 dark:text-blue-400 transition-all duration-300 origin-center">${p.score || 0}</div>
      `;
      container.appendChild(row);
    }
  });

  // 3. Remove rows for players who left
  existingUids.forEach(uid => {
    const rowToRemove = container.querySelector(`[data-uid="${uid}"]`);
    if (rowToRemove) {
      rowToRemove.classList.remove('anim-slide-in-right');
      rowToRemove.classList.add('opacity-0', 'scale-95'); // Fade out
      setTimeout(() => rowToRemove.remove(), 300);
    }
  });
}

async function updateLobbyScore() {
  if (!state.isChallenge || !state.lobbyId) return;
  const user = authManager.currentUser;
  if (!user) {
    // Retry once auth is ready
    setTimeout(() => updateLobbyScore(), 1000);
    return;
  }
  const myUid = user.uid;

  try {
    const lobbyRef = doc(db, 'lobbies', state.lobbyId);

    const transactionPromise = runTransaction(db, async (transaction) => {
      const lobbySnap = await transaction.get(lobbyRef);
      if (!lobbySnap.exists()) return;

      const data = lobbySnap.data();
      const players = data.players || [];
      let playerFound = false;

      const updatedPlayers = players.map(p => {
        if (p.uid === myUid) {
          playerFound = true;
          return {
            ...p,
            score: state.score || 0,
            progress: (state.currentQuestionIndex || 0) + 1,
            eliminated: !!state.isEliminated
          };
        }
        return p;
      });

      if (!playerFound) {
        updatedPlayers.push({
          uid: myUid,
          name: user.displayName || 'Player',
          avatar: user.photoURL || '🧑‍🎓',
          level: 1,
          ready: true,
          score: state.score || 0,
          progress: (state.currentQuestionIndex || 0) + 1,
          eliminated: !!state.isEliminated
        });
      }

      transaction.update(lobbyRef, { players: updatedPlayers });

      // Check for winner in Time Attack
      if (state.mode === 'time-attack' && (state.score || 0) >= 10 && !data.winnerName) {
        transaction.update(lobbyRef, {
          status: 'finished',
          winnerName: user.displayName || 'Anonymous'
        });
      }
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Connection Timeout: ไม่สามารถอัปเดตคะแนนได้ชั่วคราว')), 8000);
    });

    await Promise.race([transactionPromise, timeoutPromise]);

  } catch (e) {
    console.warn("Error updating score to lobby (will retry on next question if possible):", e);
  }
}

function animateValue(element, start, end, duration, prefix = '') {
  if (start === end) return;
  const range = end - start;
  let current = start;
  const increment = end > start ? 1 : -1;
  const stepTime = Math.abs(Math.floor(duration / range));
  const timer = setInterval(() => {
    current += increment;
    element.innerHTML = `${prefix}${current}`;
    if (current === end) {
      clearInterval(timer);
    }
  }, stepTime);
}

async function endChallengeEarly() {
  if (!state.isChallenge || !state.lobbyId) return;
  try {
    await updateDoc(doc(db, 'lobbies', state.lobbyId), {
      status: 'finished',
      winnerName: authManager.currentUser?.displayName || 'Unknown'
    });
  } catch (e) {
    console.error("Failed to end challenge early:", e);
  }
}

function resumeQuiz(savedState) {
  loadStateFromSave(savedState);
  if (remedialStartSplitCleanup) {
    remedialStartSplitCleanup();
    remedialStartSplitCleanup = null;
  }

  // Recompute real wall-clock remaining time if deadline is set
  if (state.timerMode === "overall" && state.deadlineTimestamp) {
    state.timeLeft = computeRemainingSeconds(state.deadlineTimestamp, Date.now(), state.freezeEndsAt);
    if (state.timeLeft <= 0) {
      if (elements.startScreen) elements.startScreen.classList.add('hidden');
      document.documentElement.classList.remove('quiz-skip-start-screen');
      showResults();
      return;
    }
  }

  state.currentQuestionIndex = findNextUnansweredIndex(
    state.userAnswers,
    state.currentQuestionIndex,
    state.shuffledQuestions.length
  );
  setFloatingNav(true); // Activate the floating navigation bar for the resumed session
  state.sessionStartTime = Date.now(); // Start tracking time for the new session

  if (elements.startScreen) {
    elements.startScreen.classList.add('hidden');
  }
  document.documentElement.classList.remove('quiz-skip-start-screen');
  switchScreen(elements.quizScreen);
  elements.quizTitleDisplay.textContent = state.quizTitle; // FIX: Set the title when resuming

  if (state.isRemedial) {
    // Check if the student closed the tab and stayed away longer than the refresh grace window
    // BEFORE rendering the next question so disqualified attempts go straight to results.
    const unloadTs = Number(savedState.lastUnloadTimestamp) || 0;
    const wasAwayBeforeUnload = Boolean(savedState.wasAwayOnUnload);
    state.lastUnloadTimestamp = null;
    state.wasAwayOnUnload = false;
    if (unloadTs > 0) {
      const navStart = (typeof performance !== 'undefined' && Number.isFinite(performance.timeOrigin))
        ? performance.timeOrigin
        : null;
      const gapSeconds = computeUnloadAwaySeconds(unloadTs, Date.now(), navStart);
      if (gapSeconds > REMEDIAL_TAB_CLOSE_GRACE_SECONDS) {
        state.awaySeconds = (Number(state.awaySeconds) || 0) + gapSeconds;
        if (!wasAwayBeforeUnload) {
          state.tabSwitchCount = (Number(state.tabSwitchCount) || 0) + 1;
        }
        saveQuizState();
        updateRemedialProctorBadge();
        if (state.tabSwitchCount > REMEDIAL_MAX_TAB_SWITCHES) {
          disqualifyRemedial('tab_switch_limit');
          return;
        }
        if (state.awaySeconds > REMEDIAL_MAX_AWAY_SECONDS) {
          disqualifyRemedial('away_time_limit');
          return;
        }
        showToast(
          `คำเตือนครั้งที่ ${state.tabSwitchCount}/${REMEDIAL_MAX_TAB_SWITCHES}`,
          `ตรวจพบการปิดหน้าเว็บออกไป ${gapSeconds} วินาที (สะสม ${state.awaySeconds}/${REMEDIAL_MAX_AWAY_SECONDS} วิ)`,
          '🚨',
          'error'
        );
      } else {
        saveQuizState();
      }
    }
  }

  showQuestion();

  if (state.isRemedial) {
    attachRemedialProctoring();
    updateRemedialProctorBadge();
    checkRemedialSplitScreenOnActive();
  }

  // If resuming a quiz with an overall timer, restart the countdown (or remaining freeze)
  if (state.timerMode === "overall" && state.timeLeft > 0) {
    if (state.freezeEndsAt && state.freezeEndsAt > Date.now()) {
      const remainingFreezeMs = state.freezeEndsAt - Date.now();
      updateTimerDisplay();
      if (elements.timerDisplay) elements.timerDisplay.classList.remove('hidden');
      freezeTime(remainingFreezeMs, { isResume: true });
    } else {
      state.freezeEndsAt = null;
      startTimer();
    }
  }
}

function updateRemedialProctorBadge() {
  const badge = document.getElementById('remedial-proctor-badge');
  if (!badge) return;
  if (!state.isRemedial) {
    badge.classList.add('hidden');
    return;
  }
  badge.classList.remove('hidden');
  const count = Number(state.tabSwitchCount) || 0;
  badge.textContent = `⚠️ สลับจอ: ${count}/${REMEDIAL_MAX_TAB_SWITCHES}`;
  badge.classList.toggle('bg-amber-500/15', count < REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('text-amber-700', count < REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('dark:text-amber-300', count < REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('border-amber-500/30', count < REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('bg-rose-500/20', count >= REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('text-rose-700', count >= REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('dark:text-rose-300', count >= REMEDIAL_MAX_TAB_SWITCHES);
  badge.classList.toggle('border-rose-500/50', count >= REMEDIAL_MAX_TAB_SWITCHES);
}

function showRemedialSplitOverlay() {
  closeImageLightbox();
  const overlay = document.getElementById('remedial-split-screen-overlay');
  if (!overlay) return;
  overlay.classList.remove('hidden');
  const fsBtn = document.getElementById('remedial-fullscreen-btn');
  if (fsBtn) {
    const canFs = Boolean(document.documentElement?.requestFullscreen);
    fsBtn.classList.toggle('hidden', !canFs);
    if (canFs && !fsBtn.dataset.bound) {
      fsBtn.dataset.bound = 'true';
      fsBtn.addEventListener('click', () => {
        document.documentElement.requestFullscreen?.().catch(() => {});
      });
    }
  }
}

function hideRemedialSplitOverlay() {
  const overlay = document.getElementById('remedial-split-screen-overlay');
  if (overlay) overlay.classList.add('hidden');
}

function updateRemedialStartSplitGuard() {
  if (!state.isRemedial || state.activeScreen !== elements.startScreen) return;
  const warningEl = document.getElementById('remedial-start-split-warning');
  const metaEl = document.getElementById('remedial-start-split-meta');
  const fsBtn = document.getElementById('remedial-start-fullscreen-btn');
  const metrics = getCurrentViewportMetrics();
  const splitResult = detectSplitScreenViewport(metrics);
  const isSplit = splitResult.isSplit;

  if (warningEl) warningEl.classList.toggle('hidden', !isSplit);
  if (metaEl) {
    metaEl.textContent = isSplit
      ? `ขนาดหน้าต่าง: ${metrics.innerWidth}×${metrics.innerHeight} / จอ: ${metrics.screenWidth}×${metrics.screenHeight} (DPR ${Number(metrics.devicePixelRatio || 1).toFixed(2)})`
      : '';
  }
  if (fsBtn) {
    const canFs = Boolean(document.documentElement?.requestFullscreen);
    fsBtn.classList.toggle('hidden', !(isSplit && canFs));
    if (canFs && !fsBtn.dataset.bound) {
      fsBtn.dataset.bound = 'true';
      fsBtn.addEventListener('click', () => {
        document.documentElement.requestFullscreen?.().catch(() => {});
      });
    }
  }
  if (elements.startBtn) {
    elements.startBtn.disabled = isSplit;
    elements.startBtn.classList.toggle('opacity-50', isSplit);
    elements.startBtn.classList.toggle('cursor-not-allowed', isSplit);
  }
}

function attachRemedialStartSplitGuard() {
  if (remedialStartSplitCleanup) {
    remedialStartSplitCleanup();
    remedialStartSplitCleanup = null;
  }
  if (!state.isRemedial) return;
  const handler = () => updateRemedialStartSplitGuard();
  window.addEventListener('resize', handler);
  window.screen?.orientation?.addEventListener?.('change', handler);
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  updateRemedialStartSplitGuard();
  // Re-check once after load to guard against stale initial viewport metrics on Android Chrome
  const settleTimer = setTimeout(handler, 180);
  remedialStartSplitCleanup = () => {
    clearTimeout(settleTimer);
    window.removeEventListener('resize', handler);
    window.screen?.orientation?.removeEventListener?.('change', handler);
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
    if (elements.startBtn) {
      elements.startBtn.disabled = false;
      elements.startBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    const warningEl = document.getElementById('remedial-start-split-warning');
    if (warningEl) warningEl.classList.add('hidden');
  };
}

function disqualifyRemedial(reason = 'tab_switch_limit') {
  if (state.isFinished) return;
  state.remedialFailedReason = reason;
  state.isFinished = true;
  state.finishedAtTimestamp = Date.now();
  stopTimer();
  detachRemedialProctoring();
  hideRemedialSplitOverlay();
  saveQuizState();
  showToast(
    'สอบซ่อมไม่ผ่าน',
    reason === 'away_time_limit'
      ? `ออกนอกหน้าจอรวมเกิน ${REMEDIAL_MAX_AWAY_SECONDS} วินาที ระบบปรับเป็นไม่ผ่านทันที`
      : `สลับหน้าจอ/แบ่งจอเกิน ${REMEDIAL_MAX_TAB_SWITCHES} ครั้ง ระบบปรับเป็นไม่ผ่านทันที`,
    '⛔',
    'error'
  );
  showResults();
}

function recordRemedialViolation(kind) {
  if (!state.isRemedial || state.isFinished) return false;
  state.tabSwitchCount = (Number(state.tabSwitchCount) || 0) + 1;
  if (kind === 'split_screen') {
    state.splitScreenCount = (Number(state.splitScreenCount) || 0) + 1;
  }
  if (kind === 'split_screen' || kind === 'window_blur') {
    state.lastNonHiddenViolationAt = Date.now();
  }
  updateRemedialProctorBadge();
  saveQuizState();

  if (state.tabSwitchCount > REMEDIAL_MAX_TAB_SWITCHES) {
    disqualifyRemedial('tab_switch_limit');
    return true;
  }
  return false;
}

function checkRemedialSplitScreenOnActive() {
  if (!state.isRemedial || state.isFinished || state.activeScreen !== elements.quizScreen) return;
  const splitCheck = detectSplitScreenViewport(getCurrentViewportMetrics());
  if (splitCheck.isSplit) {
    showRemedialSplitOverlay();
    if (!state.isSplitBlocked) {
      state.isSplitBlocked = true;
      const dq = recordRemedialViolation('split_screen');
      if (!dq) {
        showToast(
          `คำเตือนครั้งที่ ${state.tabSwitchCount}/${REMEDIAL_MAX_TAB_SWITCHES}`,
          'ตรวจพบการเปิด 2 จอ (Split View) กรุณาขยายเต็มหน้าจอเพื่อสอบต่อ',
          '🚨',
          'error'
        );
      }
    }
  } else if (state.isSplitBlocked) {
    state.isSplitBlocked = false;
    hideRemedialSplitOverlay();
  }
}

function handleRemedialReturn() {
  if (!state.isRemedial || state.isFinished) return;
  const wasAway = Boolean(state.isAway);
  if (wasAway) {
    const elapsedSec = state.awayStartedAt ? Math.max(0, Math.round((Date.now() - state.awayStartedAt) / 1000)) : 0;
    state.awaySeconds = (Number(state.awaySeconds) || 0) + elapsedSec;
    state.isAway = false;
    state.awayStartedAt = null;
    saveQuizState();
    if (state.awaySeconds > REMEDIAL_MAX_AWAY_SECONDS) {
      disqualifyRemedial('away_time_limit');
      return;
    }
  }

  if (state.timerMode === 'overall' && state.deadlineTimestamp) {
    state.timeLeft = computeRemainingSeconds(state.deadlineTimestamp, Date.now(), state.freezeEndsAt);
    updateTimerDisplay();
    if (state.timeLeft <= 0) {
      stopTimer();
      handleTimeUp();
      return;
    }
  }

  if (wasAway && state.tabSwitchCount >= 1 && state.tabSwitchCount <= REMEDIAL_MAX_TAB_SWITCHES) {
    showToast(
      `คำเตือนครั้งที่ ${state.tabSwitchCount}/${REMEDIAL_MAX_TAB_SWITCHES}`,
      `ตรวจพบการสลับหน้าจอ (สะสม ${state.awaySeconds}/${REMEDIAL_MAX_AWAY_SECONDS} วิ) หากเกินกำหนดจะปรับไม่ผ่านทันที`,
      '🚨',
      'error'
    );
  }
}

function detachRemedialProctoring() {
  if (remedialBlurCheckTimer) {
    clearTimeout(remedialBlurCheckTimer);
    remedialBlurCheckTimer = null;
  }
  if (remedialSplitCheckTimer) {
    clearTimeout(remedialSplitCheckTimer);
    remedialSplitCheckTimer = null;
  }
  if (remedialProctorCleanup) {
    remedialProctorCleanup();
    remedialProctorCleanup = null;
  }
}

function attachRemedialProctoring() {
  detachRemedialProctoring();
  if (!state.isRemedial || state.isFinished) return;

  let isUnloading = false;
  const onBeforeUnload = () => {
    isUnloading = true;
    if (!state.isFinished && state.activeScreen === elements.quizScreen) {
      state.lastUnloadTimestamp = Date.now();
      state.wasAwayOnUnload = Boolean(state.isAway);
      saveQuizState();
    }
  };

  const onPageShow = () => {
    isUnloading = false;
    state.lastUnloadTimestamp = null;
    state.wasAwayOnUnload = false;
  };

  const onVisibilityChange = () => {
    if (isUnloading || state.isFinished || state.activeScreen !== elements.quizScreen) return;
    if (document.hidden) {
      if (remedialBlurCheckTimer) {
        clearTimeout(remedialBlurCheckTimer);
        remedialBlurCheckTimer = null;
      }
      if (!state.isAway) {
        state.isAway = true;
        state.awayStartedAt = Date.now();
        recordRemedialViolation('tab_switch');
      }
    } else {
      handleRemedialReturn();
    }
  };

  const onWindowBlur = () => {
    if (isUnloading || state.isFinished || state.activeScreen !== elements.quizScreen || state.isSplitBlocked) return;
    if (isLikelyTouchDevice()) return;
    if (remedialBlurCheckTimer) clearTimeout(remedialBlurCheckTimer);
    remedialBlurCheckTimer = setTimeout(() => {
      remedialBlurCheckTimer = null;
      if (isUnloading || state.isFinished || state.activeScreen !== elements.quizScreen) return;
      const shouldCount = shouldCountWindowBlurViolation({
        isTouchDevice: isLikelyTouchDevice(),
        isDocumentHidden: Boolean(document.hidden),
        hasFocus: typeof document.hasFocus === 'function' ? document.hasFocus() : true,
        isAway: Boolean(state.isAway),
        isSplitBlocked: Boolean(state.isSplitBlocked),
        now: Date.now(),
        lastNonHiddenViolationAt: Number(state.lastNonHiddenViolationAt) || 0,
      });
      if (shouldCount) {
        state.isAway = true;
        state.awayStartedAt = Date.now();
        recordRemedialViolation('window_blur');
      }
    }, REMEDIAL_BLUR_CONFIRM_MS);
  };

  const onWindowFocus = () => {
    if (remedialBlurCheckTimer) {
      clearTimeout(remedialBlurCheckTimer);
      remedialBlurCheckTimer = null;
    }
    handleRemedialReturn();
  };

  const onUserActive = () => {
    if (remedialBlurCheckTimer) {
      clearTimeout(remedialBlurCheckTimer);
      remedialBlurCheckTimer = null;
    }
    if (state.isAway && !document.hidden) {
      handleRemedialReturn();
    }
  };

  const isEditableTarget = (target) => {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest('input, textarea, math-field, [contenteditable="true"]'));
  };

  const scheduleSplitScreenCheck = () => {
    if (remedialSplitCheckTimer) clearTimeout(remedialSplitCheckTimer);
    remedialSplitCheckTimer = setTimeout(() => {
      remedialSplitCheckTimer = null;
      checkRemedialSplitScreenOnActive();
    }, REMEDIAL_SPLIT_DEBOUNCE_MS);
  };

  const onResizeOrOrientation = () => {
    scheduleSplitScreenCheck();
  };

  const onFullscreenChange = () => {
    checkRemedialSplitScreenOnActive();
  };

  const onEditableFocusOut = (e) => {
    if (isEditableTarget(e.target)) {
      scheduleSplitScreenCheck();
    }
  };

  const onCopyCut = (e) => {
    if (state.isFinished || state.activeScreen !== elements.quizScreen) return;
    if (isEditableTarget(e.target)) return;
    e.preventDefault();
    showToast('ไม่อนุญาตให้คัดลอก', 'โหมดสอบซ่อมไม่อนุญาตให้คัดลอกข้อความโจทย์', '🔒', 'warning');
  };

  const onContextMenu = (e) => {
    if (state.isFinished || state.activeScreen !== elements.quizScreen) return;
    if (isEditableTarget(e.target)) return;
    e.preventDefault();
  };

  window.addEventListener('beforeunload', onBeforeUnload);
  window.addEventListener('pagehide', onBeforeUnload);
  window.addEventListener('pageshow', onPageShow);
  document.addEventListener('visibilitychange', onVisibilityChange);
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  document.addEventListener('pointerdown', onUserActive, { passive: true });
  document.addEventListener('keydown', onUserActive, { passive: true });
  window.addEventListener('blur', onWindowBlur);
  window.addEventListener('focus', onWindowFocus);
  window.addEventListener('resize', onResizeOrOrientation);
  window.screen?.orientation?.addEventListener?.('change', onResizeOrOrientation);
  if (elements.quizScreen) {
    elements.quizScreen.addEventListener('copy', onCopyCut);
    elements.quizScreen.addEventListener('cut', onCopyCut);
    elements.quizScreen.addEventListener('contextmenu', onContextMenu);
    elements.quizScreen.addEventListener('focusout', onEditableFocusOut);
  }

  remedialProctorCleanup = () => {
    window.removeEventListener('beforeunload', onBeforeUnload);
    window.removeEventListener('pagehide', onBeforeUnload);
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    document.removeEventListener('pointerdown', onUserActive);
    document.removeEventListener('keydown', onUserActive);
    window.removeEventListener('blur', onWindowBlur);
    window.removeEventListener('focus', onWindowFocus);
    window.removeEventListener('resize', onResizeOrOrientation);
    window.screen?.orientation?.removeEventListener?.('change', onResizeOrOrientation);
    if (elements.quizScreen) {
      elements.quizScreen.removeEventListener('copy', onCopyCut);
      elements.quizScreen.removeEventListener('cut', onCopyCut);
      elements.quizScreen.removeEventListener('contextmenu', onContextMenu);
      elements.quizScreen.removeEventListener('focusout', onEditableFocusOut);
    }
  };
}

function checkForSavedQuiz(action) {
  const urlParams = new URLSearchParams(window.location.search);
  const savedStateJSON = localStorage.getItem(state.storageKey);

  // Case 1: Viewing results directly. This has the highest priority.
  if (action === 'view_results') {
    if (savedStateJSON) {
      try {
        const savedState = JSON.parse(savedStateJSON);
        // Validate state before using it
        if (typeof savedState.currentQuestionIndex === 'number' && Array.isArray(savedState.shuffledQuestions)) {
          loadStateFromSave(savedState);
          showResults(true); // Call with isViewOnly = true
          return; // Done.
        }
      } catch (e) {
        console.error("Error parsing saved state for viewing results:", e);
        clearSavedState();
      }
    }
    switchScreen(elements.startScreen);
    showToast('ไม่พบผลคะแนนเดิม', 'ไม่พบข้อมูลผลคะแนนที่บันทึกไว้ในเครื่องนี้', 'ℹ️', 'info');
    return;
  }

  // Case 2: Resuming a quiz in progress.
  if (savedStateJSON) {
    try {
      const savedState = JSON.parse(savedStateJSON);

      // --- NEW VALIDATION LOGIC ---
      // Check if the saved state is from an older version (lacking the 'type' property in questions)
      const isStateValid = savedState &&
        typeof savedState.currentQuestionIndex === 'number' &&
        Array.isArray(savedState.shuffledQuestions) &&
        savedState.shuffledQuestions.length > 0 &&
        // Check if every question object has a 'type' property.
        savedState.shuffledQuestions.every(q => q && typeof q.type === 'string');

      if (isStateValid) {
        const answeredLen = Array.isArray(savedState.userAnswers)
          ? savedState.userAnswers.filter(a => a !== null).length
          : 0;
        const isRemedialSaved = Boolean(savedState.isRemedial) || state.isRemedial;
        const savedRemedialPassed = isRemedialSaved && evaluateRemedialStatus({
          shuffledQuestions: savedState.shuffledQuestions,
          userAnswers: savedState.userAnswers || [],
          score: Number(savedState.score) || 0,
          passingScore: Number(savedState.passingScore) || state.passingScore || 3,
          remedialRule: savedState.remedialRule || state.remedialRule || null,
          remedialFailedReason: savedState.remedialFailedReason || null,
        }).isPassed;
        const savedEffectiveDeadline = isRemedialSaved
          ? getRemedialEffectiveDeadline(savedState, state.storageKey)
          : null;
        const savedRemedialExpired = Boolean(
          isRemedialSaved &&
          savedEffectiveDeadline &&
          Date.now() >= savedEffectiveDeadline
        );
        const alreadyFinished = Boolean(savedState.isFinished)
          || Boolean(savedState.remedialFailedReason)
          || savedRemedialPassed
          || savedRemedialExpired
          || (answeredLen >= savedState.shuffledQuestions.length);

        // Remedial Mode NEVER shows resume-modal (prevents pausing clock or restarting same 5 questions)
        if (isRemedialSaved) {
          if (alreadyFinished) {
            loadStateFromSave(savedState);
            showResults(true);
            return;
          }
          resumeQuiz(savedState);
          return;
        }

        // State is valid and modern, show the resume prompt (or resume directly when requested).
        if (!alreadyFinished) {
          if (action === 'resume') {
            resumeQuiz(savedState);
            return;
          }
          switchScreen(elements.startScreen);
          if (elements.resumeModal && resumeModalHandler) {
            resumeModalHandler.open();
            elements.resumeRejectBtn.onclick = () => {
              clearSavedState();
              resumeModalHandler.close();
            };
            elements.resumeConfirmBtn.onclick = () => {
              resumeQuiz(savedState);
              resumeModalHandler.close();
            };
          }
          return; // Done.
        }
      } else {
        // State is old or invalid, clear it and notify the user.
        console.warn("Invalid or outdated quiz state found in localStorage. Clearing it to start fresh.");
        clearSavedState();
      }
    } catch (e) {
      console.error("Error parsing saved quiz state for resume:", e);
      clearSavedState();
    }
  }

  // Case 3: Default case - no valid saved state or not resuming.
  // If it's a non-remedial custom quiz OR a challenge (multiplayer), auto-start to skip redundant checks.
  // Remedial mode ALWAYS shows the Start Screen rules banner so students read the rules before the locked timer begins.
  if ((state.isCustomQuiz && !state.isRemedial) || state.isChallenge) {
    // Explicitly hide start screen to prevent overlap since switchScreen won't hide it
    // if activeScreen is null (initial load).
    if (elements.startScreen) {
      elements.startScreen.classList.add('hidden');
    }
    startQuiz();
  } else {
    // Standard quiz flow -> show start screen
    switchScreen(elements.startScreen);
    if (state.isRemedial) {
      attachRemedialStartSplitGuard();
    }
  }
}
/* Original auto-start logic:
  if (state.isCustomQuiz || state.isChallenge) {
    // ...
    startQuiz();
  } else { ... }
*/


// --- Timer Functions ---

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
  if (state.freezeTimeoutId) {
    clearTimeout(state.freezeTimeoutId);
    state.freezeTimeoutId = null;
  }
  state.isTimeFrozen = false;
  if (elements.timerDisplay) {
    elements.timerDisplay.classList.remove(
      'text-blue-600', 'dark:text-blue-300', 'text-blue-500',
      'bg-blue-500/15', 'dark:bg-blue-400/15', 'border-blue-500/40',
      'animate-pulse'
    );
  }
}

function updateTimerDisplay() {
  if (!elements.timerDisplay || !elements.timerValue) return;
  const minutes = Math.floor(state.timeLeft / 60);
  const seconds = state.timeLeft % 60;
  elements.timerValue.textContent = `${minutes
    .toString()
    .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  // --- New: Update pill color (text + bg + border) based on time left ---
  if (state.timerMode === "none" || state.initialTime <= 0 || state.isTimeFrozen) return;

  const percentage = (state.timeLeft / state.initialTime) * 100;
  const timerClasses = elements.timerDisplay.classList;

  // Remove all potential color classes to reset
  timerClasses.remove(
    "text-green-600", "dark:text-green-500",
    "text-emerald-600", "dark:text-emerald-400",
    "bg-emerald-500/10", "dark:bg-emerald-400/10", "border-emerald-500/20",
    "text-orange-500", "dark:text-orange-400",
    "bg-orange-500/10", "dark:bg-orange-400/10", "border-orange-500/20",
    "text-red-600", "dark:text-red-400",
    "bg-red-500/10", "dark:bg-red-400/10", "border-red-500/20",
    "text-blue-600", "dark:text-blue-300", "text-blue-500",
    "bg-blue-500/15", "dark:bg-blue-400/15", "border-blue-500/40"
  );

  // Add the appropriate color classes based on the percentage of time remaining
  if (percentage > 50) {
    timerClasses.add("text-emerald-600", "dark:text-emerald-400", "bg-emerald-500/10", "dark:bg-emerald-400/10", "border-emerald-500/20");
  } else if (percentage > 25) {
    timerClasses.add("text-orange-500", "dark:text-orange-400", "bg-orange-500/10", "dark:bg-orange-400/10", "border-orange-500/20");
  } else {
    timerClasses.add("text-red-600", "dark:text-red-400", "bg-red-500/10", "dark:bg-red-400/10", "border-red-500/20");
  }

  // Add a pulsing animation when time is very low
  if (state.timeLeft <= 10 && state.timeLeft > 0) {
    timerClasses.add("anim-pulse-warning");
  } else {
    timerClasses.remove("anim-pulse-warning");
  }
}

function tick() {
  if (state.timerMode === "overall" && state.deadlineTimestamp) {
    state.timeLeft = computeRemainingSeconds(state.deadlineTimestamp, Date.now(), state.freezeEndsAt);
  } else {
    state.timeLeft--;
  }
  updateTimerDisplay();
  if (state.timeLeft <= 0) {
    stopTimer();
    handleTimeUp();
  }
}

function startTimer() {
  if (state.timerMode === "none") {
    elements.timerDisplay.classList.add("hidden");
    return;
  }
  if (state.timerMode === "perQuestion") {
    // Use custom time if provided, otherwise use default
    let baseTime = (state.customTime && state.customTime > 0)
      ? state.customTime
      : config.timerDefaults.perQuestion;

    // Apply Time Dilator perk for calculation questions
    const currentQ = state.shuffledQuestions[state.currentQuestionIndex];
    const isCalcQuestion = Boolean(currentQ && (currentQ.category === 'calculation' || currentQ.type === 'fill-in-number' || currentQ.type === 'multiple-select'));
    if (isCalcQuestion && state.game && state.game.hasPerk('time_dilator')) {
      const timePerkLvl = state.game.getPerkLevel('time_dilator');
      if (timePerkLvl === 1) baseTime += 5;
      else if (timePerkLvl === 2) baseTime += 10;
      else if (timePerkLvl >= 3) baseTime += 15;
    }

    state.timeLeft = baseTime;
    state.initialTime = state.timeLeft;
  }

  elements.timerDisplay.classList.remove("hidden");
  updateTimerDisplay();
  state.timerId = setInterval(tick, 1000);
}

function freezeTime(durationMs = 30000, options = {}) {
  const isResume = Boolean(options?.isResume);
  stopTimer();
  state.isTimeFrozen = true;
  if (state.timerMode === 'overall' && state.deadlineTimestamp && !isResume) {
    state.deadlineTimestamp += durationMs;
    state.freezeEndsAt = Date.now() + durationMs;
    saveQuizState();
  }
  if (elements.timerDisplay) {
    elements.timerDisplay.classList.remove(
      'text-green-600', 'dark:text-green-500',
      'text-emerald-600', 'dark:text-emerald-400',
      'bg-emerald-500/10', 'dark:bg-emerald-400/10', 'border-emerald-500/20',
      'text-orange-500', 'dark:text-orange-400',
      'bg-orange-500/10', 'dark:bg-orange-400/10', 'border-orange-500/20',
      'text-red-600', 'dark:text-red-400',
      'bg-red-500/10', 'dark:bg-red-400/10', 'border-red-500/20'
    );
    elements.timerDisplay.classList.add(
      'text-blue-600', 'dark:text-blue-300',
      'bg-blue-500/15', 'dark:bg-blue-400/15', 'border-blue-500/40',
      'animate-pulse'
    );
  }

  state.freezeTimeoutId = setTimeout(() => {
    state.freezeTimeoutId = null;
    state.isTimeFrozen = false;
    state.freezeEndsAt = null;
    if (state.isRemedial) saveQuizState();
    if (elements.timerDisplay) {
      elements.timerDisplay.classList.remove(
        'text-blue-600', 'dark:text-blue-300', 'text-blue-500',
        'bg-blue-500/15', 'dark:bg-blue-400/15', 'border-blue-500/40',
        'animate-pulse'
      );
    }
    updateTimerDisplay();
    if (state.activeScreen === elements.quizScreen && state.timerMode !== 'none') {
      stopTimer();
      state.timerId = setInterval(tick, 1000); // Resume timer
    }
  }, durationMs);
}

function handleTimeUp() {
  if (state.timerMode === "perQuestion") {
    // Ensure we don't proceed if the question index is out of bounds
    if (state.currentQuestionIndex >= state.shuffledQuestions.length) {
      showResults(); // The quiz is over, just show results
      return;
    }
    const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];

    // Handle multi-select timeout
    if (currentQuestion.type === 'multiple-select') {
      const correctAnswers = (currentQuestion.answer || []).map(a => String(a).trim());
      state.userAnswers[state.currentQuestionIndex] = {
        question: currentQuestion.question,
        selectedAnswer: [], // Record as empty selection
        correctAnswer: correctAnswers,
        isCorrect: false,
        explanation: currentQuestion.explanation,
        subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
        sourceQuizTitle: currentQuestion.sourceQuizTitle,
        sourceQuizCategory: currentQuestion.sourceQuizCategory,
        sim: currentQuestion.sim || null
      };
      showFeedback(false, "หมดเวลา! " + (currentQuestion.explanation || ""), correctAnswers);
      Array.from(elements.options.querySelectorAll('input[type="checkbox"]')).forEach(cb => cb.disabled = true);
    } else if (currentQuestion.type === 'fill-in') {
      const correctAnswers = currentQuestion.answer.map(a => String(a).trim());
      state.userAnswers[state.currentQuestionIndex] = {
        question: currentQuestion.question,
        selectedAnswer: "ไม่ได้ตอบ (หมดเวลา)",
        correctAnswer: correctAnswers,
        isCorrect: false,
        explanation: currentQuestion.explanation,
        subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
        sourceQuizTitle: currentQuestion.sourceQuizTitle,
        sourceQuizCategory: currentQuestion.sourceQuizCategory,
        sim: currentQuestion.sim || null
      };
      showFeedback(false, "หมดเวลา! " + (currentQuestion.explanation || ""), correctAnswers.join(' หรือ '));
      const answerInput = document.getElementById('fill-in-answer');
      if (answerInput) answerInput.disabled = true;
    } else if (currentQuestion.type === 'fill-in-number') {
      const correctAnswer = `${currentQuestion.answer} ${currentQuestion.unit || ''}`.trim();
      state.userAnswers[state.currentQuestionIndex] = {
        question: currentQuestion.question,
        selectedAnswer: "ไม่ได้ตอบ (หมดเวลา)",
        correctAnswer: correctAnswer,
        isCorrect: false,
        explanation: currentQuestion.explanation,
        subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
        sourceQuizTitle: currentQuestion.sourceQuizTitle,
        sourceQuizCategory: currentQuestion.sourceQuizCategory,
        sim: currentQuestion.sim || null
      };
      showFeedback(false, "หมดเวลา! " + (currentQuestion.explanation || ""), correctAnswer);
      const answerInput = document.getElementById('fill-in-number-answer');
      if (answerInput) answerInput.disabled = true;
    } else {
      // Default single-choice timeout
      const correctAnswerValue = currentQuestion.answer;
      const correctAnswer = (correctAnswerValue ?? "").toString().trim();
      state.userAnswers[state.currentQuestionIndex] = {
        question: currentQuestion.question,
        selectedAnswer: "ไม่ได้ตอบ (หมดเวลา)",
        correctAnswer: correctAnswer,
        isCorrect: false,
        explanation: currentQuestion.explanation,
        subCategory: currentQuestion.subCategory || 'ไม่มีหมวดหมู่',
        sourceQuizTitle: currentQuestion.sourceQuizTitle,
        sourceQuizCategory: currentQuestion.sourceQuizCategory,
        sim: currentQuestion.sim || null
      };
      const feedbackExplanation = "หมดเวลา! " + (currentQuestion.explanation || "");
      showFeedback(false, feedbackExplanation, correctAnswer);
      Array.from(elements.options.children).forEach((button) => (button.disabled = true));
    }

    // Common actions for any per-question timeout
    saveQuizState();
    updateLobbyScore();
    elements.nextBtn.classList.remove("hidden");
    updateNextButtonAppearance('next');
  } else if (state.timerMode === "overall") {
    showResults();
  }
}

// --- Sound Management ---

// --- Sound Functions ---
function updateSoundButton() {
  if (!elements.soundToggleBtn) return;
  elements.soundToggleBtn.innerHTML = state.isSoundEnabled
    ? config.soundOnIcon
    : config.soundOffIcon;
  elements.soundToggleBtn.setAttribute('aria-label', state.isSoundEnabled ? 'ปิดเสียงประกอบ' : 'เปิดเสียงประกอบ');
  elements.soundToggleBtn.setAttribute('aria-pressed', String(state.isSoundEnabled));
}

function toggleSound() {
  state.isSoundEnabled = !state.isSoundEnabled;
  localStorage.setItem("quizSoundEnabled", state.isSoundEnabled);
  updateSoundButton();
}

function initializeSound() {
  const savedSoundSetting = localStorage.getItem("quizSoundEnabled");
  // Default to true if not set, otherwise use the saved setting
  state.isSoundEnabled = savedSoundSetting !== "false";
  updateSoundButton();
}

// --- Event Binding ---

function bindEventListeners() {
  // The main action button now has a central handler.
  if (elements.skipBtn) {
    elements.skipBtn.addEventListener("click", skipQuestion);
  }
  if (elements.nextBtn) {
    elements.nextBtn.addEventListener("click", handleNextButtonClick);
  }

  // Global Desktop Keyboard Shortcuts (Enter, Space, 1-4, H, C)
  document.addEventListener("keydown", (e) => {
    const activeEl = document.activeElement;
    const isEditableTarget = Boolean(
      activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.tagName === 'SELECT' ||
        activeEl.isContentEditable
      )
    );
    const isInsideCalculator = Boolean(
      activeEl && typeof activeEl.closest === 'function' && activeEl.closest('#scientific-calculator-modal')
    );
    const isButtonFocused = Boolean(activeEl && activeEl.tagName === 'BUTTON');
    const calcModal = document.getElementById("scientific-calculator-modal");
    const isCalculatorOpen = Boolean(calcModal && calcModal.classList.contains("visible"));
    const splitOverlay = document.getElementById("remedial-split-screen-overlay");
    const isSplitOverlayOpen = Boolean(splitOverlay && !splitOverlay.classList.contains("hidden"));
    const isModalOpen = Boolean(
      document.querySelector(".modal:not(.hidden)") ||
      document.querySelector("dialog[open]")
    );

    const currentQ = state.shuffledQuestions?.[state.currentQuestionIndex];
    const isMcq = Boolean(currentQ && !['multiple-select', 'fill-in', 'fill-in-number'].includes(currentQ.type));
    const isAnswered = state.userAnswers?.[state.currentQuestionIndex] !== null;
    const optionButtons = elements.options ? elements.options.querySelectorAll('.option-btn:not(:disabled)') : [];
    const hintBtn = elements.hintBtn || document.getElementById('hint-btn');
    const calcBtn = document.getElementById('calculator-toggle-btn');

    const action = resolveQuizShortcutAction(e.key, {
      isStartScreen: state.activeScreen === elements.startScreen,
      isQuizScreen: state.activeScreen === elements.quizScreen,
      ctrlOrMetaOrAlt: Boolean(e.ctrlKey || e.metaKey || e.altKey),
      isEditableTarget,
      isInsideCalculator,
      isButtonFocused,
      isModalOpen,
      isCalculatorOpen,
      isSplitOverlayOpen,
      isMcqUnanswered: isMcq && !isAnswered,
      optionCount: optionButtons.length,
      canNextOrSubmit: Boolean(elements.nextBtn && !elements.nextBtn.classList.contains("hidden") && !elements.nextBtn.disabled),
      canToggleHint: Boolean(elements.hintSection && !elements.hintSection.classList.contains('hidden') && hintBtn && !hintBtn.classList.contains('hidden') && !hintBtn.disabled),
      hasCalculatorButton: Boolean(calcBtn),
    });

    if (!action) return;

    if (action.type === 'start_quiz') {
      if (elements.startBtn && !elements.startBtn.classList.contains("hidden") && !elements.startBtn.disabled) {
        e.preventDefault();
        startQuiz();
      }
    } else if (action.type === 'toggle_calculator') {
      e.preventDefault();
      calcBtn?.click();
    } else if (action.type === 'select_option') {
      const targetBtn = optionButtons[action.index];
      if (targetBtn) {
        e.preventDefault();
        targetBtn.click();
      }
    } else if (action.type === 'toggle_hint') {
      e.preventDefault();
      hintBtn?.click();
    } else if (action.type === 'next_or_submit') {
      e.preventDefault();
      if (activeEl && typeof activeEl.blur === "function") {
        activeEl.blur();
      }
      handleNextButtonClick();
    }
  });

  // Keep other listeners as they are.
  if (elements.startBtn) {
    elements.startBtn.addEventListener("click", startQuiz);
  }
  if (elements.prevBtn) elements.prevBtn.addEventListener("click", showPreviousQuestion);
  if (elements.restartBtn) elements.restartBtn.addEventListener("click", startQuiz);
  if (elements.reviewBtn) elements.reviewBtn.addEventListener("click", showReview);
  if (elements.backToResultBtn) elements.backToResultBtn.addEventListener("click", backToResult);
  // Removed duplicate unconditional bindings that might crash if elements are missing
  if (elements.soundToggleBtn) {
    elements.soundToggleBtn.addEventListener("click", toggleSound);
  }
  // New: Add listener for the hint button
  if (elements.hintBtn) {
    elements.hintBtn.addEventListener("click", toggleHint);
  } else {
    // Retry binding if element wasn't caught in initial cache (sometimes happens with dynamic elements, though here it is static)
    const btn = document.getElementById('hint-btn');
    if (btn) btn.addEventListener('click', toggleHint);
  }
}

/**
 * Toggles the visibility of the hint text.
 * Applies penalty logic when first revealed.
 */
function toggleHint() {
  const hintText = document.getElementById('hint-text');
  const currentQuestion = state.shuffledQuestions[state.currentQuestionIndex];

  if (!hintText || !currentQuestion || !currentQuestion.hint) return;

  const isHidden = hintText.classList.contains('hidden');

  if (isHidden) {
    if (state.isRemedial) {
      const alreadyPaid = Boolean(state.unlockedHints?.[state.currentQuestionIndex]) || state.hintUsed;
      if (!alreadyPaid) {
        const spent = state.game && typeof state.game.spendXP === 'function'
          ? state.game.spendXP(REMEDIAL_HINT_COST)
          : false;
        if (!spent) {
          showToast('XP ไม่เพียงพอ', `ต้องมีอย่างน้อย ${REMEDIAL_HINT_COST} XP เพื่อเปิดคำใบ้ในโหมดสอบซ่อม`, '⚠️', 'error');
          return;
        }
        if (!state.unlockedHints) state.unlockedHints = {};
        state.unlockedHints[state.currentQuestionIndex] = true;
        state.hintUsed = true;
        state.remedialXpSpent = (state.remedialXpSpent || 0) + REMEDIAL_HINT_COST;
        state.game.updateHeaderAvatar?.();
        saveQuizState();
        showToast('เปิดคำใบ้แล้ว', `หัก ${REMEDIAL_HINT_COST} XP จากคลังเรียบร้อยแล้ว`, '💡', 'warning');
      }
    } else if (!state.hintUsed) {
      // Mark as used for penalty in normal mode
      state.hintUsed = true;
      // Only toast if it's the first time and answer isn't submitted yet
      if (!state.userAnswers[state.currentQuestionIndex]) {
        showToast('คำใบ้ถูกเปิดแล้ว', 'คะแนนข้อนี้จะถูกหัก 10 xp หากตอบถูก', '💡', 'warning');
      }
    }

    // Reveal Hint
    hintText.classList.remove('hidden');
    hintText.innerHTML = `<strong>คำใบ้:</strong> ${currentQuestion.hint}`;
    renderMath(hintText);

    // Update Button Style
    if (elements.hintBtn) {
      elements.hintBtn.innerHTML = formatHintButtonHTML('ซ่อนคำใบ้');
    }
  } else {
    // Hide Hint
    hintText.classList.add('hidden');
    if (elements.hintBtn) {
      if (state.isRemedial) {
        elements.hintBtn.innerHTML = state.hintUsed
          ? formatHintButtonHTML('แสดงคำใบ้', 'จ่ายแล้ว', 'muted')
          : formatHintButtonHTML('แสดงคำใบ้', `-${REMEDIAL_HINT_COST} XP ทันที`, 'amber');
      } else if (state.hintUsed) {
        elements.hintBtn.innerHTML = formatHintButtonHTML('แสดงคำใบ้', 'เปิดแล้ว', 'muted');
      } else {
        elements.hintBtn.innerHTML = formatHintButtonHTML('แสดงคำใบ้', '-10 XP', 'amber');
      }
    }
  }
}

function updateBossHpDisplay(damageDealt = 0) {
  const bossBanner = document.getElementById('boss-hp-banner');
  if (!bossBanner || !state.game) return;

  const boss = state.game.getCurrentWeeklyBoss();
  if (!boss) return;

  // Unhide the real-time boss banner only if in dedicated Boss Raid mode
  const urlParams = new URLSearchParams(window.location.search);
  const isBossMode = urlParams.get('mode') === 'boss' || urlParams.get('id') === 'boss';
  if (isBossMode) {
    bossBanner.classList.remove('hidden');
  } else {
    bossBanner.classList.add('hidden');
  }

  const iconEl = document.getElementById('boss-icon-display');
  const nameEl = document.getElementById('boss-name-display');
  const textEl = document.getElementById('boss-hp-text');
  const fillEl = document.getElementById('boss-hp-fill');

  if (iconEl) iconEl.textContent = boss.icon;
  if (nameEl) nameEl.textContent = `⚔️ บอสประจำสัปดาห์: ${boss.name}`;
  if (textEl) textEl.textContent = `${boss.currentHp} / ${boss.maxHp} HP`;

  const hpPercent = Math.min(100, Math.max(0, (boss.currentHp / boss.maxHp) * 100));
  if (fillEl) fillEl.style.width = `${hpPercent}%`;

  if (damageDealt > 0) {
    const dmgAnim = document.createElement('div');
    dmgAnim.className = 'absolute right-4 top-2 text-red-400 font-black font-mono text-xs sm:text-sm animate-bounce pointer-events-none transition-all duration-700 bg-red-950/90 px-2 py-0.5 rounded-full border border-red-500/50 shadow-lg z-20';
    dmgAnim.innerHTML = `💥 -${damageDealt} HP!`;
    bossBanner.appendChild(dmgAnim);
    setTimeout(() => {
      dmgAnim.style.opacity = '0';
      dmgAnim.style.transform = 'translateY(-10px)';
      setTimeout(() => dmgAnim.remove(), 400);
    }, 800);
  }
}
