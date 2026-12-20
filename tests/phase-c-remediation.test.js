import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportQuizToTxt } from '../scripts/txt-exporter.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Phase C Remediation — Preview, Preview-Data, TXT Exporter & About', () => {
  describe('scripts/preview.js', () => {
    const src = readRepoFile('scripts/preview.js');

    it('fixes exportDocxBtn crash, SVG xmlns newlines, loadingModal TXT lock, and duplicate listeners', () => {
      expect(src).not.toContain('exportDocxBtn');
      expect(src).not.toContain('http://www.w3.org/2000/\nsvg');
      expect(src).not.toContain('http://www.w3.org/2000/\r\nsvg');
      expect(src).not.toContain('loadingModal');
      expect(src).not.toContain('await initializeMenu()');
      expect(src).not.toContain('scrollToTopBtn.addEventListener');
    });

    it('protects highlightText from corrupting HTML tags, guards race conditions, and handles POSN & arrays', () => {
      expect(src).toContain('.split(/(<[^>]+>)/g)');
      expect(src).toContain('activePreviewRequestId');
      expect(src).toContain('subCategoryData.EarthAndSpace');
      expect(src).toContain('subCategoryData.ASTRONOMY_POSN');
      expect(src).toContain('Array.isArray(specific)');
      expect(src).toContain("window.location.pathname.includes('preview-data')");
      expect(src).not.toContain("window.location.pathname.endsWith('/preview-data.html')");
      expect(src).toContain('buildSearchableText(newQuestionData)');
      expect(src).toContain("targetElement.closest('.grid-rows-\\\\[0fr\\\\]')");
      expect(src).toContain('renderMathInElement(modalDescription');
    });
  });

  describe('preview-data.html & scripts/generator.js', () => {
    const html = readRepoFile('preview-data.html');
    const js = readRepoFile('scripts/generator.js');

    it('defines .gen-* styles, role="tablist", aligned categories, aria-labels, and closes outer div wrappers', () => {
      expect(html).toContain('.gen-label');
      expect(html).toContain('.gen-input');
      expect(html).toContain('.gen-output');
      expect(html).toContain('.gen-copy-btn');
      expect(html).toContain('.gen-radio');
      expect(html).toContain('role="tablist"');
      expect(html).not.toContain('dark:text-blue-400 dark:text-blue-400');
      expect(html).toContain('id="quiz-selector" aria-label=');
      expect(html).toContain('id="search-input" aria-label=');
      expect(html).toContain('<option value="PhysicsM4">');
      expect(html).toContain('<option value="EarthSpaceScienceBasic">');
      expect(html).toContain('<option value="PosnEarthScience">');
      expect(html).toContain('<option value="PosnAstroJunior">');

      const footerIdx = html.indexOf('<div id="footer-placeholder"');
      const beforeFooter = html.slice(0, footerIdx);
      const openDivs = (beforeFooter.match(/<div\b/g) || []).length;
      const closeDivs = (beforeFooter.match(/<\/div>/g) || []).length;
      expect(closeDivs).toBe(openDivs);
    });

    it('exports quizItems, supports Basic Earth & POSN categories, and uses closest() for click delegation', () => {
      expect(js).toContain('export const quizItems =');
      expect(js).toContain('function getChaptersForCategory');
      expect(js).toContain('units.flatMap(u => u.chapters || [])');
      expect(js).toContain('subCategoryData.EarthAndSpace');
      expect(js).toContain('subCategoryData.ASTRONOMY_POSN');
      expect(js).toContain("target.closest('.gen-add-sub-question-btn')");
      expect(js).toContain("target.closest('.gen-remove-question-btn')");
    });
  });

  describe('scripts/txt-exporter.js', () => {
    let capturedText = '';
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const OriginalBlob = globalThis.Blob;

    beforeEach(() => {
      capturedText = '';
      globalThis.Blob = class MockBlob {
        constructor(parts, opts) {
          capturedText = parts.join('');
          this.type = opts?.type;
        }
      };
      URL.createObjectURL = vi.fn(() => 'blob:mock-url');
      URL.revokeObjectURL = vi.fn();
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    });

    afterEach(() => {
      globalThis.Blob = OriginalBlob;
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
      vi.restoreAllMocks();
    });

    it('preserves numeric 0 answers, formats array answers, and supports up to 8 Thai choice labels', () => {
      exportQuizToTxt(
        {
          id: 'test-quiz',
          title: 'ชุดทดสอบส่งออก',
          category: 'PhysicsM4',
          questions: [
            {
              question: 'ค่าความเร่งเท่ากับเท่าใด?',
              options: [0, 1, 2, 3, 4, 5, 6, 7],
              answer: 0,
              explanation: 'วัตถุอยู่นิ่ง',
            },
            {
              question: 'เลือกคำตอบที่ถูกทั้งหมด',
              options: ['A', 'B', 'C'],
              answer: ['A', 'C'],
            },
          ],
        },
        true
      );

      expect(capturedText).toContain('เฉลย: 0');
      expect(capturedText).toContain('เฉลย: A / C');
      expect(capturedText).toContain('ฉ. 5');
      expect(capturedText).toContain('ช. 6');
      expect(capturedText).toContain('ซ. 7');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });

    it('matches EarthSpaceScienceBasic learningOutcomes directly in indicator lookup', () => {
      const src = readRepoFile('scripts/txt-exporter.js');
      expect(src).toContain('(chapter.learningOutcomes || []).includes(specificCat)');
      expect(src).toContain('learningOutcome = specificCat;');
    });
  });

  describe('scripts/dev-tools-handler.js, scripts/app-loader.js & about.html', () => {
    it('shakes .modal-container instead of non-existent .modal-content in dev-tools-handler.js', () => {
      const src = readRepoFile('scripts/dev-tools-handler.js');
      expect(src).toContain("querySelector('.modal-container')");
      expect(src).not.toContain("querySelector('.modal-content')");
    });

    it('preserves page-specific non-empty document.title in app-loader.js', () => {
      const src = readRepoFile('scripts/app-loader.js');
      expect(src).toContain('isHomePage');
      expect(src).toContain('if (!document.title || !document.title.trim() || isHomePage)');
    });

    it('cleans invalid CSS tokens and uses semantic button for #dev-tools-link in about.html', () => {
      const html = readRepoFile('about.html');
      expect(html).not.toContain('text-justify: inter-word');
      expect(html).not.toContain('word-break: thai');
      expect(html).toContain('<button type="button" id="dev-tools-link"');
    });
  });
});
