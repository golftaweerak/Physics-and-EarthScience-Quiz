/**
 * A collection of shared utility functions for the Quiz App.
 */

/**
 * Shuffles an array in place using the Fisher-Yates (aka Knuth) algorithm.
 * @param {Array} array The array to shuffle.
 * @returns {Array} The shuffled array.
 */
export function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}


/**
 * Escapes HTML characters in a string to prevent XSS.
 * @param {string} str The string to escape.
 * @returns {string} The escaped string.
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const SAFE_AVATAR_URL_RE = /^(?:\.\/|\/|assets\/|https:\/\/)[^"'<>`\s]+$/i;

/**
 * Validates that an avatar URL uses a safe relative or HTTPS origin.
 * @param {unknown} val
 * @returns {boolean}
 */
export function isSafeAvatarUrl(val) {
  return typeof val === 'string' && SAFE_AVATAR_URL_RE.test(val.trim());
}

/**
 * Coerces a value to a non-negative integer, returning fallback if invalid.
 * @param {unknown} val
 * @param {number} [fallback=0]
 * @returns {number}
 */
export function toSafeInt(val, fallback = 0) {
  if (val === null || val === undefined) return fallback;
  const trimmed = String(val).trim();
  if (trimmed === '') return fallback;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.floor(num));
}

/**
 * Rejects dangerous URI schemes (javascript:, data:, vbscript:) while allowing
 * relative paths and http(s) URLs.
 * @param {unknown} url
 * @returns {boolean}
 */
export function isSafeNavigationUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^(?:javascript|data|vbscript):/i.test(trimmed)) return false;
  if (/^(?:https?:\/\/|\.\.?\/|\/)/i.test(trimmed)) return true;
  // Allow plain relative filenames (no scheme colon before first slash/query/hash)
  const firstSlashOrDelim = trimmed.search(/[/?#]/);
  const prefix = firstSlashOrDelim === -1 ? trimmed : trimmed.slice(0, firstSlashOrDelim);
  return !prefix.includes(':');
}

/**
 * Safely serializes a CSV cell, neutralizing spreadsheet formula injection.
 * @param {unknown} cell
 * @returns {string}
 */
export function escapeCsvCell(cell) {
  let str = String(cell ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether a Firebase user object belongs to the school domain (@promma.ac.th).
 * @param {{ email?: string | null } | null | undefined} user
 * @returns {boolean}
 */
export function isSchoolEmail(user) {
  return Boolean(
    user &&
    typeof user.email === 'string' &&
    user.email.trim().toLowerCase().endsWith('@promma.ac.th')
  );
}

const THAI_TITLE_RE = /^(?:นางสาว|เด็กชาย|เด็กหญิง|นาย|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.)\s*/;

/**
 * Formats a raw display name for public leaderboards (Option 1):
 * e.g. "408-23 นางสาวปวริศา สีสว่าง" -> "ปวริศา ส. (ม.4/8)"
 * Keeps nicknames, single-word names, and English names intact.
 * @param {unknown} rawName
 * @returns {string}
 */
export function formatLeaderboardDisplayName(rawName) {
  const cleaned = String(rawName ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'ผู้เรียน';

  let roomLabel = '';
  let rest = cleaned;

  const roomMatch = rest.match(/^(\d)(\d{2})(?:-\d+)?\s+(.+)$/);
  if (roomMatch) {
    const grade = roomMatch[1];
    const roomNum = parseInt(roomMatch[2], 10);
    roomLabel = `ม.${grade}/${roomNum}`;
    rest = roomMatch[3].trim();
  }

  rest = rest.replace(THAI_TITLE_RE, '').trim();
  if (!rest) return roomLabel ? `ผู้เรียน (${roomLabel})` : 'ผู้เรียน';

  const parts = rest.split(/\s+/).filter(Boolean);
  let shortName = rest;
  if (parts.length >= 2) {
    const firstName = parts[0];
    const lastName = parts[1];
    const thaiLeadingMatch = lastName.match(/^([เแโใไ]?[ก-ฮ])/);
    const initial = thaiLeadingMatch ? thaiLeadingMatch[1] : Array.from(lastName)[0] || '';
    shortName = initial ? `${firstName} ${initial}.` : firstName;
  }

  return roomLabel ? `${shortName} (${roomLabel})` : shortName;
}