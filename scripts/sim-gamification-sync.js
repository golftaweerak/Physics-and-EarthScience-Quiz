/**
 * scripts/sim-gamification-sync.js
 *
 * Unified 4-dimensional Gamification Sync & Reward Bank for GGieSimulations:
 * 1) Progress tracking across all 21 labs (canonical slugs, totalMissions sum = 177)
 * 2) Idempotent XP & Coin rewards (+25 XP / +10 coins per self-completed mission,
 *    +100 XP / +50 coins mastery bonus per lab; assistedIds strictly grant 0)
 * 3) Quiz Feedback/Review explore bonus (+5 XP, max 5 unique questions/day, 0 when isRemedial)
 * 4) Daily Streak renewal & 4 lab badge/achievement unlocks via Gamification core
 *
 * Receives progress from 3 channels:
 * (a) localStorage['ggie_sim_progress_v1'] on init, focus, visibilitychange, storage
 * (b) BroadcastChannel('ggie_sim_channel')
 * (c) window postMessage ('gg:sim:progress', 'gg:sim:interact') from allowlisted origins
 */

import { SIM_CATALOG, findSimByKey } from './sims-catalog.js';
import { getGamification } from './gamification.js';
import { showToast } from './toast.js';
import { getLocalDateStr } from './utils.js';

export const SIM_PROGRESS_STORAGE_KEY = 'ggie_sim_progress_v1';
export const SIM_BROADCAST_CHANNEL = 'ggie_sim_channel';

export const MISSION_REWARD_XP = 25;
export const MISSION_REWARD_COINS = 10;
export const MASTERY_REWARD_XP = 100;
export const MASTERY_REWARD_COINS = 50;
export const EXPLORE_BONUS_XP = 5;
export const EXPLORE_DAILY_CAP = 5;

const ALLOWED_HTTPS_ORIGINS = new Set(['https://golftaweerak.github.io']);

// Explicit aliases including PascalCase / underscore / short slugs
const EXPLICIT_ALIASES = new Map([
    ['spherical', 'spherical-astronomy'],
    ['sphericalastronomy', 'spherical-astronomy'],
    ['spherical-astronomy', 'spherical-astronomy'],
    ['spherical_astronomy', 'spherical-astronomy'],
    ['stellar', 'stellar-properties'],
    ['stellarproperties', 'stellar-properties'],
    ['stellar-properties', 'stellar-properties'],
    ['stellar_properties', 'stellar-properties'],
    ['mechanicalequilibrium', 'mechanical-equilibrium'],
    ['mechanical-equilibrium', 'mechanical-equilibrium'],
    ['mechanical_equilibrium', 'mechanical-equilibrium'],
    ['equilibrium', 'mechanical-equilibrium'],
    ['planetarymotion', 'planetary-motion'],
    ['planetary-motion', 'planetary-motion'],
    ['planetary_motion', 'planetary-motion'],
    ['celestialmechanics', 'celestial-mechanics'],
    ['celestial-mechanics', 'celestial-mechanics'],
    ['celestial_mechanics', 'celestial-mechanics'],
    ['galaxiescosmology', 'galaxies-cosmology'],
    ['galaxies-cosmology', 'galaxies-cosmology'],
    ['galaxies_cosmology', 'galaxies-cosmology'],
    ['exoplanets', 'exoplanets'],
    ['exoplanet', 'exoplanets'],
    ['habitablezone', 'exoplanets'],
    ['platetectonics', 'plate-tectonics'],
    ['plate-tectonics', 'plate-tectonics'],
    ['plate_tectonics', 'plate-tectonics'],
    ['rocksandminerals', 'rocks-and-minerals'],
    ['rocks-and-minerals', 'rocks-and-minerals'],
    ['rocks_and_minerals', 'rocks-and-minerals'],
    ['stratigraphygeologictime', 'stratigraphy-geologic-time'],
    ['stratigraphy-geologic-time', 'stratigraphy-geologic-time'],
    ['stratigraphy_geologic_time', 'stratigraphy-geologic-time'],
    ['stratigraphy', 'stratigraphy-geologic-time'],
    ['surfaceprocessesgroundwater', 'surface-processes-groundwater'],
    ['surface-processes-groundwater', 'surface-processes-groundwater'],
    ['surface_processes_groundwater', 'surface-processes-groundwater'],
    ['groundwater', 'surface-processes-groundwater'],
    ['surfaceprocesses', 'surface-processes-groundwater'],
    ['topographicgeologicmaps', 'topographic-geologic-maps'],
    ['topographic-geologic-maps', 'topographic-geologic-maps'],
    ['topographic_geologic_maps', 'topographic-geologic-maps'],
    ['topographic', 'topographic-geologic-maps'],
    ['geologicmaps', 'topographic-geologic-maps'],
    ['georesources', 'topographic-geologic-maps'],
]);

