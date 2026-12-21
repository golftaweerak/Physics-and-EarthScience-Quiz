import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatMobileAxisLabel,
  clampTooltipPosition,
  buildExpandedChartConfig,
  computeCenteredScrollPosition,
} from '../scripts/chart-zoom.js';

const ROOT_DIR = path.resolve(process.cwd());
const readRepoFile = (relPath) => fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');

describe('chart-zoom pure helpers', () => {
  it('formatMobileAxisLabel truncates long Thai/English labels cleanly', () => {
    expect(formatMobileAxisLabel('ฟิสิกส์ ม.4', 14)).toBe('ฟิสิกส์ ม.4');
    expect(formatMobileAxisLabel('  กลศาสตร์  ', 14)).toBe('กลศาสตร์');
    expect(formatMobileAxisLabel('', 14)).toBe('');
    expect(formatMobileAxisLabel(null, 14)).toBe('');

    const longLabel = 'วิทยาศาสตร์โลกและอวกาศเพิ่มเติม';
    const truncated = formatMobileAxisLabel(longLabel, 13);
    expect(truncated.endsWith('…')).toBe(true);
    expect(truncated.length).toBe(13);
  });

  it('clampTooltipPosition keeps tooltips inside narrow mobile container bounds', () => {
    // Near left edge
    const leftClamped = clampTooltipPosition({
      caretX: 10,
      caretY: 120,
      containerWidth: 360,
      containerHeight: 256,
      tooltipWidth: 200,
      tooltipHeight: 80,
      padding: 8,
    });
    expect(leftClamped.left).toBe(8);
    expect(leftClamped.top).toBe(28);

    // Near right edge
    const rightClamped = clampTooltipPosition({
      caretX: 355,
      caretY: 120,
      containerWidth: 360,
      containerHeight: 256,
      tooltipWidth: 200,
      tooltipHeight: 80,
      padding: 8,
    });
    expect(rightClamped.left).toBe(152); // 360 - 200 - 8
    expect(rightClamped.top).toBe(28);

    // Near top edge flips below caretY
    const topFlipped = clampTooltipPosition({
      caretX: 180,
      caretY: 20,
      containerWidth: 360,
      containerHeight: 256,
      tooltipWidth: 160,
      tooltipHeight: 80,
      padding: 8,
    });
    expect(topFlipped.top).toBe(32); // 20 + 12

    // Near bottom edge stays inside container
    const bottomClamped = clampTooltipPosition({
      caretX: 180,
      caretY: 250,
      containerWidth: 360,
      containerHeight: 256,
      tooltipWidth: 160,
      tooltipHeight: 90,
      padding: 8,
    });
    expect(bottomClamped.top + 90).toBeLessThanOrEqual(248);
  });

  it('buildExpandedChartConfig clones data non-destructively, restores $fullLabels, and disables external tooltip', () => {
    const sourceDate = new Date('2026-12-10T10:00:00Z');
    const sourceChart = {
      $fullLabels: ['ฟิสิกส์พื้นฐาน ม.4', 'วิทยาศาสตร์โลกและอวกาศ'],
      config: {
        type: 'bar',
        _config: {
          options: {
            indexAxis: 'y',
            scales: {
              x: { beginAtZero: true, max: 100, grid: { color: 'rgba(0,0,0,0.1)' }, ticks: { color: '#333' } },
              y: { grid: { display: false }, ticks: { color: '#333', callback: (v) => `trunc:${v}` } },
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: false,
                external: () => {},
                callbacks: { label: (ctx) => `${ctx.raw}%` },
              },
            },
          },
        },
      },
      data: {
        labels: ['ฟิสิกส์พื้น…', 'วิทยาศาสตร์โ…'],
        datasets: [
          {
            label: 'คะแนนเฉลี่ย (%)',
            data: [{ x: sourceDate, y: 78.5, title: 'ชุดที่ 1' }],
            backgroundColor: ['rgba(59,130,246,0.7)'],
            borderColor: ['#3b82f6'],
          },
        ],
      },
      options: {},
    };

    const expanded = buildExpandedChartConfig(sourceChart, { isDark: true });
    expect(expanded.type).toBe('bar');
    expect(expanded.data.labels).toEqual(['ฟิสิกส์พื้นฐาน ม.4', 'วิทยาศาสตร์โลกและอวกาศ']);
    expect(expanded.options.indexAxis).toBe('y');
    expect(expanded.options.plugins.tooltip.enabled).toBe(true);
    expect(expanded.options.plugins.tooltip.external).toBeUndefined();
    expect(expanded.options.scales.y.ticks.callback).toBeUndefined();
    expect(expanded.options.scales.x.ticks.color).toBe('#f3f4f6');
    expect(expanded.options.plugins.tooltip.callbacks.title([{ dataIndex: 1 }])).toBe('วิทยาศาสตร์โลกและอวกาศ');

    // Mutating expanded config must not mutate source chart
    expanded.data.labels[0] = 'CHANGED';
    expanded.data.datasets[0].data[0].y = 10;
    expect(sourceChart.$fullLabels[0]).toBe('ฟิสิกส์พื้นฐาน ม.4');
    expect(sourceChart.data.datasets[0].data[0].y).toBe(78.5);
  });

  it('buildExpandedChartConfig upgrades radar charts with readable ticks and dark/light colors', () => {
    const radarSource = {
      $fullLabels: ['กลศาสตร์', 'ไฟฟ้า', 'คลื่น'],
      config: { type: 'radar' },
      data: {
        labels: ['กลศาสตร์', 'ไฟฟ้า', 'คลื่น'],
        datasets: [{ label: 'ความถนัด', data: [80, 60, 90] }],
      },
      options: {
        scales: {
          r: {
            angleLines: { color: '#ccc' },
            grid: { color: '#ccc' },
            pointLabels: { color: '#111', font: { size: 10 } },
            ticks: { display: false },
          },
        },
        plugins: { legend: { display: false } },
      },
    };

    const expandedLight = buildExpandedChartConfig(radarSource, { isDark: false });
    expect(expandedLight.options.scales.r.ticks.display).toBe(true);
    expect(expandedLight.options.scales.r.pointLabels.font.size).toBe(13);
    expect(expandedLight.options.scales.r.pointLabels.color).toBe('#1f2937');
  });

  it('computeCenteredScrollPosition centers zoomed chart scroll viewport cleanly', () => {
    expect(computeCenteredScrollPosition({ scrollWidth: 720, scrollHeight: 800, clientWidth: 360, clientHeight: 400 }))
      .toEqual({ left: 180, top: 200 });
    expect(computeCenteredScrollPosition({ scrollWidth: 300, scrollHeight: 300, clientWidth: 360, clientHeight: 400 }))
      .toEqual({ left: 0, top: 0 });
  });
});

