/**
 * Reusable mobile-first fullscreen interactive Chart.js zoom dialog.
 * Uses native <dialog> with closedby="any" (plus Safari fallback) and
 * pure helpers for label truncation, tooltip clamping, and config cloning.
 */

let activeZoomChart = null;
let activeZoomSourceCanvas = null;
let activeZoomThemeObserver = null;
let activeZoomScale = 1;

/**
 * Truncates long axis labels on narrow viewports with an ellipsis.
 * @param {unknown} label
 * @param {number} [maxLen=14]
 * @returns {string}
 */
export function formatMobileAxisLabel(label, maxLen = 14) {
    const str = String(label ?? '').trim();
    if (!str) return '';
    const limit = Math.max(2, Number(maxLen) || 14);
    if (str.length <= limit) return str;
    return `${str.slice(0, limit - 1)}…`;
}

/**
 * Clamps a floating DOM tooltip inside its chart container bounds.
 * @param {object} params
 * @returns {{left: number, top: number}}
 */
export function clampTooltipPosition({
    caretX = 0,
    caretY = 0,
    containerWidth = 320,
    containerHeight = 240,
    tooltipWidth = 180,
    tooltipHeight = 80,
    padding = 8
} = {}) {
    const safePadding = Math.max(0, Number(padding) || 0);
    const maxLeft = Math.max(safePadding, containerWidth - tooltipWidth - safePadding);
    const maxTop = Math.max(safePadding, containerHeight - tooltipHeight - safePadding);

    // Center horizontally around caretX, prefer placing above caretY with flip below
    let left = caretX - tooltipWidth / 2;
    let top = caretY - tooltipHeight - 12;

    if (top < safePadding) {
        top = caretY + 12;
    }

    left = Math.min(Math.max(left, safePadding), maxLeft);
    top = Math.min(Math.max(top, safePadding), maxTop);

    return {
        left: Math.round(left),
        top: Math.round(top)
    };
}

function cloneDatasetData(data) {
    if (!Array.isArray(data)) return [];
    return data.map((point) => {
        if (point && typeof point === 'object' && !(point instanceof Date)) {
            const cloned = { ...point };
            if (point.x instanceof Date) cloned.x = new Date(point.x.getTime());
            return cloned;
        }
        if (point instanceof Date) return new Date(point.getTime());
        return point;
    });
}

function cloneScaleConfig(scale = {}, { axis, isDark, textColor, gridColor, hasFullLabels }) {
    const next = { ...scale };

    if (axis === 'r') {
        next.angleLines = { ...(scale.angleLines || {}), color: gridColor };
        next.grid = { ...(scale.grid || {}), color: gridColor };
        next.pointLabels = {
            ...(scale.pointLabels || {}),
            color: textColor,
            font: {
                ...(scale.pointLabels?.font || {}),
                family: "'Kanit', sans-serif",
                size: 13,
                weight: '600'
            }
        };
        next.ticks = {
            ...(scale.ticks || {}),
            display: true,
            stepSize: 25,
            backdropColor: 'transparent',
            color: textColor,
            font: {
                ...(scale.ticks?.font || {}),
                size: 10
            }
        };
        if (next.suggestedMin === undefined) next.suggestedMin = 0;
        if (next.suggestedMax === undefined) next.suggestedMax = 100;
        return next;
    }

    if (scale.time) {
        next.time = {
            ...scale.time,
            displayFormats: scale.time.displayFormats ? { ...scale.time.displayFormats } : undefined
        };
    }

    if (scale.title) {
        next.title = {
            ...scale.title,
            color: textColor
        };
    }

    if (scale.grid) {
        next.grid = {
            ...scale.grid,
            color: gridColor
        };
    } else if (axis === 'y') {
        next.grid = { color: gridColor };
    }

    const nextTicks = {
        ...(scale.ticks || {}),
        color: textColor,
        font: {
            ...(scale.ticks?.font || {}),
            family: "'Kanit', sans-serif",
            size: 12
        }
    };

    // For horizontal bar charts where full labels were restored, avoid any truncation callback
    if (axis === 'y' && hasFullLabels && typeof nextTicks.callback === 'function') {
        delete nextTicks.callback;
    }
    delete nextTicks.maxTicksLimit;

    next.ticks = nextTicks;
    if (isDark && next.border) {
        next.border = { ...next.border, color: gridColor };
    }
    return next;
}

