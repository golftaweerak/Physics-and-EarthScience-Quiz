import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatLeaderboardDisplayName,
  isSchoolEmail,
  findNextUnansweredIndex,
  clampCalculatorPosition,
} from '../scripts/utils.js';
import { ModalHandler } from '../scripts/modal-handler.js';
import {
  buildResumeQuizUrl,
  getQuizDiscoveryStatus,
  findContinueLearningQuizzes,
  filterQuizzesForDiscovery,
} from '../scripts/main.js';
import {
  Gamification,
  getFeverMultiplier,
  getMondayWeekIndex,
  calculateQuizXPBreakdown,
} from '../scripts/gamification.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Phase 1-4 Master — Privacy & School-Only Helpers', () => {
  it('formatLeaderboardDisplayName formats Thai room+seat+title names per Option 1', () => {
    expect(formatLeaderboardDisplayName('408-23 นางสาวปวริศา สีสว่าง')).toBe('ปวริศา ส. (ม.4/8)');
    expect(formatLeaderboardDisplayName('501-04 นายธนกร แสงทอง')).toBe('ธนกร แส. (ม.5/1)');
    expect(formatLeaderboardDisplayName('เด็กชายกิตติภพ ใจดี')).toBe('กิตติภพ ใจ.');
    expect(formatLeaderboardDisplayName('Alice Wonderland')).toBe('Alice W.');
    expect(formatLeaderboardDisplayName('น้องมิน')).toBe('น้องมิน');
    expect(formatLeaderboardDisplayName('')).toBe('ผู้เรียน');
    expect(formatLeaderboardDisplayName(null)).toBe('ผู้เรียน');
  });

  it('isSchoolEmail matches @promma.ac.th case-insensitively and rejects external/null', () => {
    expect(isSchoolEmail({ email: 'student@promma.ac.th' })).toBe(true);
    expect(isSchoolEmail({ email: '  TEACHER@PROMMA.AC.TH ' })).toBe(true);
    expect(isSchoolEmail({ email: 'someone@gmail.com' })).toBe(false);
    expect(isSchoolEmail({ email: 'fake-promma.ac.th@gmail.com' })).toBe(false);
    expect(isSchoolEmail(null)).toBe(false);
    expect(isSchoolEmail({})).toBe(false);
  });
});

describe('Phase 1-4 Master — Index Discovery Helpers', () => {
  const sampleQuizzes = [
    { id: 'q1', title: 'การเคลื่อนที่แนวตรง', description: 'ฟิสิกส์ ม.4', category: 'PhysicsM4', subCategory: 'กลศาสตร์', storageKey: 'k1', amount: 20 },
    { id: 'q2', title: 'ดาราศาสตร์ทรงกลม', description: 'สอวน. ดาราศาสตร์', category: 'PosnAstroJunior', subCategory: 'พิกัดท้องฟ้า', storageKey: 'k2', amount: 30 },
    { id: 'q3', title: 'ไฟฟ้ากระแส', description: 'ฟิสิกส์ ม.5', category: 'PhysicsM5', subCategory: 'ไฟฟ้า', storageKey: 'k3', amount: 15 },
    { id: 'q4', title: 'งานซ่อมเสริม', isRemedialOnly: true, category: 'PhysicsM4', storageKey: 'k4', amount: 10 },
  ];

  const progressMap = {
    k1: { hasProgress: true, isFinished: false, answeredCount: 5, lastAttemptTimestamp: 100 },
    k2: { hasProgress: true, isFinished: false, answeredCount: 12, lastAttemptTimestamp: 500 },
    k3: { hasProgress: true, isFinished: true, answeredCount: 15, lastAttemptTimestamp: 900 },
  };
  const progressFn = (key) => progressMap[key] || { hasProgress: false, isFinished: false, answeredCount: 0, lastAttemptTimestamp: 0 };

  it('classifies quiz discovery status accurately', () => {
    expect(getQuizDiscoveryStatus(progressMap.k1)).toBe('in_progress');
    expect(getQuizDiscoveryStatus(progressMap.k3)).toBe('completed');
    expect(getQuizDiscoveryStatus({ hasProgress: false, isFinished: false, answeredCount: 0 })).toBe('not_started');
  });

  it('finds in-progress standard quizzes across tracks sorted newest-first', () => {
    const found = findContinueLearningQuizzes(sampleQuizzes, progressFn);
    expect(found.map((x) => x.quiz.id)).toEqual(['q2', 'q1']);
  });

  it('filters by query, category title, status, and track while excluding remedial-only quizzes', () => {
    const byQuery = filterQuizzesForDiscovery(sampleQuizzes, {
      query: 'ทรงกลม',
      trackCategories: ['PosnAstroJunior'],
      progressFn,
      categoryTitles: { PosnAstroJunior: 'สอวน. ดาราศาสตร์ ม.ต้น' },
    });
    expect(byQuery.map((q) => q.id)).toEqual(['q2']);

    const byStatus = filterQuizzesForDiscovery(sampleQuizzes, {
      status: 'in_progress',
      trackCategories: ['PhysicsM4', 'PhysicsM5'],
      progressFn,
    });
    expect(byStatus.map((q) => q.id)).toEqual(['q1']);

    const emptyInWrongTrack = filterQuizzesForDiscovery(sampleQuizzes, {
      query: 'ทรงกลม',
      trackCategories: ['PhysicsM4', 'PhysicsM5'],
      progressFn,
    });
    expect(emptyInWrongTrack).toEqual([]);
  });
});