describe('Profile charts & mobile UX contracts', () => {
  it('styles native <dialog> safely with scroll containment and backdrop rules', () => {
    const css = readRepoFile('styles/input.css');
    expect(css).toContain('dialog.chart-zoom-dialog[open]');
    expect(css).toContain('dialog.chart-zoom-dialog:modal');
    expect(css).toContain('overscroll-behavior: contain;');
    expect(css).toContain('dialog.chart-zoom-dialog::backdrop');
    expect(css).toContain('overflow: hidden;');
  });

  it('wires all 4 expand buttons, relative chart wrappers, and synced history default in profile.html', () => {
    const html = readRepoFile('profile.html');
    for (const id of [
      'skills-radar-chart',
      'score-trend-chart',
      'proficiency-history-chart',
      'subject-performance-chart',
    ]) {
      expect(html).toContain(`data-chart-zoom-trigger="${id}"`);
    }
    expect(html).toContain('<div class="h-64 relative"><canvas id="score-trend-chart"></canvas></div>');
    expect(html).toContain('<div class="h-64 relative"><canvas id="proficiency-history-chart"></canvas></div>');
    expect(html).toContain('<div class="h-64 relative"><canvas id="subject-performance-chart"></canvas></div>');
    expect(html).toMatch(/history-range-btn[^>]*active" data-range="all"/);
  });

  it('stats.js and profile.js preserve contracts and integrate zoom + mobile UX fixes', () => {
    const statsJs = readRepoFile('scripts/stats.js');
    expect(statsJs).toContain('bindChartZoomTrigger');
    expect(statsJs).toContain('syncChartZoomTriggerState');
    expect(statsJs).toContain('subjectChart.$fullLabels = labels;');

    const profileJs = readRepoFile('scripts/profile.js');
    expect(profileJs).toContain('latestAnalysisStats');
    expect(profileJs).toContain('totalQuestionsAnswered += answeredCount;');
    expect(profileJs).toContain('clampTooltipPosition');
    expect(profileJs).toContain('radarChart.$fullLabels = labels;');
    expect(profileJs).toContain('ยังไม่มีข้อมูลพัฒนาการในช่วงเวลานี้');
    expect(profileJs).toContain('export function formatThemeButtonLabel');
    expect(profileJs).toContain('syncProfileChartsTheme');
    expect(profileJs).toContain('radarChart.data.datasets[0].borderColor = themeColors.border;');
    expect(profileJs).toContain('observe(document.body');
  });
});
