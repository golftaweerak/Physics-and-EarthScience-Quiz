import { SIM_CATEGORIES, SIM_CATALOG, filterSimCatalog, resolveSimAsset } from './sims-catalog.js';
import { getLabProgressSummary, initSimGamificationSync } from './sim-gamification-sync.js';
import { escapeHtml } from './utils.js';

// Static Tailwind v4 literal class map so JIT emits all Light/Dark utilities cleanly.
const SIM_COLOR_THEMES = {
  indigo: {
    sectionBorder: 'border-t-indigo-500',
    sectionHeader: 'bg-indigo-50/50 dark:bg-indigo-950/30 border-b border-indigo-200/60 dark:border-indigo-800/40',
    iconBg: 'bg-indigo-100 dark:bg-indigo-500/20',
    iconBorder: 'border-indigo-300 dark:border-indigo-400',
    iconShadow: 'shadow-indigo-400/30',
    countBadge: 'text-indigo-700 bg-indigo-100 dark:text-indigo-200 dark:bg-indigo-900/60 border-indigo-200/80 dark:border-indigo-700/60',
    cardBorder: 'hover:border-indigo-400 dark:hover:border-indigo-500',
    cardIconBg: 'bg-indigo-100/90 dark:bg-indigo-900/40',
    cardTitleHover: 'group-hover:text-indigo-600 dark:group-hover:text-indigo-300',
    topicChip: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/60',
    ctaText: 'text-indigo-700 dark:text-indigo-300',
    progressBar: 'bg-indigo-500 dark:bg-indigo-400',
    ringClass: 'ring-indigo-500',
  },
  purple: {
    sectionBorder: 'border-t-purple-500',
    sectionHeader: 'bg-purple-50/50 dark:bg-purple-950/30 border-b border-purple-200/60 dark:border-purple-800/40',
    iconBg: 'bg-purple-100 dark:bg-purple-500/20',
    iconBorder: 'border-purple-300 dark:border-purple-400',
    iconShadow: 'shadow-purple-400/30',
    countBadge: 'text-purple-700 bg-purple-100 dark:text-purple-200 dark:bg-purple-900/60 border-purple-200/80 dark:border-purple-700/60',
    cardBorder: 'hover:border-purple-400 dark:hover:border-purple-500',
    cardIconBg: 'bg-purple-100/90 dark:bg-purple-900/40',
    cardTitleHover: 'group-hover:text-purple-600 dark:group-hover:text-purple-300',
    topicChip: 'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-200 dark:border-purple-800/60',
    ctaText: 'text-purple-700 dark:text-purple-300',
    progressBar: 'bg-purple-500 dark:bg-purple-400',
    ringClass: 'ring-purple-500',
  },
  teal: {
    sectionBorder: 'border-t-teal-500',
    sectionHeader: 'bg-teal-50/50 dark:bg-teal-950/30 border-b border-teal-200/60 dark:border-teal-800/40',
    iconBg: 'bg-teal-100 dark:bg-teal-500/20',
    iconBorder: 'border-teal-300 dark:border-teal-400',
    iconShadow: 'shadow-teal-400/30',
    countBadge: 'text-teal-700 bg-teal-100 dark:text-teal-200 dark:bg-teal-900/60 border-teal-200/80 dark:border-teal-700/60',
    cardBorder: 'hover:border-teal-400 dark:hover:border-teal-500',
    cardIconBg: 'bg-teal-100/90 dark:bg-teal-900/40',
    cardTitleHover: 'group-hover:text-teal-600 dark:group-hover:text-teal-300',
    topicChip: 'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800/60',
    ctaText: 'text-teal-700 dark:text-teal-300',
    progressBar: 'bg-teal-500 dark:bg-teal-400',
    ringClass: 'ring-teal-500',
  },
};

function getTheme(colorName) {
  return SIM_COLOR_THEMES[colorName] || SIM_COLOR_THEMES.indigo;
}

const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

function isMobileViewport() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

function applyCardTargetForViewport(card, mobile = isMobileViewport()) {
  if (!card) return;
  if (mobile) {
    card.removeAttribute('target');
    card.removeAttribute('rel');
    card.removeAttribute('title');
  } else {
    card.setAttribute('target', '_blank');
    card.setAttribute('rel', 'noopener noreferrer');
    card.setAttribute('title', 'เปิดแล็บในแท็บใหม่');
  }
}