describe('Phase 1-4 Master — Gamification XP, Combo, Perks & Week Reset', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('computes Combo Fever multipliers with fever_boost perk levels', () => {
    expect(getFeverMultiplier(0)).toBe(1.0);
    expect(getFeverMultiplier(2)).toBe(1.0);
    expect(getFeverMultiplier(3)).toBe(1.25);
    expect(getFeverMultiplier(5)).toBe(1.5);
    expect(getFeverMultiplier(8, 0)).toBe(2.0);
    expect(getFeverMultiplier(8, 1)).toBe(2.2);
    expect(getFeverMultiplier(8, 2)).toBe(2.5);
    expect(getFeverMultiplier(10, 3)).toBe(3.0);
  });

  it('aligns getMondayWeekIndex boundaries to Monday', () => {
    const sun = new Date(2026, 11, 20, 23, 59); // Sun 2026-12-20
    const mon = new Date(2026, 11, 21, 0, 1);   // Mon 2026-12-21
    const nextSun = new Date(2026, 11, 27, 23, 0);
    expect(getMondayWeekIndex(mon)).toBe(getMondayWeekIndex(sun) + 1);
    expect(getMondayWeekIndex(nextSun)).toBe(getMondayWeekIndex(mon));
  });

  it('calculates XP breakdown accurately across combo, perks, x2 item, hint penalty, and replay cap', () => {
    const answers = [
      { isCorrect: true, isCalc: false, type: 'mcq', hintUsed: false, comboAtAnswer: 1, subject: 'physics' },         // base 4
      { isCorrect: true, isCalc: false, type: 'mcq', hintUsed: false, comboAtAnswer: 3, subject: 'physics' },         // base 4, combo +1
      { isCorrect: true, isCalc: true, type: 'fill-in-number', hintUsed: false, comboAtAnswer: 8, subject: 'earth' }, // base 6, fever x2.5 -> +9
    ];
    const b = calculateQuizXPBreakdown({
      answers,
      perkLevels: { theory_scholar: 2, calc_master: 5, fever_boost: 2 }, // theory +10%, calc +30%, fever x2.5
      xpMultiplier: 2,
      replayMultiplier: 1,
    });
    // base: 4+4+6 = 14
    // combo: 0 + 1 + 9 = 10
    // perk: 0.4 + 0.4 + 1.8 = 2.6 -> rounded 3
    // gross before item: 26.6, item x2 -> itemBonus 26.6 -> 27, net 53
    expect(b.baseXP).toBe(14);
    expect(b.comboBonusXP).toBe(10);
    expect(b.perkBonusXP).toBe(3);
    expect(b.itemBonusXP).toBe(27);
    expect(b.netXP).toBe(53);

    // Hint penalty clamps cleanly to >= 0
    const hinted = calculateQuizXPBreakdown({
      answers: [{ isCorrect: true, isCalc: false, type: 'mcq', hintUsed: true, comboAtAnswer: 1, subject: 'physics' }],
    });
    expect(hinted.hintPenaltyXP).toBe(10);
    expect(hinted.netXP).toBe(0);

    // Replay 50% and daily custom cap 0%
    // base: 4+4+6 = 14, combo(0,3,8 no perk): 0+1+6 = 7 -> total 21, 50% -> 11
    const half = calculateQuizXPBreakdown({ answers, replayMultiplier: 0.5 });
    expect(half.netXP).toBe(11);
    const capped = calculateQuizXPBreakdown({ answers, dailyCustomCapReached: true });
    expect(capped.netXP).toBe(0);
    expect(capped.dailyCustomCapReached).toBe(true);
  });

  it('submitQuizResult does not corrupt state.groupCounts and returns appliedReplayMultiplier', () => {
    const game = new Gamification();
    const res1 = game.submitQuizResult(40, 80, 10, false, {
      astronomyXP: 40,
      groupCounts: { Astronomy: 10 },
    }, {
      quizId: 'quizState-test-groupcounts',
      correctAnswers: 8,
      totalQuestions: 10,
      category: 'Astronomy',
      percentage: 80,
      theoryXP: 40,
      calculationXP: 0,
      groupCounts: { Astronomy: 10 },
    });
    expect(res1.appliedReplayMultiplier).toBe(1);
    expect(game.state.groupCounts).toBeUndefined();

    // Bypass 5-second rapid-submission debounce for the replay check
    game.lastProcessedQuiz = { id: null, timestamp: 0 };
    const res2 = game.submitQuizResult(40, 80, 10, false, { astronomyXP: 40 }, {
      quizId: 'quizState-test-groupcounts',
      correctAnswers: 8,
      totalQuestions: 10,
      category: 'Astronomy',
      percentage: 80,
    });
    expect(res2.appliedReplayMultiplier).toBe(0.5);
    expect(res2.finalTotalXP).toBe(20);
  });
});

