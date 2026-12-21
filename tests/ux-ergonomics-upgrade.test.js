import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as math from 'mathjs';
import { ScientificCalculator, shouldAutoDockCalculator } from '../scripts/calculator.js';
import { resolveQuizShortcutAction } from '../scripts/quiz-logic.js';
import {
  clampLightboxScale,
  clampLightboxPan,
  shouldSwipeCloseLightbox,
  enhanceZoomableImages,
} from '../scripts/image-lightbox.js';

globalThis.math = math;

const ROOT_DIR = path.resolve(process.cwd());
const readRepoFile = (relPath) => fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');

describe('resolveQuizShortcutAction', () => {
  const baseQuizCtx = {
    isStartScreen: false,
    isQuizScreen: true,
    ctrlOrMetaOrAlt: false,
    isEditableTarget: false,
    isButtonFocused: false,
    isModalOpen: false,
    isCalculatorOpen: false,
    isSplitOverlayOpen: false,
    isMcqUnanswered: true,
    optionCount: 4,
    canNextOrSubmit: false,
    canToggleHint: true,
    hasCalculatorButton: true,
  };

  it('selects options 1-4 for unanswered MCQ', () => {
    expect(resolveQuizShortcutAction('1', baseQuizCtx)).toEqual({ type: 'select_option', index: 0 });
    expect(resolveQuizShortcutAction('4', baseQuizCtx)).toEqual({ type: 'select_option', index: 3 });
    expect(resolveQuizShortcutAction('4', { ...baseQuizCtx, optionCount: 3 })).toBeNull();
    expect(resolveQuizShortcutAction('2', { ...baseQuizCtx, isMcqUnanswered: false })).toBeNull();
  });

  it('supports Enter, Space, H (hint), and C (calculator toggle)', () => {
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, canNextOrSubmit: true })).toEqual({ type: 'next_or_submit' });
    expect(resolveQuizShortcutAction(' ', { ...baseQuizCtx, canNextOrSubmit: true })).toEqual({ type: 'next_or_submit' });
    expect(resolveQuizShortcutAction(' ', { ...baseQuizCtx, canNextOrSubmit: true, isButtonFocused: true })).toBeNull();
    expect(resolveQuizShortcutAction('h', baseQuizCtx)).toEqual({ type: 'toggle_hint' });
    expect(resolveQuizShortcutAction('H', baseQuizCtx)).toEqual({ type: 'toggle_hint' });
    expect(resolveQuizShortcutAction('c', baseQuizCtx)).toEqual({ type: 'toggle_calculator' });
    expect(resolveQuizShortcutAction('C', { ...baseQuizCtx, isCalculatorOpen: true })).toEqual({ type: 'toggle_calculator' });
  });

  it('blocks shortcuts when typing, using modifiers, calculator open, modal or split overlay open', () => {
    expect(resolveQuizShortcutAction('1', { ...baseQuizCtx, isEditableTarget: true })).toBeNull();
    expect(resolveQuizShortcutAction('c', { ...baseQuizCtx, isEditableTarget: true })).toBeNull();
    expect(resolveQuizShortcutAction('1', { ...baseQuizCtx, ctrlOrMetaOrAlt: true })).toBeNull();
    expect(resolveQuizShortcutAction('1', { ...baseQuizCtx, isModalOpen: true })).toBeNull();
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, isSplitOverlayOpen: true, canNextOrSubmit: true })).toBeNull();
    expect(resolveQuizShortcutAction('1', { ...baseQuizCtx, isCalculatorOpen: true })).toBeNull();
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, isCalculatorOpen: true, canNextOrSubmit: true })).toBeNull();
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, isCalculatorOpen: true, isEditableTarget: true, isInsideCalculator: false, canNextOrSubmit: true })).toEqual({ type: 'next_or_submit' });
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, isCalculatorOpen: true, isEditableTarget: true, isInsideCalculator: true, canNextOrSubmit: true })).toBeNull();
    expect(resolveQuizShortcutAction('c', { ...baseQuizCtx, isCalculatorOpen: true, isInsideCalculator: true })).toBeNull();
  });

  it('starts quiz with Enter on start screen', () => {
    expect(resolveQuizShortcutAction('Enter', { ...baseQuizCtx, isStartScreen: true, isQuizScreen: false })).toEqual({ type: 'start_quiz' });
    expect(resolveQuizShortcutAction('1', { ...baseQuizCtx, isStartScreen: true, isQuizScreen: false })).toBeNull();
  });
});