// Runtime caches (cleared via destroySimGamificationSync in tests)
const liveLabsCache = new Map();
const activeEmbedContexts = new Map();

let syncInitialized = false;
let broadcastChannel = null;
let focusHandler = null;
let pageshowHandler = null;
let visibilityHandler = null;
let storageHandler = null;
let messageHandler = null;

/**
 * Normalizes any simulation lab identifier (slug, PascalCase, camelCase, underscore, URL)
 * to its canonical `sim.slug` from SIM_CATALOG. Returns null if unknown.
 * @param {string | null | undefined} rawKey
 * @returns {string | null}
 */
export function normalizeSimLabKey(rawKey) {
    if (typeof rawKey !== 'string') return null;
    let cleaned = rawKey.trim();
    if (!cleaned) return null;

    // Extract path segment if a URL was passed
    if (/^https?:\/\//i.test(cleaned)) {
        try {
            const url = new URL(cleaned);
            const parts = url.pathname.split('/').filter(Boolean);
            cleaned = parts[parts.length - 1] || '';
        } catch {
            return null;
        }
    }

    cleaned = cleaned.replace(/^\/+|\/+$/g, '');
    if (!cleaned) return null;

    const direct = findSimByKey(cleaned);
    if (direct) return direct.slug;

    const lower = cleaned.toLowerCase();
    if (EXPLICIT_ALIASES.has(lower)) {
        return EXPLICIT_ALIASES.get(lower);
    }

    const kebab = cleaned
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .replace(/[_\s]+/g, '-')
        .toLowerCase();

    const byKebab = findSimByKey(kebab);
    if (byKebab) return byKebab.slug;

    const compact = lower.replace(/[-_\s]+/g, '');
    if (EXPLICIT_ALIASES.has(compact)) {
        return EXPLICIT_ALIASES.get(compact);
    }

    const byCompact = SIM_CATALOG.find(
        (sim) =>
            sim.slug.replace(/-/g, '') === compact ||
            sim.id.replace(/-/g, '') === compact ||
            sim.labKey.toLowerCase().replace(/-/g, '') === compact
    );
    return byCompact ? byCompact.slug : null;
}

/**
 * Strictly validates postMessage origins for simulation embeds.
 * Allows https://golftaweerak.github.io and http(s)://localhost or http(s)://127.0.0.1 only.
 * @param {string | null | undefined} origin
 * @returns {boolean}
 */
