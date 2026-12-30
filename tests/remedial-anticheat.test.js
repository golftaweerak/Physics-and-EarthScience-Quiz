import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

vi.mock('../scripts/modal-handler.js', () => ({ ModalHandler: vi.fn() }));
vi.mock('../scripts/toast.js', () => ({ showToast: vi.fn() }));
vi.mock('../scripts/firebase-config.js', () => ({ db: {}, auth: {} }));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  updateDoc: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(),
  runTransaction: vi.fn(),
}));
vi.mock('../scripts/auth-manager.js', () => ({
  authManager: { currentUser: null, waitForAuthReady: vi.fn(), saveQuizHistoryItem: vi.fn(), deleteQuizHistoryItem: vi.fn() },
}));
vi.mock('../scripts/syllabus-manager.js', () => ({ getSyllabusForCategory: vi.fn() }));

import {
  REMEDIAL_MAX_TAB_SWITCHES,
  REMEDIAL_HINT_COST,
  REMEDIAL_TAB_CLOSE_GRACE_SECONDS,
  REMEDIAL_MAX_AWAY_SECONDS,
  REMEDIAL_BLUR_CONFIRM_MS,
  REMEDIAL_VIOLATION_COOLDOWN_MS,
  REMEDIAL_SPLIT_DEBOUNCE_MS,
  computeRemainingSeconds,
  computeUnloadAwaySeconds,
  detectSplitScreenViewport,
  isLikelyTouchDevice,
  shouldCountWindowBlurViolation,
  getResultInfo,
} from '../scripts/quiz-logic.js';
import { getQuizProgress, getRemedialEffectiveDeadline } from '../scripts/data-manager.js';
import { buildGroupedQuizData, findActiveRemedialQuiz, safeSaveCustomQuizzesList } from '../scripts/custom-quiz-handler.js';

const repoRoot = path.resolve(process.cwd());

describe('Remedial wall-clock timer & freeze math (computeRemainingSeconds)', () => {
  it('computes real remaining seconds from deadlineTimestamp across reloads', () => {
    const start = 1_000_000;
    const deadline = start + 600_000;
    expect(computeRemainingSeconds(deadline, start)).toBe(600);
    expect(computeRemainingSeconds(deadline, start + 45_000)).toBe(555);
    expect(computeRemainingSeconds(deadline, start + 600_000)).toBe(0);
    expect(computeRemainingSeconds(deadline, start + 650_000)).toBe(0);
  });

  it('pauses countdown accurately during freezeEndsAt window and resumes after expiry', () => {
    const start = 1_000_000;
    // Freeze triggered at t=100s (500s left) for 30s -> deadline extended +30s
    const deadline = start + 630_000;
    const freezeEndsAt = start + 130_000;

    expect(computeRemainingSeconds(deadline, start + 100_000, freezeEndsAt)).toBe(500);
    expect(computeRemainingSeconds(deadline, start + 115_000, freezeEndsAt)).toBe(500);
    expect(computeRemainingSeconds(deadline, start + 130_000, freezeEndsAt)).toBe(500);
    expect(computeRemainingSeconds(deadline, start + 131_000, freezeEndsAt)).toBe(499);
    expect(computeRemainingSeconds(deadline, start + 630_000, freezeEndsAt)).toBe(0);
  });

  it('handles missing or invalid deadline safely', () => {
    expect(computeRemainingSeconds(null, 1000)).toBe(0);
    expect(computeRemainingSeconds(NaN, 1000)).toBe(0);
  });
});