/**
 * Builds a non-mutating, fullscreen-optimized Chart.js v4 config from an existing chart instance.
 * @param {object} sourceChart
 * @param {{isDark?: boolean}} [opts]
 * @returns {object}
 */
export function buildExpandedChartConfig(sourceChart, { isDark = false } = {}) {
    if (!sourceChart) {
        throw new Error('sourceChart is required');
    }

    const type = sourceChart.config?.type || sourceChart.config?._config?.type || 'bar';
    const rawOptions = sourceChart.config?._config?.options || sourceChart.options || {};
    const sourceData = sourceChart.data || {};
    const hasFullLabels = Array.isArray(sourceChart.$fullLabels) && sourceChart.$fullLabels.length > 0;

    const labels = hasFullLabels
        ? [...sourceChart.$fullLabels]
        : (Array.isArray(sourceData.labels) ? [...sourceData.labels] : undefined);

    const datasets = Array.isArray(sourceData.datasets)
        ? sourceData.datasets.map((ds) => ({
            ...ds,
            data: cloneDatasetData(ds.data),
            backgroundColor: Array.isArray(ds.backgroundColor) ? [...ds.backgroundColor] : ds.backgroundColor,
            borderColor: Array.isArray(ds.borderColor) ? [...ds.borderColor] : ds.borderColor,
            pointRadius: type === 'line' ? Math.max(Number(ds.pointRadius) || 4, 4) : ds.pointRadius,
            pointHoverRadius: type === 'line' ? Math.max(Number(ds.pointHoverRadius) || 6, 7) : ds.pointHoverRadius
        }))
        : [];

    const textColor = isDark ? '#f3f4f6' : '#1f2937';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.12)';

    const sourceScales = rawOptions.scales || {};
    const scales = {};
    for (const [axis, scaleCfg] of Object.entries(sourceScales)) {
        if (!scaleCfg) continue;
        scales[axis] = cloneScaleConfig(scaleCfg, {
            axis,
            isDark,
            textColor,
            gridColor,
            hasFullLabels
        });
    }

    const showLegend = datasets.length > 1 || type === 'doughnut';
    const sourceTooltip = rawOptions.plugins?.tooltip || {};
    const sourceTooltipCallbacks = sourceTooltip.callbacks
        ? { ...sourceTooltip.callbacks }
        : undefined;

    if (hasFullLabels && sourceTooltipCallbacks) {
        // Restore full label on tooltip title when inline chart used truncated labels
        sourceTooltipCallbacks.title = (items) => {
            const first = items?.[0];
            if (!first) return '';
            return sourceChart.$fullLabels[first.dataIndex] ?? first.label ?? '';
        };
    }

    const nextOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 220 },
        indexAxis: rawOptions.indexAxis,
        interaction: rawOptions.interaction ? { ...rawOptions.interaction } : undefined,
        scales,
        plugins: {
            legend: {
                display: showLegend,
                position: 'bottom',
                labels: {
                    color: textColor,
                    font: { family: "'Kanit', sans-serif", size: 13 },
                    padding: 14,
                    usePointStyle: true
                }
            },
            tooltip: {
                enabled: true,
                external: undefined,
                backgroundColor: 'rgba(15, 23, 42, 0.94)',
                titleColor: '#f8fafc',
                bodyColor: '#e2e8f0',
                padding: 12,
                cornerRadius: 10,
                titleFont: { family: "'Kanit', sans-serif", size: 13 },
                bodyFont: { family: "'Sarabun', sans-serif", size: 13 },
                ...(sourceTooltipCallbacks ? { callbacks: sourceTooltipCallbacks } : {})
            }
        }
    };

    if (nextOptions.indexAxis === undefined) delete nextOptions.indexAxis;
    if (nextOptions.interaction === undefined) delete nextOptions.interaction;

    return {
        type,
        data: {
            ...(labels !== undefined ? { labels } : {}),
            datasets
        },
        options: nextOptions
    };
}