export function isAllowedSimOrigin(origin) {
    if (typeof origin !== 'string' || !origin.trim() || origin === 'null') return false;
    try {
        const parsed = new URL(origin);
        if (ALLOWED_HTTPS_ORIGINS.has(parsed.origin)) return true;
        if (
            (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
            (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
        ) {
            return true;
        }
        return false;
    } catch {
        return false;
    }
}

/**
 * Maps a canonical lab slug to the Gamification XP track category.
 * @param {string | null | undefined} rawLabKey
 * @returns {'Physics' | 'Earth' | 'General'}
 */
export function getSimTrackCategory(rawLabKey) {
    const slug = normalizeSimLabKey(rawLabKey);
    const entry = slug ? findSimByKey(slug) : null;
    if (!entry) return 'General';
    if (entry.category === 'physics') return 'Physics';
    if (entry.category === 'astronomy' || entry.category === 'geology' || entry.category === 'meteorology') return 'Earth';
    return 'General';
}

function normalizeIdArray(arr) {
    if (!Array.isArray(arr)) return [];
    return Array.from(
        new Set(
            arr
                .map((x) => (typeof x === 'string' ? x.trim() : String(x ?? '').trim()))
                .filter(Boolean)
        )
    );
}

function mergeLabEntry(existing, incoming, canonicalSlug) {
    const catalogEntry = findSimByKey(canonicalSlug);
    const catalogTotal = Number(catalogEntry?.totalMissions) || 0;

    const prevSelf = normalizeIdArray(existing?.selfCompletedIds);
    const nextSelf = normalizeIdArray(incoming?.selfCompletedIds);
    const selfSet = new Set([...prevSelf, ...nextSelf]);

    const prevAssisted = normalizeIdArray(existing?.assistedIds);
    const nextAssisted = normalizeIdArray(incoming?.assistedIds);
    // Any mission completed by self is removed from assistedIds
    const assistedIds = Array.from(new Set([...prevAssisted, ...nextAssisted])).filter(
        (id) => !selfSet.has(id)
    );

    const incomingTotal = Number(incoming?.totalMissions);
    const existingTotal = Number(existing?.totalMissions);
    const totalMissions = Math.max(
        Number.isFinite(existingTotal) && existingTotal > 0 ? existingTotal : 0,
        Number.isFinite(incomingTotal) && incomingTotal > 0 ? incomingTotal : 0,
        catalogTotal
    );

    const lastCompletedAt = Math.max(
        Number(existing?.lastCompletedAt) || 0,
        Number(incoming?.lastCompletedAt) || 0,
        Number(incoming?.timestamp) || 0
    );

    return {
        totalMissions,
        selfCompletedIds: Array.from(selfSet),
        assistedIds,
        lastCompletedAt,
    };
}

/**
 * Reads and normalizes `localStorage['ggie_sim_progress_v1']`.
 * Merges alias keys (e.g., `SphericalAstronomy` and `spherical-astronomy`).
 * @param {Storage} [storage]
 * @returns {Record<string, { totalMissions: number, selfCompletedIds: string[], assistedIds: string[], lastCompletedAt: number }>}
 */
export function readSimProgressStorage(storage) {
    const resolvedStorage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!resolvedStorage) return {};
    try {
        const raw = resolvedStorage.getItem(SIM_PROGRESS_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.labs || typeof parsed.labs !== 'object') {
            return {};
        }
        const mergedLabs = {};
        for (const [rawKey, entry] of Object.entries(parsed.labs)) {
            const canonical = normalizeSimLabKey(rawKey);
            if (!canonical || !entry || typeof entry !== 'object') continue;
            mergedLabs[canonical] = mergeLabEntry(mergedLabs[canonical], entry, canonical);
        }
        return mergedLabs;
    } catch {
        return {};
    }
}

function ensureSimStateFields(state) {
    if (!state || typeof state !== 'object') return;
    if (typeof state.coins !== 'number' || !Number.isFinite(state.coins) || state.coins < 0) {
        state.coins = Math.max(0, Number(state.coins) || 0);
    }
    if (!Array.isArray(state.claimedSimMissions)) {
        state.claimedSimMissions = [];
    }
    if (!Array.isArray(state.claimedSimMastery)) {
        state.claimedSimMastery = [];
    }
    if (!state.simExploreDaily || typeof state.simExploreDaily !== 'object' || Array.isArray(state.simExploreDaily)) {
        state.simExploreDaily = { date: null, count: 0, questionIds: [] };
    } else if (!Array.isArray(state.simExploreDaily.questionIds)) {
        state.simExploreDaily.questionIds = [];
    }
}

function resolveGameInstance(explicitGame) {
    if (explicitGame) return explicitGame;
    try {
        return getGamification();
    } catch {
        return null;
    }
}

function safeAddCoins(game, amount) {
    if (typeof game.addCoins === 'function') {
        game.addCoins(amount, { shouldSave: false });
    } else {
        game.state.coins = (Number(game.state.coins) || 0) + amount;
    }
}

function dispatchSimProgressUpdated(game) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const summary = getLabProgressSummary(game);
    window.dispatchEvent(new CustomEvent('sim-progress-updated', { detail: summary }));
}