describe('Split-screen viewport detector (detectSplitScreenViewport)', () => {
  it('allows normal full-screen iPad landscape and portrait', () => {
    expect(detectSplitScreenViewport({
      innerWidth: 1180, innerHeight: 720, outerHeight: 820,
      screenWidth: 1180, screenHeight: 820, orientationType: 'landscape-primary',
    }).isSplit).toBe(false);

    expect(detectSplitScreenViewport({
      innerWidth: 820, innerHeight: 1080, outerHeight: 1180,
      screenWidth: 820, screenHeight: 1180, orientationType: 'portrait-primary',
    }).isSplit).toBe(false);
  });

  it('detects iPad Split View 50/50 and 67/33 in landscape and portrait', () => {
    const halfLandscape = detectSplitScreenViewport({
      innerWidth: 585, innerHeight: 720, outerHeight: 820,
      screenWidth: 1180, screenHeight: 820, orientationType: 'landscape-primary',
    });
    expect(halfLandscape.isSplit).toBe(true);
    expect(halfLandscape.reason).toBe('width_ratio');

    const twoThirdsLandscape = detectSplitScreenViewport({
      innerWidth: 780, innerHeight: 720, outerHeight: 820,
      screenWidth: 1180, screenHeight: 820, orientationType: 'landscape-primary',
    });
    expect(twoThirdsLandscape.isSplit).toBe(true);

    const halfPortrait = detectSplitScreenViewport({
      innerWidth: 405, innerHeight: 1080, outerHeight: 1180,
      screenWidth: 820, screenHeight: 1180, orientationType: 'portrait-primary',
    });
    expect(halfPortrait.isSplit).toBe(true);
  });

  it('does NOT trigger false positive when mobile virtual keyboard opens', () => {
    const phoneWithKeyboard = detectSplitScreenViewport({
      innerWidth: 390, innerHeight: 450, outerHeight: 844,
      screenWidth: 390, screenHeight: 844, orientationType: 'portrait-primary',
    });
    expect(phoneWithKeyboard.isSplit).toBe(false);
  });

  it('detects Android vertical split-screen and landscape side-by-side split on phones', () => {
    const androidSplit = detectSplitScreenViewport({
      innerWidth: 390, innerHeight: 380, outerHeight: 410,
      screenWidth: 390, screenHeight: 844, orientationType: 'portrait-primary',
    });
    expect(androidSplit.isSplit).toBe(true);
    expect(androidSplit.reason).toBe('mobile_vertical_split');

    const androidLandscapeSplit = detectSplitScreenViewport({
      innerWidth: 410, innerHeight: 390, outerHeight: 390,
      screenWidth: 390, screenHeight: 844, orientationType: 'landscape-primary',
    });
    expect(androidLandscapeSplit.isSplit).toBe(true);
    expect(androidLandscapeSplit.reason).toBe('mobile_landscape_split');

    const normalLandscapePhone = detectSplitScreenViewport({
      innerWidth: 780, innerHeight: 390, outerHeight: 390,
      screenWidth: 390, screenHeight: 844, orientationType: 'landscape-primary',
    });
    expect(normalLandscapePhone.isSplit).toBe(false);
  });

  it('detects Desktop side-by-side windows and ignores zero-sized jsdom screens', () => {
    expect(detectSplitScreenViewport({
      innerWidth: 940, innerHeight: 960, outerHeight: 1040,
      screenWidth: 1920, screenHeight: 1080, orientationType: 'landscape-primary',
    }).isSplit).toBe(true);

    expect(detectSplitScreenViewport({
      innerWidth: 1024, innerHeight: 768, outerHeight: 768,
      screenWidth: 0, screenHeight: 0, orientationType: '',
    }).isSplit).toBe(false);
  });
});

