import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as math from 'mathjs';

globalThis.math = math;

const mockShowToast = vi.fn();
const mockSubmitQuizResult = vi.fn(() => ({
  overall: { leveledUp: false, info: { level: 1, title: 'Novice', currentXP: 0, nextLevelXP: 100, progressPercent: 0 } },
  physics: { leveledUp: false },
  earth: { leveledUp: false },
  newBadges: [],
  newAchievements: [],
  completedQuests: []
}));

vi.mock('../scripts/firebase-config.js', () => ({
  auth: { currentUser: null },
  db: {},
  googleProvider: {}
}));

vi.mock('firebase/auth', () => ({
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(() => () => {}),
  GoogleAuthProvider: class {}
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  updateDoc: vi.fn(),
  onSnapshot: vi.fn(() => () => {}),
  serverTimestamp: vi.fn(),
  runTransaction: vi.fn()
}));

vi.mock('../scripts/toast.js', () => ({
  showToast: (...args) => mockShowToast(...args)
}));

vi.mock('../scripts/auth-manager.js', () => ({
  authManager: {
    currentUser: null,
    saveQuizHistoryItem: vi.fn(),
    deleteQuizHistoryItem: vi.fn(),
    onAuthStateChanged: vi.fn(() => () => {})
  }
}));

vi.mock('../scripts/gamification.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    SHOP_ITEMS: [],
    PROFICIENCY_GROUPS: {},
    Gamification: class {
      constructor() {
        this.state = { xp: 0, level: 1, inventory: {}, unlockedThemes: ['default'], selectedTheme: 'default' };
      }
      getCurrentWeeklyBoss() { return null; }
      hasPerk() { return false; }
      getPerkLevel() { return 0; }
      incrementCorrectStreak() {}
      resetCorrectStreak() {}
      dealDamageToBoss() {}
      submitQuizResult(...args) { return mockSubmitQuizResult(...args); }
    }
  };
});

import { ScientificCalculator } from '../scripts/calculator.js';
import { init as initQuizApp } from '../scripts/quiz-logic.js';

function setupQuizDOM() {
  document.body.innerHTML = `
    <div id="start-screen">
      <h1 id="start-screen-title"></h1>
      <p id="start-screen-description"></p>
      <button id="start-btn" type="button">Start</button>
    </div>
    <div id="quiz-screen" class="hidden">
      <div id="quiz-status-bar">
        <span id="quiz-title-display"></span>
        <span id="question-counter"></span>
        <span id="score-counter"></span>
        <div id="timer-display" class="hidden"><span id="timer-value"></span></div>
        <div id="multiplayer-hearts" class="hidden"></div>
      </div>
      <div id="progress-bar"></div>
      <div id="question"></div>
      <div id="hint-area" class="hidden">
        <button id="hint-btn" type="button">Hint</button>
        <div id="hint-text" class="hidden"></div>
      </div>
      <div id="options"></div>
      <div id="feedback" class="hidden"><div class="feedback-content"></div></div>
      <div class="action-bar">
        <button id="prev-btn" class="hidden" type="button">Prev</button>
        <div class="flex-1"></div>
        <button id="skip-btn" class="hidden" type="button">Skip</button>
        <button id="next-btn" class="hidden" type="button"><span class="btn-icon"></span><span class="btn-text">Next</span></button>
      </div>
    </div>
    <div id="result-screen" class="hidden">
      <button id="review-btn" class="hidden" type="button">Review</button>
      <button id="restart-btn" type="button">Restart</button>
      <button id="back-to-lobby-btn" class="hidden" type="button">Lobby</button>
    </div>
    <div id="review-screen" class="hidden">
      <h2>Review</h2>
      <div id="review-container"></div>
      <button id="back-to-result-btn" type="button">Back</button>
    </div>
    <div id="resume-modal" class="modal hidden" role="dialog" aria-modal="true">
      <div class="modal-container">
        <button id="resume-confirm-btn" type="button">Resume</button>
        <button id="resume-reject-btn" type="button">Reject</button>
      </div>
    </div>
    <button id="sound-toggle-btn" type="button"></button>
  `;
}

