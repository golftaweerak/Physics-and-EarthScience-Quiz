import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { generateLatexDocument } from '../scripts/tex-exporter.js';
import { SIM_CATALOG, SIM_CATEGORY_LAB_SLUGS } from '../scripts/sims-catalog.js';
import { BADGES, ACHIEVEMENTS } from '../data/gamification-registry.js';
import { Gamification } from '../scripts/gamification.js';
import {
  SIM_PROGRESS_STORAGE_KEY,
  SIM_BROADCAST_CHANNEL,
  MISSION_REWARD_XP,
  MISSION_REWARD_COINS,
  MASTERY_REWARD_XP,
  MASTERY_REWARD_COINS,
  EXPLORE_BONUS_XP,
  EXPLORE_DAILY_CAP,
  normalizeSimLabKey,
  isAllowedSimOrigin,
  readSimProgressStorage,
  reconcileSimProgress,
  claimSimExploreBonus,
  handleIncomingSimMessage,
  registerActiveSimEmbedContext,
  unregisterActiveSimEmbedContext,
  initSimGamificationSync,
  destroySimGamificationSync,
  getLabProgressSummary,
} from '../scripts/sim-gamification-sync.js';

vi.mock('../scripts/auth-manager.js', () => ({
  authManager: {
    currentUser: null,
    onUserChange: vi.fn(() => () => {}),
    loadUserData: vi.fn(async () => null),
    saveUserData: vi.fn(async () => {}),
  },
}));

const toastMock = vi.fn();
vi.mock('../scripts/toast.js', () => ({
  showToast: (...args) => toastMock(...args),
}));

function makeFreshGame() {
  localStorage.clear();
  let g = new Gamification();
  g.destroy();
  g = new Gamification();
  g.state.xp = 0;
  g.state.coins = 0;
  g.state.streak = 0;
  g.state.lastLogin = null;
  g.state.badges = [];
  g.state.unlockedAchievements = [];
  g.state.claimedSimMissions = [];
  g.state.claimedSimMastery = [];
  g.state.simExploreDaily = { date: null, count: 0, questionIds: [] };
  return g;
}