describe('Phase 1-4 Master — Quiz Metadata Cleanup', () => {
  it('removes typo "คำตอบมอาจมี" and placeholder "ID: ESr" descriptions from data/quizzes-list.js', () => {
    const src = readRepoFile('data/quizzes-list.js');
    expect(src).not.toContain('คำตอบมอาจมี');
    expect(src).not.toContain('"ID: ESr5"');
    expect(src).not.toContain('"ID: ESr6"');
    expect(src).not.toContain('ไอคอนสำหรับ ESr5');
    expect(src).not.toContain('ไอคอนสำหรับ ESr6');
  });

  it('loads gitignored score-overrides.js optionally via import.meta.glob so CI builds succeed', () => {
    const scoresSrc = readRepoFile('scripts/scores-handler.js');
    expect(scoresSrc).toContain("import.meta.glob('../data/score-overrides.js')");
    expect(scoresSrc).not.toContain('import("../data/score-overrides.js")');
  });
});

describe('Carbon Polish Fixes — Regression Guards', () => {
  it('buildResumeQuizUrl appends or replaces action=resume cleanly', () => {
    expect(buildResumeQuizUrl('./quiz/index.html?id=phy_m4/phy_m4_ch2-1'))
      .toBe('./quiz/index.html?id=phy_m4/phy_m4_ch2-1&action=resume');
    expect(buildResumeQuizUrl('./quiz/index.html'))
      .toBe('./quiz/index.html?action=resume');
    expect(buildResumeQuizUrl('./quiz/index.html?id=q1&action=view_results#top'))
      .toBe('./quiz/index.html?id=q1&action=resume#top');
    expect(buildResumeQuizUrl('')).toBe('./index.html');
    expect(buildResumeQuizUrl(null)).toBe('./index.html');
  });

  it('auto-expands .sub-section-toggle (not .sub-category-toggle) when filtering in scripts/main.js', () => {
    const mainSrc = readRepoFile('scripts/main.js');
    expect(mainSrc).not.toContain('.sub-category-toggle');
    expect(mainSrc).toContain("container.querySelectorAll('.sub-section-toggle')");
    expect(mainSrc).toContain('buildResumeQuizUrl(quiz.url)');
  });

  it('resumes directly on action=resume and renders XP breakdown before category chart', () => {
    const loaderSrc = readRepoFile('scripts/quiz-loader.js');
    expect(loaderSrc).toContain("if (action === 'view_results' || action === 'resume')");

    const logicSrc = readRepoFile('scripts/quiz-logic.js');
    expect(logicSrc).toContain("if (action === 'resume')");
    const xpIdx = logicSrc.indexOf('layoutContainer.appendChild(xpSection);');
    const chartIdx = logicSrc.indexOf('id="result-category-chart"');
    expect(xpIdx).toBeGreaterThan(-1);
    expect(chartIdx).toBeGreaterThan(-1);
    expect(xpIdx).toBeLessThan(chartIdx);
  });

  it('uses phy_m5_midterm-exam-1/2 consistently in data/phy_m5 and data/quizzes-list.js', () => {
    const listSrc = readRepoFile('data/quizzes-list.js');
    expect(listSrc).toContain('"id": "phy_m5/phy_m5_midterm-exam-1"');
    expect(listSrc).toContain('"id": "phy_m5/phy_m5_midterm-exam-2"');
    expect(listSrc).not.toContain('phy_m5_final-exam');

    expect(fs.existsSync(path.join(ROOT_DIR, 'data/phy_m5/phy_m5_midterm-exam-1-data.js'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT_DIR, 'data/phy_m5/phy_m5_midterm-exam-2-data.js'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT_DIR, 'data/phy_m5/phy_m5_final-exam-1-data.js'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT_DIR, 'data/phy_m5/phy_m5_final-exam-2-data.js'))).toBe(false);
  });

  it('findNextUnansweredIndex jumps cleanly to the next unanswered question and wraps around', () => {
    // Current question unanswered -> stay on it
    expect(findNextUnansweredIndex(['a', null, null], 1, 3)).toBe(1);
    // Q1 & Q2 answered while index stuck at 1 -> jump to Q3 (index 2)
    expect(findNextUnansweredIndex(['a', 'b', null, null], 1, 4)).toBe(2);
    // Last question answered while Q2 skipped -> wrap around to index 1
    expect(findNextUnansweredIndex(['a', null, 'c', 'd'], 3, 4)).toBe(1);
    // All answered -> clamped current index
    expect(findNextUnansweredIndex(['a', 'b', 'c'], 5, 3)).toBe(2);
    // Empty/null input -> 0
    expect(findNextUnansweredIndex([], 0, 0)).toBe(0);
    expect(findNextUnansweredIndex(null, 2, 0)).toBe(0);
  });

  it('prevents start-screen flash and advances resumed index in quiz/index.html and scripts/quiz-logic.js', () => {
    const htmlSrc = readRepoFile('quiz/index.html');
    expect(htmlSrc).toContain("document.documentElement.classList.add('quiz-skip-start-screen')");
    expect(htmlSrc).toContain('html.quiz-skip-start-screen #start-screen');

    const logicSrc = readRepoFile('scripts/quiz-logic.js');
    expect(logicSrc).toContain('findNextUnansweredIndex(');
    expect(logicSrc).toContain("if (toScreen === elements.startScreen)");
    expect(logicSrc).toContain("document.documentElement.classList.remove('quiz-skip-start-screen')");
  });
});