describe('Remedial disqualification result formatting', () => {
  it('forces fail result when tabSwitchCount exceeds limit even with score >= passingScore', () => {
    const info = getResultInfo(60, {
      isRemedial: true,
      correctAnswers: 3,
      answeredCount: 3,
      totalQuestions: 5,
      passingScore: 3,
      remedialFailedReason: 'tab_switch_limit',
      tabSwitchCount: 4,
    });
    expect(REMEDIAL_MAX_TAB_SWITCHES).toBe(3);
    expect(REMEDIAL_HINT_COST).toBe(10);
    expect(REMEDIAL_TAB_CLOSE_GRACE_SECONDS).toBe(10);
    expect(REMEDIAL_MAX_AWAY_SECONDS).toBe(45);
    expect(info.isPassed).toBe(false);
    expect(info.circleMainText).toBe('ไม่ผ่าน');
    expect(info.title).toContain('สลับหน้าจอเกินกำหนด');
  });

  it('forces fail result when cumulative awaySeconds exceeds 45s limit', () => {
    const info = getResultInfo(60, {
      isRemedial: true,
      correctAnswers: 3,
      answeredCount: 3,
      totalQuestions: 5,
      passingScore: 3,
      remedialFailedReason: 'away_time_limit',
      awaySeconds: 50,
    });
    expect(info.isPassed).toBe(false);
    expect(info.circleMainText).toBe('ไม่ผ่าน');
    expect(info.title).toContain('ออกนอกหน้าจอนานเกินกำหนด');
    expect(info.message).toContain('50 วินาที');

    const key = 'quizState-remedial_away_dq';
    localStorage.setItem(key, JSON.stringify({
      currentQuestionIndex: 2,
      score: 3,
      shuffledQuestions: [{ type: 'fill-in-number' }, {}, {}, {}, {}],
      userAnswers: [{ isCorrect: true }, { isCorrect: true }, { isCorrect: true }, null, null],
      isFinished: true,
      isRemedial: true,
      passingScore: 3,
      remedialFailedReason: 'away_time_limit',
      awaySeconds: 50,
    }));
    const progress = getQuizProgress(key, 5);
    expect(progress.isFinished).toBe(true);
    expect(progress.remedialPassed).toBe(false);
    expect(progress.remedialFailedReason).toBe('away_time_limit');
    localStorage.removeItem(key);
  });
});

describe('Remedial-only question pool isolation (buildGroupedQuizData)', () => {
  it('puts isRemedialOnly questions strictly into fillIn and excludes them from theory/calculation', () => {
    const grouped = buildGroupedQuizData([
      {
        type: 'fill-in-number',
        question: 'ข้อสอบซ่อมเท่านั้น',
        sourceQuizCategory: 'PhysicsM4',
        isRemedialOnly: true,
        subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'ซ่อมบทที่ 4 ครั้งที่ 1' },
      },
      {
        type: 'fill-in-number',
        question: 'ข้อสอบทั่วไป',
        sourceQuizCategory: 'PhysicsM4',
        isRemedialOnly: false,
        subCategory: { main: 'บทที่ 4: สมดุลกล', specific: 'ซ่อมบทที่ 4 ครั้งที่ 1' },
      },
    ]);

    const topic = grouped.PhysicsM4['บทที่ 4: สมดุลกล']['ซ่อมบทที่ 4 ครั้งที่ 1'];
    expect(topic.fillIn).toHaveLength(2);
    expect(topic.calculation).toHaveLength(1);
    expect(topic.calculation[0].question).toBe('ข้อสอบทั่วไป');
    expect(topic.theory).toHaveLength(0);
  });
});

