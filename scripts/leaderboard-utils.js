import { SiteConfig } from './site-config.js';
import { toSafeInt, getLocalDateStr } from './utils.js';

const TRACK_MAP = {
    physicsTrackXP: 'physics',
    earthTrackXP: 'earth',
    posnEarthTrackXP: 'posn_earth',
    posnAstroTrackXP: 'posn_astro',
};

/**
 * Computes the sanitized leaderboard score for a user in a given category.
 * For main track XP fields, falls back to summing matching proficiency group fields.
 * @param {object | null | undefined} user
 * @param {string} type
 * @returns {number}
 */
export function computeLeaderboardScore(user, type) {
    let score = toSafeInt(user?.[type], 0);
    const track = TRACK_MAP[type];
    if (track) {
        let calculatedTrackXP = 0;
        const groups = SiteConfig?.proficiencyGroups || {};
        for (const group of Object.values(groups)) {
            if (group.track === track) {
                calculatedTrackXP += toSafeInt(user?.[group.field], 0);
            }
        }
        score = Math.max(score, calculatedTrackXP);
    }
    return score;
}

/**
 * Deterministically sorts users and assigns Standard Competition Ranks (1, 1, 3, ...).
 * @param {Array<object>} rawUsers
 * @param {string} type
 * @returns {Array<{ user: object, rank: number }>}
 */
export function rankLeaderboardEntries(rawUsers, type) {
    if (!Array.isArray(rawUsers)) return [];
    const enriched = rawUsers.map((raw) => ({
        ...raw,
        _computedScore: computeLeaderboardScore(raw, type),
        _safeLevel: Math.max(1, toSafeInt(raw?.level, 1)),
    }));

    enriched.sort((a, b) => {
        if (b._computedScore !== a._computedScore) return b._computedScore - a._computedScore;
        if (b._safeLevel !== a._safeLevel) return b._safeLevel - a._safeLevel;
        return String(a.displayName || '').localeCompare(String(b.displayName || ''), 'th');
    });

    let prevScore = null;
    let prevRank = 0;
    return enriched.map((user, index) => {
        const rank = user._computedScore === prevScore ? prevRank : index + 1;
        prevScore = user._computedScore;
        prevRank = rank;
        return { user, rank };
    });
}

/**
 * Tracks and returns a user's daily rank change (positive = moved up, negative = moved down, 0 = unchanged).
 * Uses a single localStorage key shared between leaderboard.html and profile.html.
 * @param {string} type
 * @param {string | null | undefined} userId
 * @param {number | string | null | undefined} currentRank
 * @param {Storage | null | undefined} [storage=globalThis.localStorage]
 * @param {string} [today=getLocalDateStr()]
 * @returns {number | null}
 */
export function getDailyRankDelta(
    type,
    userId,
    currentRank,
    storage = globalThis.localStorage,
    today = getLocalDateStr()
) {
    if (!userId || typeof currentRank !== 'number' || !Number.isFinite(currentRank) || currentRank < 1) {
        return null;
    }

    const storageKey = `lb_daily_rank_${type}_${userId}`;
    try {
        const storedRaw = storage?.getItem(storageKey);
        if (storedRaw) {
            const parsed = JSON.parse(storedRaw);
            if (parsed && parsed.date === today && typeof parsed.rank === 'number' && Number.isFinite(parsed.rank)) {
                return parsed.rank - currentRank;
            }
        }
        storage?.setItem(storageKey, JSON.stringify({ date: today, rank: currentRank }));
        return 0;
    } catch {
        return 0;
    }
}