/**
 * Computes aggregated progress across all 11 canonical simulation labs by combining
 * localStorage (`ggie_sim_progress_v1`), in-memory live channel updates, and Firestore-synced
 * `claimedSimMissions` / `claimedSimMastery`.
 * @param {object | null} [gamificationInstance]
 */
export function getLabProgressSummary(gamificationInstance = null) {
    const game = resolveGameInstance(gamificationInstance);
    const state = game?.state || {};
    const storageLabs = readSimProgressStorage();

    const claimedMissions = Array.isArray(state.claimedSimMissions) ? state.claimedSimMissions : [];
    const claimedMasterySet = new Set(Array.isArray(state.claimedSimMastery) ? state.claimedSimMastery : []);

    // Group claimed missions by canonical lab slug
    const claimedByLab = new Map();
    for (const claimKey of claimedMissions) {
        if (typeof claimKey !== 'string') continue;
        const sepIdx = claimKey.indexOf(':');
        if (sepIdx <= 0) continue;
        const slug = normalizeSimLabKey(claimKey.slice(0, sepIdx));
        const missionId = claimKey.slice(sepIdx + 1).trim();
        if (!slug || !missionId) continue;
        if (!claimedByLab.has(slug)) claimedByLab.set(slug, new Set());
        claimedByLab.get(slug).add(missionId);
    }

    const labs = {};
    const byCategory = {
        physics: { mastered: 0, total: 0, missionsCompleted: 0, missionsTotal: 0 },
        astronomy: { mastered: 0, total: 0, missionsCompleted: 0, missionsTotal: 0 },
        geology: { mastered: 0, total: 0, missionsCompleted: 0, missionsTotal: 0 },
        meteorology: { mastered: 0, total: 0, missionsCompleted: 0, missionsTotal: 0 },
    };

    let totalMissionsCompleted = 0;
    let totalMissionsAvailable = 0;
    let masteredLabsCount = 0;

    for (const sim of SIM_CATALOG) {
        const slug = sim.slug;
        const stored = storageLabs[slug];
        const live = liveLabsCache.get(slug);
        const claimedIds = claimedByLab.get(slug) || new Set();

        const selfSet = new Set([
            ...(stored?.selfCompletedIds || []),
            ...(live?.selfCompletedIds || []),
            ...claimedIds,
        ]);

        const assistedSet = new Set([
            ...(stored?.assistedIds || []),
            ...(live?.assistedIds || []),
        ]);
        for (const id of selfSet) assistedSet.delete(id);

        const total = Math.max(
            Number(sim.totalMissions) || 0,
            Number(stored?.totalMissions) || 0,
            Number(live?.totalMissions) || 0
        );
        const completed = total > 0 ? Math.min(total, selfSet.size) : selfSet.size;
        const isMastered = (total > 0 && selfSet.size >= total) || claimedMasterySet.has(slug);

        labs[slug] = {
            slug,
            labKey: sim.labKey,
            category: sim.category,
            titleTh: sim.titleTh,
            completed,
            total,
            percent: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,
            assistedCount: assistedSet.size,
            isMastered,
            selfCompletedIds: Array.from(selfSet),
        };

        totalMissionsCompleted += completed;
        totalMissionsAvailable += total;
        if (isMastered) masteredLabsCount += 1;

        if (byCategory[sim.category]) {
            byCategory[sim.category].total += 1;
            byCategory[sim.category].missionsCompleted += completed;
            byCategory[sim.category].missionsTotal += total;
            if (isMastered) byCategory[sim.category].mastered += 1;
        }
    }

    return {
        labs,
        totalMissionsCompleted,
        totalMissionsAvailable,
        overallPercent:
            totalMissionsAvailable > 0
                ? Math.min(100, Math.round((totalMissionsCompleted / totalMissionsAvailable) * 100))
                : 0,
        masteredLabsCount,
        totalLabsCount: SIM_CATALOG.length,
        byCategory,
    };
}

