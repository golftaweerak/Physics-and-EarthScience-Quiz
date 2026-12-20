import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  isSafeAvatarUrl,
  toSafeInt,
  isSafeNavigationUrl,
  escapeCsvCell,
  getLocalDateStr,
} from '../scripts/utils.js';
import { ModalHandler } from '../scripts/modal-handler.js';
import {
  Gamification,
  SHOP_ITEMS,
  WEEKLY_QUEST_POOL,
  MONTHLY_QUEST_POOL,
} from '../scripts/gamification.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Phase A Remediation — Utils & ModalHandler', () => {
  it('validates avatar URLs strictly', () => {
    expect(isSafeAvatarUrl('./assets/icons/exam.png')).toBe(true);
    expect(isSafeAvatarUrl('/assets/a.png')).toBe(true);
    expect(isSafeAvatarUrl('assets/a.png')).toBe(true);
    expect(isSafeAvatarUrl('https://example.com/pic.png')).toBe(true);
    expect(isSafeAvatarUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeAvatarUrl('data:image/svg+xml,<svg onload=alert(1)>')).toBe(false);
    expect(isSafeAvatarUrl('http://insecure.example.com/a.png')).toBe(false);
    expect(isSafeAvatarUrl('" onerror="alert(1)')).toBe(false);
  });

  it('coerces integers safely and rejects malicious strings', () => {
    expect(toSafeInt(42)).toBe(42);
    expect(toSafeInt('120.9')).toBe(120);
    expect(toSafeInt(-5, 0)).toBe(0);
    expect(toSafeInt('999<img src=x onerror=alert(1)>', 1)).toBe(1);
    expect(toSafeInt('', 7)).toBe(7);
    expect(toSafeInt(null, 3)).toBe(3);
  });

  it('validates navigation URLs and neutralizes CSV formula injection', () => {
    expect(isSafeNavigationUrl('./quiz/index.html?id=m4')).toBe(true);
    expect(isSafeNavigationUrl('https://example.com')).toBe(true);
    expect(isSafeNavigationUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeCsvCell('-')).toBe("'-");
    expect(escapeCsvCell('normal, value')).toBe('"normal, value"');
    expect(escapeCsvCell(0)).toBe('0');
  });

  it('formats local date as YYYY-MM-DD', () => {
    expect(getLocalDateStr(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(getLocalDateStr(new Date(2026, 11, 20))).toBe('2026-12-20');
  });

  it('queues ModalHandler.close() when called during opening transition', () => {
    document.body.innerHTML = `
      <div id="test-pending-modal" class="modal hidden">
        <div class="modal-container" style="transition: opacity 300ms ease;"></div>
      </div>
    `;
    const handler = new ModalHandler('test-pending-modal');
    handler.open();
    expect(handler.isOpen).toBe(true);
    expect(handler.isAnimating).toBe(true);

    // Calling close while opening animation is active should queue pendingClose
    handler.close();
    expect(handler.pendingClose).toBe(true);

    // Completing open transition should trigger close cleanly
    const container = document.querySelector('#test-pending-modal .modal-container');
    container.dispatchEvent(new Event('transitionend'));
    expect(handler.pendingClose).toBe(false);
    expect(document.getElementById('test-pending-modal').classList.contains('is-open')).toBe(false);
  });
});

describe('Phase A Remediation — Gamification Engine', () => {
  beforeEach(() => {
    localStorage.clear();
    if (typeof Gamification.resetInstance === 'function') {
      Gamification.resetInstance();
    }
  });

  it('survives corrupt array/null localStorage state', () => {
    localStorage.setItem('app_gamification_data', JSON.stringify({
      badges: null,
      inventory: 'corrupt',
      unlockedAchievements: {},
      consumables: [],
      perkLevels: null,
      xp: 100,
    }));
    const game = new Gamification();
    expect(Array.isArray(game.state.badges)).toBe(true);
    expect(Array.isArray(game.state.inventory)).toBe(true);
    expect(Array.isArray(game.state.unlockedAchievements)).toBe(true);
    expect(typeof game.state.consumables).toBe('object');
    expect(Array.isArray(game.state.consumables)).toBe(false);
    expect(typeof game.state.perkLevels).toBe('object');
    expect(Array.isArray(game.state.perkLevels)).toBe(false);
  });

  it('runs checkBadges synchronously and returns an Array (not a Promise)', () => {
    const game = new Gamification();
    game.state.quizzesCompleted = 1;
    const result = game.checkBadges(100, 20, false, 'quizState-test');
    expect(Array.isArray(result)).toBe(true);
    expect(result.some(b => b.id === 'first_quiz')).toBe(true);
    expect(result.every(b => b && typeof b.id === 'string')).toBe(true);
  });

  it('respects discount_shop perk levels in getItemPrice()', () => {
    const game = new Gamification();
    const item = SHOP_ITEMS[0];
    expect(game.getItemPrice(item)).toBe(item.cost);

    game.state.perkLevels.discount_shop = 1;
    expect(game.getItemPrice(item)).toBe(Math.floor(item.cost * 0.9));

    game.state.perkLevels.discount_shop = 2;
    expect(game.getItemPrice(item)).toBe(Math.floor(item.cost * 0.8));

    game.state.perkLevels.discount_shop = 3;
    expect(game.getItemPrice(item)).toBe(Math.floor(item.cost * 0.7));
  });

  it('tracks all weekly and monthly quest types from their pools', () => {
    const game = new Gamification();
    const weekly = game.getWeeklyQuestProgress();
    expect(WEEKLY_QUEST_POOL.some(q => q.id === weekly.quest.id)).toBe(true);
    expect(game.state.weeklyStartQuestions).toBeDefined();
    expect(game.state.weeklyStartHighScores).toBeDefined();
    expect(game.state.weeklyStartQuizzes).toBeDefined();

    const monthly = game.getMonthlyQuestProgress();
    expect(MONTHLY_QUEST_POOL.some(q => q.id === monthly.quest.id)).toBe(true);
    expect(game.state.monthlyStartPerfects).toBeDefined();
    expect(game.state.monthlyStartBossDmg).toBeDefined();
    expect(game.state.monthlyStartQuizzes).toBeDefined();
  });

  it('returns completedQuests from submitQuizResult()', () => {
    const game = new Gamification();
    const res = game.submitQuizResult(10, 10, 20, {
      quizId: 'test-1',
      category: 'Physics',
      correctAnswers: 10,
      totalQuestions: 10,
      percentage: 100,
      questionCount: 10,
      isCustomQuiz: false,
    });
    expect(Array.isArray(res.newBadges)).toBe(true);
    expect(Array.isArray(res.completedQuests)).toBe(true);
    expect(Array.isArray(res.newAchievements)).toBe(true);
  });
});

describe('Phase A Remediation — Security, Tailwind & A11y Regression Checks', () => {
  it('stats.js fixes stray-space Tailwind classes, preserves chart canvas, and fixes buildStatsPage modal ID', () => {
    const src = readRepoFile('scripts/stats.js');
    expect(src).not.toContain('flex items - center');
    expect(src).not.toContain('bg - gray - 200');
    expect(src).toContain('chart-empty-state');
    expect(src).toContain('getQuizzesList()');
    expect(src).toContain("new ModalHandler('completed-quiz-modal')");
    expect(src).toContain('isSafeNavigationUrl');
  });

  it('profile.js and leaderboard.js harden XSS and remove window.openProfileModal', () => {
    const profileSrc = readRepoFile('scripts/profile.js');
    expect(profileSrc).not.toContain('window.openProfileModal');
    expect(profileSrc).toContain('isSafeAvatarUrl');
    expect(profileSrc).toContain('toSafeInt');
    expect(profileSrc).toContain('authSyncedHandler');
    expect(profileSrc).toContain("mode === 'earth_adv'");

    const lbSrc = readRepoFile('scripts/leaderboard.js');
    expect(lbSrc).not.toContain('window.openProfileModal');
    expect(lbSrc).toContain('waitForAuthReady');
    expect(lbSrc).toContain('activeRequestId');
    expect(lbSrc).toContain('if (score > 0)');
    expect(lbSrc).toContain('posnEarthTrackXP');

    const modalSrc = readRepoFile('scripts/profile-modal.js');
    expect(modalSrc).toContain("e.key === 'Escape'");
    expect(modalSrc).toContain("setAttribute('role', 'dialog')");
    expect(modalSrc).toContain('BADGE_GRADIENTS');
  });

  it('profile.html and leaderboard.html include required accessibility & layout fixes', () => {
    const profileHtml = readRepoFile('profile.html');
    expect(profileHtml).not.toContain('items-left');
    expect(profileHtml).toContain('md:col-span-2');
    expect(profileHtml).toContain('role="tablist"');
    expect(profileHtml).toContain('aria-label="แก้ไขชื่อ"');
    expect(profileHtml).toContain('aria-labelledby="avatar-modal-heading"');

    const lbHtml = readRepoFile('leaderboard.html');
    expect(lbHtml).toContain('role="tablist"');
    expect(lbHtml).toContain('role="tabpanel"');
    expect(lbHtml).toContain('dark:bg-gray-800/90');
  });
});