function destroyActiveZoomChart() {
    if (activeZoomChart) {
        try {
            activeZoomChart.destroy();
        } catch (err) {
            console.warn('Failed to destroy zoomed chart:', err);
        }
        activeZoomChart = null;
    }
}

export function computeCenteredScrollPosition({
    scrollWidth = 0,
    scrollHeight = 0,
    clientWidth = 0,
    clientHeight = 0
} = {}) {
    return {
        left: Math.max(0, Math.round((scrollWidth - clientWidth) / 2)),
        top: Math.max(0, Math.round((scrollHeight - clientHeight) / 2))
    };
}

function applyZoomScale(scale) {
    activeZoomScale = scale;
    const stage = document.getElementById('chart-zoom-stage');
    const dialog = document.getElementById('chart-zoom-dialog');
    const scrollEl = document.getElementById('chart-zoom-scroll');
    if (stage) {
        if (scale <= 1) {
            stage.style.width = '100%';
            stage.style.height = '100%';
        } else {
            const pct = `${Math.round(scale * 100)}%`;
            stage.style.width = pct;
            stage.style.height = pct;
        }
    }
    if (dialog) {
        dialog.querySelectorAll('[data-zoom-scale]').forEach((btn) => {
            const btnScale = Number(btn.dataset.zoomScale);
            const isActive = btnScale === scale;
            btn.setAttribute('aria-pressed', String(isActive));
            btn.className = isActive
                ? 'px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm cursor-pointer transition-colors'
                : 'px-2.5 py-1 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/80 dark:hover:bg-gray-700 cursor-pointer transition-colors';
        });
    }
    if (activeZoomChart) {
        activeZoomChart.resize();
    }
    if (scrollEl) {
        if (scale <= 1) {
            scrollEl.scrollLeft = 0;
            scrollEl.scrollTop = 0;
        } else {
            const centerScroll = () => {
                const { left, top } = computeCenteredScrollPosition({
                    scrollWidth: scrollEl.scrollWidth,
                    scrollHeight: scrollEl.scrollHeight,
                    clientWidth: scrollEl.clientWidth,
                    clientHeight: scrollEl.clientHeight
                });
                scrollEl.scrollLeft = left;
                scrollEl.scrollTop = top;
            };
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(centerScroll);
            } else {
                centerScroll();
            }
        }
    }
}

function ensureZoomThemeObserver() {
    if (activeZoomThemeObserver || typeof MutationObserver === 'undefined') return;
    activeZoomThemeObserver = new MutationObserver(() => {
        const dialog = document.getElementById('chart-zoom-dialog');
        if (!dialog || !dialog.open || !activeZoomChart) return;
        const isDark = document.documentElement.classList.contains('dark');
        const textColor = isDark ? '#f3f4f6' : '#1f2937';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.12)';
        const scales = activeZoomChart.options?.scales || {};
        if (scales.r) {
            if (scales.r.angleLines) scales.r.angleLines.color = gridColor;
            if (scales.r.grid) scales.r.grid.color = gridColor;
            if (scales.r.pointLabels) scales.r.pointLabels.color = textColor;
            if (scales.r.ticks) scales.r.ticks.color = textColor;
        }
        ['x', 'y'].forEach((axis) => {
            const s = scales[axis];
            if (!s) return;
            if (s.ticks) s.ticks.color = textColor;
            if (s.title) s.title.color = textColor;
            if (s.grid) s.grid.color = gridColor;
        });
        if (activeZoomChart.options?.plugins?.legend?.labels) {
            activeZoomChart.options.plugins.legend.labels.color = textColor;
        }
        activeZoomChart.update('none');
    });
    activeZoomThemeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
    });
}

