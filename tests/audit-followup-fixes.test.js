import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// Mock Firebase modules before importing auth-manager / custom-quiz-handler
vi.mock('../scripts/firebase-config.js', () => ({
  auth: { currentUser: null },
  db: {},
  googleProvider: {},
}));

vi.mock('../scripts/toast.js', () => ({
  showToast: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(() => () => {}),
  GoogleAuthProvider: class {},
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, coll, id) => ({ path: `${coll}/${id}`, coll, id })),
  collection: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  writeBatch: vi.fn(() => ({
    delete: vi.fn(),
    set: vi.fn(),
    commit: vi.fn().mockResolvedValue(true),
  })),
  terminate: vi.fn(),
}));

import { getDoc, setDoc } from 'firebase/firestore';
import { showToast } from '../scripts/toast.js';
import {
  authManager,
  sanitizeUserPayload,
  resolveUserXP,
  hasGuestProgress,
  mergeGuestWithCloudData,
} from '../scripts/auth-manager.js';
import { buildCustomQuizUrl } from '../scripts/custom-quiz-handler.js';
import {
  computeLeaderboardScore,
  rankLeaderboardEntries,
  getDailyRankDelta,
} from '../scripts/leaderboard-utils.js';

function readRepoFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Firestore rules: users role privilege lock', () => {
  it('blocks clients from creating or updating the role field on users/{userId} while allowing delete', () => {
    const rules = readRepoFile('firestore.rules');
    const usersMatch = rules.match(/match \/users\/\{userId\}\s*\{([\s\S]*?)match \/quiz_history\/\{quizKey\}/);
    expect(usersMatch).toBeTruthy();
    const block = usersMatch[1];
    const activeRules = block.replace(/\/\/.*$/gm, '');

    expect(activeRules).not.toMatch(/allow\s+write\s*:/);
    expect(activeRules).toMatch(/allow\s+create\s*:[\s\S]*?!request\.resource\.data\.keys\(\)\.hasAny\(\['role'/);
    expect(activeRules).toMatch(/allow\s+update\s*:[\s\S]*?!request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasAny\(\['role'/);
    expect(activeRules).toMatch(/allow\s+delete\s*:\s*if\s+isOwner\(userId\)\s*;/);
  });
});

describe('AuthManager: role sanitization, XP resolution, and guest merge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    authManager.currentUser = null;
    authManager.isCloudSyncInProgress = false;
    authManager._lastWrittenUserHash = null;
    getDoc.mockResolvedValue({ exists: () => false });
    setDoc.mockResolvedValue(undefined);
  });

  it('sanitizeUserPayload omits role without mutating the input object', () => {
    const original = { xp: 200, level: 2, role: 'admin', displayName: 'Student' };
    const sanitized = sanitizeUserPayload(original);
    expect(sanitized).toEqual({ xp: 200, level: 2, displayName: 'Student' });
    expect('role' in sanitized).toBe(false);
    expect(original.role).toBe('admin');
  });

  it('resolveUserXP prefers xp and falls back to legacy totalXP', () => {
    expect(resolveUserXP({ xp: 350, totalXP: 999 })).toBe(350);
    expect(resolveUserXP({ xp: 0, totalXP: 999 })).toBe(0);
    expect(resolveUserXP({ totalXP: 420 })).toBe(420);
    expect(resolveUserXP({})).toBe(0);
    expect(resolveUserXP(null)).toBe(0);
  });

  it('mergeGuestWithCloudData sums XP/counters and unions arrays while preserving Cloud identity and role', () => {
    const cloud = {
      displayName: 'Cloud Name',
      avatar: '🚀',
      selectedTheme: 'dark',
      level: 5,
      role: 'teacher',
      xp: 1000,
      physicsTrackXP: 600,
      mechanicsXP: 400,
      totalSpentXP: 200,
      quizzesCompleted: 10,
      totalQuestionsAnswered: 150,
      badges: ['b1', 'b2'],
      inventory: ['item_a'],
    };
    const guest = {
      displayName: 'Guest Name',
      avatar: '👻',
      level: 1,
      role: 'admin',
      xp: 250,
      physicsTrackXP: 150,
      mechanicsXP: 100,
      totalSpentXP: 999,
      quizzesCompleted: 2,
      totalQuestionsAnswered: 40,
      badges: ['b2', 'b3'],
      inventory: ['item_a', 'item_b'],
    };

    expect(hasGuestProgress(guest)).toBe(true);
    expect(hasGuestProgress({ level: 1, totalXP: 0 })).toBe(false);

    const merged = mergeGuestWithCloudData(cloud, guest);
    expect(merged.displayName).toBe('Cloud Name');
    expect(merged.avatar).toBe('🚀');
    expect(merged.selectedTheme).toBe('dark');
    expect(merged.level).toBe(5);
    expect(merged.role).toBe('teacher');
    expect(merged.totalSpentXP).toBe(200);
    expect(merged.xp).toBe(1250);
    expect(merged.physicsTrackXP).toBe(750);
    expect(merged.mechanicsXP).toBe(500);
    expect(merged.quizzesCompleted).toBe(12);
    expect(merged.totalQuestionsAnswered).toBe(190);
    expect(merged.badges).toEqual(['b1', 'b2', 'b3']);
    expect(merged.inventory).toEqual(['item_a', 'item_b']);
  });

  it('syncLocalToCloud merges un-synced guest XP into existing Cloud doc and strips role', async () => {
    const cloudData = {
      displayName: 'Real Student',
      xp: 1000,
      level: 5,
      quizzesCompleted: 8,
    };
    const guestData = {
      displayName: 'Guest',
      xp: 300,
      level: 2,
      role: 'admin',
      quizzesCompleted: 2,
    };
    localStorage.setItem('app_gamification_data', JSON.stringify(guestData));
    expect(localStorage.getItem('last_cloud_sync')).toBeNull();

    getDoc.mockResolvedValue({ exists: () => true, data: () => cloudData });

    await authManager.syncLocalToCloud({ uid: 'u1', displayName: 'Real Student', photoURL: '' });

    // User doc write must contain merged XP and NO privileged fields
    const userCall = setDoc.mock.calls.find(([ref]) => ref.coll === 'users');
    expect(userCall).toBeTruthy();
    expect(userCall[1].xp).toBe(1300);
    expect(userCall[1].quizzesCompleted).toBe(10);
    expect('role' in userCall[1]).toBe(false);
    expect('isAdmin' in userCall[1]).toBe(false);
    expect('email' in userCall[1]).toBe(false);
    expect(userCall[2]).toEqual({ merge: true });

    // Double-writing to leaderboard collection is removed to halve Firestore writes
    const lbCall = setDoc.mock.calls.find(([ref]) => ref.coll === 'leaderboard');
    expect(lbCall).toBeUndefined();

    // Local storage reflects merged data and toast notifies user
    expect(JSON.parse(localStorage.getItem('app_gamification_data')).xp).toBe(1300);
    expect(showToast).toHaveBeenCalled();
  });

  it('syncLocalToCloud does NOT double-add XP when last_cloud_sync already exists', async () => {
    const cloudData = { displayName: 'Real Student', xp: 1000, level: 5 };
    localStorage.setItem('last_cloud_sync', '2026-12-20T00:00:00.000Z');
    localStorage.setItem('app_gamification_data', JSON.stringify({ xp: 950, level: 5 }));
    getDoc.mockResolvedValue({ exists: () => true, data: () => cloudData });

    await authManager.syncLocalToCloud({ uid: 'u1', displayName: 'Real Student', photoURL: '' });

    expect(setDoc).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('app_gamification_data')).xp).toBe(1000);
  });

  it('saveUserData strips privileged fields and writes only to users collection', async () => {
    authManager.currentUser = { uid: 'u1', displayName: 'Student', photoURL: 'https://example.com/a.png' };
    await authManager.saveUserData({ xp: 520, level: 3, role: 'teacher', isAdmin: true, email: 'a@b.com' });

    const userCall = setDoc.mock.calls.find(([ref]) => ref.coll === 'users');
    expect(userCall).toBeTruthy();
    expect('role' in userCall[1]).toBe(false);
    expect('isAdmin' in userCall[1]).toBe(false);
    expect('email' in userCall[1]).toBe(false);
    expect(userCall[1].xp).toBe(520);

    const lbCall = setDoc.mock.calls.find(([ref]) => ref.coll === 'leaderboard');
    expect(lbCall).toBeUndefined();
  });
});

