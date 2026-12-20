import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  parseEmailList,
  sha256Hex,
  isTeacherAccount,
  verifyDevPassword,
  clearAccessControlCache,
} from '../scripts/access-control.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Access Control & Privacy Hardening', () => {
  beforeEach(() => {
    clearAccessControlCache();
  });

  it('parseEmailList trims, lowercases, and splits comma/semicolon/newline lists', () => {
    const parsed = parseEmailList('  Teacher1@School.ac.th, teacher2@school.ac.th;\nteacher3@school.ac.th  ');
    expect(parsed.has('teacher1@school.ac.th')).toBe(true);
    expect(parsed.has('teacher2@school.ac.th')).toBe(true);
    expect(parsed.has('teacher3@school.ac.th')).toBe(true);
    expect(parsed.size).toBe(3);
  });

  it('verifyDevPassword validates strictly against lowercase SHA-256 hex digest', async () => {
    const hash = await sha256Hex('unit-test-secret');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(await verifyDevPassword('unit-test-secret', hash)).toBe(true);
    expect(await verifyDevPassword('unit-test-secret', hash.toUpperCase())).toBe(true);
    expect(await verifyDevPassword('wrong-password', hash)).toBe(false);
    expect(await verifyDevPassword('', hash)).toBe(false);
    expect(await verifyDevPassword('unit-test-secret', '')).toBe(false);
    expect(await verifyDevPassword('unit-test-secret', 'not-a-hash')).toBe(false);
  });

  it('isTeacherAccount matches configured env emails and rejects non-teachers/null', async () => {
    const envEmailsRaw = 'alpha@example.ac.th, beta@example.ac.th';
    expect(await isTeacherAccount({ email: '  ALPHA@EXAMPLE.AC.TH ' }, { envEmailsRaw, skipFirestore: true })).toBe(true);
    expect(await isTeacherAccount({ email: 'student@example.ac.th' }, { envEmailsRaw, skipFirestore: true })).toBe(false);
    expect(await isTeacherAccount(null, { envEmailsRaw, skipFirestore: true })).toBe(false);
    expect(await isTeacherAccount({}, { envEmailsRaw, skipFirestore: true })).toBe(false);
  });

  it('removes hardcoded teacher emails and plaintext dev password from source files', () => {
    const scoresSrc = readRepoFile('scripts/scores-handler.js');
    const devToolsSrc = readRepoFile('scripts/dev-tools-handler.js');
    const legacyPwd = ['promma', 'dev'].join('_');
    expect(scoresSrc).not.toContain('TEACHER_EMAILS');
    expect(scoresSrc).not.toMatch(/['"][a-z0-9._-]+@promma\.ac\.th['"]/i);
    expect(scoresSrc).not.toContain(legacyPwd);
    expect(devToolsSrc).not.toContain(legacyPwd);
    expect(devToolsSrc).toContain('verifyDevPassword');
    expect(devToolsSrc).toContain('isTeacherAccount');
  });
});