/**
 * Idempotently reconciles simulation lab progress into Gamification XP, coins, streak,
 * mastery bonuses, badges, achievements, and themed Toast notifications.
 * Strictly ignores `assistedIds`.
 * @param {Record<string, object>} labsMap
 * @param {{ game?: object, silent?: boolean }} [options]
 */
export function reconcileSimProgress(labsMap, options = {}) {
    const emptyResult = {
        xpAwarded: 0,
        coinsAwarded: 0,
        newMissions: [],
        newMasteries: [],
        newBadges: [],
        newAchievements: [],
        streakUpdated: false,
    };
    if (!labsMap || typeof labsMap !== 'object') return emptyResult;

    const game = resolveGameInstance(options.game);
    if (!game || !game.state) return emptyResult;

    const silent = Boolean(options.silent);
    ensureSimStateFields(game.state);

    const claimedMissionsSet = new Set(game.state.claimedSimMissions);
    const claimedMasterySet = new Set(game.state.claimedSimMastery);

    // Normalize & merge incoming aliases before claiming
    const normalizedInput = {};
    for (const [rawKey, entry] of Object.entries(labsMap)) {
        const slug = normalizeSimLabKey(rawKey);
        if (!slug || !entry || typeof entry !== 'object') continue;
        normalizedInput[slug] = mergeLabEntry(normalizedInput[slug], entry, slug);
        // Update live cache so UI reflects latest progress even when BroadcastChannel arrives before storage
        liveLabsCache.set(slug, mergeLabEntry(liveLabsCache.get(slug), normalizedInput[slug], slug));
    }

    // Track already-claimed mission IDs per lab for mastery calculation
    const claimedByLab = new Map();
    for (const key of claimedMissionsSet) {
        if (typeof key !== 'string') continue;
        const sepIdx = key.indexOf(':');
        if (sepIdx <= 0) continue;
        const slug = normalizeSimLabKey(key.slice(0, sepIdx));
        const missionId = key.slice(sepIdx + 1).trim();
        if (!slug || !missionId) continue;
        if (!claimedByLab.has(slug)) claimedByLab.set(slug, new Set());
        claimedByLab.get(slug).add(missionId);
    }

    let xpAwarded = 0;
    let coinsAwarded = 0;
    const newMissions = [];
    const newMasteries = [];

    for (const [slug, data] of Object.entries(normalizedInput)) {
        const trackCategory = getSimTrackCategory(slug);
        const catalogEntry = findSimByKey(slug);
        const selfIds = normalizeIdArray(data.selfCompletedIds);

        if (!claimedByLab.has(slug)) claimedByLab.set(slug, new Set());
        const labClaimedIds = claimedByLab.get(slug);

        for (const missionId of selfIds) {
            const claimKey = `${slug}:${missionId}`;
            if (!claimedMissionsSet.has(claimKey)) {
                claimedMissionsSet.add(claimKey);
                game.state.claimedSimMissions.push(claimKey);
                labClaimedIds.add(missionId);

                game.addXP(MISSION_REWARD_XP, trackCategory, { shouldSave: false });
                safeAddCoins(game, MISSION_REWARD_COINS);
                xpAwarded += MISSION_REWARD_XP;
                coinsAwarded += MISSION_REWARD_COINS;
                newMissions.push({ labKey: slug, missionId });
            }
        }

        const payloadTotal = Number(data.totalMissions);
        const totalMissions =
            Number.isFinite(payloadTotal) && payloadTotal > 0
                ? payloadTotal
                : Number(catalogEntry?.totalMissions) || 0;

        const effectiveSelfCount = new Set([...selfIds, ...labClaimedIds]).size;

        if (totalMissions > 0 && effectiveSelfCount >= totalMissions && !claimedMasterySet.has(slug)) {
            claimedMasterySet.add(slug);
            game.state.claimedSimMastery.push(slug);

            game.addXP(MASTERY_REWARD_XP, trackCategory, { shouldSave: false });
            safeAddCoins(game, MASTERY_REWARD_COINS);
            xpAwarded += MASTERY_REWARD_XP;
            coinsAwarded += MASTERY_REWARD_COINS;
            newMasteries.push(slug);
        }
    }

    let streakUpdated = false;
    if (newMissions.length > 0 && typeof game.updateStreak === 'function') {
        game.updateStreak();
        streakUpdated = true;
    }

    let newBadges = [];
    let newAchievements = [];
    if (newMissions.length > 0 || newMasteries.length > 0) {
        if (typeof game.checkBadges === 'function') {
            newBadges = game.checkBadges(0, 0, false) || [];
        }
        if (typeof game.checkAchievements === 'function') {
            newAchievements = game.checkAchievements() || [];
        }
        if (typeof game.saveState === 'function') {
            game.saveState();
        }
        dispatchSimProgressUpdated(game);

        if (!silent) {
            if (newMissions.length === 1) {
                const labEntry = findSimByKey(newMissions[0].labKey);
                showToast(
                    'ภารกิจห้องปฏิบัติการสำเร็จ!',
                    `${labEntry?.shortTitleTh || labEntry?.titleTh || newMissions[0].labKey} (+${MISSION_REWARD_XP} XP • +${MISSION_REWARD_COINS} เหรียญ)`,
                    '🧪',
                    'success'
                );
            } else if (newMissions.length > 1) {
                showToast(
                    `ผ่านภารกิจจำลอง ${newMissions.length} ข้อ!`,
                    `รับรางวัล +${newMissions.length * MISSION_REWARD_XP} XP • +${newMissions.length * MISSION_REWARD_COINS} เหรียญ`,
                    '🧪',
                    'success'
                );
            }

            for (const slug of newMasteries) {
                const labEntry = findSimByKey(slug);
                showToast(
                    'พิชิตห้องปฏิบัติการครบทุกข้อ!',
                    `${labEntry?.titleTh || slug} (+${MASTERY_REWARD_XP} XP • +${MASTERY_REWARD_COINS} เหรียญ)`,
                    '🏆',
                    'gold'
                );
            }

            for (const badge of newBadges) {
                showToast(
                    'ปลดล็อกเหรียญตราใหม่!',
                    badge?.name || 'เหรียญตราห้องปฏิบัติการ',
                    badge?.icon || '🏅',
                    'gold'
                );
            }
        }
    }

    return {
        xpAwarded,
        coinsAwarded,
        newMissions,
        newMasteries,
        newBadges,
        newAchievements,
        streakUpdated,
    };
}