function ensureChartZoomDialog() {
    let dialog = document.getElementById('chart-zoom-dialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'chart-zoom-dialog';
    dialog.className = 'chart-zoom-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'chart-zoom-title');

    dialog.innerHTML = `
        <div class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-4 py-3 sm:px-5 border-b border-gray-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 shrink-0">
            <div class="min-w-0 flex-1">
                <h1 id="chart-zoom-title" class="text-base sm:text-lg font-extrabold font-kanit text-gray-900 dark:text-white truncate">กราฟสถิติ</h1>
                <p id="chart-zoom-subtitle" class="text-xs text-gray-500 dark:text-gray-400 truncate hidden"></p>
            </div>
            <button type="button" id="chart-zoom-close-btn" autofocus aria-label="ปิดหน้าต่างกราฟเต็มจอ"
                class="sm:order-3 w-9 h-9 rounded-full flex items-center justify-center text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer font-bold shrink-0">✕</button>
            <div class="w-full sm:w-auto sm:order-2 flex justify-center sm:justify-end">
                <div class="inline-flex items-center gap-0.5 bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200/80 dark:border-slate-700" role="group" aria-label="ระดับการซูมกราฟ">
                    <button type="button" data-zoom-scale="1" aria-pressed="true" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-sm cursor-pointer transition-colors">100%</button>
                    <button type="button" data-zoom-scale="1.5" aria-pressed="false" class="px-2.5 py-1 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/80 dark:hover:bg-gray-700 cursor-pointer transition-colors">150%</button>
                    <button type="button" data-zoom-scale="2" aria-pressed="false" class="px-2.5 py-1 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200/80 dark:hover:bg-gray-700 cursor-pointer transition-colors">200%</button>
                </div>
            </div>
        </div>
        <div id="chart-zoom-scroll" class="flex-1 overflow-auto p-3 sm:p-5 bg-white dark:bg-slate-900">
            <div id="chart-zoom-stage" class="relative w-full h-full min-h-[300px]">
                <canvas id="chart-zoom-canvas"></canvas>
                <img id="chart-zoom-fallback-img" alt="กราฟขยายเต็มจอ" class="hidden max-w-none mx-auto" />
            </div>
        </div>
        <div class="px-4 py-2 sm:px-5 border-t border-gray-200/80 dark:border-slate-700/80 bg-gray-50/90 dark:bg-slate-800/70 text-[11px] text-gray-600 dark:text-gray-300 text-center shrink-0">
            แตะที่จุดหรือแท่งกราฟเพื่อดูค่าละเอียด • ใช้ปุ่ม 150% / 200% เพื่อซูมและเลื่อนดู
        </div>
    `;

    document.body.appendChild(dialog);

    const closeBtn = dialog.querySelector('#chart-zoom-close-btn');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => dialog.close());
    }

    dialog.querySelectorAll('[data-zoom-scale]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const nextScale = Number(btn.dataset.zoomScale) || 1;
            applyZoomScale(nextScale);
        });
    });

    // Safari fallback for closedby="any" light dismiss
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
            pressedOutside = isOutside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && isOutside(e)) {
                dialog.close();
            }
        });
    }

    dialog.addEventListener('close', () => {
        destroyActiveZoomChart();
        activeZoomSourceCanvas = null;
        dialog.returnValue = '';
        const fallbackImg = dialog.querySelector('#chart-zoom-fallback-img');
        const zoomCanvas = dialog.querySelector('#chart-zoom-canvas');
        if (fallbackImg) {
            fallbackImg.classList.add('hidden');
            fallbackImg.removeAttribute('src');
        }
        if (zoomCanvas) {
            zoomCanvas.classList.remove('hidden');
        }
    });

    ensureZoomThemeObserver();
    return dialog;
}

/**
 * Opens the native fullscreen interactive chart modal for the given canvas.
 * @param {string|HTMLCanvasElement} canvasOrId
 * @param {{title?: string, subtitle?: string}} [meta]
 * @returns {boolean}
 */