/**
 * Builds the clickable simulation card element (same-tab on mobile, new tab on desktop).
 * @param {object} sim
 * @param {object} theme
 * @param {number} index
 * @param {{ completed?: number, total?: number, isMastered?: boolean } | null} [labProgress]
 * @param {boolean} [isSearching]
 * @returns {HTMLAnchorElement}
 */
function createSimCard(sim, theme, index, labProgress = null, isSearching = false) {
  const card = document.createElement('a');
  card.href = sim.standaloneUrl;
  applyCardTargetForViewport(card);
  card.dataset.simId = sim.id;
  card.dataset.simCategory = sim.category;

  const totalMissions = Number(labProgress?.total ?? sim.totalMissions ?? 0);
  const completedMissions = Math.min(
    Math.max(0, Number(labProgress?.completed ?? 0)),
    totalMissions > 0 ? totalMissions : Number.MAX_SAFE_INTEGER
  );
  const isMastered = Boolean(labProgress?.isMastered || (totalMissions > 0 && completedMissions >= totalMissions));
  const progressPct = totalMissions > 0 ? Math.min(100, Math.round((completedMissions / totalMissions) * 100)) : 0;

  const borderStateClass = isMastered
    ? 'border-amber-300 dark:border-amber-500/60 hover:border-amber-400 dark:hover:border-amber-400'
    : `border-slate-200/90 dark:border-slate-700/70 ${theme.cardBorder}`;

  card.className = `sim-card group relative flex flex-col h-full bg-white dark:bg-slate-800/65 p-3.5 sm:p-4 rounded-xl border ${borderStateClass} shadow-sm hover:shadow-lg transition-[transform,border-color,box-shadow] duration-200 transform hover:-translate-y-1 anim-card-pop-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900`;
  card.style.animationDelay = `${Math.min(index, 12) * 35}ms`;

  const safeTitle = escapeHtml(sim.titleTh);
  const safeTitleEn = escapeHtml(sim.titleEn);
  const safeDesc = escapeHtml(sim.descriptionTh);
  const safeIcon = escapeHtml(resolveSimAsset(sim.icon));
  const safeGrade = sim.gradeLevel ? escapeHtml(sim.gradeLevel) : '';
  const gradePillHtml = safeGrade
    ? `<span class="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-kanit font-semibold bg-slate-100/90 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-600/60 whitespace-nowrap">${safeGrade}</span>`
    : '';
  const topicsHtml = (Array.isArray(sim.topics) ? sim.topics : [])
    .slice(0, 4)
    .map(
      (topic) =>
        `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium border ${theme.topicChip}">${escapeHtml(topic)}</span>`
    )
    .join('');

  const masteryBadgeHtml = isMastered
    ? `<span data-sim-mastered-badge class="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-kanit bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/50">★ พิชิตครบ</span>`
    : '';

  const barFillClass = isMastered
    ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500'
    : theme.progressBar;

  const progressHtml = totalMissions > 0
    ? `<div class="mt-3" data-sim-progress-block>
        <div class="flex items-center justify-between gap-2 text-[11px] font-kanit mb-1">
          <span class="font-bold tabular-nums ${isMastered ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300'}">ภารกิจ ${completedMissions}/${totalMissions}</span>
          <span class="tabular-nums text-slate-500 dark:text-slate-400">${progressPct}%</span>
        </div>
        <div class="h-1.5 w-full rounded-full bg-slate-200/90 dark:bg-slate-700/80 overflow-hidden" role="progressbar" aria-valuenow="${completedMissions}" aria-valuemin="0" aria-valuemax="${totalMissions}" aria-label="ความคืบหน้าภารกิจ ${safeTitle}">
          <div class="h-full rounded-full ${barFillClass} transition-[width] duration-300" style="width: ${progressPct}%"></div>
        </div>
      </div>`
    : '';

  const topicsWrapClass = isSearching
    ? 'flex flex-wrap gap-1 mt-2.5 sm:mt-3'
    : 'hidden sm:flex flex-wrap gap-1 mt-3';

  card.innerHTML = `
    <div class="flex items-start gap-3">
      <div class="shrink-0 h-11 w-11 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center ${theme.cardIconBg} p-2 border border-slate-200/60 dark:border-white/10 overflow-hidden">
        <img src="${safeIcon}" alt="${safeTitle}" class="h-full w-full object-contain transition-transform duration-200 group-hover:scale-110">
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-1.5">
          <h3 class="font-kanit font-bold text-sm sm:text-[15px] text-slate-800 dark:text-slate-100 leading-snug ${theme.cardTitleHover}">
            ${safeTitle}
          </h3>
          ${masteryBadgeHtml}
        </div>
        <div class="flex items-center gap-1.5 mt-0.5 min-w-0">
          ${gradePillHtml}
          <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${safeTitleEn}</p>
        </div>
      </div>
    </div>
    <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-2 sm:mt-3 line-clamp-2 sm:line-clamp-4 flex-grow">
      ${safeDesc}
    </p>
    ${topicsHtml ? `<div class="${topicsWrapClass}">${topicsHtml}</div>` : ''}
    ${progressHtml}
    <div class="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between text-xs font-kanit font-bold ${theme.ctaText}">
      <span>${isMastered ? 'ทบทวนแล็บ' : 'เข้าทดลองแล็บ'}</span>
      <svg xmlns="http://www.w3.org/2000/svg" class="hidden md:inline-block w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
      </svg>
      <svg xmlns="http://www.w3.org/2000/svg" class="inline-block md:hidden w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
      </svg>
    </div>
  `;

  return card;
}

