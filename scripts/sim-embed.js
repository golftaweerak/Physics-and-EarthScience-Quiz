import { findSimByKey, resolveSimAsset, DIAGRAM_EMBED_CATEGORIES } from './sims-catalog.js';
import { isAllowedSimOrigin, registerActiveSimEmbedContext, unregisterActiveSimEmbedContext } from './sim-gamification-sync.js';
import { escapeHtml } from './utils.js';

const ALLOWED_SIM_ORIGIN = 'https://golftaweerak.github.io';
const KNOWN_SHOP_THEMES = ['ocean', 'midnight', 'forest', 'sunset', 'berry', 'sakura'];
const MIN_EMBED_HEIGHT = 320;
const MAX_EMBED_HEIGHT = 560;
// Fallback delay before hiding the loader when the lab never posts `gg:sim:ready`.
const LOADER_FALLBACK_MS = 4000;

// Tracks active iframe cleanup callbacks without leaking DOM references.
const iframeCleanupMap = new WeakMap();

/**
 * Reads active color mode and optional shop theme from document classes.
 * @returns {{ colorMode: 'dark' | 'light', shopTheme: string | null }}
 */
function readCurrentThemeState() {
  const root = document.documentElement;
  const body = document.body;
  const colorMode = root?.classList?.contains('dark') ? 'dark' : 'light';
  let shopTheme = null;
  for (const name of KNOWN_SHOP_THEMES) {
    if (root?.classList?.contains(`theme-${name}`) || body?.classList?.contains(`theme-${name}`)) {
      shopTheme = name;
      break;
    }
  }
  return { colorMode, shopTheme };
}

/**
 * Validates whether a question's optional `sim` object can be rendered safely.
 * @param {any} sim
 * @returns {boolean}
 */
export function isValidSimConfig(sim) {
  if (!sim || typeof sim !== 'object') return false;
  if (typeof sim.lab !== 'string' || !sim.lab.trim()) return false;
  const entry = findSimByKey(sim.lab);
  return Boolean(entry && entry.standaloneUrl);
}

/**
 * Builds canonical `?embed=1` iframe URL and standalone full-screen URL for a sim config.
 * Preserves exact CamelCase URLs (e.g. `SphericalAstronomy`) and strips duplicate `embed` params.
 * @param {{ lab: string, query?: string, caption?: string }} sim
 * @param {{ colorMode?: 'dark' | 'light' | null, shopTheme?: string | null }} [themeOverride]
 * @returns {{ entry: object, embedUrl: string, fullUrl: string } | null}
 */
export function buildSimUrls(sim, themeOverride = {}) {
  if (!isValidSimConfig(sim)) return null;
  const entry = findSimByKey(sim.lab);
  const rawQuery = typeof sim.query === 'string' ? sim.query.trim().replace(/^\?/, '') : '';

  const fullParams = new URLSearchParams(rawQuery);
  fullParams.delete('embed');

  const embedParams = new URLSearchParams(fullParams.toString());
  // Physics labs: always force the 2D Diagram view inside the quiz iframe (0 WebGL contexts).
  if (DIAGRAM_EMBED_CATEGORIES.has(entry.category)) {
    embedParams.set('view', 'diagram');
  }
  const detectedTheme = readCurrentThemeState();
  const colorMode = themeOverride.colorMode || detectedTheme.colorMode;
  const shopTheme = themeOverride.shopTheme !== undefined ? themeOverride.shopTheme : detectedTheme.shopTheme;

  if (colorMode && !embedParams.has('theme')) {
    embedParams.set('theme', colorMode);
  }
  if (shopTheme && !embedParams.has('shop')) {
    embedParams.set('shop', shopTheme);
  }

  const fullQs = fullParams.toString();
  const embedQs = embedParams.toString();

  return {
    entry,
    fullUrl: `${entry.standaloneUrl}${fullQs ? `?${fullQs}` : ''}`,
    embedUrl: `${entry.standaloneUrl}?embed=1${embedQs ? `&${embedQs}` : ''}`,
  };
}

/**
 * Releases an active simulation iframe immediately (sets src to about:blank, removes node & listeners).
 * @param {HTMLIFrameElement | null | undefined} iframe
 */
