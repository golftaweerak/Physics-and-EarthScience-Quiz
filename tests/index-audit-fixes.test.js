import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';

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
  doc: vi.fn((_db, ...parts) => ({ path: parts.join('/') })),
  collection: vi.fn(),
  getDoc: vi.fn().mockResolvedValue({ exists: () => false }),
  getDocs: vi.fn().mockResolvedValue({ forEach: vi.fn() }),
  setDoc: vi.fn().mockResolvedValue(undefined),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  writeBatch: vi.fn(() => ({
    delete: vi.fn(),
    set: vi.fn(),
    commit: vi.fn().mockResolvedValue(true)
  })),
  terminate: vi.fn()
}));

vi.mock('../scripts/data-manager.js', () => ({
  fetchAllQuizData: vi.fn().mockResolvedValue([]),
  getQuizProgress: vi.fn(() => ({
    totalQuestions: 1,
    answeredCount: 0,
    score: 0,
    percentage: 0,
    hasProgress: false,
    isFinished: false
  })),
  categoryDetails: {}
}));

import { setDoc } from 'firebase/firestore';
import { authManager } from '../scripts/auth-manager.js';
import { showToast } from '../scripts/toast.js';
import { ModalHandler } from '../scripts/modal-handler.js';
import { toggleAccordion as toggleAccordionUtil } from '../scripts/ui-utils.js';
import { toggleAccordion as toggleAccordionMain } from '../scripts/main.js';
import { getSavedCustomQuizzes } from '../scripts/custom-quiz-handler.js';
import { loadComponent } from '../scripts/component-loader.js';