/**
 * Renders the overall simulation mastery summary bar above the discovery bar.
 * @param {HTMLElement | null} target
 * @param {object} summary
 */
function renderOverallProgressBar(target, summary) {
  if (!target || !summary) return;
  target.removeAttribute('aria-busy');
  const totalLabs = Number(summary.totalLabsCount || SIM_CATALOG.length);
  const masteredLabs = Number(summary.masteredLabsCount || 0);
  const totalMissions = Number(summary.totalMissionsAvailable || 0);
  const doneMissions = Number(summary.totalMissionsCompleted || 0);
  const pct = totalMissions > 0 ? Math.min(100, Math.round((doneMissions / totalMissions) * 100)) : 0;

  const byCat = summary.byCategory || {};
  const catPills = SIM_CATEGORIES.map((cat) => {
    const c = byCat[cat.id] || { mastered: 0, total: 0 };
    const dotClass =
      cat.color === 'purple' ? 'bg-purple-500' : cat.color === 'teal' ? 'bg-teal-500' : 'bg-indigo-500';
    return `<span class="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-kanit font-semibold bg-slate-100/90 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/70 tabular-nums">
      <span class="w-2 h-2 rounded-full ${dotClass}" aria-hidden="true"></span>
      <span>${escapeHtml(cat.nameTh)}</span>
      <span class="font-bold">${c.mastered}/${c.total}</span>
    </span>`;
  }).join('');

  const barFillClass =
    masteredLabs >= totalLabs && totalLabs > 0
      ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500'
      : 'bg-gradient-to-r from-indigo-500 via-cyan-500 to-teal-400';

  target.innerHTML = `
    <div class="rounded-2xl bg-white/85 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-700/70 p-4 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="shrink-0 h-11 w-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-400/35 p-2 flex items-center justify-center overflow-hidden">
            <img src="${escapeHtml(resolveSimAsset('./assets/icons/trophy-star.png'))}" alt="" class="h-full w-full object-contain">
          </div>
          <div class="min-w-0">
            <h2 class="font-kanit font-bold text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-snug">
              ภารกิจสะสมแต้มแล็บ
            </h2>
            <p class="text-xs text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
              พิชิตครบ <span class="font-bold text-amber-700 dark:text-amber-300">${masteredLabs}/${totalLabs}</span> แล็บ • ภารกิจ <span class="font-bold text-indigo-700 dark:text-cyan-300">${doneMissions}/${totalMissions}</span> (${pct}%)
            </p>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              ผ่านภารกิจรับ +25 XP • +10 เหรียญ (พิชิตครบ +100 XP) — บันทึกอัตโนมัติในเครื่อง ล็อกอินเพื่อซิงค์ข้ามอุปกรณ์
            </p>
          </div>
        </div>
        <div class="flex flex-wrap lg:flex-nowrap items-center gap-1.5 shrink-0">
          ${catPills}
        </div>
      </div>
      <div class="mt-3 h-2 w-full rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden" role="progressbar" aria-valuenow="${doneMissions}" aria-valuemin="0" aria-valuemax="${totalMissions}" aria-label="ความคืบหน้าภารกิจรวมทุกห้องปฏิบัติการ">
        <div class="h-full rounded-full ${barFillClass} transition-[width] duration-500" style="width: ${pct}%"></div>
      </div>
    </div>
  `;
}