export function teardownIframe(iframe) {
  if (!iframe) return;
  const cleanup = iframeCleanupMap.get(iframe);
  if (typeof cleanup === 'function') {
    iframeCleanupMap.delete(iframe);
    cleanup();
  }
  try {
    iframe.src = 'about:blank';
  } catch {
    // Ignore restricted navigation errors in jsdom/sandboxes
  }
  if (iframe.parentNode) {
    iframe.parentNode.removeChild(iframe);
  }
}

/**
 * Collapses and tears down every mounted simulation iframe inside `root`.
 * Called on question navigation, reset, review re-render, and screen switches.
 * @param {ParentNode | Document | null | undefined} root
 */
export function teardownSimEmbeds(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('iframe.sim-embed-iframe').forEach((iframe) => {
    teardownIframe(iframe);
  });
  root.querySelectorAll('.sim-embed-card').forEach((card) => {
    const stage = card.querySelector('.sim-embed-stage');
    if (stage) {
      stage.classList.add('hidden');
      const loader = stage.querySelector('.sim-embed-loader');
      if (loader) loader.classList.add('hidden');
    }
    const toggleBtn = card.querySelector('[data-sim-toggle]');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', 'false');
      const label = toggleBtn.querySelector('[data-sim-toggle-label]');
      if (label) label.textContent = 'เปิดจำลองประกอบเฉลย';
    }
  });
}

/**
 * Builds a lightweight click-to-launch preview card (0 iframes / 0 WebGL before click).
 * Returns `null` (0 DOM) when `isRemedial` is true or when `sim` is invalid.
 * @param {{ lab: string, query?: string, caption?: string } | null | undefined} sim
 * @param {{ basePath?: string, isRemedial?: boolean }} [options]
 * @returns {HTMLElement | null}
 */