describe('ScientificCalculator mobile docked bottom-sheet mode', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    globalThis.navigator = { vibrate: vi.fn() };
    globalThis.customElements = { whenDefined: vi.fn(() => Promise.resolve()) };
    window.customElements = globalThis.customElements;
    globalThis.document.head.appendChild = vi.fn();
    document.body.innerHTML = '';
    document.body.className = '';
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: originalInnerWidth });
    vi.restoreAllMocks();
  });

  it('shouldAutoDockCalculator returns true strictly below 640px', () => {
    expect(shouldAutoDockCalculator(375)).toBe(true);
    expect(shouldAutoDockCalculator(390)).toBe(true);
    expect(shouldAutoDockCalculator(639)).toBe(true);
    expect(shouldAutoDockCalculator(640)).toBe(false);
    expect(shouldAutoDockCalculator(1280)).toBe(false);
  });

  it('auto-docks on mobile open, switches to floating, and cleans up body class on close/destroy', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
    const calc = new ScientificCalculator();

    calc.open();
    expect(calc.isDocked).toBe(true);
    expect(calc.container.classList.contains('calc-docked')).toBe(true);
    expect(document.body.classList.contains('calc-docked-open')).toBe(true);

    calc.setDocked(false);
    expect(calc.isDocked).toBe(false);
    expect(calc.container.classList.contains('calc-docked')).toBe(false);
    expect(document.body.classList.contains('calc-docked-open')).toBe(false);

    calc.setDocked(true);
    expect(document.body.classList.contains('calc-docked-open')).toBe(true);
    calc.close();
    expect(document.body.classList.contains('calc-docked-open')).toBe(false);

    calc.open();
    expect(document.body.classList.contains('calc-docked-open')).toBe(true);
    calc.destroy();
    expect(document.body.classList.contains('calc-docked-open')).toBe(false);
  });
});

describe('5-point UX/UI contract assertions', () => {
  it('image-lightbox uses native <dialog closedby="any"> with Safari fallback', () => {
    const src = readRepoFile('scripts/image-lightbox.js');
    expect(src).toContain("closedby', 'any'");
    expect(src).toContain("'closedBy' in HTMLDialogElement.prototype");
    expect(src).toContain('katex-is-overflowing');
    expect(src).toContain('katex-scrolled-end');
  });

  it('CSS files define lightbox containment, reduced-motion, theme accents, and KaTeX scroll hint', () => {
    const inputCss = readRepoFile('styles/input.css');
    expect(inputCss).toContain('dialog.image-lightbox-dialog[open]');
    expect(inputCss).toContain('overscroll-behavior: contain;');
    expect(inputCss).toContain('prefers-reduced-motion: reduce');
    expect(inputCss).toMatch(/\.feedback-content\s*\{[^}]*max-height:\s*none;/);

    const themesCss = readRepoFile('styles/themes.css');
    expect(themesCss).toContain('.theme-accent-bar');
    expect(themesCss).toContain('.theme-progress-fill');
    expect(themesCss).toContain('.theme-card-accent');
    expect(themesCss).not.toContain('--quiz-bg-light: #312e81;');

    const quizCss = readRepoFile('styles/quiz.css');
    expect(quizCss).toContain('.katex-display.katex-is-overflowing');
    expect(quizCss).toContain('.explanation-body');
    expect(quizCss).toContain('.zoomable-img-badge');
    expect(quizCss).toContain('body.calc-docked-open #action-buttons.fixed');

    const lightboxSrc = readRepoFile('scripts/image-lightbox.js');
    expect(lightboxSrc).toContain('bg-indigo-600');
    expect(lightboxSrc).toContain('text-amber-300');
  });

  it('profile.html has tabbed quests and dashboard Smart Focus quick card', () => {
    const html = readRepoFile('profile.html');
    expect(html).toContain('data-quest-tab="daily"');
    expect(html).toContain('data-quest-tab="weekly"');
    expect(html).toContain('data-quest-tab="monthly"');
    expect(html).toContain('w-full sm:w-auto');
    expect(html).toContain('flex-1 sm:flex-none');
    expect(html).toContain('id="dashboard-smart-focus-card"');
    expect(html).toContain('theme-accent-bar');
    expect(html).toContain('theme-progress-fill');
  });

  it('quiz-logic.js keeps remedial feedback spoiler-free while upgrading normal explanation comparison', () => {
    const src = readRepoFile('scripts/quiz-logic.js');
    expect(src).toContain('if (state.isRemedial)');
    expect(src).toContain('ไม่แสดงเฉลยระหว่างสอบ');
    expect(src).toContain('คำตอบของคุณ');
    expect(src).toContain('คำตอบที่ถูกต้อง');
    expect(src).toContain('enhanceZoomableImages');
    expect(src).toContain('enhanceScrollableMath');
    expect(src).toContain('closeImageLightbox();');

    const previewSrc = readRepoFile('scripts/preview.js');
    expect(previewSrc).toContain('enhanceZoomableImages');
    expect(previewSrc).toContain('enhanceScrollableMath');
    expect(previewSrc).not.toContain("document.createElement('a')");
    expect(previewSrc).toContain('enhanceZoomableImages(modalDescription)');
    expect(previewSrc).toContain('enhanceScrollableMath(modalDescription)');

    const themesCss = readRepoFile('styles/themes.css');
    expect(themesCss).toContain('.profile-aurora-hero');
    expect(themesCss).toContain('.profile-aurora-layer');
  });
});