/**
 * Awards the +5 XP quiz feedback/review exploration bonus when a student interacts
 * with an embedded `?embed=1` simulation. Capped at 5 unique questions per local day.
 * Strictly returns 0 XP when `isRemedial === true`.
 */
export function claimSimExploreBonus({
    lab,
    questionId,
    isRemedial = false,
    game = null,
    silent = false,
    dateStr = null,
} = {}) {
    if (isRemedial === true) {
        return { awarded: false, reason: 'remedial', xpAwarded: 0 };
    }
    const cleanQuestionId = typeof questionId === 'string' ? questionId.trim() : '';
    if (!cleanQuestionId) {
        return { awarded: false, reason: 'missing_question_id', xpAwarded: 0 };
    }

    const resolvedGame = resolveGameInstance(game);
    if (!resolvedGame || !resolvedGame.state) {
        return { awarded: false, reason: 'no_game', xpAwarded: 0 };
    }

    ensureSimStateFields(resolvedGame.state);
    const today = dateStr || getLocalDateStr();

    if (resolvedGame.state.simExploreDaily.date !== today) {
        resolvedGame.state.simExploreDaily = { date: today, count: 0, questionIds: [] };
    }

    const daily = resolvedGame.state.simExploreDaily;
    if (daily.questionIds.includes(cleanQuestionId)) {
        return { awarded: false, reason: 'duplicate_question', xpAwarded: 0, dailyCount: daily.count };
    }
    if (Number(daily.count) >= EXPLORE_DAILY_CAP) {
        return { awarded: false, reason: 'daily_cap', xpAwarded: 0, dailyCount: daily.count };
    }

    daily.questionIds.push(cleanQuestionId);
    daily.count = Math.max(Number(daily.count) || 0, daily.questionIds.length - 1) + 1;

    resolvedGame.addXP(EXPLORE_BONUS_XP, getSimTrackCategory(lab), { shouldSave: false });
    if (typeof resolvedGame.checkAchievements === 'function') {
        resolvedGame.checkAchievements();
    }
    if (typeof resolvedGame.saveState === 'function') {
        resolvedGame.saveState();
    }

    if (!silent) {
        showToast(
            'โบนัสใฝ่รู้ห้องปฏิบัติการ',
            `+${EXPLORE_BONUS_XP} XP จากการทดลองประกอบเฉลย (${daily.count}/${EXPLORE_DAILY_CAP} วันนี้)`,
            '🧪',
            'info'
        );
    }

    return { awarded: true, xpAwarded: EXPLORE_BONUS_XP, dailyCount: daily.count };
}

