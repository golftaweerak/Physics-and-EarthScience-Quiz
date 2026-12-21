import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = process.env.QA_SCREENSHOT_DIR || '';
async function saveScreenshot(page, name, options = { fullPage: false }) {
  if (!SCREENSHOT_DIR) return;
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}`, ...options });
}

const SAMPLE_DIAGRAM_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="240" viewBox="0 0 520 240">
    <rect width="520" height="240" fill="#ffffff"/>
    <line x1="60" y1="200" x2="480" y2="200" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="60" y1="200" x2="60" y2="30" stroke="#1e293b" stroke-width="2.5"/>
    <polyline points="60,190 160,140 260,140 380,60 470,40" fill="none" stroke="#2563eb" stroke-width="3"/>
    <text x="270" y="226" font-family="sans-serif" font-size="14" fill="#334155">Time t (s)</text>
    <text x="16" y="120" font-family="sans-serif" font-size="14" fill="#334155" transform="rotate(-90 16 120)">Velocity v (m/s)</text>
    <text x="180" y="55" font-family="sans-serif" font-size="15" font-weight="bold" fill="#0f172a">v-t Graph (Slope = Acceleration)</text>
  </svg>`
)}`;

async function seedCustomUxQuiz(page, singleQuestion = false) {
  const customId = 'custom_ux_test';
  const q1 = {
    question: `พิจารณาสมการการเคลื่อนที่และกราฟด้านล่างนี้\n$$v^2 = u^2 + 2as + \\frac{1}{2}a_1t_1^2 + \\frac{1}{2}a_2t_2^2 + \\frac{1}{2}a_3t_3^2 + \\Delta x_1 + \\Delta x_2 + \\Delta x_3$$\n<img src="${SAMPLE_DIAGRAM_SVG}" alt="กราฟความเร็วกับเวลา (v-t)" />`,
    options: [
      `<img src="${SAMPLE_DIAGRAM_SVG}" alt="ตัวเลือกกราฟ ก" class="max-h-20" /> 2 m/s²`,
      '4 m/s²',
      '6 m/s²',
      '8 m/s²',
    ],
    answer: '4 m/s²',
    hint: 'หาความชันของเส้นกราฟ v-t',
    explanation: 'ความเร่งหาได้จากความชันของกราฟ\n$$a = \\frac{\\Delta v}{\\Delta t} = 4\\,\\text{m/s}^2$$',
  };
  const q2 = {
    question: 'ข้อที่ 2: จงเติมค่าที่น้อยกว่า 5 (ทดสอบ Enter และ Escape)',
    type: 'fill-in',
    answer: '3',
    explanation: 'คำตอบตัวอย่างคือ 3',
  };
  const quizObj = {
    customId,
    title: 'ทดสอบ UX/UI ฟิสิกส์',
    description: 'ชุดทดสอบ Lightbox, สมการยาว และเครื่องคิดเลข',
    questions: singleQuestion ? [q1] : [q1, q2],
  };

  await page.evaluate(({ id, quiz }) => {
    localStorage.setItem('customQuizzesList', JSON.stringify([quiz]));
    localStorage.removeItem(`quizState-${id}`);
  }, { id: customId, quiz: quizObj });

  return customId;
}

test.describe('5-Point UX/UI Ergonomics Upgrade', () => {
  test('mobile 390x844: image lightbox, math scroll hint, docked calculator, and comparison feedback', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./index.html');
    const customId = await seedCustomUxQuiz(page, false);

    await page.goto(`./quiz/index.html?id=${customId}`);
    await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
    const startBtn = page.locator('#start-btn');
    if (await startBtn.isVisible().catch(() => false)) {
      await startBtn.click();
    }
    await expect(page.locator('#quiz-screen')).toBeVisible();

    // Ensure Q1 (with image + long KaTeX) is displayed first regardless of shuffle
    const hasImgOnFirst = await page.locator('#question img').count();
    if (hasImgOnFirst === 0) {
      await page.locator('#skip-btn').click();
    }

    // 1. Tap-to-Zoom Image Lightbox (question + Paper Mat + Zoom Dock)
    const zoomBadge = page.locator('#question .zoomable-img-badge').first();
    await expect(zoomBadge).toBeVisible({ timeout: 10000 });
    await zoomBadge.click();

    const imgDialog = page.locator('dialog#image-lightbox-dialog');
    await expect(imgDialog).toHaveAttribute('open', '');
    await saveScreenshot(page, 'mobile_quiz_image_lightbox.png');

    // Bottom zoom dock (+ -> 150%, reset -> 100%)
    await page.locator('#image-lightbox-zoom-in-btn').click();
    await expect(page.locator('#image-lightbox-zoom-reset-btn')).toHaveText('150%');
    await page.locator('#image-lightbox-zoom-reset-btn').click();
    await expect(page.locator('#image-lightbox-zoom-reset-btn')).toHaveText('100%');

    // Paper Mat contrast toggle (white <-> dark) with visible active highlight
    const bgToggle = page.locator('#image-lightbox-bg-toggle-btn');
    await expect(bgToggle).toHaveAttribute('aria-pressed', 'false');
    await bgToggle.click();
    await expect(bgToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(bgToggle).toHaveClass(/bg-indigo-600/);
    await bgToggle.click();
    await expect(bgToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(bgToggle).not.toHaveClass(/bg-indigo-600/);

    await page.locator('#image-lightbox-close-btn').click();
    await expect(imgDialog).not.toHaveAttribute('open', '');

    // 1b. Choice-image safe zoom badge MUST NOT trigger answer submission
    const choiceBadge = page.locator('#options .zoomable-choice-badge').first();
    await expect(choiceBadge).toBeVisible({ timeout: 10000 });
    await choiceBadge.click();
    await expect(imgDialog).toHaveAttribute('open', '');
    await expect(page.locator('#feedback')).toBeHidden();
    await page.locator('#image-lightbox-close-btn').click();
    await expect(imgDialog).not.toHaveAttribute('open', '');

    // 2. KaTeX Scroll Hint detection on long equation
    await page.waitForFunction(() => {
      const blocks = Array.from(document.querySelectorAll('#question .katex-display'));
      return blocks.length > 0 && blocks.some((b) => b.classList.contains('katex-is-overflowing'));
    }, { timeout: 15000 });

    // 3. Mobile Docked Bottom-Sheet Calculator
    await page.locator('#calculator-toggle-btn').click();
    const calcModal = page.locator('#scientific-calculator-modal');
    await expect(calcModal).toBeVisible({ timeout: 20000 });
    await expect(calcModal).toHaveClass(/calc-docked/);
    await expect(page.locator('body')).toHaveClass(/calc-docked-open/);
    await page.waitForFunction(() => {
      const el = document.getElementById('scientific-calculator-modal');
      return el && getComputedStyle(el).opacity === '1';
    }, { timeout: 5000 });
    // Floating action bar MUST stay lifted above the docked calculator
    const actionBox = await page.locator('#action-buttons').boundingBox();
    const calcBox = await calcModal.boundingBox();
    expect(actionBox).not.toBeNull();
    expect(calcBox).not.toBeNull();
    expect(actionBox.y + actionBox.height).toBeLessThanOrEqual(calcBox.y + 4);
    await saveScreenshot(page, 'mobile_quiz_docked_calc.png');

    // Toggle to floating and back to docked
    const dockToggle = page.locator('#calc-dock-toggle');
    await dockToggle.click();
    await expect(calcModal).not.toHaveClass(/calc-docked/);
    await expect(page.locator('body')).not.toHaveClass(/calc-docked-open/);

    await dockToggle.click();
    await expect(calcModal).toHaveClass(/calc-docked/);
    await expect(page.locator('body')).toHaveClass(/calc-docked-open/);

    // Close calculator -> removes body padding class
    await page.locator('#calc-close').click();
    await expect(page.locator('body')).not.toHaveClass(/calc-docked-open/);

    // 4. Answer wrong -> Scannable 2-column comparison bar (use text-only wrong option '6 m/s²')
    const wrongBtn = page.locator('#options .option-btn', { hasText: '6 m/s²' }).first();
    await wrongBtn.click();
    const feedback = page.locator('#feedback');
    await expect(feedback).toBeVisible();
    await expect(feedback).toContainText('คำตอบของคุณ');
    await expect(feedback).toContainText('คำตอบที่ถูกต้อง');
    const feedbackMaxHeight = await page.locator('.feedback-content').evaluate((el) => getComputedStyle(el).maxHeight);
    expect(feedbackMaxHeight).toBe('none');

    // 5. Move to fill-in question, open calculator, type '< 5', press Enter while calculator is open
    await page.locator('#next-btn').click();
    const fillInput = page.locator('#fill-in-answer');
    await expect(fillInput).toBeVisible({ timeout: 5000 });
    await page.locator('#calculator-toggle-btn').click();
    await expect(calcModal).toBeVisible({ timeout: 10000 });
    await fillInput.click();
    await fillInput.fill('< 5');
    await page.keyboard.press('Enter');
    await expect(feedback).toBeVisible();
    await expect(feedback).toContainText('< 5');
    await page.locator('#calc-close').click();

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
  });

  test('desktop 1280x800: keyboard shortcuts (1, Enter, C) and profile tabbed quests + Smart Focus + Sakura theme', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('./index.html');
    const customId = await seedCustomUxQuiz(page);

    // 1. Desktop keyboard shortcuts on quiz
    await page.goto(`./quiz/index.html?id=${customId}`);
    await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
    const startBtn = page.locator('#start-btn');
    if (await startBtn.isVisible().catch(() => false)) {
      await page.keyboard.press('Enter');
    }
    await expect(page.locator('#quiz-screen')).toBeVisible();
    await expect(page.locator('#question-counter')).toContainText('1 / 2');

    // Ensure MCQ question is shown first regardless of shuffle before pressing '1'
    if (await page.locator('#fill-in-answer').isVisible().catch(() => false)) {
      await page.locator('#skip-btn').click();
      await expect(page.locator('#options .option-btn').first()).toBeVisible();
    }

    // Press '1' to select first option
    await page.keyboard.press('1');
    await expect(page.locator('#feedback')).toBeVisible();

    // Press 'Enter' to advance to next question (skip back or advance depending on index)
    await page.keyboard.press('Enter');
    await expect(page.locator('#question-counter')).toContainText('/ 2');

    // Press 'c' to open calculator
    await page.keyboard.press('c');
    await expect(page.locator('#scientific-calculator-modal')).toBeVisible({ timeout: 20000 });

    // 2. Profile Aurora Hero Header & Balanced Smart Focus (Desktop Dark Mode first)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('./profile.html');
    await page.evaluate(() => {
      localStorage.setItem('theme', 'dark');
      const existing = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
      localStorage.setItem('app_gamification_data', JSON.stringify({
        ...existing,
        displayName: 'Taweerak Thunphuttha',
        selectedTheme: null,
        physicsTrackXP: 1054,
        earthTrackXP: 1620,
        posnEarthTrackXP: 130,
        posnAstroTrackXP: 466,
      }));
      localStorage.setItem('quizState-phy_m4_ch2-1', JSON.stringify({
        shuffledQuestions: [{ question: 'q1', subCategory: { main: 'บทที่ 2: การเคลื่อนที่แนวตรง', specific: ['บทที่ 2'] } }],
        userAnswers: [{ question: 'q1', isCorrect: false, subCategory: { main: 'บทที่ 2: การเคลื่อนที่แนวตรง', specific: ['บทที่ 2'] }, sourceQuizCategory: 'PhysicsM4' }],
        currentQuestionIndex: 1,
        score: 0,
        isFinished: true,
        totalTimeSpent: 15,
        lastAttemptTimestamp: Date.now(),
      }));
    });
    await page.reload();
    await page.locator('#dashboard-smart-focus-card').waitFor({ state: 'visible', timeout: 20000 });
    await expect(page.locator('.profile-aurora-hero')).toBeVisible();
    await expect(page.locator('#dashboard-weakest-acc-badge')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#dashboard-weakest-acc-badge')).toContainText('0%');

    // Verify Smart Focus sits in the right column (same X band as quest panel)
    const questBox = await page.locator('#quest-panel-daily').boundingBox();
    const focusBox = await page.locator('#dashboard-smart-focus-card').boundingBox();
    expect(Math.abs(focusBox.x - questBox.x)).toBeLessThan(8);
    expect(focusBox.y).toBeGreaterThan(questBox.y);

    await saveScreenshot(page, 'desktop_profile_aurora_header.png', { fullPage: true });

    // Switch quest sub-tabs: weekly -> monthly -> daily
    await page.locator('[data-quest-tab="weekly"]').click();
    await expect(page.locator('#quest-panel-weekly')).toBeVisible();
    await expect(page.locator('#quest-panel-daily')).toHaveClass(/hidden/);

    await page.locator('[data-quest-tab="monthly"]').click();
    await expect(page.locator('#quest-panel-monthly')).toBeVisible();

    await page.locator('[data-quest-tab="daily"]').click();
    await expect(page.locator('#quest-panel-daily')).toBeVisible();

    // Verify Sakura theme still applies cleanly on mobile 375px with full-width quest tabs & real theme label
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => {
      localStorage.setItem('theme', 'light');
      const existing = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
      localStorage.setItem('app_gamification_data', JSON.stringify({
        ...existing,
        selectedTheme: 'theme-sakura',
        ownedThemes: ['theme-sakura'],
      }));
    });
    await page.reload();
    await page.locator('#dashboard-smart-focus-card').waitFor({ state: 'visible', timeout: 20000 });
    await expect(page.locator('html')).toHaveClass(/theme-sakura/);
    await expect(page.locator('#edit-theme-btn')).toContainText('ซากุระ');
    const questTablistBox = await page.locator('[aria-label="ประเภทภารกิจ"]').boundingBox();
    const mobileFocusBox = await page.locator('#dashboard-smart-focus-card').boundingBox();
    expect(Math.abs(questTablistBox.width - mobileFocusBox.width)).toBeLessThan(8);
    await page.locator('#dashboard-smart-focus-card').scrollIntoViewIfNeeded();
    await saveScreenshot(page, 'mobile_profile_tabbed_quests.png');

    // Verify preview.html image opens Lightbox instead of navigating to a new tab
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('./preview.html?script=phy_m4_ch2-1-data.js');
    const previewImg = page.locator('#preview-container img').first();
    if (await previewImg.isVisible({ timeout: 10000 }).catch(() => false)) {
      const parentTag = await previewImg.evaluate((el) => el.closest('a')?.tagName || null);
      expect(parentTag).toBeNull();
      await previewImg.click();
      await expect(page.locator('dialog#image-lightbox-dialog')).toHaveAttribute('open', '');
      await page.locator('#image-lightbox-close-btn').click();
    }

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
  });
});
