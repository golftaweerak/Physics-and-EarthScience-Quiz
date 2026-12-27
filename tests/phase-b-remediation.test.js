import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { renderStudentSearchResultCards } from '../scripts/student-card-renderer.js';
import { calculateOverallSummary } from '../scripts/summary-handler.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Phase B Remediation — Summary', () => {
  it('summary-loader.js gates ?dev=true behind import.meta.env.DEV and supports auth recovery', () => {
    const src = readRepoFile('scripts/summary-loader.js');
    expect(src).toContain('import.meta.env.DEV');
    expect(src).toContain('onUserChange');
    expect(src).toContain('เข้าสู่ระบบด้วยบัญชีโรงเรียน');
    expect(src).toContain("document.body.style.overflow = 'hidden'");
  });

  it('summary.html fixes light-mode badge contrast, school name contrast, and closing wrapper div', () => {
    const html = readRepoFile('summary.html');
    expect(html).toContain('bg-blue-50 dark:bg-white/5 text-blue-700');
    expect(html).toContain('aria-label="เลือกภาคเรียน"');
    const mainMatch = html.match(/<main[\s\S]*?<\/main>/i);
    expect(mainMatch).toBeTruthy();
    const openDivs = (mainMatch[0].match(/<div\b/gi) || []).length;
    const closeDivs = (mainMatch[0].match(/<\/div>/gi) || []).length;
    expect(openDivs).toBe(closeDivs);
  });

  it('summary-handler.js fixes midterm scale (out of 20), NaN safety, drill-down, grid, and stack trace leak', () => {
    const src = readRepoFile('scripts/summary-handler.js');
    expect(src).toContain('limit: 16');
    expect(src).toContain('limit: 14');
    expect(src).toContain('limit: 12');
    expect(src).toContain('limit: 10');
    expect(src).not.toContain('limit: 32');
    expect(src).not.toContain('err.stack');
    expect(src).toContain('lg:col-span-2');
    expect(src).toContain('min-w-[600px]');
    expect(src).toContain('grade-summary-cards-container');
    expect(src).toContain('escapeCsvCell');
    expect(src).toContain('formatDecimal2(summaryData.averageMidtermScore)');
    expect(src).toContain('formatDecimal2(summaryData.midtermSD)');
    expect(src).toContain('summaryData.midtermPassPercentage');

    const summary = calculateOverallSummary([
      { id: '001', name: 'A', room: '1', 'รวม [100]': NaN, 'เกรด': 'N/A', assignments: [] },
      { id: '002', name: 'B', room: '1', 'รวม [100]': 80, 'เกรด': '4', assignments: [] },
    ]);
    expect(summary.averageScore).toBe('80.00');
  });
});

describe('Phase B Remediation — Scores, Student Cards & Data Manager', () => {
  it('scores.html fixes .modal class, duplicate label, and removes dead assignment-list-modal', () => {
    const html = readRepoFile('scores.html');
    expect(html).toMatch(/id="override-code-modal"[\s\S]*?class="modal fixed inset-0/);
    expect(html).not.toContain('opacity-0 scale-95');
    expect(html).not.toContain('id="assignment-list-modal"');
    const labelMatches = html.match(/for="student-id-input"/g) || [];
    expect(labelMatches.length).toBe(1);
    expect(html).toContain('text-gray-800 dark:text-gray-200');
  });

  it('scores-handler.js hardens Peer Assist privacy, Ch. 9 dedup, auth wait, and XSS', () => {
    const src = readRepoFile('scripts/scores-handler.js');
    expect(src).toContain('waitForAuthReady');
    expect(src).toContain("key === 'ก่อนปลายภาค [70]'");
    expect(src).toContain("const ch9Key = Object.hasOwn(student, 'บทที่ 9 [5]') ? 'บทที่ 9 [5]' : 'บท 9 [5]';");
    expect(src).toContain('encodeBase64Utf8');
    expect(src).toContain('escapeCsvCell');
    expect(src).toContain('escapeHtml');
    // Term 2 midterm breakdown keys present and strictly hidden in Peer Assist view
    expect(src).toContain("key: 'mid [20]'");
    expect(src).toContain("key: 'mid [10]'");
    expect(src).toContain("if (isOwnerOrTeacher || key === 'ก่อนกลางภาค [25]' || key === 'หลังกลางภาค [25]')");
    expect(src).not.toContain("if (isOwnerOrTeacher || key.includes('กลางภาค') || key === 'รวม [100]')");
    const peerPillBlock = src.split('const quickSummaryPills = isOwnerOrTeacher ?')[1].split('`;\r\n\r\n')[0].split(' : `')[1];
    expect(peerPillBlock).not.toContain('รวม: ${totalScoreVal}');
    expect(peerPillBlock).toContain('เพื่อนดู');
  });

  it('student-card-renderer escapes XSS, avoids NaN totalScore, and does not style empty grade as red 0', () => {
    const container = document.createElement('div');
    renderStudentSearchResultCards([
      {
        id: '12345',
        name: '<img src=x onerror="alert(1)">',
        room: '1',
        ordinal: 1,
        'รวม [100]': 'ขาดสอบ',
        'เกรด': '',
        assignments: [],
      },
    ], container, { cardType: 'button' });

    const html = container.innerHTML;
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x');
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300"></p>');
  });

  it('data-manager.js guards dynamic assignment keys against prototype pollution', () => {
    const src = readRepoFile('scripts/data-manager.js');
    const guards = src.match(/a\.name === '__proto__'/g) || [];
    expect(guards.length).toBeGreaterThanOrEqual(3);
  });

  it('gamification-controller.js escapes badge text and hides quest container when empty', () => {
    const src = readRepoFile('scripts/gamification-controller.js');
    expect(src).toContain('escapeHtml(b.name)');
    expect(src).toContain('escapeHtml(b.desc)');
    expect(src).toContain("questContainer.classList.add('hidden')");
  });
});