export function openChartZoom(canvasOrId, { title = 'กราฟสถิติ', subtitle = '' } = {}) {
    if (typeof Chart === 'undefined') return false;
    const sourceCanvas = typeof canvasOrId === 'string'
        ? document.getElementById(canvasOrId)
        : canvasOrId;

    if (!sourceCanvas || sourceCanvas.classList.contains('hidden')) return false;
    const sourceChart = Chart.getChart(sourceCanvas);
    if (!sourceChart) return false;

    const dialog = ensureChartZoomDialog();
    const titleEl = dialog.querySelector('#chart-zoom-title');
    const subtitleEl = dialog.querySelector('#chart-zoom-subtitle');
    const zoomCanvas = dialog.querySelector('#chart-zoom-canvas');
    const fallbackImg = dialog.querySelector('#chart-zoom-fallback-img');
    const scrollEl = dialog.querySelector('#chart-zoom-scroll');

    if (titleEl) titleEl.textContent = title || 'กราฟสถิติ';
    if (subtitleEl) {
        if (subtitle && String(subtitle).trim()) {
            subtitleEl.textContent = String(subtitle).trim();
            subtitleEl.classList.remove('hidden');
        } else {
            subtitleEl.textContent = '';
            subtitleEl.classList.add('hidden');
        }
    }

    activeZoomSourceCanvas = sourceCanvas;
    applyZoomScale(1);
    if (scrollEl) {
        scrollEl.scrollLeft = 0;
        scrollEl.scrollTop = 0;
    }

    if (!dialog.open) {
        dialog.showModal();
    }

    requestAnimationFrame(() => {
        if (!dialog.open || activeZoomSourceCanvas !== sourceCanvas) return;
        destroyActiveZoomChart();

        if (fallbackImg) {
            fallbackImg.classList.add('hidden');
            fallbackImg.removeAttribute('src');
        }
        if (zoomCanvas) {
            zoomCanvas.classList.remove('hidden');
        }

        const isDark = document.documentElement.classList.contains('dark');
        try {
            const zoomCtx = zoomCanvas.getContext('2d');
            const config = buildExpandedChartConfig(sourceChart, { isDark });
            activeZoomChart = new Chart(zoomCtx, config);
            if (activeZoomScale > 1) {
                activeZoomChart.resize();
            }
        } catch (err) {
            console.warn('Chart zoom reconstruction failed, falling back to snapshot image:', err);
            if (zoomCanvas) zoomCanvas.classList.add('hidden');
            if (fallbackImg && typeof sourceCanvas.toDataURL === 'function') {
                fallbackImg.src = sourceCanvas.toDataURL('image/png');
                fallbackImg.classList.remove('hidden');
            }
        }
    });

    return true;
}

/**
 * Enables or disables the expand button corresponding to a chart canvas.
 * @param {string} canvasId
 * @param {boolean} hasChart
 */
export function syncChartZoomTriggerState(canvasId, hasChart) {
    if (!canvasId || typeof document === 'undefined') return;
    const btn = document.querySelector(`[data-chart-zoom-trigger="${canvasId}"]`);
    if (!btn) return;
    btn.disabled = !hasChart;
    btn.setAttribute('aria-disabled', String(!hasChart));
    if (hasChart) {
        btn.classList.remove('opacity-40', 'cursor-not-allowed');
        btn.classList.add('cursor-pointer');
    } else {
        btn.classList.add('opacity-40', 'cursor-not-allowed');
        btn.classList.remove('cursor-pointer');
    }
}

/**
 * Idempotently binds expand button, double-click, and mobile empty-space tap
 * triggers for a chart canvas.
 * @param {string} canvasId
 * @param {{title?: string, getSubtitle?: () => string}} [meta]
 */
export function bindChartZoomTrigger(canvasId, { title = 'กราฟสถิติ', getSubtitle } = {}) {
    if (!canvasId || typeof document === 'undefined') return;
    const canvas = document.getElementById(canvasId);
    if (!canvas || canvas.dataset.zoomBound === 'true') return;
    canvas.dataset.zoomBound = 'true';

    const open = () => openChartZoom(canvasId, {
        title,
        subtitle: typeof getSubtitle === 'function' ? getSubtitle() : ''
    });

    const triggerBtn = document.querySelector(`[data-chart-zoom-trigger="${canvasId}"]`);
    if (triggerBtn) {
        triggerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (triggerBtn.disabled) return;
            open();
        });
    }

    canvas.addEventListener('dblclick', () => {
        open();
    });

    // On mobile, tapping empty canvas space opens fullscreen; tapping a data point shows tooltip.
    canvas.addEventListener('click', (e) => {
        if (window.innerWidth >= 640) return;
        if (typeof Chart === 'undefined') return;
        const chart = Chart.getChart(canvas);
        if (!chart) return;
        const elements = chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, false);
        if (!elements || elements.length === 0) {
            open();
        }
    });
}