describe('Quiz Runner audit & remediation fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
    window.scrollTo = vi.fn();
    window.confetti = vi.fn();
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    globalThis.navigator = { vibrate: vi.fn() };
    globalThis.customElements = { whenDefined: vi.fn(() => Promise.resolve()) };
    window.customElements = globalThis.customElements;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('quiz/index.html has inline anti-FOUC dark script, extended fonts, lazy confetti, and full-width footer', () => {
    const html = fs.readFileSync(path.resolve('quiz/index.html'), 'utf8');
    expect(html).toContain("document.documentElement.classList.add('dark')");
    expect(html).toContain('Kanit:wght@400;500;600;700;800');
    expect(html).not.toContain('<script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.2/dist/confetti.browser.min.js"');

    const mainCloseIdx = html.indexOf('</main>');
    const containerCloseIdx = html.indexOf('</div>', mainCloseIdx);
    const footerIdx = html.indexOf('<div id="footer-placeholder"');
    expect(mainCloseIdx).toBeGreaterThan(-1);
    expect(containerCloseIdx).toBeGreaterThan(mainCloseIdx);
    expect(footerIdx).toBeGreaterThan(containerCloseIdx);
  });

  it('ScientificCalculator isolates external input keystrokes, exposes accessible #calc-close, and cleans up on destroy', () => {
    const calc = new ScientificCalculator();
    calc.mf = {
      value: '',
      setValue(v) { this.value = v; },
      insert(v) { this.value += v; },
      executeCommand() {},
      focus() {}
    };

    const closeBtn = document.getElementById('calc-close');
    expect(closeBtn.getAttribute('type')).toBe('button');
    expect(closeBtn.getAttribute('aria-label')).toBeTruthy();

    calc.open();
    const externalInput = document.createElement('input');
    externalInput.id = 'fill-in-number-answer';
    document.body.appendChild(externalInput);
    externalInput.focus();

    const handleSpy = vi.spyOn(calc, 'handleInput');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
    expect(handleSpy).not.toHaveBeenCalled();

    externalInput.blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '9', bubbles: true }));
    expect(handleSpy).toHaveBeenCalledWith('9');

    vi.useFakeTimers();
    calc.close();
    calc.open();
    vi.advanceTimersByTime(350);
    expect(calc.container.classList.contains('hidden')).toBe(false);

    calc.destroy();
    handleSpy.mockClear();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    expect(handleSpy).not.toHaveBeenCalled();
  });

  it('validates empty fill-in-number submit, restores previous answer on Prev/Next, and saves currentQuestionIndex on Next', () => {
    setupQuizDOM();
    const questions = [
      { type: 'fill-in-number', question: 'Q1 num', answer: 10, unit: 'N', tolerance: 0, subCategory: 'บทที่ 1' },
      { type: 'question', question: 'Q2 zero', options: ['0', '5'], answer: 0, subCategory: 'บทที่ 2' }
    ];

    initQuizApp(questions, 'quizState-test-fillnum', 'Test Quiz <script>', null, null);
    document.getElementById('start-btn').click();

    const nextBtn = document.getElementById('next-btn');
    // Empty submit should warn and NOT disable input or record wrong answer
    nextBtn.click();
    expect(mockShowToast).toHaveBeenCalledWith('กรุณากรอกตัวเลข', expect.any(String), '⚠️', 'warning');
    const numInput = document.getElementById('fill-in-number-answer');
    expect(numInput.disabled).toBe(false);

    // Submit real answer 10
    numInput.value = '10';
    nextBtn.click();
    expect(numInput.disabled).toBe(true);

    // Move to Q2 -> saved index should persist as 1 (for resume)
    nextBtn.click();
    const savedAfterNext = JSON.parse(localStorage.getItem('quizState-test-fillnum'));
    expect(savedAfterNext.currentQuestionIndex).toBe(1);

    // Click Prev -> Q1 input must restore '10' and stay disabled
    document.getElementById('prev-btn').click();
    const restoredInput = document.getElementById('fill-in-number-answer');
    expect(restoredInput.value).toBe('10');
    expect(restoredInput.disabled).toBe(true);

    // Move back to Q2 and verify falsy numeric answer `0` is graded correctly
    document.getElementById('next-btn').click();
    const zeroBtn = Array.from(document.querySelectorAll('#options .option-btn')).find(b => b.dataset.optionValue === '0');
    zeroBtn.click();
    expect(document.getElementById('score-counter').textContent).toBe('คะแนน: 2');
  });

  it('deducts -10 XP in showResults when hintUsed is true and formats array answers + escapes quizTitle in review screen', () => {
    setupQuizDOM();
    const questions = [
      { type: 'fill-in-number', question: 'Q1 calc', answer: 5, hint: 'Use F=ma', subCategory: 'บทที่ 1' },
      { type: 'multiple-select', question: 'Q2 multi', options: ['A', 'B', 'C'], answer: ['A', 'B'], subCategory: 'บทที่ 2' },
      { type: 'fill-in-number', question: 'Q3 calc', answer: 20, subCategory: 'บทที่ 1' }
    ];

    initQuizApp(questions, 'quizState-test-hint', 'Quiz <b>XSS</b>', null, null);
    document.getElementById('start-btn').click();

    // Open hint on Q1 (-10 XP), then answer Q1 correctly (+6 calc XP), and Q2 also correct (+6 calc XP => 12 - 10 = 2 XP)
    //Wait: first verify wrong Q2 gives Review button, OR test both:
    // Use 3 questions? Or Q1 (+6), Q2 wrong, Q3 (+4) => 10 - 10 = 0, wait let's test positive net XP > 0!
    // Add Q3 in questions? Even simpler: let's add Q3 (+6) so total = 6 + 6 - 10 = 2 XP (> 0)!
    document.getElementById('hint-btn').click();
    document.getElementById('fill-in-number-answer').value = '5';
    document.getElementById('next-btn').click(); // submit Q1 (+6 calc XP, -10 hint penalty)
    document.getElementById('next-btn').click(); // move to Q2

    // Select only ['A'] on Q2 so it's wrong and review button appears
    const checkboxes = Array.from(document.querySelectorAll('#options input[type="checkbox"]'));
    checkboxes.find(cb => cb.value === 'A').checked = true;
    document.getElementById('next-btn').click(); // submit Q2 (wrong)
    document.getElementById('next-btn').click(); // move to Q3

    // Answer Q3 correctly (+6 calc XP -> raw 12 XP - 10 penalty = 2 XP)
    document.getElementById('fill-in-number-answer').value = '20';
    document.getElementById('next-btn').click(); // submit Q3
    document.getElementById('next-btn').click(); // view results

    expect(mockSubmitQuizResult).toHaveBeenCalled();
    expect(mockSubmitQuizResult.mock.calls[0][0]).toBe(2);

    // Check escaped title on result screen
    expect(document.getElementById('modern-results-layout').innerHTML).not.toContain('<b>XSS</b>');
    expect(document.getElementById('modern-results-layout').innerHTML).toContain('&lt;b&gt;XSS&lt;/b&gt;');

    // Open review screen -> verify space-joined array answers and show-all toggle count & category filter
    document.getElementById('review-btn').click();
    const reviewHtml = document.getElementById('review-container').innerHTML;
    expect(reviewHtml).toContain('A, B');
    expect(document.getElementById('review-count-display').textContent).toContain('จากทั้งหมด 1 ข้อที่ตอบผิด');

    const showAll = document.getElementById('show-all-toggle');
    showAll.checked = true;
    showAll.dispatchEvent(new Event('change'));
    expect(document.getElementById('review-count-display').textContent).toBe('แสดง 3 ข้อ (จากทั้งหมด 3 ข้อ)');
    expect(document.getElementById('review-filter').closest('.dynamic-review-element').classList.contains('hidden')).toBe(false);
  });

  it('switchScreen does not leave a screen hidden when switching back within 300ms', () => {
    vi.useFakeTimers();
    setupQuizDOM();
    const questions = [
      { type: 'question', question: 'Q1', options: ['1', '2'], answer: '2', subCategory: 'บทที่ 1' }
    ];
    initQuizApp(questions, 'quizState-test-switch', 'Switch Test', null, null);
    document.getElementById('start-btn').click();
    vi.advanceTimersByTime(350);

    // Click '1' (wrong) so Review button is visible on results screen
    const wrongBtn = Array.from(document.querySelectorAll('#options .option-btn')).find(b => b.dataset.optionValue === '1');
    wrongBtn.click();
    document.getElementById('next-btn').click(); // to #result-screen
    vi.advanceTimersByTime(350);

    // Switch Result -> Review -> back to Result within 100ms (< 300ms)
    document.getElementById('review-btn').click();
    vi.advanceTimersByTime(100);
    document.getElementById('back-to-result-btn').click();
    vi.advanceTimersByTime(350);

    expect(document.getElementById('result-screen').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('review-screen').classList.contains('hidden')).toBe(true);
  });
});
