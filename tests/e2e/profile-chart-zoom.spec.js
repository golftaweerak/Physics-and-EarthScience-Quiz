import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = process.env.QA_SCREENSHOT_DIR || '';
async function saveScreenshot(page, name, options = { fullPage: false }) {
  if (!SCREENSHOT_DIR) return;
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}`, ...options });
}

function buildSeedQuizState({ timestamp, correctCount, totalCount, subCategory, category }) {
  const shuffledQuestions = Array.from({ length: totalCount }, (_, i) => ({
    question: `คำถามทดสอบที่ ${i + 1}`,
    type: i % 2 === 0 ? 'mcq' : 'fill-in-number',
    answer: '1',
    subCategory: { main: subCategory, specific: [subCategory] },
  }));
  const userAnswers = shuffledQuestions.map((q, i) => ({
    question: q.question,
    isCorrect: i < correctCount,
    subCategory: q.subCategory,
    sourceQuizCategory: category,
  }));
  return {
    shuffledQuestions,
    userAnswers,
    currentQuestionIndex: totalCount,
    score: correctCount,
    isFinished: true,
    totalTimeSpent: totalCount * 12,
    lastAttemptTimestamp: timestamp,
  };
}

async function seedProfileHistory(page) {
  const now = Date.now();
  const twentyDaysAgo = now - 20 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

  await page.evaluate(
    ({ state1, state2 }) => {
      localStorage.setItem('quizState-phy_m4_ch2-1', JSON.stringify(state1));
      localStorage.setItem('quizState-phy_m4_ch7-1', JSON.stringify(state2));
      const existing = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
      localStorage.setItem('app_gamification_data', JSON.stringify({
        ...existing,
        inventory: Array.from(new Set([...(existing.inventory || []), 'theme_sakura'])),
        selectedTheme: null,
      }));
    },
    {
      state1: buildSeedQuizState({
        timestamp: thirtyDaysAgo,
        correctCount: 8,
        totalCount: 10,
        subCategory: 'บทที่ 2: การเคลื่อนที่แนวตรง',
        category: 'PhysicsM4',
      }),
      state2: buildSeedQuizState({
        timestamp: twentyDaysAgo,
        correctCount: 6,
        totalCount: 10,
        subCategory: 'บทที่ 7: การเคลื่อนที่แนวโค้ง',
        category: 'PhysicsM4',
      }),
    }
  );
}

test.describe('Profile Analysis charts & mobile fullscreen zoom', () => {
  test('mobile 390x844: renders all 4 charts, zooms interactively, syncs history pills & empty state', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./profile.html');
    await seedProfileHistory(page);
    await page.reload();
    const analysisTab = page.locator('[data-tab-target="analysis"]');
    await analysisTab.waitFor({ state: 'visible', timeout: 30000 });

    // Switch to Analysis tab (retry click briefly until initializeProfile attaches tab listener)
    await expect(async () => {
      await analysisTab.click();
      await expect(page.locator('#panel-analysis')).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 30000 });

    // Switch trend range to 'all' so 20–30 day old seeded quizzes are plotted
    await page.locator('.trend-range-btn[data-range="all"]').click();

    // Wait for all 4 canvases to be rendered by Chart.js
    const chartIds = [
      'skills-radar-chart',
      'score-trend-chart',
      'proficiency-history-chart',
      'subject-performance-chart',
    ];
    for (const id of chartIds) {
      await page.waitForFunction(
        (canvasId) => {
          const el = document.getElementById(canvasId);
          return Boolean(el && !el.classList.contains('hidden') && window.Chart?.getChart(el));
        },
        id,
        { timeout: 20000 }
      );
      await expect(page.locator(`[data-chart-zoom-trigger="${id}"]`)).toBeEnabled();
    }

    // Default history range button matches activeHistoryRange ('all')
    await expect(page.locator('.history-range-btn[data-range="all"]')).toHaveClass(/active/);
    await expect(page.locator('.history-range-btn[data-range="7"]')).not.toHaveClass(/active/);

    // Scroll to radar chart and capture mobile view
    await page.locator('#skills-radar-chart').scrollIntoViewIfNeeded();
    await saveScreenshot(page, 'mobile_analysis_charts.png');

    // Expand radar chart to fullscreen modal
    const radarCardBox = await page.locator('#skills-radar-chart').boundingBox();
    await page.locator('[data-chart-zoom-trigger="skills-radar-chart"]').click();

    const dialog = page.locator('dialog#chart-zoom-dialog');
    await expect(dialog).toHaveAttribute('open', '');

    await page.waitForFunction(() => {
      const c = document.getElementById('chart-zoom-canvas');
      return Boolean(c && window.Chart?.getChart(c));
    }, { timeout: 10000 });

    const zoomedCanvasBox = await page.locator('#chart-zoom-canvas').boundingBox();
    expect(zoomedCanvasBox.width).toBeGreaterThanOrEqual(radarCardBox.width);

    // Zoom scale pills resize stage (150% -> 200% -> 100%) and center scroll viewport
    const baseStageWidth = (await page.locator('#chart-zoom-stage').boundingBox()).width;
    await page.locator('button[data-zoom-scale="1.5"]').click();
    const scaled150Width = (await page.locator('#chart-zoom-stage').boundingBox()).width;
    expect(scaled150Width).toBeGreaterThan(baseStageWidth);

    await page.locator('button[data-zoom-scale="2"]').click();
    const scaled200Width = (await page.locator('#chart-zoom-stage').boundingBox()).width;
    expect(scaled200Width).toBeGreaterThan(scaled150Width);
    await page.waitForFunction(() => {
      const s = document.getElementById('chart-zoom-scroll');
      return Boolean(s && s.scrollLeft > 0 && s.scrollTop > 0);
    }, { timeout: 5000 });

    await page.locator('button[data-zoom-scale="1"]').click();
    await saveScreenshot(page, 'mobile_chart_fullscreen_modal.png');

    // Close via close button
    await page.locator('#chart-zoom-close-btn').click();
    await expect(dialog).not.toHaveAttribute('open', '');

    // Expand subject performance chart -> verify full untruncated labels + Escape closes
    await page.locator('[data-chart-zoom-trigger="subject-performance-chart"]').click();
    await expect(dialog).toHaveAttribute('open', '');
    await page.waitForFunction(() => {
      const c = document.getElementById('chart-zoom-canvas');
      return Boolean(c && window.Chart?.getChart(c));
    }, { timeout: 10000 });
    const fullLabelsInModal = await page.evaluate(() => {
      const chart = window.Chart.getChart(document.getElementById('chart-zoom-canvas'));
      return chart?.data?.labels || [];
    });
    expect(fullLabelsInModal.length).toBeGreaterThan(0);
    expect(fullLabelsInModal.some((lbl) => String(lbl).endsWith('…'))).toBe(false);

    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');

    // Switching shop theme immediately updates radar chart borderColor without reload
    const radarColorBefore = await page.evaluate(() => {
      return window.Chart.getChart(document.getElementById('skills-radar-chart'))?.data?.datasets?.[0]?.borderColor;
    });
    await page.locator('#edit-theme-btn').click();
    await page.locator('.theme-option[data-theme="theme-sakura"]').click();
    await page.waitForFunction((prev) => {
      const next = window.Chart.getChart(document.getElementById('skills-radar-chart'))?.data?.datasets?.[0]?.borderColor;
      return Boolean(next && next !== prev);
    }, radarColorBefore, { timeout: 5000 });
    await expect(page.locator('#edit-theme-btn')).toContainText('ซากุระ');

    // Switch history range to '7' (seeded data is 20–30 days old -> empty state + disabled expand btn)
    await page.locator('.history-range-btn[data-range="7"]').click();
    await expect(page.locator('.history-range-btn[data-range="7"]')).toHaveClass(/active/);
    await expect(page.locator('#proficiency-history-chart')).toHaveClass(/hidden/);
    await expect(page.locator('[data-chart-zoom-trigger="proficiency-history-chart"]')).toBeDisabled();

    // Filter out benign Firebase/network messages if any; fail on real JS errors
    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
    expect(
      consoleErrors.filter((e) => !e.includes('favicon') && !e.includes('firestore')),
      `Console errors: ${consoleErrors.join('\n')}`
    ).toHaveLength(0);
  });

  test('desktop 1280x800: opens score-trend fullscreen chart cleanly with zero errors', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('./profile.html');
    await seedProfileHistory(page);
    await page.reload();
    const analysisTab = page.locator('[data-tab-target="analysis"]');
    await analysisTab.waitFor({ state: 'visible', timeout: 30000 });

    await expect(async () => {
      await analysisTab.click();
      await expect(page.locator('#panel-analysis')).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 30000 });

    // Wait for analysis tab to finish initializing before switching trend range
    await page.waitForFunction(() => {
      const el = document.getElementById('subject-performance-chart');
      return Boolean(el && window.Chart?.getChart(el));
    }, { timeout: 20000 });

    // Toggle trend range to 'all' so both seeded quizzes appear
    await page.locator('.trend-range-btn[data-range="all"]').click();
    await page.waitForFunction(() => {
      const el = document.getElementById('score-trend-chart');
      return Boolean(el && !el.classList.contains('hidden') && window.Chart?.getChart(el));
    }, { timeout: 10000 });

    await page.locator('[data-chart-zoom-trigger="score-trend-chart"]').click();
    const dialog = page.locator('dialog#chart-zoom-dialog');
    await expect(dialog).toHaveAttribute('open', '');
    await page.waitForFunction(() => {
      const c = document.getElementById('chart-zoom-canvas');
      return Boolean(c && window.Chart?.getChart(c));
    }, { timeout: 10000 });

    await page.locator('#chart-zoom-close-btn').click();
    await expect(dialog).not.toHaveAttribute('open', '');
    expect(pageErrors).toHaveLength(0);
  });
});
