import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rules = fs.readFileSync(rulesPath, 'utf8');

describe('firestore.rules security contracts', () => {
  it('enforces email_verified == true for verified school accounts on student_scores and scores_summaries', () => {
    expect(rules).toContain('function isVerifiedSchoolUser()');
    expect(rules).toContain('request.auth.token.email_verified == true');
    expect(rules).toContain("request.auth.token.email.matches('.*@promma\\\\.ac\\\\.th$')");
    expect(rules).toMatch(/match \/student_scores\/\{studentId\}[\s\S]*?allow read: if isVerifiedSchoolUser\(\);[\s\S]*?allow write: if false;/);
    expect(rules).toMatch(/match \/scores_summaries\/\{semesterId\}[\s\S]*?allow read: if isVerifiedSchoolUser\(\);[\s\S]*?allow write: if false;/);
  });

  it('blocks role, isAdmin, and email writes on users/{userId} and replaces wildcard subcollection rule', () => {
    expect(rules).toContain("hasAny(['role', 'isAdmin', 'email'])");
    expect(rules).toContain("diff(resource.data).affectedKeys().hasAny(['role', 'isAdmin', 'email'])");
    expect(rules).toContain('isValidUserData(request.resource.data)');
    expect(rules).toContain('match /quiz_history/{quizKey}');
    expect(rules).toContain('match /custom_quizzes/{customId}');

    const usersSection = rules.split('match /users/{userId}')[1].split('match /leaderboard/{userId}')[0];
    expect(usersSection).not.toContain('match /{document=**}');
  });

  it('locks down leaderboard schema and numeric bounds', () => {
    expect(rules).toContain('isValidLeaderboardData(request.resource.data)');
    expect(rules).toContain("hasOnly(['displayName', 'photoURL', 'xp', 'totalXP', 'level', 'lastUpdated'])");
    expect(rules).toContain('validNonNegNumber(data.xp, 10000000)');
    expect(rules).toContain('validNonNegNumber(data.totalXP, 10000000)');
  });

  it('hardens lobbies create/update/delete, supports started status, and locks chat messages', () => {
    expect(rules).toContain("lobbyId.matches('^[0-9]{6}$')");
    expect(rules).toContain('request.resource.data.hostId == request.auth.uid');
    expect(rules).toContain('request.resource.data.hostId == resource.data.hostId');
    expect(rules).toContain('request.resource.data.createdAt == resource.data.createdAt');
    expect(rules).toContain("request.resource.data.status in ['waiting', 'started', 'playing', 'finished']");
    expect(rules).toContain("resource.data.status in ['started', 'playing']");
    expect(rules).not.toContain('resource.data.hostId == null');

    // Chat messages: sender uid check, size limit, immutable
    expect(rules).toContain("hasOnly(['uid', 'name', 'avatar', 'text', 'timestamp'])");
    expect(rules).toContain('request.resource.data.uid == request.auth.uid');
    expect(rules).toContain('request.resource.data.text.size() <= 500');
    expect(rules).toMatch(/match \/messages\/\{messageId\}[\s\S]*?allow update, delete: if false;/);
  });

  it('includes explicit root default-deny rule', () => {
    expect(rules).toMatch(/match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  });
});