describe('custom-quiz-handler: buildCustomQuizUrl', () => {
  it('appends &action=resume only for in-progress unfinished custom quizzes', () => {
    expect(
      buildCustomQuizUrl('custom_123', { hasProgress: true, isFinished: false }, './')
    ).toBe('./quiz/index.html?id=custom_123&action=resume');

    expect(
      buildCustomQuizUrl('custom_123', { hasProgress: false, isFinished: false }, './')
    ).toBe('./quiz/index.html?id=custom_123');

    expect(
      buildCustomQuizUrl('custom_123', { hasProgress: true, isFinished: true }, './')
    ).toBe('./quiz/index.html?id=custom_123');
  });
});

describe('leaderboard-utils: unified scoring, competition ranking, and daily delta', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('computes track XP fallback from proficiency fields', () => {
    const score = computeLeaderboardScore(
      {
        physicsTrackXP: 50,
        mechanicsXP: 120,
        electromagnetismXP: 80,
      },
      'physicsTrackXP'
    );
    expect(score).toBe(200);
  });

  it('ranks ties using Standard Competition Ranks (1, 1, 3)', () => {
    const ranked = rankLeaderboardEntries(
      [
        { id: 'c', displayName: 'C', xp: 300, level: 2 },
        { id: 'a', displayName: 'A', xp: 500, level: 3 },
        { id: 'b', displayName: 'B', xp: 500, level: 2 },
        { id: 'd', displayName: 'D', xp: 100, level: 1 },
      ],
      'xp'
    );
    expect(ranked.map((e) => [e.user.id, e.rank, e.user._computedScore])).toEqual([
      ['a', 1, 500],
      ['b', 1, 500],
      ['c', 3, 300],
      ['d', 4, 100],
    ]);
  });

  it('tracks daily rank delta consistently across calls and resets on a new day', () => {
    expect(getDailyRankDelta('xp', 'u1', 5, localStorage, '2026-12-20')).toBe(0);
    expect(getDailyRankDelta('xp', 'u1', 3, localStorage, '2026-12-20')).toBe(2);
    expect(getDailyRankDelta('xp', 'u1', 7, localStorage, '2026-12-20')).toBe(-2);
    // New day resets the anchor
    expect(getDailyRankDelta('xp', 'u1', 7, localStorage, '2026-12-21')).toBe(0);
    // Invalid rank values like '50+' return null
    expect(getDailyRankDelta('xp', 'u1', '50+', localStorage, '2026-12-21')).toBeNull();
  });
});