describe('Index audit & regression fixes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
    document.body.style.overflow = '';
    authManager.currentUser = null;
    authManager.isCloudSyncInProgress = false;
  });

  it('keeps balanced div tags in index.html with #footer-placeholder outside .container', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    const openDivs = (html.match(/<div\b/gi) || []).length;
    const closeDivs = (html.match(/<\/div>/gi) || []).length;

    expect(openDivs).toBe(closeDivs);
    expect(html).toContain('<div id="footer-placeholder"></div>');

    const mainCloseIdx = html.indexOf('</main>');
    const footerIdx = html.indexOf('<div id="footer-placeholder"></div>');
    expect(mainCloseIdx).toBeGreaterThan(-1);
    expect(footerIdx).toBeGreaterThan(mainCloseIdx);

    const betweenMainAndFooter = html.slice(mainCloseIdx, footerIdx);
    expect(betweenMainAndFooter).toContain('</div>');
  });

  it('blocks authManager.saveUserData from overwriting Firestore while cloud sync is in progress', async () => {
    authManager.currentUser = { uid: 'user-1' };
    authManager.isCloudSyncInProgress = true;

    await authManager.saveUserData({ xp: 999 });
    expect(setDoc).not.toHaveBeenCalled();

    authManager.isCloudSyncInProgress = false;
    await authManager.saveUserData({ xp: 999 });
    // Writes only users/{uid} (double-write to leaderboard/{uid} removed to cut Firestore writes by 50%)
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  it('syncs cloud custom quizzes even when localStorage customQuizzesList is missing', async () => {
    authManager.currentUser = { uid: 'user-cloud-1' };
    const waitSpy = vi.spyOn(authManager, 'waitForAuthReady').mockResolvedValue(authManager.currentUser);
    const cloudQuiz = {
      customId: 'cq-cloud-1',
      title: 'แบบทดสอบจากคลาวด์',
      questions: [{ question: 'Q1' }],
      storageKey: 'quizState-cq-cloud-1'
    };
    const syncSpy = vi.spyOn(authManager, 'syncCustomQuizzes').mockResolvedValue([cloudQuiz]);

    expect(localStorage.getItem('customQuizzesList')).toBeNull();
    const result = await getSavedCustomQuizzes();

    expect(syncSpy).toHaveBeenCalledWith([]);
    expect(result).toEqual([cloudQuiz]);
    expect(JSON.parse(localStorage.getItem('customQuizzesList'))).toEqual([cloudQuiz]);

    waitSpy.mockRestore();
    syncSpy.mockRestore();
  });

  it('escapes HTML payloads and rejects unsafe action URLs in showToast()', () => {
    const toast = showToast(
      'Alert <img src=x onerror=alert(1)>',
      'Body <script>alert(2)</script>',
      '<b>!</b>',
      'info',
      { label: '<svg onload=alert(3)>Go', url: 'javascript:alert(4)' }
    );

    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.getAttribute('aria-live')).toBe('polite');
    expect(toast.querySelector('img')).toBeNull();
    expect(toast.querySelector('script')).toBeNull();
    expect(toast.querySelector('a')).toBeNull();
    expect(toast.textContent).toContain('Alert <img src=x onerror=alert(1)>');

    const safeToast = showToast('OK', 'Done', '✅', 'success', { label: 'Open', url: './quiz/index.html?id=1' });
    expect(safeToast.querySelector('a')?.getAttribute('href')).toBe('./quiz/index.html?id=1');
  });

  it('manages stacked ModalHandler instances on Escape and keeps body scroll locked until the last modal closes', () => {
    document.body.innerHTML = `
      <div id="stack-modal-a" class="hidden"><div class="modal-container"><button id="btn-a">A</button></div></div>
      <div id="stack-modal-b" class="hidden"><div class="modal-container"><button id="btn-b">B</button></div></div>
    `;

    const origGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = vi.fn(() => ({ transitionDuration: '0s', transitionProperty: 'none' }));

    try {
      const modalA = new ModalHandler('stack-modal-a');
      const modalB = new ModalHandler('stack-modal-b');

      modalA.open();
      modalB.open();
      expect(document.body.style.overflow).toBe('hidden');
      expect(modalA.isOpen).toBe(true);
      expect(modalB.isOpen).toBe(true);

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(modalB.isOpen).toBe(false);
      expect(modalA.isOpen).toBe(true);
      expect(document.body.style.overflow).toBe('hidden');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(modalA.isOpen).toBe(false);
      expect(document.body.style.overflow).toBe('');
    } finally {
      window.getComputedStyle = origGetComputedStyle;
    }
  });

  it('toggles inert on accordion panels in both ui-utils and main', () => {
    document.body.innerHTML = `
      <section>
        <button id="acc-toggle" type="button" aria-expanded="false">Toggle<svg class="chevron-icon"></svg></button>
        <div id="acc-panel" class="grid grid-rows-[0fr]"><div class="inner-content-wrapper">Inner</div></div>
      </section>
    `;

    const toggle = document.getElementById('acc-toggle');
    const panel = document.getElementById('acc-panel');

    toggleAccordionUtil(toggle, 'open');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(panel.inert).toBe(false);

    toggleAccordionUtil(toggle, 'close');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.inert).toBe(true);

    toggleAccordionMain(toggle, 'open');
    expect(panel.inert).toBe(false);

    toggleAccordionMain(toggle, 'close');
    expect(panel.inert).toBe(true);
  });

  it('loadComponent resolves false on failure so Promise.all secondary loaders stay fail-open', async () => {
    document.body.innerHTML = `<div id="missing-comp"></div>`;
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network offline'));

    try {
      const results = await Promise.all([
        loadComponent('#missing-comp', './components/nonexistent-test.html')
      ]);
      expect(results).toEqual([false]);
      expect(document.getElementById('missing-comp').textContent).toContain('Failed to load component');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('showToast rejects protocol-relative URLs like //evil.com', () => {
    const toast = showToast('Warning', 'Msg', '⚠️', 'info', {
      label: 'Link',
      url: '//evil.com/phish'
    });
    expect(toast.querySelector('a')).toBeNull();
  });

  it('computes accurate quiz score from userAnswers and persists state after incrementing score', async () => {
    const { getQuizProgress: realGetQuizProgress } = await vi.importActual('../scripts/data-manager.js');
    localStorage.setItem('quizState-score-sync', JSON.stringify({
      currentQuestionIndex: 1,
      score: 0,
      userAnswers: [{ isCorrect: true }, { isCorrect: false }, null]
    }));

    const progress = realGetQuizProgress('quizState-score-sync', 3);
    expect(progress.answeredCount).toBe(2);
    expect(progress.score).toBe(1);

    const quizLogicSrc = fs.readFileSync(path.resolve(process.cwd(), 'scripts/quiz-logic.js'), 'utf8');
    expect(quizLogicSrc).not.toMatch(/saveQuizState\(\);\s*\n\s*if \((?:isCorrect|correct)\)/);
  });

  it('preserves localStorage customQuizzesList when cloud syncCustomQuizzes throws', async () => {
    const localQuiz = { customId: 'cq-local-1', title: 'Local Kept', questions: [{ question: 'Q' }] };
    localStorage.setItem('customQuizzesList', JSON.stringify([localQuiz]));
    authManager.currentUser = { uid: 'user-err' };
    const waitSpy = vi.spyOn(authManager, 'waitForAuthReady').mockResolvedValue(authManager.currentUser);
    const syncSpy = vi.spyOn(authManager, 'syncCustomQuizzes').mockRejectedValue(new Error('Firestore unavailable'));

    const result = await getSavedCustomQuizzes();
    expect(result).toEqual([localQuiz]);
    expect(JSON.parse(localStorage.getItem('customQuizzesList'))).toEqual([localQuiz]);

    waitSpy.mockRestore();
    syncSpy.mockRestore();
  });

  it('ignores Escape and restores body overflow if top modal was detached from DOM', () => {
    document.body.innerHTML = `<div id="detached-modal" class="hidden"><div class="modal-container"><button>OK</button></div></div>`;
    const origGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = vi.fn(() => ({ transitionDuration: '0s', transitionProperty: 'none' }));

    try {
      const modal = new ModalHandler('detached-modal');
      modal.open();
      expect(document.body.style.overflow).toBe('hidden');

      document.getElementById('detached-modal').remove();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

      expect(document.body.style.overflow).toBe('');
      expect(modal.isOpen).toBe(true);
    } finally {
      window.getComputedStyle = origGetComputedStyle;
    }
  });

  it('hides #cosmic-canvas in light mode and omits body fadeIn transform in styles/input.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'styles/input.css'), 'utf8');
    expect(css).toContain(':root:not(.dark) #cosmic-canvas');
    expect(css).not.toMatch(/\n\s*body\s*\{[^}]*animation:\s*fadeIn/);
  });
});