describe('Packages 1-3 — Security, Scores UX & Carbon Polish Guards', () => {
  it('locks student_scores and scores_summaries in firestore.rules to verified @promma.ac.th auth', () => {
    const rulesSrc = readRepoFile('firestore.rules');
    expect(rulesSrc).toContain('function isVerifiedSchoolUser()');
    expect(rulesSrc).toContain('request.auth.token.email_verified == true');
    expect(rulesSrc).toContain("@promma\\\\.ac\\\\.th$");
    const studentMatch = rulesSrc.match(/match \/student_scores\/\{studentId\}[\s\S]*?\}/);
    const summaryMatch = rulesSrc.match(/match \/scores_summaries\/\{semesterId\}[\s\S]*?\}/);
    expect(studentMatch?.[0]).toContain('isVerifiedSchoolUser()');
    expect(summaryMatch?.[0]).toContain('isVerifiedSchoolUser()');
    expect(studentMatch?.[0]).not.toContain('allow read: if true');
    expect(summaryMatch?.[0]).not.toContain('allow read: if true');
  });

  it('clampCalculatorPosition keeps draggable calculator within desktop and mobile viewports', () => {
    // Desktop: clamped inside [0, 1280-360] x [0, 800-56]
    expect(clampCalculatorPosition(-50, -20, 360, 520, 1280, 800)).toEqual({ left: 0, top: 0 });
    expect(clampCalculatorPosition(1200, 900, 360, 520, 1280, 800)).toEqual({ left: 920, top: 744 });
    // Normal position unchanged
    expect(clampCalculatorPosition(200, 120, 360, 520, 1280, 800)).toEqual({ left: 200, top: 120 });
    // Narrow mobile (calculator slightly wider than viewport)
    expect(clampCalculatorPosition(-100, -10, 420, 520, 390, 844)).toEqual({ left: -30, top: 0 });
    expect(clampCalculatorPosition(100, 900, 420, 520, 390, 844)).toEqual({ left: 0, top: 788 });
  });

  it('ModalHandler respects closeOnBackdropClick and closeOnEscape options', () => {
    document.body.innerHTML = `
      <div id="test-protected-modal" class="modal hidden">
        <div class="modal-container"><button type="button">OK</button></div>
      </div>
    `;
    const modal = new ModalHandler('test-protected-modal', {
      closeOnBackdropClick: false,
      closeOnEscape: false,
    });
    modal.open();
    expect(modal.isOpen).toBe(true);

    // Backdrop click should NOT close or queue close
    modal.modal.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(modal.isOpen).toBe(true);
    expect(modal.pendingClose).toBe(false);

    // Escape key should NOT close or queue close
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(modal.isOpen).toBe(true);
    expect(modal.pendingClose).toBe(false);

    // Explicit close still triggers closing (or queues close while opening animation runs)
    modal.close();
    expect(!modal.isOpen || modal.pendingClose).toBe(true);
  });

  it('keeps preview-data gate, scores UX, header shortcut, custom quiz start text, and 2-tier leaderboard intact', () => {
    const previewHtml = readRepoFile('preview-data.html');
    expect(previewHtml).toContain('id="preview-data-shell"');
    expect(previewHtml).not.toContain('new Gamification()');

    const previewLoader = readRepoFile('scripts/preview-loader.js');
    expect(previewLoader).toContain('isTeacherAccount');
    expect(previewLoader).toContain('verifyDevPassword');

    const scoresHtml = readRepoFile('scores.html');
    expect(scoresHtml).toContain('<title>ค้นหาคะแนนรายบุคคล');
    expect(scoresHtml).toContain('เช่น 42472, 4/1 หรือ ห้อง 1');

    const scoresHandler = readRepoFile('scripts/scores-handler.js');
    expect(scoresHandler).toContain('autoLoadedOwnScore');

    const headerHtml = readRepoFile('public/components/main_header.html');
    expect(headerHtml).toContain('ดูคะแนนของฉัน');
    expect(headerHtml).toContain('id="user-hub-login-hint"');

    const modalsHtml = readRepoFile('public/components/modals_common.html');
    expect(modalsHtml).not.toContain('<span class="sr-only">เริ่ม</span>');
    expect(modalsHtml).toMatch(/id="open-remedial-quiz-modal-btn"\s+data-school-only="true"/);

    const menuSrc = readRepoFile('scripts/menu-handler.js');
    expect(menuSrc).toContain('action=resume');

    const lbHtml = readRepoFile('leaderboard.html');
    expect(lbHtml).toContain('leaderboard-group-btn');
    expect(lbHtml).not.toContain('new Gamification()');

    const challengeSrc = readRepoFile('scripts/challenge-manager.js');
    expect(challengeSrc).toContain('closeOnBackdropClick: false');
    expect(challengeSrc).toContain('ensureLoggedInForChallenge');
  });
});
