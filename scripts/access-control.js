import { db } from './firebase-config.js';
import { doc, getDoc } from 'firebase/firestore';

let cachedConfigEmailsPromise = null;
const cachedUserRoles = new Map();

/**
 * Parses a comma/newline-separated email list into a normalized lowercase Set.
 * @param {unknown} raw
 * @returns {Set<string>}
 */
export function parseEmailList(raw) {
  const result = new Set();
  if (typeof raw !== 'string') return result;
  raw
    .split(/[\n,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .forEach((e) => result.add(e));
  return result;
}

/**
 * Computes lowercase SHA-256 hex digest using Web Crypto (browser & Node 20+).
 * @param {string} text
 * @returns {Promise<string>}
 */
export async function sha256Hex(text) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto subtle API is unavailable');
  }
  const encoded = new TextEncoder().encode(String(text));
  const digest = await subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Loads optional teacher allowlist from Firestore document `config/access` (`teacherEmails: string[]`).
 * Gracefully returns an empty array if the document does not exist or rules disallow reading it.
 * @returns {Promise<string[]>}
 */
export async function loadTeacherEmailsFromFirestore() {
  if (!cachedConfigEmailsPromise) {
    cachedConfigEmailsPromise = (async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'access'));
        if (!snap.exists()) return [];
        const list = snap.data()?.teacherEmails;
        if (!Array.isArray(list)) return [];
        return list
          .map((e) => String(e ?? '').trim().toLowerCase())
          .filter(Boolean);
      } catch {
        return [];
      }
    })();
  }
  return cachedConfigEmailsPromise;
}

async function hasTeacherRoleDoc(uid) {
  if (!uid) return false;
  if (cachedUserRoles.has(uid)) return cachedUserRoles.get(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    const role = snap.exists() ? String(snap.data()?.role ?? '').trim().toLowerCase() : '';
    const allowed = role === 'teacher' || role === 'admin';
    cachedUserRoles.set(uid, allowed);
    return allowed;
  } catch {
    return false;
  }
}

/**
 * Checks whether a user has teacher/admin access using (in order):
 * 1. `VITE_TEACHER_EMAILS` env allowlist (comma/newline separated)
 * 2. Firestore `config/access.teacherEmails` (optional)
 * 3. Firestore `users/{uid}.role` === 'teacher' | 'admin' (optional)
 *
 * @param {{ uid?: string, email?: string | null } | null | undefined} user
 * @param {{ envEmailsRaw?: string, skipFirestore?: boolean }} [options]
 * @returns {Promise<boolean>}
 */
export async function isTeacherAccount(user, options = {}) {
  if (!user || typeof user.email !== 'string') return false;
  const email = user.email.trim().toLowerCase();
  if (!email) return false;

  const envRaw = options.envEmailsRaw !== undefined
    ? options.envEmailsRaw
    : (import.meta.env?.VITE_TEACHER_EMAILS || '');
  if (parseEmailList(envRaw).has(email)) return true;

  if (options.skipFirestore) return false;

  const configEmails = await loadTeacherEmailsFromFirestore();
  if (configEmails.includes(email)) return true;

  if (user.uid && (await hasTeacherRoleDoc(user.uid))) return true;
  return false;
}

/**
 * Verifies a developer password against a SHA-256 hex hash (never compares plaintext).
 * @param {string} password
 * @param {string} [expectedHash]
 * @returns {Promise<boolean>}
 */
export async function verifyDevPassword(password, expectedHash = import.meta.env?.VITE_DEV_PASSWORD_HASH || '') {
  if (typeof password !== 'string' || !password) return false;
  const target = String(expectedHash || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(target)) return false;
  try {
    const actual = await sha256Hex(password);
    return actual === target;
  } catch {
    return false;
  }
}

/**
 * Clears in-memory access-control caches (primarily for unit tests).
 */
export function clearAccessControlCache() {
  cachedConfigEmailsPromise = null;
  cachedUserRoles.clear();
}