describe('sim-gamification-sync', () => {
  let game;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T10:00:00+07:00'));
    toastMock.mockClear();
    destroySimGamificationSync();
    game = makeFreshGame();
  });

  afterEach(() => {
    destroySimGamificationSync();
    if (game && typeof game.destroy === 'function') game.destroy();
    localStorage.clear();
    vi.useRealTimers();
  });

  it('normalizes SphericalAstronomy, MechanicalEquilibrium & aliases to canonical slugs and sums 177 missions', () => {
    expect(SIM_CATALOG).toHaveLength(21);
    const total = SIM_CATALOG.reduce((s, x) => s + Number(x.totalMissions || 0), 0);
    expect(total).toBe(177);
    expect(normalizeSimLabKey('exoplanets')).toBe('exoplanets');
    expect(normalizeSimLabKey('Exoplanet')).toBe('exoplanets');
    expect(normalizeSimLabKey('TopographicGeologicMaps')).toBe('topographic-geologic-maps');
    expect(normalizeSimLabKey('topographic-geologic-maps')).toBe('topographic-geologic-maps');
    expect(normalizeSimLabKey('topographic_geologic_maps')).toBe('topographic-geologic-maps');
    expect(normalizeSimLabKey('georesources')).toBe('topographic-geologic-maps');
    expect(normalizeSimLabKey('SurfaceProcessesGroundwater')).toBe('surface-processes-groundwater');
    expect(normalizeSimLabKey('surface-processes-groundwater')).toBe('surface-processes-groundwater');
    expect(normalizeSimLabKey('surface_processes_groundwater')).toBe('surface-processes-groundwater');
    expect(normalizeSimLabKey('groundwater')).toBe('surface-processes-groundwater');
    expect(normalizeSimLabKey('StratigraphyGeologicTime')).toBe('stratigraphy-geologic-time');
    expect(normalizeSimLabKey('stratigraphy-geologic-time')).toBe('stratigraphy-geologic-time');
    expect(normalizeSimLabKey('stratigraphy_geologic_time')).toBe('stratigraphy-geologic-time');
    expect(normalizeSimLabKey('RocksAndMinerals')).toBe('rocks-and-minerals');
    expect(normalizeSimLabKey('rocks-and-minerals')).toBe('rocks-and-minerals');
    expect(normalizeSimLabKey('rocks_and_minerals')).toBe('rocks-and-minerals');
    expect(normalizeSimLabKey('PlateTectonics')).toBe('plate-tectonics');
    expect(normalizeSimLabKey('plate-tectonics')).toBe('plate-tectonics');
    expect(normalizeSimLabKey('plate_tectonics')).toBe('plate-tectonics');
    expect(normalizeSimLabKey('MechanicalEquilibrium')).toBe('mechanical-equilibrium');
    expect(normalizeSimLabKey('mechanical-equilibrium')).toBe('mechanical-equilibrium');
    expect(normalizeSimLabKey('equilibrium')).toBe('mechanical-equilibrium');

    expect(normalizeSimLabKey('SphericalAstronomy')).toBe('spherical-astronomy');
    expect(normalizeSimLabKey('spherical-astronomy')).toBe('spherical-astronomy');
    expect(normalizeSimLabKey('spherical')).toBe('spherical-astronomy');
    expect(normalizeSimLabKey('spherical_astronomy')).toBe('spherical-astronomy');
    expect(normalizeSimLabKey('https://golftaweerak.github.io/SphericalAstronomy/')).toBe('spherical-astronomy');
    expect(normalizeSimLabKey('stellar')).toBe('stellar-properties');
    expect(normalizeSimLabKey('StellarProperties')).toBe('stellar-properties');
    expect(normalizeSimLabKey('unknown-lab-xyz')).toBeNull();
  });

  it('enforces strict origin allowlist for postMessage', () => {
    expect(isAllowedSimOrigin('https://golftaweerak.github.io')).toBe(true);
    expect(isAllowedSimOrigin('http://localhost:5173')).toBe(true);
    expect(isAllowedSimOrigin('http://127.0.0.1:4173')).toBe(true);
    expect(isAllowedSimOrigin('https://localhost:3000')).toBe(true);

    expect(isAllowedSimOrigin('http://golftaweerak.github.io')).toBe(false);
    expect(isAllowedSimOrigin('https://golftaweerak.github.io.evil.com')).toBe(false);
    expect(isAllowedSimOrigin('https://evil.example')).toBe(false);
    expect(isAllowedSimOrigin('null')).toBe(false);
    expect(isAllowedSimOrigin('')).toBe(false);
  });

  it('grants 0 XP / 0 coins / 0 streak for assistedIds only', () => {
    const res = reconcileSimProgress(
      {
        'simple-machines': {
          totalMissions: 8,
          selfCompletedIds: [],
          assistedIds: ['m1', 'm2', 'm3'],
        },
      },
      { game }
    );

    expect(res.xpAwarded).toBe(0);
    expect(res.coinsAwarded).toBe(0);
    expect(res.newMissions).toHaveLength(0);
    expect(res.streakUpdated).toBe(false);
    expect(game.state.xp).toBe(0);
    expect(game.state.coins).toBe(0);
    expect(game.state.claimedSimMissions).toHaveLength(0);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('awards +25 XP / +10 coins per selfCompletedId, updates streak, and is 100% idempotent', () => {
    const payload = {
      SphericalAstronomy: {
        totalMissions: 10,
        selfCompletedIds: ['m1', 'm2'],
        assistedIds: ['m3'],
      },
    };

    const first = reconcileSimProgress(payload, { game });
    expect(first.xpAwarded).toBe(2 * MISSION_REWARD_XP);
    expect(first.coinsAwarded).toBe(2 * MISSION_REWARD_COINS);
    expect(first.newMissions).toEqual([
      { labKey: 'spherical-astronomy', missionId: 'm1' },
      { labKey: 'spherical-astronomy', missionId: 'm2' },
    ]);
    expect(first.streakUpdated).toBe(true);
    expect(game.state.streak).toBeGreaterThanOrEqual(1);
    expect(game.state.xp).toBe(50);
    expect(game.state.coins).toBe(20);
    expect(game.state.badges).toContain('sim_first_mission');
    expect(toastMock).toHaveBeenCalled();

    // Replay using kebab-case alias -> strictly 0 extra rewards
    toastMock.mockClear();
    const second = reconcileSimProgress(
      {
        'spherical-astronomy': {
          totalMissions: 10,
          selfCompletedIds: ['m1', 'm2'],
          assistedIds: ['m3'],
        },
      },
      { game }
    );
    expect(second.xpAwarded).toBe(0);
    expect(second.coinsAwarded).toBe(0);
    expect(second.newMissions).toHaveLength(0);
    expect(game.state.xp).toBe(50);
    expect(game.state.coins).toBe(20);
    expect(toastMock).not.toHaveBeenCalled();
  });

  it('merges alias keys in ggie_sim_progress_v1 storage cleanly', () => {
    localStorage.setItem(
      SIM_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        updatedAt: 100,
        labs: {
          SphericalAstronomy: {
            totalMissions: 10,
            selfCompletedIds: ['a', 'b'],
            assistedIds: ['c'],
          },
          'spherical-astronomy': {
            totalMissions: 10,
            selfCompletedIds: ['b', 'c'],
            assistedIds: ['d'],
          },
        },
      })
    );

    const parsed = readSimProgressStorage(localStorage);
    const entry = parsed['spherical-astronomy'];
    expect(entry).toBeDefined();
    expect(entry.selfCompletedIds.sort()).toEqual(['a', 'b', 'c']);
    // 'c' moved from assisted to self -> must not stay in assisted
    expect(entry.assistedIds).toEqual(['d']);
  });

  it('awards +100 XP / +50 coins mastery bonus once per lab', () => {
    const missions = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'];
    const first = reconcileSimProgress(
      {
        'simple-machines': {
          totalMissions: 8,
          selfCompletedIds: missions,
          assistedIds: [],
        },
      },
      { game }
    );

    expect(first.newMasteries).toEqual(['simple-machines']);
    expect(first.xpAwarded).toBe(8 * MISSION_REWARD_XP + MASTERY_REWARD_XP);
    expect(first.coinsAwarded).toBe(8 * MISSION_REWARD_COINS + MASTERY_REWARD_COINS);

    const repeat = reconcileSimProgress(
      {
        'simple-machines': {
          totalMissions: 8,
          selfCompletedIds: missions,
          assistedIds: [],
        },
      },
      { game }
    );
    expect(repeat.newMasteries).toHaveLength(0);
    expect(repeat.xpAwarded).toBe(0);
    expect(repeat.coinsAwarded).toBe(0);
  });

  it('unlocks all 4 lab badges and matching achievements at exact thresholds', () => {
    const allLabsMap = {};
    for (const sim of SIM_CATALOG) {
      allLabsMap[sim.slug] = {
        totalMissions: sim.totalMissions,
        selfCompletedIds: Array.from({ length: sim.totalMissions }, (_, i) => `m${i + 1}`),
        assistedIds: [],
      };
    }

    reconcileSimProgress(allLabsMap, { game });

    const expectedBadges = [
      'sim_first_mission',
      'sim_mechanics_master',
      'sim_cosmos_explorer',
      'sim_weather_seer',
    ];
    for (const id of expectedBadges) {
      expect(BADGES.some((b) => b.id === id)).toBe(true);
      expect(game.state.badges).toContain(id);
    }

    const expectedAchs = expectedBadges.map((id) => `${id}_ach`);
    for (const achId of expectedAchs) {
      expect(ACHIEVEMENTS.some((a) => a.id === achId)).toBe(true);
      expect(game.state.unlockedAchievements).toContain(achId);
    }

    // Verify category counts match 4 physics, 8 astronomy, 5 geology, 4 meteorology
    expect(SIM_CATEGORY_LAB_SLUGS.physics).toHaveLength(4);
    expect(SIM_CATEGORY_LAB_SLUGS.astronomy).toHaveLength(8);
    expect(SIM_CATEGORY_LAB_SLUGS.geology).toHaveLength(5);
    expect(SIM_CATEGORY_LAB_SLUGS.meteorology).toHaveLength(4);

    const summary = getLabProgressSummary(game);
    expect(summary.masteredLabsCount).toBe(21);
    expect(summary.totalMissionsCompleted).toBe(177);
    expect(summary.totalMissionsAvailable).toBe(177);
  });

  it('caps explore bonus at 5 distinct questions/day, blocks duplicates, resets next day, and blocks isRemedial', () => {
    // Blocked when isRemedial === true
    const blocked = claimSimExploreBonus({
      lab: 'work-and-energy',
      questionId: 'quiz-remedial:1',
      isRemedial: true,
      game,
    });
    expect(blocked.awarded).toBe(false);
    expect(blocked.xpAwarded).toBe(0);
    expect(game.state.xp).toBe(0);

    // 5 distinct questions succeed (+5 XP each = 25 XP)
    for (let i = 1; i <= EXPLORE_DAILY_CAP; i++) {
      const r = claimSimExploreBonus({
        lab: 'work-and-energy',
        questionId: `quiz-a:${i}`,
        isRemedial: false,
        game,
      });
      expect(r.awarded).toBe(true);
      expect(r.xpAwarded).toBe(EXPLORE_BONUS_XP);
    }
    expect(game.state.xp).toBe(25);

    // Duplicate same day -> 0
    const dup = claimSimExploreBonus({
      lab: 'work-and-energy',
      questionId: 'quiz-a:1',
      isRemedial: false,
      game,
    });
    expect(dup.awarded).toBe(false);
    expect(dup.xpAwarded).toBe(0);

    // 6th distinct question same day -> 0 (daily cap)
    const sixth = claimSimExploreBonus({
      lab: 'work-and-energy',
      questionId: 'quiz-a:6',
      isRemedial: false,
      game,
    });
    expect(sixth.awarded).toBe(false);
    expect(sixth.reason).toBe('daily_cap');
    expect(game.state.xp).toBe(25);

    // Next local day resets cap
    const nextDay = claimSimExploreBonus({
      lab: 'work-and-energy',
      questionId: 'quiz-a:1',
      isRemedial: false,
      game,
      dateStr: '2026-12-30',
    });
    expect(nextDay.awarded).toBe(true);
    expect(nextDay.xpAwarded).toBe(EXPLORE_BONUS_XP);
    expect(game.state.xp).toBe(30);
  });

  it('handles BroadcastChannel and postMessage interact/progress via active embed context', () => {
    const fakeWin = {};
    registerActiveSimEmbedContext(fakeWin, {
      lab: 'simple-machines',
      questionId: 'phy_m4:12',
      isRemedial: false,
    });

    handleIncomingSimMessage(
      { type: 'gg:sim:interact', lab: 'simple-machines', action: 'param' },
      { origin: 'https://golftaweerak.github.io', sourceWindow: fakeWin, game }
    );
    expect(game.state.xp).toBe(EXPLORE_BONUS_XP);

    // Blocked origin must be ignored
    handleIncomingSimMessage(
      {
        type: 'gg:sim:progress',
        lab: 'simple-machines',
        missionId: 'm1',
        solvedBySelf: true,
        totalMissions: 8,
        selfCompletedIds: ['m1'],
      },
      { origin: 'https://evil.example', sourceWindow: fakeWin, isWindowMessage: true, game }
    );
    expect(game.state.coins).toBe(0);

    // Allowed origin with solvedBySelf=true grants mission reward
    handleIncomingSimMessage(
      {
        type: 'gg:sim:progress',
        lab: 'simple-machines',
        missionId: 'm1',
        solvedBySelf: true,
        totalMissions: 8,
        selfCompletedIds: ['m1'],
      },
      { origin: 'https://golftaweerak.github.io', sourceWindow: fakeWin, isWindowMessage: true, game }
    );
    expect(game.state.coins).toBe(MISSION_REWARD_COINS);
    expect(game.state.xp).toBe(EXPLORE_BONUS_XP + MISSION_REWARD_XP);

    unregisterActiveSimEmbedContext(fakeWin);
  });

  it('supports initSimGamificationSync storage + BroadcastChannel listeners without double-counting', () => {
    const instances = [];
    const OriginalBC = globalThis.BroadcastChannel;
    globalThis.BroadcastChannel = class MockBC {
      constructor(name) {
        this.name = name;
        this.listeners = [];
        instances.push(this);
      }
      addEventListener(type, fn) {
        if (type === 'message') this.listeners.push(fn);
      }
      removeEventListener(type, fn) {
        this.listeners = this.listeners.filter((x) => x !== fn);
      }
      close() {}
      emit(data) {
        if (typeof this.onmessage === 'function') this.onmessage({ data });
        for (const fn of this.listeners) fn({ data });
      }
    };

    try {
      initSimGamificationSync({ game });
      expect(instances).toHaveLength(1);
      expect(instances[0].name).toBe(SIM_BROADCAST_CHANNEL);

      instances[0].emit({
        type: 'gg:sim:progress',
        lab: 'momentum-collisions',
        missionId: 'c1',
        solvedBySelf: true,
        totalMissions: 8,
        selfCompletedIds: ['c1'],
        assistedIds: ['c2'],
      });
      expect(game.state.xp).toBe(MISSION_REWARD_XP);
      expect(game.state.coins).toBe(MISSION_REWARD_COINS);

      // Duplicate broadcast yields 0 extra
      instances[0].emit({
        type: 'gg:sim:progress',
        lab: 'momentum-collisions',
        missionId: 'c1',
        solvedBySelf: true,
        totalMissions: 8,
        selfCompletedIds: ['c1'],
        assistedIds: ['c2'],
      });
      expect(game.state.xp).toBe(MISSION_REWARD_XP);
      expect(game.state.coins).toBe(MISSION_REWARD_COINS);
    } finally {
      destroySimGamificationSync();
      globalThis.BroadcastChannel = OriginalBC;
    }
  });

  it('keeps tex-exporter output 100% byte-identical with or without sim metadata', () => {
    const baseQuiz = {
      id: 'phy_m4/sim_gamification_tex_check',
      title: 'ตรวจความคงเดิม LaTeX',
      category: 'PhysicsM4',
      questions: [
        {
          number: 1,
          type: 'question',
          question: 'ออกแรง 10 N ระยะ 5 m งานเท่ากับเท่าใด',
          options: ['50 J', '20 J', '10 J', '5 J'],
          answer: '50 J',
          explanation: '\\(W = Fs = 10 \\times 5 = 50\\text{ J}\\)',
          subCategory: { main: 'บทที่ 5: งานและพลังงาน', specific: '10. วิเคราะห์ และคำนวณงานของแรงคงตัว กำลังเฉลี่ย' },
        },
      ],
    };
    const withSim = {
      ...baseQuiz,
      questions: baseQuiz.questions.map((q) => ({
        ...q,
        sim: { lab: 'work-and-energy', query: 'sub=1A&view=diagram', caption: 'ไม่ควรโผล่ใน LaTeX' },
      })),
    };

    expect(generateLatexDocument(withSim, { includeSolutions: false })).toBe(
      generateLatexDocument(baseQuiz, { includeSolutions: false })
    );
    expect(generateLatexDocument(withSim, { includeSolutions: true })).toBe(
      generateLatexDocument(baseQuiz, { includeSolutions: true })
    );
  });

  it('reconciles storage on pageshow when restored from bfcache (persisted: true)', () => {
    initSimGamificationSync({ silent: true });
    localStorage.setItem(
      SIM_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        labs: {
          'simple-machines': {
            totalMissions: 8,
            selfCompletedIds: ['m1'],
            assistedIds: [],
          },
        },
      })
    );

    // Non-persisted pageshow should not trigger sync
    const nonPersisted = new Event('pageshow');
    Object.defineProperty(nonPersisted, 'persisted', { value: false });
    window.dispatchEvent(nonPersisted);
    expect(game.state.xp).toBe(0);

    // Persisted bfcache restore should sync immediately
    const persisted = new Event('pageshow');
    Object.defineProperty(persisted, 'persisted', { value: true });
    window.dispatchEvent(persisted);
    expect(game.state.xp).toBe(MISSION_REWARD_XP);
    expect(game.state.coins).toBe(MISSION_REWARD_COINS);
  });
});
