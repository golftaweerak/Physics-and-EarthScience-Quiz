import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it, expect, beforeEach } from 'vitest';
import { generateLatexDocument } from '../scripts/tex-exporter.js';
import {
  SIM_CATEGORIES,
  SIM_CATALOG,
  findSimByKey,
  filterSimCatalog,
  resolveSimAsset,
} from '../scripts/sims-catalog.js';
import {
  isValidSimConfig,
  buildSimUrls,
  createSimEmbedCard,
  teardownSimEmbeds,
} from '../scripts/sim-embed.js';
import { initializeSimulationsPage } from '../scripts/simulations-page.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function collectDataFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      collectDataFiles(full, out);
    } else if (
      entry.endsWith('-data.js') &&
      !entry.startsWith('template-') &&
      !entry.startsWith('sub-category-') &&
      !entry.startsWith('scores-data')
    ) {
      out.push(full);
    }
  }
  return out;
}

function flattenItems(items) {
  const out = [];
  for (const it of items || []) {
    if (!it) continue;
    if (it.type === 'scenario' && Array.isArray(it.questions)) {
      out.push(...flattenItems(it.questions));
    } else if (it.question) {
      out.push(it);
    }
  }
  return out;
}

describe('Simulations catalog & asset discipline', () => {
  it('defines 4 categories (4 physics, 8 astronomy, 5 geology, 4 meteorology) totaling 21 live labs with clean titles (no 3 มิติ / 3D)', () => {
    expect(SIM_CATEGORIES.map((c) => c.id)).toEqual(['physics', 'astronomy', 'geology', 'meteorology']);
    expect(SIM_CATALOG).toHaveLength(21);
    expect(SIM_CATALOG.filter((s) => s.category === 'physics')).toHaveLength(4);
    expect(SIM_CATALOG.filter((s) => s.category === 'astronomy')).toHaveLength(8);
    expect(SIM_CATALOG.filter((s) => s.category === 'geology')).toHaveLength(5);
    expect(SIM_CATALOG.filter((s) => s.category === 'meteorology')).toHaveLength(4);
    for (const sim of SIM_CATALOG) {
      expect(sim.titleTh).not.toContain('3 มิติ');
      expect(sim.shortTitleTh).not.toContain('3 มิติ');
      expect(sim.titleEn).not.toMatch(/\b3D\b/);
    }
  });

  it('maps every category and lab icon to an existing PNG under public/assets/icons/', () => {
    for (const cat of SIM_CATEGORIES) {
      const iconPath = path.join(ROOT_DIR, 'public', cat.icon.replace(/^\.\//, ''));
      expect(fs.existsSync(iconPath), `Missing category icon: ${cat.icon}`).toBe(true);
    }
    for (const sim of SIM_CATALOG) {
      const iconPath = path.join(ROOT_DIR, 'public', sim.icon.replace(/^\.\//, ''));
      expect(fs.existsSync(iconPath), `Missing sim icon: ${sim.icon}`).toBe(true);
    }
  });

  it('preserves exact CamelCase URL for SphericalAstronomy across aliases', () => {
    const expected = 'https://golftaweerak.github.io/SphericalAstronomy/';
    expect(findSimByKey('SphericalAstronomy')?.standaloneUrl).toBe(expected);
    expect(findSimByKey('spherical-astronomy')?.standaloneUrl).toBe(expected);
    expect(findSimByKey('spherical')?.standaloneUrl).toBe(expected);
  });

  it('filters catalog accurately by Thai/English keywords and category', () => {
    expect(filterSimCatalog('คาน', 'all').map((s) => s.labKey)).toContain('simple-machines');
    expect(filterSimCatalog('Polaris', 'astronomy')).toHaveLength(0);
    expect(filterSimCatalog('H–R', 'astronomy').map((s) => s.labKey)).toContain('stellar-properties');
    expect(filterSimCatalog('ไม่มีคำนี้แน่นอนXYZ', 'all')).toHaveLength(0);
  });
});

describe('tex-exporter strict invariance & preview.html purity', () => {
  const baseQuestions = [
    {
      number: 1,
      type: 'question',
      question: 'ออกแรง 50 N ดึงวัตถุระยะ 10 m ทำมุม 60° งานเท่ากับเท่าใด',
      options: ['250 J', '433 J', '500 J', '1000 J'],
      answer: '250 J',
      explanation: 'จาก \\(W = Fs \\cos\\theta = 50 \\times 10 \\times 0.5 = 250\\text{ J}\\)',
      subCategory: { main: 'บทที่ 5: งานและพลังงาน', specific: '10. วิเคราะห์ และคำนวณงานของแรงคงตัว กำลังเฉลี่ย' },
    },
    {
      number: 2,
      type: 'fill-in-number',
      question: 'ใช้คานงัดวัตถุหนัก 500 N ที่ระยะ 0.5 m ออกแรงที่ระยะ 2 m ต้องใช้แรงกี่ N',
      answer: '125',
      unit: 'N',
      explanation: '\\(500 \\times 0.5 = E \\times 2 \\implies E = 125\\text{ N}\\)',
      subCategory: { main: 'บทที่ 5: งานและพลังงาน', specific: '13. อธิบายการทำงาน ประสิทธิภาพ และการได้เปรียบเชิงกลของเครื่องกลอย่างง่าย' },
    },
  ];

  const quizWithoutSim = {
    id: 'phy_m4/sim_invariance_test',
    title: 'ทดสอบความคงเดิมของ LaTeX',
    category: 'PhysicsM4',
    questions: baseQuestions,
  };

  const quizWithSim = {
    ...quizWithoutSim,
    questions: baseQuestions.map((q, idx) => ({
      ...q,
      sim: {
        lab: idx === 0 ? 'work-and-energy' : 'simple-machines',
        query: 'sub=1A&view=diagram&fbd=1&g=10',
        caption: 'ข้อความจำลองนี้ต้องไม่โผล่ใน LaTeX เด็ดขาด',
      },
    })),
  };

  it('produces byte-identical .tex output with or without sim field (exam-only)', () => {
    const withoutTex = generateLatexDocument(quizWithoutSim, { includeSolutions: false });
    const withTex = generateLatexDocument(quizWithSim, { includeSolutions: false });
    expect(withTex).toBe(withoutTex);
    expect(withTex).not.toContain('ข้อความจำลองนี้ต้องไม่โผล่ใน LaTeX');
  });

  it('produces byte-identical .tex output with or without sim field (with solutions)', () => {
    const withoutTex = generateLatexDocument(quizWithoutSim, { includeSolutions: true });
    const withTex = generateLatexDocument(quizWithSim, { includeSolutions: true });
    expect(withTex).toBe(withoutTex);
    expect(withTex).not.toContain('ข้อความจำลองนี้ต้องไม่โผล่ใน LaTeX');
  });

  it('never leaks sim embed cards into public preview.html or scripts/preview.js', () => {
    const previewHtml = readRepoFile('preview.html');
    const previewJs = readRepoFile('scripts/preview.js');
    expect(previewHtml).not.toContain('sim-embed');
    expect(previewJs).not.toContain('sim-embed');
    expect(previewJs).not.toContain('createSimEmbedCard');
  });
});

describe('Click-to-launch sim embed card & isRemedial zero-DOM guard', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.classList.remove('dark');
  });

  it('returns null (0 DOM) when isRemedial is true or config is invalid', () => {
    const valid = { lab: 'work-and-energy', query: 'sub=1A&g=10', caption: 'test' };
    expect(createSimEmbedCard(valid, { isRemedial: true })).toBeNull();
    expect(createSimEmbedCard({ lab: 'unknown-lab', query: '' })).toBeNull();
    expect(createSimEmbedCard(null)).toBeNull();
    expect(isValidSimConfig({ lab: 'SphericalAstronomy' })).toBe(true);
    expect(isValidSimConfig({ lab: 'not-a-lab' })).toBe(false);
  });

  it('builds canonical ?embed=1 iframe URL and clean standalone full URL', () => {
    const urls = buildSimUrls(
      { lab: 'SphericalAstronomy', query: 'lat=14&embed=1&star=polaris' },
      { colorMode: 'dark', shopTheme: 'ocean' }
    );
    expect(urls.embedUrl.startsWith('https://golftaweerak.github.io/SphericalAstronomy/?embed=1&')).toBe(true);
    expect(urls.embedUrl).toContain('lat=14');
    expect(urls.embedUrl).toContain('star=polaris');
    expect(urls.embedUrl).toContain('theme=dark');
    expect(urls.embedUrl).toContain('shop=ocean');
    expect(urls.fullUrl).toBe('https://golftaweerak.github.io/SphericalAstronomy/?lat=14&star=polaris');
    expect(urls.fullUrl).not.toContain('embed=');
  });

  it('forces view=diagram inside ?embed=1 for all 3 physics labs (overrides query) but not for non-physics labs', () => {
    for (const lab of ['mechanical-equilibrium', 'simple-machines', 'momentum-collisions', 'work-and-energy']) {
      const urls = buildSimUrls({ lab, query: 'sub=1A&view=3d&g=10' }, { colorMode: 'dark', shopTheme: null });
      const params = new URL(urls.embedUrl).searchParams;
      expect(params.get('embed')).toBe('1');
      expect(params.get('view')).toBe('diagram');
      expect(params.getAll('view')).toHaveLength(1);
    }
    const astro = buildSimUrls({ lab: 'planisphere', query: 'tab=constellations' }, { colorMode: 'dark', shopTheme: null });
    expect(new URL(astro.embedUrl).searchParams.has('view')).toBe(false);
  });

  it('resolves sim card icon URLs against Vite BASE_URL (root and /quiz/ safe)', () => {
    expect(resolveSimAsset('./assets/icons/kinetic-energy.png')).toMatch(/^\/(?:.*\/)?assets\/icons\/kinetic-energy\.png$/);
    expect(resolveSimAsset('https://cdn.example.com/x.png')).toBe('https://cdn.example.com/x.png');
    const card = createSimEmbedCard({ lab: 'work-and-energy', query: '', caption: 'icon test' });
    const img = card.querySelector('img');
    expect(img.getAttribute('src').startsWith('/')).toBe(true);
    expect(img.getAttribute('src')).not.toContain('../');
    expect(img.classList.contains('no-zoom')).toBe(true);
  });

  it('uses "แผนภาพ 2 มิติ (Diagram)" wording instead of TikZ Diagram in physics card copy', () => {
    for (const sim of SIM_CATALOG) {
      expect(sim.descriptionTh).not.toContain('TikZ');
    }
    expect(findSimByKey('simple-machines').descriptionTh).toContain('แผนภาพ 2 มิติ (Diagram)');
    expect(findSimByKey('work-and-energy').descriptionTh).toContain('แผนภาพ 2 มิติ (Diagram)');
  });

  it('reserves >= 96px bottom space below feedback and review so floating nav never covers sim iframe', () => {
    const css = readRepoFile('styles/input.css');
    expect(css).toMatch(/#feedback:not\(\.hidden\)\s*\{\s*margin-bottom:\s*6rem;/);
    expect(css).toMatch(/#review-container\s*\{\s*padding-bottom:\s*6rem;/);
  });

  it('mounts 0 iframes before click, loads ?embed=1 iframe on click, and tears down cleanly', () => {
    const card = createSimEmbedCard({
      lab: 'work-and-energy',
      query: 'sub=1A&view=diagram&fbd=1&g=10&m=10&F=50&theta=60&mu=0&u=0&s=10&p=1',
      caption: 'ทดสอบเปิด-ปิดจำลอง',
    });
    expect(card).not.toBeNull();
    document.body.appendChild(card);

    // Zero iframe before click
    expect(card.querySelectorAll('iframe').length).toBe(0);

    const toggleBtn = card.querySelector('[data-sim-toggle]');
    toggleBtn.click();

    const iframe = card.querySelector('iframe.sim-embed-iframe');
    expect(iframe).not.toBeNull();
    expect(iframe.src).toContain('https://golftaweerak.github.io/work-and-energy/?embed=1');
    expect(iframe.src).toContain('g=10');
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');

    // Collapse via toggle clears iframe
    toggleBtn.click();
    expect(card.querySelectorAll('iframe').length).toBe(0);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');

    // Re-open then teardown via teardownSimEmbeds()
    toggleBtn.click();
    const reopened = card.querySelector('iframe.sim-embed-iframe');
    expect(reopened).not.toBeNull();
    teardownSimEmbeds(document.body);
    expect(reopened.getAttribute('src')).toBe('about:blank');
    expect(card.querySelectorAll('iframe').length).toBe(0);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('enforces isRemedial guard and teardown hooks in scripts/quiz-logic.js', () => {
    const logic = readRepoFile('scripts/quiz-logic.js');
    expect(logic).toContain("from './sim-embed.js'");
    expect(logic).toContain('teardownSimEmbeds(elements.feedbackContent)');
    expect(logic).toContain('teardownSimEmbeds(elements.reviewContainer)');
    expect(logic).toContain('createSimEmbedCard(simConfig, { isRemedial: false })');
    expect(logic).toContain('if (!state.isRemedial)');
  });
});

describe('Pilot sim schema coverage across data/**/*-data.js', () => {
  it('validates every sim entry and confirms all 20 labs are wired to real quiz questions', async () => {
    const files = collectDataFiles(path.join(ROOT_DIR, 'data'));
    const foundSims = [];
    const physicsLabs = new Set(['mechanical-equilibrium', 'simple-machines', 'momentum-collisions', 'work-and-energy']);

    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      if (!/\b["']?sim["']?\s*:/.test(text)) continue;
      const mod = await import(pathToFileURL(file).href);
      const items = flattenItems(mod.quizItems || mod.quizData || []);
      for (const q of items) {
        if (!q.sim) continue;
        const entry = findSimByKey(q.sim.lab);
        expect(entry, `Invalid sim.lab "${q.sim.lab}" in ${file} #${q.number}`).not.toBeNull();
        expect(typeof q.sim.caption === 'string' && q.sim.caption.trim().length > 0).toBe(true);
        const query = String(q.sim.query || '');
        expect(query.startsWith('?')).toBe(false);
        expect(query).not.toContain('embed=');
        if (physicsLabs.has(entry.labKey)) {
          expect(new URLSearchParams(query).get('g')).toBe('10');
        }
        foundSims.push({ file: path.relative(ROOT_DIR, file), number: q.number, labKey: entry.labKey });
      }
    }

    const coveredLabs = new Set(foundSims.map((s) => s.labKey));
    const expectedLabs = new Set(SIM_CATALOG.map((s) => s.labKey));
    expect(coveredLabs).toEqual(expectedLabs);
  });
});

describe('Dual-mode shared sidebar & simulations.html contracts', () => {
  it('wires context badge and mode-switch button in shared header & menu-handler.js', () => {
    const header = readRepoFile('public/components/main_header.html');
    expect(header).toContain('id="sidebar-context-label"');
    expect(header).toContain('คลังข้อสอบฟิสิกส์ &amp; วิทย์โลก');
    expect(header).toContain('id="sidebar-mode-switch-link"');
    expect(header).toContain('ห้องปฏิบัติการจำลอง');
    expect(header).not.toContain('(11 Labs)');
    expect(header).not.toContain('11 แล็บ');

    const menu = readRepoFile('scripts/menu-handler.js');
    expect(menu).toContain('แล็บจำลองฟิสิกส์ & วิทย์โลก');
    expect(menu).toContain('ห้องปฏิบัติการจำลองเสมือนจริง');
    expect(menu).toContain('กลับสู่คลังข้อสอบ (หน้าแรก)');
    expect(menu).not.toContain('(11 Labs)');
    expect(menu).not.toContain('(11 แล็บ)');
    expect(menu).toContain('sim-sidebar-search');
    expect(menu).toContain('sim-sidebar-jump');
  });

  it('registers simulations.html in vite.config.js and app-loader.js', () => {
    const viteCfg = readRepoFile('vite.config.js');
    expect(viteCfg).toContain("simulations: resolve(__dirname, 'simulations.html')");

    const appLoader = readRepoFile('scripts/app-loader.js');
    expect(appLoader).toContain("document.getElementById('sim-categories-container')");
    expect(appLoader).toContain("import('./simulations-page.js')");
  });

  it('ships student-friendly initial HTML on simulations.html and index.html (loading dashes, hidden sync toast, md kbd hint)', () => {
    const simsHtml = readRepoFile('simulations.html');
    expect(simsHtml).toContain('<title>แล็บจำลองฟิสิกส์ &amp; วิทย์โลก</title>');
    expect(simsHtml).toContain('<h1 class="sr-only">แล็บจำลองฟิสิกส์ &amp; วิทย์โลก</h1>');
    expect(simsHtml).toContain('overflow-x-auto no-scrollbar');
    expect(simsHtml).toContain('แล็บจำลองฟิสิกส์ &amp; วิทย์โลก');
    expect(simsHtml).not.toContain('ธรณีวิทยาเร็ว ๆ นี้');
    expect(simsHtml).toContain('ไม่หักคะแนน');
    expect(simsHtml).toContain('hidden md:inline-flex');
    expect(simsHtml).toMatch(/data-sim-count="all"[^>]*>–<\/span>/);
    expect(simsHtml).toMatch(/data-sim-count="physics"[^>]*>–<\/span>/);
    expect(simsHtml).toMatch(/data-sim-count="astronomy"[^>]*>–<\/span>/);
    expect(simsHtml).toMatch(/data-sim-count="geology"[^>]*>–<\/span>/);
    expect(simsHtml).toMatch(/data-sim-count="meteorology"[^>]*>–<\/span>/);
    expect(simsHtml).toMatch(/id="sync-toast"[^>]*aria-hidden="true"[^>]*inert/);
    expect(simsHtml).toContain('id="sync-toast-title"');
    expect(simsHtml).toContain('id="sync-toast-subtitle"');
    expect(simsHtml).not.toContain('บันทึกข้อมูลแล้ว');
    expect(simsHtml).not.toContain('ซิงค์กับ Cloud เรียบร้อย');

    const indexHtml = readRepoFile('index.html');
    expect(indexHtml).toMatch(/id="sync-toast"[^>]*aria-hidden="true"[^>]*inert/);
    expect(indexHtml).toContain('id="sync-toast-title"');
    expect(indexHtml).toContain('id="sync-toast-subtitle"');
    expect(indexHtml).not.toContain('บันทึกข้อมูลแล้ว');
    expect(indexHtml).not.toContain('ซิงค์กับ Cloud เรียบร้อย');
    expect(indexHtml).toContain('id="quick-simulations-link"');
    expect(indexHtml).toContain('href="./simulations.html"');
    expect(indexHtml).toContain('แล็บจำลอง');
    expect(indexHtml).toContain('grid grid-cols-2 sm:grid-cols-4 gap-2');
    expect(indexHtml).toContain('overflow-x-auto no-scrollbar');
    expect(indexHtml).toMatch(/id="quiz-search-kbd"[^>]*hidden md:inline-flex/);
    expect(indexHtml).toMatch(/data-status-count="all"[^>]*>–<\/span>/);
    expect(indexHtml).toMatch(/data-status-count="in_progress"[^>]*>–<\/span>/);
    expect(indexHtml).toMatch(/data-status-count="not_started"[^>]*>–<\/span>/);
    expect(indexHtml).toMatch(/data-status-count="completed"[^>]*>–<\/span>/);
    expect(indexHtml).toMatch(/id="continue-learning-container"[^>]*class="hidden\b/);

    expect(simsHtml).toContain('id="quick-quizbank-link"');
    expect(simsHtml).toContain('href="./index.html"');
    expect(simsHtml).toContain('คลังข้อสอบ');

    const mainJs = readRepoFile('scripts/main.js');
    expect(mainJs).toContain("badge.classList.remove('status-count-loading', 'animate-pulse')");
    expect(mainJs).toContain("kbdHintEl.classList.toggle('md:inline-flex', !hasText)");

    const headerHtml = readRepoFile('public/components/main_header.html');
    expect(headerHtml).toContain('alt="มาสคอตคลังข้อสอบฟิสิกส์และวิทย์โลก"');
    const footerHtml = readRepoFile('public/components/footer.html');
    expect(footerHtml).toContain('alt="มาสคอตคลังข้อสอบฟิสิกส์และวิทย์โลก"');
    expect(footerHtml).toContain('alt="ตราโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"');
  });

  it('matches colloquial student search keywords and grade levels while keeping Polaris empty in astronomy', () => {
    expect(filterSimCatalog('ม.4', 'all').map((s) => s.slug)).toEqual(
      expect.arrayContaining(['simple-machines', 'momentum-collisions', 'work-and-energy'])
    );
    expect(filterSimCatalog('ม.6', 'all').map((s) => s.slug)).toEqual(
      expect.arrayContaining(['spherical-astronomy', 'stellar-properties', 'atmospheric-circulation'])
    );
    expect(filterSimCatalog('เมฆฝน', 'all').map((s) => s.slug)).toContain('atmospheric-stability-clouds');
    expect(filterSimCatalog('โลกร้อน', 'all').map((s) => s.slug)).toContain('climate-change-energy');
    expect(filterSimCatalog('รอก', 'all').map((s) => s.slug)).toContain('simple-machines');
    expect(filterSimCatalog('สมดุลกล', 'all').map((s) => s.slug)).toContain('mechanical-equilibrium');
    expect(filterSimCatalog('บันได', 'all').map((s) => s.slug)).toContain('mechanical-equilibrium');
    expect(filterSimCatalog('ลามี', 'all').map((s) => s.slug)).toContain('mechanical-equilibrium');
    expect(filterSimCatalog('แรงตึงเชือก', 'all').map((s) => s.slug)).toContain('mechanical-equilibrium');
    expect(filterSimCatalog('ล้มคว่ำ', 'all').map((s) => s.slug)).toContain('mechanical-equilibrium');
    expect(filterSimCatalog('ล่าดาวเหนือ', 'all').map((s) => s.slug)).toContain('spherical-astronomy');
    expect(filterSimCatalog('หมีใหญ่', 'all').map((s) => s.slug)).toContain('spherical-astronomy');
    expect(filterSimCatalog('ค้างคาว', 'all').map((s) => s.slug)).toContain('spherical-astronomy');
    expect(filterSimCatalog('วัดละติจูด', 'all').map((s) => s.slug)).toContain('spherical-astronomy');
    expect(filterSimCatalog('ดาวแคระน้ำตาล', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('เนบิวลาดาวเคราะห์', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('ดาวนิวตรอน', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('หลุมดำ', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('ซูเปอร์โนวา', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('ฟลักซ์', 'all').map((s) => s.slug)).toContain('stellar-properties');
    expect(filterSimCatalog('โบเวน', 'all').map((s) => s.slug)).toContain('rocks-and-minerals');
    expect(filterSimCatalog('ภูเขาไฟ', 'all').map((s) => s.slug)).toContain('rocks-and-minerals');
    expect(filterSimCatalog('วัฏจักรหิน', 'all').map((s) => s.slug)).toContain('rocks-and-minerals');
    expect(filterSimCatalog('ความแข็งโมส์', 'all').map((s) => s.slug)).toContain('rocks-and-minerals');
    expect(filterSimCatalog('ลำดับชั้นหิน', 'all').map((s) => s.slug)).toContain('stratigraphy-geologic-time');
    expect(filterSimCatalog('ครึ่งชีวิต', 'all').map((s) => s.slug)).toContain('stratigraphy-geologic-time');
    expect(filterSimCatalog('ประทุนคว่ำ', 'all').map((s) => s.slug)).toContain('stratigraphy-geologic-time');
    expect(filterSimCatalog('ธรณีกาล', 'all').map((s) => s.slug)).toContain('stratigraphy-geologic-time');
    expect(filterSimCatalog('น้ำบาดาล', 'all').map((s) => s.slug)).toContain('surface-processes-groundwater');
    expect(filterSimCatalog('กฎของดาร์ซี', 'all').map((s) => s.slug)).toContain('surface-processes-groundwater');
    expect(filterSimCatalog('หลุมยุบ', 'all').map((s) => s.slug)).toContain('surface-processes-groundwater');
    expect(filterSimCatalog('แม่น้ำโค้งตวัด', 'all').map((s) => s.slug)).toContain('surface-processes-groundwater');
    expect(filterSimCatalog('เส้นชั้นความสูง', 'all').map((s) => s.slug)).toContain('topographic-geologic-maps');
    expect(filterSimCatalog('มุมเทปรากฏ', 'all').map((s) => s.slug)).toContain('topographic-geologic-maps');
    expect(filterSimCatalog('ปิโตรเลียม', 'all').map((s) => s.slug)).toContain('topographic-geologic-maps');
    expect(filterSimCatalog('แอนทราไซต์', 'all').map((s) => s.slug)).toContain('topographic-geologic-maps');
    expect(filterSimCatalog('ดาวเคราะห์นอกระบบ', 'astronomy').map((s) => s.slug)).toContain('exoplanets');
    expect(filterSimCatalog('เขตเอื้อชีวิต', 'astronomy').map((s) => s.slug)).toContain('exoplanets');
    expect(filterSimCatalog('TTV', 'astronomy').map((s) => s.slug)).toContain('exoplanets');
    expect(filterSimCatalog('Polaris', 'astronomy')).toHaveLength(0);
  });

  it('clears loading badges, keeps kbd hint hidden on mobile, shows grade pills & XP reward, and toggles target by viewport', () => {
    const simsHtml = readRepoFile('simulations.html');
    const mainMatch = simsHtml.match(/<main[\s\S]*?<\/main>/);
    expect(mainMatch).not.toBeNull();
    document.body.innerHTML = mainMatch[0];

    const originalMatchMedia = window.matchMedia;
    let isMobile = true;
    window.matchMedia = (query) => ({
      matches: query === '(max-width: 767px)' ? isMobile : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    });

    try {
      initializeSimulationsPage();

      // Real counts populated and loading state removed
      expect(document.querySelector('[data-sim-count="all"]').textContent).toBe('21');
      expect(document.querySelector('[data-sim-count="physics"]').textContent).toBe('4');
      expect(document.querySelector('[data-sim-count="astronomy"]').textContent).toBe('8');
      expect(document.querySelector('[data-sim-count="geology"]').textContent).toBe('5');
      expect(document.querySelector('[data-sim-count="meteorology"]').textContent).toBe('4');
      expect(document.querySelectorAll('.sim-count-loading')).toHaveLength(0);

      // All 4 category accordions start collapsed by default on Mobile
      const mobileToggles = Array.from(document.querySelectorAll('.section-accordion button.section-toggle'));
      expect(mobileToggles).toHaveLength(4);
      expect(mobileToggles.every((btn) => btn.getAttribute('aria-expanded') === 'false')).toBe(true);
      expect(document.getElementById('sim-content-physics').inert).toBe(true);

      // Grade pill & reward summary (with guest reassurance) rendered; geology pillar is live
      expect(document.getElementById('sim-overall-progress').textContent).toContain('+25 XP');
      expect(document.getElementById('sim-overall-progress').textContent).toContain('บันทึกอัตโนมัติในเครื่อง');
      expect(document.getElementById('sim-geology-coming-soon')).toBeNull();
      expect(document.getElementById('sim-categories-container').textContent).toContain('ม.4');

      // Balanced 2x2 grids for all three 4-card categories
      const physGrid = document.querySelector('#sim-content-physics .sim-category-grid');
      const astroGrid = document.querySelector('#sim-content-astronomy .sim-category-grid');
      const geoGrid = document.querySelector('#sim-content-geology .sim-category-grid');
      const meteoGrid = document.querySelector('#sim-content-meteorology .sim-category-grid');
      expect(physGrid.className).toContain('md:grid-cols-2');
      expect(physGrid.className).not.toContain('lg:grid-cols-3');
      expect(astroGrid.className).toContain('md:grid-cols-2');
      expect(astroGrid.className).toContain('lg:grid-cols-3');
      expect(geoGrid.className).toContain('lg:grid-cols-3');
      expect(meteoGrid.className).toContain('md:grid-cols-2');
      expect(meteoGrid.className).not.toContain('lg:grid-cols-3');

      // Card titles are never clamped with line-clamp-2
      expect(document.querySelectorAll('.sim-card h3.line-clamp-2')).toHaveLength(0);

      // Quick jump bar starts hidden at scrollY === 0
      const quickBar = document.getElementById('sim-quick-jump-bar');
      expect(quickBar).not.toBeNull();
      expect(quickBar.classList.contains('opacity-0')).toBe(true);
      expect(quickBar.hasAttribute('inert')).toBe(true);

      // Mobile cards open in same tab (no target="_blank")
      const mobileCards = Array.from(document.querySelectorAll('.sim-card'));
      expect(mobileCards).toHaveLength(21);
      expect(mobileCards.every((c) => !c.hasAttribute('target'))).toBe(true);

      // Click Physics toggle expands Physics only; toggle-all expands & collapses all
      document.getElementById('sim-toggle-physics').click();
      expect(document.getElementById('sim-toggle-physics').getAttribute('aria-expanded')).toBe('true');
      expect(document.getElementById('sim-content-physics').inert).toBe(false);
      expect(document.getElementById('sim-toggle-astronomy').getAttribute('aria-expanded')).toBe('false');

      const toggleAllBtn = document.getElementById('sim-toggle-all-btn');
      toggleAllBtn.click();
      expect(Array.from(document.querySelectorAll('.section-accordion button.section-toggle')).every((b) => b.getAttribute('aria-expanded') === 'true')).toBe(true);
      expect(document.getElementById('sim-toggle-all-label').textContent).toBe('พับทั้งหมด');
      toggleAllBtn.click();
      expect(Array.from(document.querySelectorAll('.section-accordion button.section-toggle')).every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
      expect(document.getElementById('sim-toggle-all-label').textContent).toBe('กางทั้งหมด');

      // Typing search auto-expands matching category; clearing collapses back; kbd stays hidden on mobile
      const input = document.getElementById('sim-search-input');
      const kbd = document.getElementById('sim-search-kbd');
      input.value = 'บันได';
      input.dispatchEvent(new Event('input'));
      expect(document.getElementById('sim-toggle-physics').getAttribute('aria-expanded')).toBe('true');
      expect(kbd.classList.contains('hidden')).toBe(true);
      expect(kbd.classList.contains('md:inline-flex')).toBe(false);
      input.value = '';
      input.dispatchEvent(new Event('input'));
      expect(document.getElementById('sim-toggle-physics').getAttribute('aria-expanded')).toBe('false');
      expect(kbd.classList.contains('hidden')).toBe(true);
      expect(kbd.classList.contains('md:inline-flex')).toBe(true);

      // Filter chip auto-expands target category
      document.querySelector('[data-sim-category-filter="physics"]').click();
      expect(document.getElementById('sim-toggle-physics').getAttribute('aria-expanded')).toBe('true');
      document.querySelector('[data-sim-category-filter="all"]').click();
      expect(Array.from(document.querySelectorAll('.section-accordion button.section-toggle')).every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);

      // Sidebar jump auto-expands target category
      window.dispatchEvent(new CustomEvent('sim-sidebar-jump', { detail: { categoryId: 'meteorology' } }));
      expect(document.getElementById('sim-toggle-meteorology').getAttribute('aria-expanded')).toBe('true');

      // Desktop starts collapsed too & cards open in new tab (target="_blank") without redundant "(แท็บใหม่)" text
      isMobile = false;
      initializeSimulationsPage();
      const desktopToggles = Array.from(document.querySelectorAll('.section-accordion button.section-toggle'));
      expect(desktopToggles.every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
      const desktopCards = Array.from(document.querySelectorAll('.sim-card'));
      expect(desktopCards.every((c) => c.getAttribute('target') === '_blank')).toBe(true);
      expect(desktopCards.every((c) => !c.textContent.includes('(แท็บใหม่)'))).toBe(true);
    } finally {
      window.matchMedia = originalMatchMedia;
      document.getElementById('sim-quick-jump-bar')?.remove();
    }
  });
});