export function createSimEmbedCard(sim, { isRemedial = false } = {}) {
  if (isRemedial || !isValidSimConfig(sim)) return null;

  const built = buildSimUrls(sim);
  if (!built) return null;

  const { entry, fullUrl } = built;
  const iconUrl = resolveSimAsset(entry.icon);
  const captionText = typeof sim.caption === 'string' && sim.caption.trim()
    ? sim.caption.trim()
    : entry.descriptionTh;

  const card = document.createElement('div');
  card.className = 'sim-embed-card mt-4 p-3.5 sm:p-4 rounded-2xl bg-indigo-50/75 dark:bg-slate-900/75 border border-indigo-200/80 dark:border-cyan-500/30 shadow-sm text-left';
  card.dataset.simLab = entry.labKey;

  card.innerHTML = `
    <div class="flex items-start gap-3">
      <div class="shrink-0 h-11 w-11 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200/70 dark:border-slate-700 p-1.5 flex items-center justify-center overflow-hidden shadow-xs">
        <img src="${escapeHtml(iconUrl)}" alt="${escapeHtml(entry.titleTh)}" class="no-zoom h-full w-full object-contain" data-no-zoom="true">
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold font-kanit bg-indigo-600/10 text-indigo-700 dark:bg-cyan-400/15 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-400/25">
            ห้องปฏิบัติการจำลองประกอบเฉลย
          </span>
          <span class="text-xs font-bold font-kanit text-slate-800 dark:text-slate-100 truncate">
            ${escapeHtml(entry.shortTitleTh || entry.titleTh)}
          </span>
        </div>
        <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed mt-1">
          ${escapeHtml(captionText)}
        </p>
      </div>
    </div>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" data-sim-toggle aria-expanded="false"
        class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold font-kanit text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-cyan-600 dark:hover:bg-cyan-500 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer">
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" />
        </svg>
        <span data-sim-toggle-label>เปิดจำลองประกอบเฉลย</span>
      </button>
      <a data-sim-external href="${escapeHtml(fullUrl)}" target="_blank" rel="noopener noreferrer"
        class="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold font-kanit text-indigo-700 dark:text-cyan-300 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-indigo-200 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500">
        <span>เปิดเต็มจอในแท็บใหม่</span>
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </a>
    </div>
    <div class="sim-embed-stage hidden mt-3 relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950">
      <div class="sim-embed-loader hidden absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-100/95 dark:bg-slate-950/95 text-slate-600 dark:text-slate-300 text-xs font-kanit">
        <span class="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" aria-hidden="true"></span>
        <span>กำลังโหลดห้องปฏิบัติการจำลอง...</span>
      </div>
    </div>
  `;

  const toggleBtn = card.querySelector('[data-sim-toggle]');
  const toggleLabel = card.querySelector('[data-sim-toggle-label]');
  const stage = card.querySelector('.sim-embed-stage');
  const loader = card.querySelector('.sim-embed-loader');

  if (toggleBtn && stage) {
    toggleBtn.addEventListener('click', () => {
      const activeIframe = stage.querySelector('iframe.sim-embed-iframe');
      if (activeIframe) {
        teardownIframe(activeIframe);
        stage.classList.add('hidden');
        if (loader) loader.classList.add('hidden');
        toggleBtn.setAttribute('aria-expanded', 'false');
        if (toggleLabel) toggleLabel.textContent = 'เปิดจำลองประกอบเฉลย';
        return;
      }

      const freshUrls = buildSimUrls(sim);
      if (!freshUrls) return;

      stage.classList.remove('hidden');
      if (loader) loader.classList.remove('hidden');

      const iframe = document.createElement('iframe');
      iframe.className = 'sim-embed-iframe w-full h-[380px] sm:h-[440px] block border-0';
      iframe.loading = 'lazy';
      iframe.setAttribute('allow', 'fullscreen');
      iframe.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      iframe.title = `${entry.titleTh} — ห้องปฏิบัติการจำลองประกอบเฉลย`;

      let loaderFallbackTimer = null;
      const hideLoader = () => {
        if (loaderFallbackTimer) {
          clearTimeout(loaderFallbackTimer);
          loaderFallbackTimer = null;
        }
        if (loader) loader.classList.add('hidden');
      };
      // Keep the loader until the lab app signals `gg:sim:ready` (avoids flashing the pre-JS 3D markup);
      // fall back to hiding shortly after the document `load` event.
      const handleLoad = () => {
        if (loaderFallbackTimer) clearTimeout(loaderFallbackTimer);
        loaderFallbackTimer = setTimeout(hideLoader, LOADER_FALLBACK_MS);
      };
      iframe.addEventListener('load', handleLoad);

      const handleMessage = (event) => {
        if (!isAllowedSimOrigin(event.origin) || event.source !== iframe.contentWindow) return;
        const data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'gg:sim:ready' || data.type === 'gg:sim:resize') {
          const rawHeight = Number(data.height ?? data.preferredHeight);
          if (Number.isFinite(rawHeight)) {
            const clamped = Math.max(MIN_EMBED_HEIGHT, Math.min(MAX_EMBED_HEIGHT, Math.round(rawHeight)));
            iframe.style.height = `${clamped}px`;
          }
          hideLoader();
        }
      };
      window.addEventListener('message', handleMessage);

      let themeObserver = null;
      if (typeof MutationObserver === 'function' && document.documentElement) {
        themeObserver = new MutationObserver(() => {
          if (!iframe.contentWindow) return;
          const { colorMode, shopTheme } = readCurrentThemeState();
          try {
            iframe.contentWindow.postMessage(
              { type: 'gg:quiz:theme', colorMode, shopTheme },
              ALLOWED_SIM_ORIGIN
            );
          } catch {
            // Ignore cross-origin frame teardown races
          }
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      }

      iframeCleanupMap.set(iframe, () => {
        unregisterActiveSimEmbedContext(iframe.contentWindow);
        iframe.removeEventListener('load', handleLoad);
        if (loaderFallbackTimer) {
          clearTimeout(loaderFallbackTimer);
          loaderFallbackTimer = null;
        }
        window.removeEventListener('message', handleMessage);
        if (themeObserver) {
          themeObserver.disconnect();
          themeObserver = null;
        }
      });

      stage.appendChild(iframe);
      if (iframe.contentWindow) {
        registerActiveSimEmbedContext(iframe.contentWindow, {
          lab: entry.slug,
          questionId: card.dataset.simQuestionId || `${entry.slug}:embed`,
          isRemedial: false,
        });
      }
      iframe.src = freshUrls.embedUrl;

      toggleBtn.setAttribute('aria-expanded', 'true');
      if (toggleLabel) toggleLabel.textContent = 'พับปิดจำลอง';
    });
  }

  return card;
}
