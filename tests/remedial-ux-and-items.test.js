import { describe, it, expect, vi, beforeEach } from 'vitest';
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

import { getResultInfo } from '../scripts/quiz-logic.js';
import { getQuizProgress } from '../scripts/data-manager.js';
import { buildGroupedQuizData, findActiveRemedialQuiz } from '../scripts/custom-quiz-handler.js';

const repoRoot = path.resolve(process.cwd());

describe('Result messages & Remedial summary (getResultInfo)', () => {
  it('separates true 100% (trophy) from 90-99% (no false "คะแนนเต็ม") and avoids duplicate words', () => {
    const perfect = getResultInfo(100);
    expect(perfect.title).toContain('คะแนนเต็ม');
    expect(perfect.icon).toContain('M8 21h8'); // trophy SVG path, not bar chart

    const ninetyFive = getResultInfo(95);
    expect(ninetyFive.title).toBe('ยอดเยี่ยมมาก!');
    expect(ninetyFive.message).not.toContain('คะแนนเต็ม');

    const great = getResultInfo(80);
    expect(great.title).toBe('เก่งมาก!');
    expect(great.message).not.toContain(great.title);

    const good = getResultInfo(60);
    expect(good.title).toBe('ทำได้ดี!');
    expect(good.message).not.toContain(good.title);

    const effort = getResultInfo(30);
    expect(effort.title).toBe('พยายามได้ดีมาก!');
  });

  it('shows green 100% "ผ่าน" circle instead of 60% when remedial mode hits 3/5 early cut-off', () => {
    const passInfo = getResultInfo(60, {
      isRemedial: true,
      correctAnswers: 3,
      answeredCount: 3,
      totalQuestions: 5,
      passingScore: 3,
      formattedTime: '02:15',
    });

    expect(passInfo.isPassed).toBe(true);
    expect(passInfo.circlePercent).toBe(100);
    expect(passInfo.circleMainText).toBe('ผ่าน');
    expect(passInfo.circleColorClass).toBe('text-emerald-500');
    expect(passInfo.message).toContain('3/3');
    expect(passInfo.message).toContain('02:15');
    expect(passInfo.message).not.toContain('60%');
  });

  it('shows pass-threshold ratio when remedial mode fails (< 3 correct)', () => {
    const failInfo = getResultInfo(40, {
      isRemedial: true,
      correctAnswers: 2,
      answeredCount: 5,
      totalQuestions: 5,
      passingScore: 3,
    });

    expect(failInfo.isPassed).toBe(false);
    expect(failInfo.circlePercent).toBe(67);
    expect(failInfo.circleMainText).toBe('2/3');
    expect(failInfo.circleColorClass).toBe('text-rose-500');
  });
});

describe('Remedial early finish progress (getQuizProgress)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('marks early-finished remedial quiz (3/5 correct) as finished 100% instead of in-progress 60%', () => {
    const key = 'quizState-remedial_12345';
    localStorage.setItem(key, JSON.stringify({
      currentQuestionIndex: 2,
      score: 3,
      shuffledQuestions: [{ type: 'fill-in-number' }, {}, {}, {}, {}],
      userAnswers: [{ isCorrect: true }, { isCorrect: true }, { isCorrect: true }, null, null],
      isFinished: true,
      isRemedial: true,
      passingScore: 3,
      lastAttemptTimestamp: 1700000000000,
    }));

    const progress = getQuizProgress(key, 5);
    expect(progress.isFinished).toBe(true);
    expect(progress.isRemedial).toBe(true);
    expect(progress.remedialPassed).toBe(true);
    expect(progress.percentage).toBe(100);
    expect(progress.score).toBe(3);
  });

  it('marks disqualified remedial quiz as finished and NOT passed even with score >= 3', () => {
    const key = 'quizState-remedial_dq';
    localStorage.setItem(key, JSON.stringify({
      currentQuestionIndex: 3,
      score: 3,
      shuffledQuestions: [{ type: 'fill-in-number' }, {}, {}, {}, {}],
      userAnswers: [{ isCorrect: true }, { isCorrect: true }, { isCorrect: true }, null, null],
      isFinished: true,
      isRemedial: true,
      passingScore: 3,
      remedialFailedReason: 'tab_switch_limit',
      tabSwitchCount: 4,
      lastAttemptTimestamp: 1700000000000,
    }));

    const progress = getQuizProgress(key, 5);
    expect(progress.isFinished).toBe(true);
    expect(progress.remedialPassed).toBe(false);
    expect(progress.remedialFailedReason).toBe('tab_switch_limit');
  });

  it('marks expired remedial quiz as finished (not passed) and prevents blocking new remedial quiz creation', () => {
    const key = 'quizState-remedial_expired_test';
    const pastDeadline = Date.now() - 60_000;
    localStorage.setItem(key, JSON.stringify({
      currentQuestionIndex: 1,
      score: 1,
      isRemedial: true,
      passingScore: 3,
      isFinished: false,
      deadlineTimestamp: pastDeadline,
      shuffledQuestions: [{ type: 'fill-in-number' }, { type: 'fill-in-number' }, { type: 'fill-in-number' }, { type: 'fill-in-number' }, { type: 'fill-in-number' }],
      userAnswers: [{ isCorrect: true }, { isCorrect: false }, null, null, null],
    }));

    const progress = getQuizProgress(key, 5);
    expect(progress.hasProgress).toBe(true);
    expect(progress.isExpired).toBe(true);
    expect(progress.isFinished).toBe(true);
    expect(progress.remedialPassed).toBe(false);

    const active = findActiveRemedialQuiz(
      [{ customId: 'remedial_expired_test', storageKey: key, isRemedial: true, questions: [{}, {}, {}, {}, {}] }],
      getQuizProgress
    );
    expect(active).toBeNull();
  });

  it('keeps M.4 final exam chapter in PhysicsM4 instead of migrating it into PhysicsM5', () => {
    const grouped = buildGroupedQuizData([
      {
        type: 'question',
        question: 'ข้อสอบปลายภาค ม.4',
        sourceQuizCategory: 'PhysicsM4',
        subCategory: { main: 'แนวข้อสอบปลายภาค ม.4', specific: 'พลังงาน' },
      },
      {
        type: 'question',
        question: 'ข้อสอบ SHM ม.5',
        sourceQuizCategory: 'PhysicsM4',
        subCategory: { main: 'บทที่ 8: การเคลื่อนที่แบบฮาร์มอนิกอย่างง่าย', specific: 'SHM' },
      },
    ]);

    expect(grouped.PhysicsM4['แนวข้อสอบปลายภาค ม.4']).toBeDefined();
    expect(grouped.PhysicsM5['แนวข้อสอบปลายภาค ม.4']).toBeUndefined();
    expect(grouped.PhysicsM5['บทที่ 8: การเคลื่อนที่แบบฮาร์มอนิกอย่างง่าย']).toBeDefined();
  });
});