/**
 * Updates accordion open/closed classes and ARIA/inert attributes cleanly.
 * @param {HTMLElement | null} section
 * @param {boolean} shouldOpen
 */
function setCategoryAccordionState(section, shouldOpen) {
  if (!section) return;
  const toggleBtn = section.querySelector('button.section-toggle');
  const contentDiv = section.querySelector('.section-content');
  const inner = section.querySelector('.inner-content-wrapper');
  const chevron = section.querySelector('.chevron-icon');
  const iconContainer = section.querySelector('.section-icon-container');
  if (!toggleBtn || !contentDiv) return;

  toggleBtn.setAttribute('aria-expanded', String(Boolean(shouldOpen)));
  contentDiv.classList.toggle('grid-rows-[1fr]', Boolean(shouldOpen));
  contentDiv.classList.toggle('grid-rows-[0fr]', !shouldOpen);
  contentDiv.inert = !shouldOpen;
  if (chevron) chevron.classList.toggle('rotate-180', Boolean(shouldOpen));
  if (iconContainer) {
    iconContainer.classList.toggle('scale-105', Boolean(shouldOpen));
    iconContainer.classList.toggle('shadow-lg', Boolean(shouldOpen));
  }
  if (inner) {
    inner.classList.toggle('opacity-100', Boolean(shouldOpen));
    inner.classList.toggle('translate-y-0', Boolean(shouldOpen));
    inner.classList.toggle('opacity-0', !shouldOpen);
    inner.classList.toggle('-translate-y-2', !shouldOpen);
  }
}

/**
 * Builds a collapsible category accordion matching index.html style (collapsed by default).
 * Uses typographic chevron (zero raw custom SVGs).
 * @param {object} category
 * @param {Array<object>} sims
 * @param {Record<string, object>} [labsProgressMap]
 * @param {{ isSearching?: boolean, isExpanded?: boolean, onToggle?: (catId: string, nextOpen: boolean) => void }} [options]
 */
