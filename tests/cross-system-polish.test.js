import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

vi.mock('../scripts/quiz-logic.js', () => ({ init: vi.fn() }));
vi.mock('../scripts/custom-quiz-handler.js', () => ({ getSavedCustomQuizzes: vi.fn(async () => []) }));
vi.mock('../scripts/firebase-config.js', () => ({ db: {}, auth: {} }));
vi.mock('firebase/firestore', () => ({ doc: vi.fn(), getDoc: vi.fn() }));
vi.mock('../scripts/quiz-data-loader.js', () => ({ getDataModules: vi.fn(() => ({})) }));
vi.mock('../scripts/data-manager.js', () => ({ fetchAllQuizData: vi.fn() }));

import { matchesBossCategory } from '../scripts/quiz-loader.js';

const repoRoot = path.resolve(process.cwd());

describe('Cross-system polish fixes', () => {
  it('excludes custom remedial quizzes from multiplayer challenge selector', () => {
    const cm = fs.readFileSync(path.join(repoRoot, 'scripts/challenge-manager.js'), 'utf8');
    expect(cm).toContain("!q.isRemedial && !String(q.customId || '').startsWith('remedial_')");
    expect(cm).toContain('quizList.filter(q => !q.isRemedialOnly), ...nonRemedialCustomQuizzes');
  });

  it('reads ?room= URL parameter in scores-handler.js without being overwritten by own-score auto-load', () => {
    const sc = fs.readFileSync(path.join(repoRoot, 'scripts/scores-handler.js'), 'utf8');
    expect(sc).toContain("const urlRoom = urlParamsForQuick.get('room');");
    expect(sc).toContain('!autoLoadedOwnScore && !urlId && !urlRoom && !studentIdInput.value.trim()');
    expect(sc).toContain("const roomFromUrl = urlParams.get('room');");
    expect(sc).toContain('const normalizedRoom = parseRoomQuery(roomFromUrl);');
  });

  it('appends &mode=boss to header Boss Raid link matching profile page', () => {
    const gam = fs.readFileSync(path.join(repoRoot, 'scripts/gamification.js'), 'utf8');
    expect(gam).toContain('quiz/index.html?id=random&category=${boss.category || \'all\'}&mode=boss');
  });

  it('filters Boss Raid quizzes cleanly by physics, earth, astronomy and always excludes isRemedialOnly', () => {
    const phyQuiz = { id: 'phy_m4/phy_m4_ch2-1', category: 'PhysicsM4', title: 'บทที่ 2 การเคลื่อนที่' };
    const phyRem = { id: 'phy_m4/phy_m4_ch4-re1', category: 'PhysicsM4', isRemedialOnly: true, title: 'ซ่อมบทที่ 4' };
    const earthGeo = { id: 'ess_basic/ess_basic_m6_ch6-1', category: 'EarthSpaceScienceBasic', subCategory: 'ธรณีวิทยา', title: 'การแปรสัณฐานแผ่นธรณี' };
    const earthAstro = { id: 'ess_adv/ess_adv_m6_ch14-5', category: 'EarthSpaceScienceAdvance', subCategory: 'ดาราศาสตร์', title: 'ดาวฤกษ์และแผนภาพ H-R' };
    const posnAstro = { id: 'posn_astro/Astro1', category: 'AstronomyPOSN', title: 'ดาราศาสตร์โอลิมปิก' };
    const posnEarth = { id: 'posn_earth/ES1', category: 'EarthSciencePOSN', title: 'ธรณีวิทยา' };

    expect(matchesBossCategory(phyRem, 'all')).toBe(false);
    expect(matchesBossCategory(phyRem, 'physics')).toBe(false);

    expect(matchesBossCategory(phyQuiz, 'physics')).toBe(true);
    expect(matchesBossCategory(earthGeo, 'physics')).toBe(false);

    expect(matchesBossCategory(earthGeo, 'earth')).toBe(true);
    expect(matchesBossCategory(posnEarth, 'earth')).toBe(true);
    expect(matchesBossCategory(earthAstro, 'earth')).toBe(false);
    expect(matchesBossCategory(posnAstro, 'earth')).toBe(false);

    expect(matchesBossCategory(earthAstro, 'astronomy')).toBe(true);
    expect(matchesBossCategory(posnAstro, 'astronomy')).toBe(true);
    expect(matchesBossCategory(earthGeo, 'astronomy')).toBe(false);
  });
});