describe('Remedial UX & power-up item contracts across quiz files', () => {
  it('supports remedial_ IDs and passes remedial options into initQuizApp', () => {
    const loader = fs.readFileSync(path.join(repoRoot, 'scripts/quiz-loader.js'), 'utf8');
    expect(loader).toContain("quizId.startsWith('remedial_')");
    expect(loader).toContain('{ isRemedial, passingScore, remedialRule: customQuizData.remedialRule || null, customId: customQuizData.customId }');
    expect(loader).not.toContain('Available modules keys');

    const handler = fs.readFileSync(path.join(repoRoot, 'scripts/custom-quiz-handler.js'), 'utf8');
    expect(handler).toContain("const prefix = quizData.isRemedial ? 'remedial' : 'custom';");
    expect(handler).toContain('createCustomQuizProgressHTML(progress, quiz)');
    expect(handler).toContain('สอบซ่อม: ${selectedChaptersList[0]}');
  });

  it('hides only item_xp_2x in remedial mode and keeps other applicable items usable without fake XP panel', () => {
    const logic = fs.readFileSync(path.join(repoRoot, 'scripts/quiz-logic.js'), 'utf8');
    expect(logic).toContain("if (item.id === 'item_xp_2x' && state.isRemedial)");
    expect(logic).not.toContain("if (state.isRemedial) {\n    elements.powerUpContainer");
    expect(logic).toContain("const showXpPanel = !state.isRemedial &&");
    expect(logic).toContain("id = 'remedial-proof-card'");
    expect(logic).toContain('state.isRemedial && evaluateRemedialStatus(');
    expect(logic).toContain('if ((state.isCustomQuiz && !state.isRemedial) || state.isChallenge)');
    expect(logic).toContain("'text-blue-600', 'dark:text-blue-300'");

    // XP breakdown must stay inside if (!state.isRemedial)
    const submitIdx = logic.indexOf('game.submitQuizResult(');
    const breakdownIdx = logic.indexOf('const finalDisplayBreakdown =');
    const secondCalcIdx = logic.indexOf('xpBreakdown = calculateQuizXPBreakdown(', submitIdx);
    const closeIfIdx = logic.indexOf('}\n    } catch (error)', submitIdx);
    expect(submitIdx).toBeGreaterThan(-1);
    expect(secondCalcIdx).toBeGreaterThan(submitIdx);
    expect(secondCalcIdx).toBeLessThan(closeIfIdx === -1 ? logic.length : closeIfIdx);
    expect(breakdownIdx).toBe(-1);
  });

  it('includes remedial rules banner, readable question counter pill, and no permanent timer pulse in quiz/index.html', () => {
    const html = fs.readFileSync(path.join(repoRoot, 'quiz/index.html'), 'utf8');
    expect(html).toContain('id="remedial-rules-banner"');
    expect(html).toContain('id="score-counter-pill"');
    expect(html).toContain('id="question-counter"');
    expect(html).not.toMatch(/id="timer-display"[\s\S]{0,200}animate-pulse/);
    expect(html).not.toContain('mix-blend-difference opacity-50');
  });
});