function createSimCategorySection(
  category,
  sims,
  labsProgressMap = {},
  { isSearching = false, isExpanded = false, onToggle = null } = {}
) {
  const theme = getTheme(category.color);
  const section = document.createElement('section');
  section.id = `sim-category-${category.id}`;
  section.dataset.simCategorySection = category.id;
  section.className = `section-accordion bg-white/80 dark:bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-md overflow-hidden border-t-4 ${theme.sectionBorder} scroll-mt-20`;

  let catDone = 0;
  let catTotal = 0;
  sims.forEach((sim) => {
    const p = labsProgressMap[sim.slug];
    catDone += Number(p?.completed || 0);
    catTotal += Number(p?.total || sim.totalMissions || 0);
  });
  const catAllMastered = catTotal > 0 && catDone >= catTotal;
  const missionBadgeClass = catAllMastered
    ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/50'
    : 'bg-white/80 text-slate-700 border-slate-200/90 dark:bg-slate-900/60 dark:text-slate-200 dark:border-slate-700/70';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.id = `sim-toggle-${category.id}`;
  toggleBtn.setAttribute('aria-expanded', String(Boolean(isExpanded)));
  toggleBtn.setAttribute('aria-controls', `sim-content-${category.id}`);
  toggleBtn.className = `section-toggle w-full text-left px-3.5 sm:px-5 py-3 sm:py-4 flex items-center justify-between gap-3 cursor-pointer ${theme.sectionHeader} hover:brightness-[0.99] dark:hover:brightness-110 transition-[background-color,border-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500`;
  toggleBtn.innerHTML = `
    <div class="flex items-center gap-3 sm:gap-3.5 min-w-0">
      <div class="section-icon-container shrink-0 h-11 w-11 sm:h-12 sm:w-12 rounded-full flex items-center justify-center border-2 ${theme.iconBorder} ${theme.iconBg} shadow-md ${theme.iconShadow} transition-transform duration-300 ${isExpanded ? 'scale-105 shadow-lg' : ''} overflow-hidden">
        <img src="${escapeHtml(resolveSimAsset(category.icon))}" alt="${escapeHtml(category.nameTh)}" class="h-7 w-7 sm:h-8 sm:w-8 object-contain">
      </div>
      <div class="min-w-0">
        <h2 class="font-kanit text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 leading-tight flex flex-wrap items-baseline gap-x-2">
          <span>${escapeHtml(category.nameTh)}</span>
          <span class="text-sm font-normal text-slate-500 dark:text-slate-400">(${escapeHtml(category.nameEn)})</span>
        </h2>
        <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">${escapeHtml(category.scopeTh)}</p>
      </div>
    </div>
    <div class="shrink-0 flex items-center gap-1.5 sm:gap-2">
      <div class="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-1.5">
        <span class="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold font-kanit border tabular-nums ${theme.countBadge}">
          ${sims.length} แล็บ
        </span>
        ${catTotal > 0 ? `<span class="px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold font-kanit border tabular-nums ${missionBadgeClass}">${catAllMastered ? '★ ' : ''}ภารกิจ ${catDone}/${catTotal}</span>` : ''}
      </div>
      <span class="chevron-icon inline-flex items-center justify-center w-6 h-6 text-lg leading-none text-slate-500 dark:text-slate-400 transition-transform duration-300 shrink-0 ${isExpanded ? 'rotate-180' : ''}" aria-hidden="true">▾</span>
    </div>
  `;

  const contentDiv = document.createElement('div');
  contentDiv.id = `sim-content-${category.id}`;
  contentDiv.setAttribute('role', 'region');
  contentDiv.setAttribute('aria-labelledby', `sim-toggle-${category.id}`);
  contentDiv.className = `section-content grid ${isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'} transition-[grid-template-rows] duration-300 ease-in-out`;
  contentDiv.inert = !isExpanded;

  const innerWrapper = document.createElement('div');
  innerWrapper.className = `inner-content-wrapper overflow-hidden transition-[opacity,transform] duration-300 ease-out ${isExpanded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`;

  // Use 3-column layout for 3 or 5+ items, and balanced 2x2 grid for 4-card categories (1 or 2 also stay balanced)
  const gridCols = sims.length === 3 || sims.length >= 5
    ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
    : 'grid-cols-1 md:grid-cols-2';
  const grid = document.createElement('div');
  grid.className = `sim-category-grid p-3.5 sm:p-5 grid ${gridCols} gap-3`;
  sims.forEach((sim, idx) => {
    grid.appendChild(createSimCard(sim, theme, idx, labsProgressMap[sim.slug] || null, isSearching));
  });

  innerWrapper.appendChild(grid);
  contentDiv.appendChild(innerWrapper);
  section.append(toggleBtn, contentDiv);

  toggleBtn.addEventListener('click', () => {
    const currentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    const nextOpen = !currentlyOpen;
    setCategoryAccordionState(section, nextOpen);
    if (typeof onToggle === 'function') onToggle(category.id, nextOpen);
  });

  return section;
}

/**
 * Initializes the Simulations Hub page (`simulations.html`).
 */