describe('Remedial anti-cheat source contracts', () => {
  it('hides explanations mid-exam, spends XP on hints, blocks boss/streak, and locks restart/edit', () => {
    const logic = fs.readFileSync(path.join(repoRoot, 'scripts/quiz-logic.js'), 'utf8');
    expect(logic).toContain('บันทึกคำตอบแล้ว — ยังไม่ถูกต้อง');
    expect(logic).toContain('ไม่แสดงเฉลยระหว่างสอบ');
    expect(logic).toContain('state.game.spendXP(REMEDIAL_HINT_COST)');
    expect(logic).toContain('if (!state.isRemedial)');
    expect(logic).toContain('remedial-proctor-badge');
    expect(logic).toContain('remedial-split-screen-overlay');
    expect(logic).toContain("disqualifyRemedial('tab_switch_limit')");
    expect(logic).toContain("disqualifyRemedial('away_time_limit')");
    expect(logic).toContain('lastUnloadTimestamp');
    expect(logic).toContain('elements.restartBtn?.classList.add(\'hidden\')');

    const handler = fs.readFileSync(path.join(repoRoot, 'scripts/custom-quiz-handler.js'), 'utf8');
    expect(handler).toContain('ดูผลสอบซ่อม');
    expect(handler).toContain('isRemedialCard ? \'\'');
    expect(handler).toContain('if (savedQuizzes[quizIndex].isRemedial)');
    expect(handler).toContain('const canDeleteCard = !(isRemedialCard && isInProgress);');
    expect(handler).toContain('ไม่สามารถลบชุดสอบซ่อมที่กำลังทำค้างอยู่ได้');
    expect(handler).toContain('if (!q || !q.subCategory || q.isRemedialOnly) return false;');

    const gamification = fs.readFileSync(path.join(repoRoot, 'scripts/gamification.js'), 'utf8');
    expect(gamification).toContain("if (key.includes('remedial_')) continue;");
    expect(gamification).toContain('if (data?.isRemedial) continue;');

    const loader = fs.readFileSync(path.join(repoRoot, 'scripts/quiz-loader.js'), 'utf8');
    expect(loader).toContain('if (quizInfo.isRemedialOnly)');
    expect(loader).toContain('isSchoolEmail(authManager.currentUser)');

    const html = fs.readFileSync(path.join(repoRoot, 'quiz/index.html'), 'utf8');
    expect(html).toContain('id="remedial-proctor-badge"');
    expect(html).toContain('id="remedial-split-screen-overlay"');
    expect(html).toContain('id="remedial-start-split-warning"');

    const menuHandler = fs.readFileSync(path.join(repoRoot, 'scripts/menu-handler.js'), 'utf8');
    expect(menuHandler).toContain('isRemedialEntry');
    expect(menuHandler).toContain('!isRemedialEntry(q)');

    const uiUtils = fs.readFileSync(path.join(repoRoot, 'scripts/ui-utils.js'), 'utf8');
    expect(uiUtils).toContain('action=view_results');

    const statsJs = fs.readFileSync(path.join(repoRoot, 'scripts/stats.js'), 'utf8');
    expect(statsJs).toContain("const isRemedial = String(storageKey || '').includes('remedial_')");
    expect(statsJs).toContain('Boolean(progress.isFinished)');
    expect(statsJs).toContain('remedialFailedReason');
    expect(statsJs).toContain('remedialPassed');
    expect(statsJs).toContain('ดูผลสอบซ่อม');
  });

  it('findActiveRemedialQuiz detects active unexpired remedial quiz and ignores expired or finished ones', () => {
    const now = 1_000_000;
    const activeQuiz = { customId: 'remedial_active', isRemedial: true, questions: [{}, {}], storageKey: 'quizState-remedial_active' };
    const expiredQuiz = { customId: 'remedial_expired', isRemedial: true, questions: [{}, {}], storageKey: 'quizState-remedial_expired' };
    const finishedQuiz = { customId: 'remedial_done', isRemedial: true, questions: [{}, {}], storageKey: 'quizState-remedial_done' };

    localStorage.setItem('quizState-remedial_active', JSON.stringify({ deadlineTimestamp: now + 60_000 }));
    localStorage.setItem('quizState-remedial_expired', JSON.stringify({ deadlineTimestamp: now - 1_000 }));

    const fakeProgress = (key) => {
      if (key === 'quizState-remedial_done') return { hasProgress: true, isFinished: true };
      return { hasProgress: true, isFinished: false };
    };

    expect(findActiveRemedialQuiz([expiredQuiz, finishedQuiz], fakeProgress, now)).toBeNull();
    expect(findActiveRemedialQuiz([expiredQuiz, activeQuiz, finishedQuiz], fakeProgress, now)).toBe(activeQuiz);

    localStorage.removeItem('quizState-remedial_active');
    localStorage.removeItem('quizState-remedial_expired');
  });

  it('handles legacy pre-update remedial saves without deadlineTimestamp and abandoned attempts', () => {
    const now = 2_000_000_000_000;
    const oldSave = {
      currentQuestionIndex: 1,
      score: 1,
      isRemedial: true,
      initialTime: 600,
      lastAttemptTimestamp: now - 3_600_000, // 1 hour ago, no deadlineTimestamp
      shuffledQuestions: [{ type: 'fill-in-number' }, {}, {}, {}, {}],
      userAnswers: [{ isCorrect: true }, null, null, null, null],
    };
    expect(getRemedialEffectiveDeadline(oldSave, 'quizState-remedial_old')).toBe(oldSave.lastAttemptTimestamp + 600_000);
    expect(getRemedialEffectiveDeadline({ currentQuestionIndex: 0, isRemedial: true }, 'quizState-legacy_nodate')).toBe(1);

    const legacyKey = 'quizState-remedial_legacy_test';
    const legacyQuiz = { customId: 'remedial_legacy_test', isRemedial: true, questions: [{}, {}, {}, {}, {}], storageKey: legacyKey };
    localStorage.setItem(legacyKey, JSON.stringify(oldSave));
    expect(findActiveRemedialQuiz([legacyQuiz], undefined, now)).toBeNull();
    localStorage.removeItem(legacyKey);

    const abandonedKey = 'quizState-remedial_abandoned_test';
    localStorage.setItem(abandonedKey, JSON.stringify({
      currentQuestionIndex: 1,
      score: 1,
      shuffledQuestions: [{ type: 'fill-in-number' }, {}, {}, {}, {}],
      userAnswers: [{ isCorrect: true }, null, null, null, null],
      isFinished: true,
      isRemedial: true,
      passingScore: 3,
      remedialFailedReason: 'abandoned',
    }));
    const abandonedProgress = getQuizProgress(abandonedKey, 5);
    expect(abandonedProgress.isFinished).toBe(true);
    expect(abandonedProgress.remedialPassed).toBe(false);
    expect(abandonedProgress.remedialFailedReason).toBe('abandoned');
    const abandonedInfo = getResultInfo(20, {
      isRemedial: true,
      correctAnswers: 1,
      answeredCount: 1,
      totalQuestions: 5,
      passingScore: 3,
      remedialFailedReason: 'abandoned',
    });
    expect(abandonedInfo.isPassed).toBe(false);
    expect(abandonedInfo.title).toContain('ยุติการสอบก่อนกำหนด');
    localStorage.removeItem(abandonedKey);
  });

  it('safeSaveCustomQuizzesList preserves newest remedial quiz even when older cloud entries appear later in the array', () => {
    const newest = { customId: 'remedial_1735500000000', isRemedial: true, questions: [] };
    const olderCloud = [1, 2, 3, 4, 5, 6].map((n) => ({
      customId: `remedial_173500000000${n}`,
      isRemedial: true,
      questions: [],
    }));
    // Simulate cloud-merge appending older entries AFTER the brand-new local entry
    const saved = safeSaveCustomQuizzesList([newest, ...olderCloud], newest.customId);
    expect(saved.length).toBe(5);
    expect(saved.some((q) => q.customId === newest.customId)).toBe(true);
    expect(saved.some((q) => q.customId === 'remedial_1735000000001')).toBe(false);
    localStorage.removeItem('customQuizzesList');
  });

  it('prevents false-positive window blur violations on touch devices, focused pages, split-view, and cooldown', () => {
    expect(REMEDIAL_BLUR_CONFIRM_MS).toBe(2000);
    expect(REMEDIAL_VIOLATION_COOLDOWN_MS).toBe(2500);
    expect(REMEDIAL_SPLIT_DEBOUNCE_MS).toBe(350);

    // Mobile / tablet touch device with visible document must NOT trigger window_blur strike
    expect(shouldCountWindowBlurViolation({
      isTouchDevice: true,
      isDocumentHidden: false,
      hasFocus: false,
      isAway: false,
      isSplitBlocked: false,
      now: 10_000,
      lastNonHiddenViolationAt: 0,
    })).toBe(false);

    // Focused, hidden, already away, or split-blocked must NOT double-count
    expect(shouldCountWindowBlurViolation({ hasFocus: true, now: 10_000 })).toBe(false);
    expect(shouldCountWindowBlurViolation({ isDocumentHidden: true, now: 10_000 })).toBe(false);
    expect(shouldCountWindowBlurViolation({ isAway: true, now: 10_000 })).toBe(false);
    expect(shouldCountWindowBlurViolation({ isSplitBlocked: true, now: 10_000 })).toBe(false);

    // Cooldown prevents burst double-counting
    expect(shouldCountWindowBlurViolation({
      isTouchDevice: false,
      isDocumentHidden: false,
      hasFocus: false,
      isAway: false,
      isSplitBlocked: false,
      now: 11_500,
      lastNonHiddenViolationAt: 10_000,
    })).toBe(false);

    // Genuine desktop unfocused blur outside cooldown counts
    expect(shouldCountWindowBlurViolation({
      isTouchDevice: false,
      isDocumentHidden: false,
      hasFocus: false,
      isAway: false,
      isSplitBlocked: false,
      now: 13_000,
      lastNonHiddenViolationAt: 10_000,
    })).toBe(true);
  });

  it('guards Android IME outerHeight shrink and Desktop browser zoom from false split-screen alerts', () => {
    // Android WebView portrait typing: outerHeight shrinks while editing input
    expect(detectSplitScreenViewport({
      innerWidth: 390,
      innerHeight: 380,
      outerHeight: 410,
      screenWidth: 390,
      screenHeight: 844,
      orientationType: 'portrait-primary',
      isEditingInput: true,
    }).isSplit).toBe(false);

    // Desktop maximized window at 150% zoom (CSS innerWidth narrows, outerWidth stays full, DPR increases)
    expect(detectSplitScreenViewport({
      innerWidth: 1280,
      innerHeight: 720,
      outerWidth: 1920,
      outerHeight: 1040,
      screenWidth: 1920,
      screenHeight: 1080,
      orientationType: 'landscape-primary',
      devicePixelRatio: 1.5,
    }).isSplit).toBe(false);

    // Desktop true 50/50 split even while zoomed must still be detected
    expect(detectSplitScreenViewport({
      innerWidth: 940,
      innerHeight: 720,
      outerWidth: 960,
      outerHeight: 1040,
      screenWidth: 1920,
      screenHeight: 1080,
      orientationType: 'landscape-primary',
      devicePixelRatio: 1.5,
    }).isSplit).toBe(true);
  });

  it('computeUnloadAwaySeconds excludes slow page reload time when navigationStart is known', () => {
    // Student clicked reload and navigation began 1s later, even though app init took 15s
    expect(computeUnloadAwaySeconds(1_000_000, 1_015_000, 1_001_000)).toBe(1);
    // Student closed the tab and reopened 50s later
    expect(computeUnloadAwaySeconds(1_000_000, 1_052_000, 1_050_000)).toBe(50);
  });

  it('guards handleRemedialReturn toast with wasAway, handles pageshow bfcache, and locks brand link', () => {
    const logic = fs.readFileSync(path.join(repoRoot, 'scripts/quiz-logic.js'), 'utf8');
    expect(logic).toContain('const wasAway = Boolean(state.isAway)');
    expect(logic).toContain('if (wasAway && state.tabSwitchCount >= 1 && state.tabSwitchCount <= REMEDIAL_MAX_TAB_SWITCHES)');
    expect(logic).toContain("window.addEventListener('pageshow', onPageShow)");

    const menuHandler = fs.readFileSync(path.join(repoRoot, 'scripts/menu-handler.js'), 'utf8');
    expect(menuHandler).toContain('main-header-brand-link');
  });

  it('allows Samsung Galaxy Tab full-screen with One UI taskbar, fullscreen API, and desynced orientation', () => {
    // Fullscreen mode can never be split-screen
    expect(detectSplitScreenViewport({
      innerWidth: 500,
      innerHeight: 700,
      screenWidth: 1280,
      screenHeight: 800,
      isFullscreen: true,
    }).isSplit).toBe(false);

    // Galaxy Tab portrait with stale orientationType='landscape-primary'
    expect(detectSplitScreenViewport({
      innerWidth: 800,
      innerHeight: 1120,
      outerWidth: 800,
      outerHeight: 1180,
      screenWidth: 1280,
      screenHeight: 800,
      availWidth: 1280,
      availHeight: 744,
      orientationType: 'landscape-primary',
    }).isSplit).toBe(false);

    // Galaxy Tab / zoomed Android tablet portrait with One UI taskbar + browser chrome (minDim < 600)
    expect(detectSplitScreenViewport({
      innerWidth: 540,
      innerHeight: 560,
      outerWidth: 540,
      outerHeight: 560,
      screenWidth: 540,
      screenHeight: 900,
      availWidth: 540,
      availHeight: 840,
      orientationType: 'portrait-primary',
    }).isSplit).toBe(false);

    // Galaxy Tab landscape with persistent side taskbar/zoom
    expect(detectSplitScreenViewport({
      innerWidth: 960,
      innerHeight: 720,
      outerWidth: 960,
      outerHeight: 740,
      screenWidth: 1280,
      screenHeight: 800,
      availWidth: 1200,
      availHeight: 740,
      orientationType: 'landscape-primary',
    }).isSplit).toBe(false);
  });

  it('keeps battery optimizations and start-screen fullscreen button wired', () => {
    const css = fs.readFileSync(path.join(repoRoot, 'styles/input.css'), 'utf8');
    expect(css).not.toContain('animation: move-bg');
    expect(css).toContain('@media (max-width: 768px), (pointer: coarse)');

    const starfield = fs.readFileSync(path.join(repoRoot, 'scripts/cosmic-starfield.js'), 'utf8');
    expect(starfield).not.toContain('shadowBlur');
    expect(starfield).toContain('this.bgGradient');
    expect(starfield).toContain('frameIntervalMs');
    expect(starfield).toContain('export function setStarfieldStaticMode');

    const html = fs.readFileSync(path.join(repoRoot, 'quiz/index.html'), 'utf8');
    expect(html).toContain('id="remedial-start-fullscreen-btn"');
    expect(html).toContain('id="remedial-start-split-meta"');
  });

  it('exempts pinch-to-zoom, 300% desktop zoom, dynamic DPR zoom, Safari AA zoom, and tablet keyboard/stylus', () => {
    // 1. Pinch-to-zoom bypass
    expect(detectSplitScreenViewport({
      innerWidth: 500,
      innerHeight: 600,
      screenWidth: 1280,
      screenHeight: 800,
      visualViewportScale: 1.8,
    }).isSplit).toBe(false);

    // 2. Desktop Chrome/Edge 300% zoom (no 2.5x cap)
    expect(detectSplitScreenViewport({
      innerWidth: 640,
      innerHeight: 360,
      outerWidth: 1920,
      outerHeight: 1040,
      screenWidth: 1920,
      screenHeight: 1080,
      orientationType: 'landscape-primary',
      devicePixelRatio: 3.0,
    }).isSplit).toBe(false);

    // 3. Dynamic zoom from baseline DPR (full-screen passes, real 50/50 split still fails)
    expect(detectSplitScreenViewport({
      innerWidth: 787,
      innerHeight: 480,
      outerWidth: 787,
      screenWidth: 1180,
      screenHeight: 820,
      orientationType: 'landscape-primary',
      devicePixelRatio: 3,
      baseDevicePixelRatio: 2,
    }).isSplit).toBe(false);

    expect(detectSplitScreenViewport({
      innerWidth: 390,
      innerHeight: 480,
      outerWidth: 390,
      screenWidth: 1180,
      screenHeight: 820,
      orientationType: 'landscape-primary',
      devicePixelRatio: 3,
      baseDevicePixelRatio: 2,
    }).isSplit).toBe(true);

    // 4. Pre-existing iPad Safari AA 150% zoom (outerWidth shrinks proportionally with innerWidth/innerHeight)
    expect(detectSplitScreenViewport({
      innerWidth: 787,
      innerHeight: 480,
      outerWidth: 787,
      screenWidth: 1180,
      screenHeight: 820,
      orientationType: 'landscape-primary',
      devicePixelRatio: 2,
    }).isSplit).toBe(false);

    // 5. Pre-existing Phone Landscape 150% zoom
    expect(detectSplitScreenViewport({
      innerWidth: 563,
      innerHeight: 230,
      outerWidth: 563,
      screenWidth: 390,
      screenHeight: 844,
      orientationType: 'landscape-primary',
      devicePixelRatio: 3,
    }).isSplit).toBe(false);

    // 6. Tablet keyboard/stylus detection (iPadOS Desktop Safari & Galaxy Tab + S Pen)
    const finePointerWin = { matchMedia: () => ({ matches: false }) };
    expect(isLikelyTouchDevice({
      window: finePointerWin,
      navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 },
    })).toBe(true);
    expect(isLikelyTouchDevice({
      window: finePointerWin,
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X710)', platform: 'Linux armv8l', maxTouchPoints: 10 },
    })).toBe(true);
    expect(isLikelyTouchDevice({
      window: finePointerWin,
      navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32', maxTouchPoints: 0 },
    })).toBe(false);
  });
});