/**
 * Registers an active quiz iframe window so incoming `postMessage` events can be
 * attributed to the right `questionId` and guarded by `isRemedial`.
 */
export function registerActiveSimEmbedContext(sourceWindow, context = {}) {
    if (!sourceWindow || typeof context !== 'object') return;
    activeEmbedContexts.set(sourceWindow, {
        lab: normalizeSimLabKey(context.lab) || context.lab || null,
        questionId: typeof context.questionId === 'string' ? context.questionId.trim() : '',
        isRemedial: Boolean(context.isRemedial),
    });
}

/**
 * Unregisters a quiz iframe window on collapse or teardown.
 */
export function unregisterActiveSimEmbedContext(sourceWindow) {
    if (!sourceWindow) return;
    activeEmbedContexts.delete(sourceWindow);
}

/**
 * Reads `localStorage['ggie_sim_progress_v1']` and reconciles any unclaimed rewards.
 */
export function syncFromStorage(options = {}) {
    const labsMap = readSimProgressStorage(options.storage);
    return reconcileSimProgress(labsMap, options);
}

/**
 * Processes an incoming message payload from BroadcastChannel or window postMessage.
 */
export function handleIncomingSimMessage(data, options = {}) {
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') {
        return { handled: false };
    }

    const fromWindow = Boolean(options.isWindowMessage);
    if (fromWindow && !isAllowedSimOrigin(options.origin)) {
        return { handled: false, reason: 'disallowed_origin' };
    }

    const embedCtx =
        options.activeEmbedContext !== undefined
            ? options.activeEmbedContext
            : (options.sourceWindow ? activeEmbedContexts.get(options.sourceWindow) : null);

    if (data.type === 'gg:sim:register') {
        const slug = normalizeSimLabKey(data.lab);
        if (!slug) return { handled: false, reason: 'unknown_lab' };
        const result = reconcileSimProgress(
            {
                [slug]: {
                    totalMissions: data.totalMissions,
                    selfCompletedIds: data.selfCompletedIds,
                    assistedIds: data.assistedIds,
                    timestamp: data.timestamp,
                },
            },
            options
        );
        return { handled: true, type: data.type, result };
    }

    if (data.type === 'gg:sim:progress') {
        const slug = normalizeSimLabKey(data.lab);
        if (!slug) return { handled: false, reason: 'unknown_lab' };

        const incomingSelf = normalizeIdArray(data.selfCompletedIds);
        const selfSet = new Set(incomingSelf);
        const missionId = typeof data.missionId === 'string' ? data.missionId.trim() : '';

        if (missionId && data.solvedBySelf === true) {
            selfSet.add(missionId);
        } else if (missionId && data.solvedBySelf === false && !incomingSelf.includes(missionId)) {
            selfSet.delete(missionId);
        }

        const result = reconcileSimProgress(
            {
                [slug]: {
                    totalMissions: data.totalMissions,
                    selfCompletedIds: Array.from(selfSet),
                    assistedIds: data.assistedIds,
                    timestamp: data.timestamp,
                },
            },
            options
        );

        let exploreResult = null;
        if (embedCtx && embedCtx.questionId) {
            exploreResult = claimSimExploreBonus({
                lab: slug,
                questionId: embedCtx.questionId,
                isRemedial: embedCtx.isRemedial,
                game: options.game,
                silent: options.silent,
                dateStr: options.dateStr,
            });
        }

        return { handled: true, type: data.type, result, exploreResult };
    }

    if (data.type === 'gg:sim:interact') {
        if (!embedCtx || !embedCtx.questionId) {
            return { handled: true, type: data.type, exploreResult: null };
        }
        const exploreResult = claimSimExploreBonus({
            lab: data.lab || embedCtx.lab,
            questionId: embedCtx.questionId,
            isRemedial: embedCtx.isRemedial,
            game: options.game,
            silent: options.silent,
            dateStr: options.dateStr,
        });
        return { handled: true, type: data.type, exploreResult };
    }

    return { handled: false, reason: 'unknown_type' };
}