export function initializeSimulationsPage() {
  const container = document.getElementById('sim-categories-container');
  if (!container) return;

  let searchQuery = '';
  let categoryFilter = 'all';
  // Starts empty so every category is collapsed by default on BOTH Desktop & Mobile
  const expandedCategories = new Set();

  const countDisplay = document.getElementById('sim-count-display');
  const searchInput = document.getElementById('sim-search-input');
  const clearBtn = document.getElementById('sim-search-clear-btn');
  const kbdHint = document.getElementById('sim-search-kbd');
  const toolbarEl = document.getElementById('sim-accordion-toolbar');
  const toggleAllBtn = document.getElementById('sim-toggle-all-btn');
  const toggleAllLabel = document.getElementById('sim-toggle-all-label');
  const accordionHint = document.getElementById('sim-accordion-hint');

  function syncToggleAllButton() {
    const toggles = Array.from(container.querySelectorAll('.section-accordion button.section-toggle'));
    if (toolbarEl) toolbarEl.classList.toggle('hidden', toggles.length === 0);
    if (toggles.length === 0) return;

    const openCount = toggles.filter((btn) => btn.getAttribute('aria-expanded') === 'true').length;
    const allOpen = openCount === toggles.length;
    if (toggleAllBtn) toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
    if (toggleAllLabel) toggleAllLabel.textContent = allOpen ? 'พับทั้งหมด' : 'กางทั้งหมด';
    if (accordionHint) {
      accordionHint.textContent = openCount > 0
        ? `กางอยู่ ${openCount}/${toggles.length} หมวด`
        : 'แตะหมวดวิชาเพื่อเปิดดูแล็บ';
    }
  }

  function updateChipStyles() {
    document.querySelectorAll('.sim-filter-chip').forEach((chip) => {
      const isActive = chip.dataset.simCategoryFilter === categoryFilter;
      chip.setAttribute('aria-pressed', String(isActive));
      chip.className = isActive
        ? 'sim-filter-chip shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold font-kanit bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 tabular-nums cursor-pointer'
        : 'sim-filter-chip shrink-0 whitespace-nowrap inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold font-kanit text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 tabular-nums cursor-pointer';
    });
  }

  function updateCategoryCounts() {
    const applyCount = (selector, count) => {
      const badge = document.querySelector(selector);
      if (!badge) return;
      badge.textContent = String(count);
      badge.classList.remove('sim-count-loading', 'animate-pulse');
      badge.removeAttribute('aria-label');
    };
    applyCount('[data-sim-count="all"]', filterSimCatalog(searchQuery, 'all').length);
    SIM_CATEGORIES.forEach((cat) => {
      applyCount(`[data-sim-count="${cat.id}"]`, filterSimCatalog(searchQuery, cat.id).length);
    });
  }

  function syncClearHint() {
    const hasText = Boolean(searchInput && searchInput.value.length > 0);
    if (clearBtn) clearBtn.classList.toggle('hidden', !hasText);
    if (kbdHint) kbdHint.classList.toggle('md:inline-flex', !hasText);
  }

  function syncSidebarSearchValue(val) {
    const sidebarInput = document.getElementById('sidebar-quiz-search');
    if (sidebarInput && sidebarInput.value !== val) {
      sidebarInput.value = val;
    }
  }

  function renderCategories() {
    const summary = getLabProgressSummary();
    renderOverallProgressBar(document.getElementById('sim-overall-progress'), summary);

    const matches = filterSimCatalog(searchQuery, categoryFilter);
    updateCategoryCounts();

    if (countDisplay) {
      countDisplay.textContent =
        searchQuery.trim() || categoryFilter !== 'all'
          ? `พบห้องปฏิบัติการ ${matches.length} แล็บ`
          : `ห้องปฏิบัติการทั้งหมด ${SIM_CATALOG.length} แล็บ`;
    }

    if (matches.length === 0) {
      const tpl = document.getElementById('sim-empty-search-template');
      if (tpl && 'content' in tpl) {
        const clone = tpl.content.cloneNode(true);
        clone.querySelector('#reset-sim-filters-btn')?.addEventListener('click', () => {
          searchQuery = '';
          categoryFilter = 'all';
          if (searchInput) searchInput.value = '';
          syncSidebarSearchValue('');
          syncClearHint();
          updateChipStyles();
          renderCategories();
        });
        container.innerHTML = '';
        container.appendChild(clone);
      } else {
        container.innerHTML =
          '<p class="text-center py-12 text-slate-500 dark:text-slate-400">ไม่พบห้องปฏิบัติการที่ตรงกับคำค้นหา</p>';
      }
      syncToggleAllButton();
      return;
    }

    const fragment = document.createDocumentFragment();
    const isSearching = Boolean(searchQuery.trim());
    SIM_CATEGORIES.forEach((cat) => {
      const catSims = matches.filter((sim) => sim.category === cat.id);
      if (catSims.length > 0) {
        const isExpanded = isSearching || categoryFilter === cat.id || expandedCategories.has(cat.id);
        fragment.appendChild(
          createSimCategorySection(cat, catSims, summary.labs, {
            isSearching,
            isExpanded,
            onToggle: (catId, nextOpen) => {
              if (nextOpen) expandedCategories.add(catId);
              else expandedCategories.delete(catId);
              syncToggleAllButton();
            },
          })
        );
      }
    });
    if (categoryFilter === 'all' && !searchQuery.trim()) {
      const geologyNotice = document.createElement('aside');
      geologyNotice.id = 'sim-geology-coming-soon';
      geologyNotice.setAttribute('aria-label', 'หมวดธรณีวิทยา เร็ว ๆ นี้');
      geologyNotice.className =
        'rounded-2xl bg-slate-50/80 dark:bg-slate-900/40 border border-dashed border-slate-300 dark:border-slate-700 px-4 py-3.5 text-center sm:text-left text-xs text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2';
      geologyNotice.innerHTML = `
        <div class="flex items-center justify-center sm:justify-start gap-2 min-w-0">
          <span class="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-kanit font-bold bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/30">เร็ว ๆ นี้</span>
          <span class="font-kanit font-bold text-slate-700 dark:text-slate-200">หมวดธรณีวิทยา</span>
        </div>
        <p class="leading-relaxed">โครงสร้างโลก หินและแร่ การแปรสัณฐาน แผ่นดินไหว และภูเขาไฟ</p>
      `;
      fragment.appendChild(geologyNotice);
    }
    container.innerHTML = '';
    container.appendChild(fragment);
    syncToggleAllButton();
  }

  function jumpToCategory(categoryId) {
    if (!categoryId) return;
    expandedCategories.add(categoryId);
    if (categoryFilter !== 'all' && categoryFilter !== categoryId) {
      categoryFilter = 'all';
      updateChipStyles();
      renderCategories();
    } else if (searchQuery.trim() && filterSimCatalog(searchQuery, categoryId).length === 0) {
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      syncSidebarSearchValue('');
      syncClearHint();
      renderCategories();
    }

    const target = document.getElementById(`sim-category-${categoryId}`);
    if (!target) return;
    setCategoryAccordionState(target, true);
    syncToggleAllButton();
    const cat = SIM_CATEGORIES.find((c) => c.id === categoryId);
    const ringClass = getTheme(cat?.color).ringClass;
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    target.classList.add('ring-2', 'ring-offset-2', ringClass, 'dark:ring-offset-slate-900');
    setTimeout(() => {
      target.classList.remove('ring-2', 'ring-offset-2', ringClass, 'dark:ring-offset-slate-900');
    }, 1800);
  }

  function mountQuickJumpBar() {
    document.getElementById('sim-quick-jump-bar')?.remove();
    const bar = document.createElement('nav');
    bar.id = 'sim-quick-jump-bar';
    bar.setAttribute('aria-label', 'วาร์ปด่วนไปยังหมวดห้องปฏิบัติการ');
    bar.setAttribute('inert', '');
    bar.className =
      'fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[95vw] overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-700/80 shadow-xl transition-[opacity,transform] duration-200 opacity-0 translate-y-6 pointer-events-none';

    const inner = document.createElement('div');
    inner.className = 'flex flex-nowrap items-center gap-1 sm:gap-1.5';

    SIM_CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.simJump = cat.id;
      btn.className =
        'shrink-0 inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-kanit font-bold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 whitespace-nowrap cursor-pointer';
      btn.innerHTML = `<img src="${escapeHtml(resolveSimAsset(cat.icon))}" alt="" class="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0"><span>${escapeHtml(cat.nameTh)}</span>`;
      btn.addEventListener('click', () => jumpToCategory(cat.id));
      inner.appendChild(btn);
    });

    const sep = document.createElement('div');
    sep.className = 'h-5 sm:h-6 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0';
    inner.appendChild(sep);

    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.setAttribute('aria-label', 'เลื่อนขึ้นบนสุด');
    topBtn.className =
      'shrink-0 inline-flex items-center justify-center h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 cursor-pointer';
    topBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" /></svg>`;
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    inner.appendChild(topBtn);

    bar.appendChild(inner);
    document.body.appendChild(bar);

    const syncQuickJumpVisibility = () => {
      const discoveryBar = document.getElementById('sim-discovery-bar');
      const rect = discoveryBar ? discoveryBar.getBoundingClientRect() : null;
      const shouldShow = rect && rect.height > 0
        ? rect.bottom < 72
        : window.scrollY > 280;
      if (shouldShow) {
        bar.classList.remove('opacity-0', 'translate-y-6', 'pointer-events-none');
        bar.removeAttribute('inert');
      } else {
        bar.classList.add('opacity-0', 'translate-y-6', 'pointer-events-none');
        bar.setAttribute('inert', '');
      }
    };

    if (window.__simQuickJumpScrollHandler) {
      window.removeEventListener('scroll', window.__simQuickJumpScrollHandler);
      window.removeEventListener('resize', window.__simQuickJumpScrollHandler);
    }
    window.__simQuickJumpScrollHandler = syncQuickJumpVisibility;
    window.addEventListener('scroll', syncQuickJumpVisibility, { passive: true });
    window.addEventListener('resize', syncQuickJumpVisibility, { passive: true });
    syncQuickJumpVisibility();

    // Coordinate with #scroll-to-top-btn in scripts/ui-utils.js so floating buttons never collide.
    document.body.dataset.floatingNavActive = 'true';
    window.dispatchEvent(new CustomEvent('floating-nav-change'));
  }

  // Bind page controls
  if (searchInput && !searchInput.dataset.boundSimSearch) {
    searchInput.dataset.boundSimSearch = 'true';
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value || '';
      syncClearHint();
      syncSidebarSearchValue(searchQuery);
      renderCategories();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && searchInput.value) {
        e.preventDefault();
        e.stopPropagation();
        searchInput.value = '';
        searchQuery = '';
        syncClearHint();
        syncSidebarSearchValue('');
        renderCategories();
      }
    });
  }

  if (clearBtn && !clearBtn.dataset.boundSimSearch) {
    clearBtn.dataset.boundSimSearch = 'true';
    clearBtn.addEventListener('click', () => {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      searchQuery = '';
      syncClearHint();
      syncSidebarSearchValue('');
      renderCategories();
    });
  }

  document.querySelectorAll('.sim-filter-chip').forEach((chip) => {
    if (chip.dataset.boundSimFilter) return;
    chip.dataset.boundSimFilter = 'true';
    chip.addEventListener('click', () => {
      categoryFilter = chip.dataset.simCategoryFilter || 'all';
      if (categoryFilter === 'all') {
        expandedCategories.clear();
      } else {
        expandedCategories.add(categoryFilter);
      }
      updateChipStyles();
      renderCategories();
      if (categoryFilter !== 'all') {
        const target = document.getElementById(`sim-category-${categoryFilter}`);
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  });

  if (toggleAllBtn && !toggleAllBtn.dataset.boundToggleAll) {
    toggleAllBtn.dataset.boundToggleAll = 'true';
    toggleAllBtn.addEventListener('click', () => {
      const sections = Array.from(container.querySelectorAll('.section-accordion'));
      if (sections.length === 0) return;
      const allOpen = sections.every((sec) => sec.querySelector('button.section-toggle')?.getAttribute('aria-expanded') === 'true');
      sections.forEach((sec) => {
        const catId = sec.dataset.simCategorySection;
        if (allOpen) {
          if (catId) expandedCategories.delete(catId);
          setCategoryAccordionState(sec, false);
        } else {
          if (catId) expandedCategories.add(catId);
          setCategoryAccordionState(sec, true);
        }
      });
      syncToggleAllButton();
    });
  }

  // Keyboard `/` focuses search input
  if (!window.__simSearchKeyBound) {
    window.__simSearchKeyBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
      if (document.querySelector('.modal:not(.hidden)')) return;
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
      }
    });
  }

  // Listen to Shared Sidebar live search & category jump events
  if (!window.__simSidebarBridgeBound) {
    window.__simSidebarBridgeBound = true;
    window.addEventListener('sim-sidebar-search', (e) => {
      const nextQuery = String(e?.detail?.query ?? '');
      searchQuery = nextQuery;
      if (searchInput && searchInput.value !== nextQuery) {
        searchInput.value = nextQuery;
      }
      syncClearHint();
      renderCategories();
    });
    window.addEventListener('sim-sidebar-jump', (e) => {
      jumpToCategory(e?.detail?.categoryId);
    });
  }

  // Live refresh on simulation or gamification updates
  if (!window.__simProgressListenerBound) {
    window.__simProgressListenerBound = true;
    const refresh = () => renderCategories();
    window.addEventListener('sim-progress-updated', refresh);
    window.addEventListener('gamification-updated', refresh);
  }

  // Keep card link target aligned if viewport crosses the mobile/desktop breakpoint
  if (!window.__simViewportTargetBound && typeof window.matchMedia === 'function') {
    window.__simViewportTargetBound = true;
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const syncTargets = (e) => {
      const mobile = Boolean(e?.matches ?? mql.matches);
      document.querySelectorAll('.sim-card').forEach((card) => {
        applyCardTargetForViewport(card, mobile);
      });
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', syncTargets);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(syncTargets);
    }
  }

  // Initial sync & render
  initSimGamificationSync();
  updateChipStyles();
  renderCategories();
  mountQuickJumpBar();
}
