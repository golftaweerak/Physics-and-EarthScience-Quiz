import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { escapeHtml } from '../scripts/utils.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

const VITE_ENTRY_HTML_FILES = [
  'index.html',
  'quiz/index.html',
  'about.html',
  'leaderboard.html',
  'preview-data.html',
  'preview.html',
  'profile.html',
  'scores.html',
  'simulations.html',
  'summary.html',
];

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Sitewide Quick Sweep Regression Checks', () => {
  it('escapeHtml safely escapes HTML characters and preserves numeric 0', () => {
    expect(escapeHtml(`<img src=x onerror="alert('xss')"> & "test"`)).toBe(
      '&lt;img src=x onerror=&quot;alert(&#039;xss&#039;)&quot;&gt; &amp; &quot;test&quot;'
    );
    expect(escapeHtml(0)).toBe('0');
    expect(escapeHtml(42)).toBe('42');
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
    expect(escapeHtml('')).toBe('');
  });

  it('escaped JSON attribute round-trips cleanly through DOM dataset', () => {
    const payload = {
      id: 'u1',
      displayName: `Alice "O'Connor" <script>alert(1)</script> & Bob`,
      xp: 0,
    };
    const holder = document.createElement('div');
    holder.innerHTML = `<button data-user="${escapeHtml(JSON.stringify(payload))}"></button>`;
    const parsed = JSON.parse(holder.querySelector('button').dataset.user);
    expect(parsed).toEqual(payload);
  });

  it('all 9 Vite entry HTML pages include anti-FOUC dark-mode script and canonical Google Fonts', () => {
    for (const relPath of VITE_ENTRY_HTML_FILES) {
      const html = readRepoFile(relPath);
      const headMatch = html.match(/<head>([\s\S]*?)<\/head>/i);
      expect(headMatch, `${relPath} should have <head>`).toBeTruthy();
      const head = headMatch[1];

      expect(head, `${relPath} missing anti-FOUC theme check`).toContain("localStorage.getItem('theme')");
      expect(head, `${relPath} missing dark classList add`).toContain("document.documentElement.classList.add('dark')");
      expect(head, `${relPath} missing canonical Kanit weights`).toContain('Kanit:wght@400;500;600;700;800');
      expect(head, `${relPath} missing canonical Sarabun weights`).toContain('Sarabun:wght@400;500;600;700');
    }
  });

  it('places #footer-placeholder outside max-w-* wrapper in about.html, preview.html, and preview-data.html', () => {
    for (const relPath of ['about.html', 'preview.html', 'preview-data.html']) {
      const html = readRepoFile(relPath);
      const modalsIndex = html.indexOf('id="modals-placeholder"');
      const footerIndex = html.indexOf('<div id="footer-placeholder"');
      expect(footerIndex, `${relPath} missing #footer-placeholder`).toBeGreaterThan(-1);
      expect(modalsIndex, `${relPath} missing #modals-placeholder`).toBeGreaterThan(-1);
      expect(footerIndex).toBeLessThan(modalsIndex);

      const beforeFooter = html.slice(0, footerIndex);
      const lastClosingDiv = beforeFooter.lastIndexOf('</div>');
      expect(lastClosingDiv).toBeGreaterThan(-1);
      // Verify #footer-placeholder sits immediately outside the page container rather than inside it
      const tailBeforeFooter = beforeFooter.slice(lastClosingDiv + 6).trim();
      expect(tailBeforeFooter === '' || tailBeforeFooter === '<!-- Load shared footer -->').toBe(true);
    }
  });

  it('hardens XSS vectors and localStorage JSON.parse in leaderboard.js, profile-modal.js, and preview.js', () => {
    const leaderboardSrc = readRepoFile('scripts/leaderboard.js');
    expect(leaderboardSrc).toMatch(/import \{[^}]*escapeHtml[^}]*\} from '\.\/utils\.js'/);
    expect(leaderboardSrc).toContain('isSafeAvatarUrl');
    expect(leaderboardSrc).toContain('data-user-key="${escapeHtml(userKey)}"');
    expect(leaderboardSrc).toContain('escapeHtml(formatLeaderboardDisplayName(');
    expect(leaderboardSrc).toContain('getDailyRankDelta');
    const leaderboardUtilsSrc = readRepoFile('scripts/leaderboard-utils.js');
    expect(leaderboardUtilsSrc).toMatch(/try\s*\{[\s\S]*?JSON\.parse\([\s\S]*?\}\s*catch/);

    const profileModalSrc = readRepoFile('scripts/profile-modal.js');
    expect(profileModalSrc).toMatch(/import \{[^}]*escapeHtml[^}]*\} from '\.\/utils\.js'/);
    expect(profileModalSrc).toContain('isSafeAvatarUrl');
    expect(profileModalSrc).toContain('escapeHtml(formatLeaderboardDisplayName(safeUser.displayName))');

    const previewSrc = readRepoFile('scripts/preview.js');
    expect(previewSrc).toContain("import { escapeHtml } from './utils.js'");
    expect(previewSrc).toContain('escapeHtml(searchInput.value)');
    expect(previewSrc).toContain('escapeHtml(selectedQuizTitle)');
    expect(previewSrc).toContain('escapeHtml(scriptName)');
    expect(previewSrc).toContain('escapeHtml(error.message)');
  });

  it('protects Chart.js instances from reuse and keeps dark/light themes synced', () => {
    const statsSrc = readRepoFile('scripts/stats.js');
    const newChartMatches = [...statsSrc.matchAll(/new Chart\(ctx,/g)];
    expect(newChartMatches.length).toBe(4);
    expect(statsSrc).toContain('ensureStatsChartsThemeObserver');
    expect(statsSrc.indexOf("typeof Chart === 'undefined'")).toBeLessThan(statsSrc.indexOf('Chart.getChart(ctx)'));

    const summarySrc = readRepoFile('scripts/summary-handler.js');
    expect(summarySrc).toContain('summaryGradeChartInstance');
    expect(summarySrc).toContain('ensureSummaryChartThemeObserver');

    const profileSrc = readRepoFile('scripts/profile.js');
    expect(profileSrc).toContain('ensureProfileChartsThemeObserver');
  });

  it('keeps vite.config.js inputs synced, deletes legacy files, and preserves valid archived lab paths', () => {
    const viteConfigSrc = readRepoFile('vite.config.js');
    const configuredHtmlFiles = [...viteConfigSrc.matchAll(/resolve\(__dirname,\s*'([^']+\.html)'\)/g)]
      .map((match) => match[1])
      .sort();
    expect(configuredHtmlFiles).toEqual([...VITE_ENTRY_HTML_FILES].sort());

    const deletedLegacyFiles = [
      'profile.backup.html',
      'scripts/quiz-ui-renderer.js',
      'scripts/quiz-session-manager.js',
      'scripts/header-loader.js',
      'scripts/inject-header.js',
      'scripts/tailwind-setup.js',
      'scripts/constants.js',
      'read-headers-temp.js',
    ];
    for (const relPath of deletedLegacyFiles) {
      expect(fs.existsSync(path.join(ROOT_DIR, relPath)), `${relPath} should be deleted`).toBe(false);
    }

    expect(fs.existsSync(path.join(ROOT_DIR, 'tools/check_options.cjs'))).toBe(true);
  });
});