/**
 * Initializes the 3-channel simulation gamification sync bridge (idempotent singleton).
 */
export function initSimGamificationSync(options = {}) {
    if (syncInitialized) return;
    syncInitialized = true;

    // (a) Initial sync from localStorage
    syncFromStorage({ silent: options.silent });

    if (typeof window !== 'undefined') {
        focusHandler = () => {
            syncFromStorage();
        };
        window.addEventListener('focus', focusHandler);

        pageshowHandler = (event) => {
            if (event && event.persisted) {
                syncFromStorage();
            }
        };
        window.addEventListener('pageshow', pageshowHandler);

        storageHandler = (event) => {
            if (event.key === SIM_PROGRESS_STORAGE_KEY || event.key === null) {
                syncFromStorage();
            }
        };
        window.addEventListener('storage', storageHandler);

        messageHandler = (event) => {
            if (!isAllowedSimOrigin(event.origin)) return;
            handleIncomingSimMessage(event.data, {
                origin: event.origin,
                sourceWindow: event.source,
                isWindowMessage: true,
            });
        };
        window.addEventListener('message', messageHandler);
    }

    if (typeof document !== 'undefined') {
        visibilityHandler = () => {
            if (document.visibilityState === 'visible') {
                syncFromStorage();
            }
        };
        document.addEventListener('visibilitychange', visibilityHandler);
    }

    // (b) BroadcastChannel listener
    if (typeof BroadcastChannel === 'function') {
        try {
            broadcastChannel = new BroadcastChannel(SIM_BROADCAST_CHANNEL);
            broadcastChannel.onmessage = (event) => {
                handleIncomingSimMessage(event.data, { isWindowMessage: false });
            };
        } catch {
            broadcastChannel = null;
        }
    }
}

/**
 * Cleans up all listeners, BroadcastChannel, and runtime caches (used by tests & teardown).
 */
export function destroySimGamificationSync() {
    if (typeof window !== 'undefined') {
        if (focusHandler) window.removeEventListener('focus', focusHandler);
        if (pageshowHandler) window.removeEventListener('pageshow', pageshowHandler);
        if (storageHandler) window.removeEventListener('storage', storageHandler);
        if (messageHandler) window.removeEventListener('message', messageHandler);
    }
    if (typeof document !== 'undefined' && visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
    }
    if (broadcastChannel) {
        try {
            broadcastChannel.close();
        } catch {
            // Ignore close errors in mocked environments
        }
        broadcastChannel = null;
    }
    focusHandler = null;
    pageshowHandler = null;
    visibilityHandler = null;
    storageHandler = null;
    messageHandler = null;
    liveLabsCache.clear();
    activeEmbedContexts.clear();
    syncInitialized = false;
}