describe('Image Lightbox gesture helpers & choice-safe trigger', () => {
  it('clampLightboxScale bounds scale cleanly between 1 and 4', () => {
    expect(clampLightboxScale(0.5)).toBe(1);
    expect(clampLightboxScale(1)).toBe(1);
    expect(clampLightboxScale(2.5)).toBe(2.5);
    expect(clampLightboxScale(9)).toBe(4);
    expect(clampLightboxScale(NaN)).toBe(1);
  });

  it('clampLightboxPan prevents image from drifting outside stage bounds', () => {
    expect(clampLightboxPan({ x: 50, y: 50, scale: 1, stageWidth: 360, stageHeight: 480, contentWidth: 300, contentHeight: 200 })).toEqual({ x: 0, y: 0 });
    const clamped = clampLightboxPan({ x: 999, y: -999, scale: 2, stageWidth: 360, stageHeight: 480, contentWidth: 300, contentHeight: 200 });
    expect(clamped.x).toBe(120); // (600 - 360) / 2
    expect(clamped.y).toBe(0);   // 400 < 480
  });

  it('shouldSwipeCloseLightbox only triggers for downward vertical swipe at 100% scale', () => {
    expect(shouldSwipeCloseLightbox({ scale: 1, dx: 5, dy: 120 })).toBe(true);
    expect(shouldSwipeCloseLightbox({ scale: 2.5, dx: 5, dy: 150 })).toBe(false);
    expect(shouldSwipeCloseLightbox({ scale: 1, dx: 100, dy: 110 })).toBe(false);
    expect(shouldSwipeCloseLightbox({ scale: 1, dx: 0, dy: 40 })).toBe(false);
  });

  it('enhanceZoomableImages wraps MCQ choice images with stopPropagation corner badge', () => {
    document.body.innerHTML = `<button type="button" class="option-btn"><img src="data:image/png;base64,iVBORw0KGgo=" alt="choice graph" /></button>`;
    const optionBtn = document.querySelector('.option-btn');
    const optionClickSpy = vi.fn();
    optionBtn.addEventListener('click', optionClickSpy);

    enhanceZoomableImages(optionBtn.parentElement);

    const badge = optionBtn.querySelector('.zoomable-choice-badge');
    expect(badge).not.toBeNull();
    expect(badge.getAttribute('role')).toBe('button');

    // Mock dialog.showModal in JSDOM
    HTMLDialogElement.prototype.showModal = vi.fn(function () { this.open = true; });
    badge.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(optionClickSpy).not.toHaveBeenCalled();
  });
});
