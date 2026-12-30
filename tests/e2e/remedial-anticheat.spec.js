import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = process.env.QA_SCREENSHOT_DIR || '';
async function saveScreenshot(page, name, options = { fullPage: false }) {
  if (!SCREENSHOT_DIR) return;
  await page.screenshot({ path: `${SCREENSHOT_DIR}/${name}`, ...options });
}

test('remedial mode anti-cheat, wall-clock timer, split-view guard, and genuine XP deduction', async ({ page }) => {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  // 1. Open home page in dev bypass mode and seed XP = 1000
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?dev=true');
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  await page.evaluate(() => {
    const existing = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
    localStorage.setItem('app_gamification_data', JSON.stringify({
      ...existing,
      xp: 1000,
      consumables: { ...(existing.consumables || {}), item_undo: 1 },
    }));
  });

  // Reload so Gamification singleton reads seeded XP = 1000
  await page.goto('./?dev=true');
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  // Open custom quiz hub -> remedial creator
  const createBtn = page.locator('#create-custom-quiz-btn');
  await expect(createBtn).toBeVisible({ timeout: 15000 });
  await createBtn.scrollIntoViewIfNeeded();
  await createBtn.click({ force: true });

  const hubModal = page.locator('#custom-quiz-hub-modal');
  await expect(hubModal).toBeVisible({ timeout: 15000 });

  const openRemedialBtn = page.locator('#open-remedial-quiz-modal-btn');
  await expect(openRemedialBtn).toBeVisible({ timeout: 10000 });
  await openRemedialBtn.click();

  const generatorModal = page.locator('#custom-quiz-modal');
  await expect(generatorModal).toBeVisible({ timeout: 30000 });

  // Wait for Physics M.4 chapters to render and select Chapter 4
  const ch4Checkbox = generatorModal.locator('input.remedial-chapter-checkbox[data-chapter*="บทที่ 4"]').first();
  await ch4Checkbox.waitFor({ state: 'attached', timeout: 20000 });

  // Expand Physics M.4 accordion if collapsed
  const ch4Visible = await ch4Checkbox.isVisible();
  if (!ch4Visible) {
    const m4Toggle = generatorModal.locator('.subject-accordion-toggle', { hasText: 'ฟิสิกส์ ม.4' }).first();
    await m4Toggle.click();
    await expect(ch4Checkbox).toBeVisible({ timeout: 10000 });
  }
  await ch4Checkbox.check({ force: true });

  // Click start remedial quiz
  const startRemedialBtn = page.locator('#remedial-quiz-start-btn');
  await expect(startRemedialBtn).toBeEnabled({ timeout: 10000 });
  await startRemedialBtn.click();

  // 2. Verify Start Screen Rules Banner
  await page.waitForURL(/quiz\/index\.html\?id=remedial_.*&dev=true/, { timeout: 20000 });
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  const rulesBanner = page.locator('#remedial-rules-banner');
  await expect(rulesBanner).toBeVisible();
  await expect(rulesBanner).toContainText('ไม่เปิดเฉลยระหว่างสอบ');
  await expect(rulesBanner).toContainText('-10 XP');
  await expect(rulesBanner).toContainText('Split View');
  await expect(rulesBanner).toContainText('เกิน 3 ครั้ง หรือหายไปรวมเกิน 45 วินาที ถือว่าสอบซ่อมไม่ผ่านทันที');

  await saveScreenshot(page, 'remedial_start_rules.png');

  // Start the exam
  await page.locator('#start-btn').click();
  await expect(page.locator('#quiz-screen')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#remedial-proctor-badge')).toBeVisible();
  await expect(page.locator('#remedial-proctor-badge')).toContainText('สลับจอ: 0/3');
  await expect(page.locator('#question')).toHaveClass(/select-none/);

  // 2b. Verify header brand link is locked during active remedial exam and brief window blur does NOT strike
  await expect(page.locator('#main-header-brand-link')).toHaveAttribute('aria-disabled', 'true');
  await page.evaluate(() => {
    window.dispatchEvent(new Event('blur'));
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'));
  });
  await expect(page.locator('#remedial-proctor-badge')).toContainText('สลับจอ: 0/3');

  // 3. Submit a wrong answer -> must NOT reveal correct answer or explanation
  const numInput = page.locator('#fill-in-number-answer');
  await expect(numInput).toBeVisible();
  await numInput.fill('999999');
  await page.locator('#next-btn').click();

  const feedback = page.locator('#feedback');
  await expect(feedback).toBeVisible();
  await expect(feedback).toContainText('บันทึกคำตอบแล้ว — ยังไม่ถูกต้อง');
  await expect(feedback).toContainText('ไม่แสดงเฉลยระหว่างสอบ');
  await expect(feedback).not.toContainText('คำตอบที่ถูกต้องคือ');

  // 4. Use item_undo -> verify inventory genuinely decreases and input resets without showing answer
  const undoBtn = page.locator('.power-up-btn[data-id="item_undo"]');
  await expect(undoBtn).toBeVisible();
  await undoBtn.click();
  await expect(numInput).toBeEnabled();
  await expect(numInput).toHaveValue('');
  const afterUndoData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(afterUndoData.consumables?.item_undo).toBe(0);

  // Also test buying item_undo via modal -> verify XP genuinely decreases
  const xpBeforeBuy = afterUndoData.xp;
  await undoBtn.click();
  const buyConfirmBtn = page.locator('#powerup-confirm-buy-btn');
  await expect(buyConfirmBtn).toBeVisible({ timeout: 10000 });
  await buyConfirmBtn.click();
  const afterBuyData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(afterBuyData.xp).toBeLessThan(xpBeforeBuy);
  expect(afterBuyData.consumables?.item_undo).toBe(1);

  await saveScreenshot(page, 'remedial_active_no_spoiler.png');

  // 4b. Verify answering correctly awards 0 XP and does not reveal explanation mid-exam
  const xpAfterBuy = afterBuyData.xp;
  const correctAns = await page.evaluate(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    const saved = JSON.parse(localStorage.getItem(`quizState-${id}`) || '{}');
    const q = saved.shuffledQuestions?.[saved.currentQuestionIndex || 0];
    return q ? String(q.answer) : '';
  });
  expect(correctAns).not.toBe('');
  await numInput.fill(correctAns);
  await page.locator('#next-btn').click();
  await expect(feedback).toContainText('บันทึกคำตอบแล้ว — ถูกต้อง!');
  await expect(feedback).toContainText('เฉลยและคำอธิบายจะแสดงหลังจบการสอบซ่อม');
  await expect(page.locator('#score-counter')).toContainText('ผ่านเกณฑ์: 1/3');
  const afterCorrectData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(afterCorrectData.xp).toBe(xpAfterBuy);

  // 5. Verify wall-clock timer & auto-resume across reload (NO resume-modal)
  const parseSec = (text) => {
    const [m, s] = String(text).trim().split(':').map(Number);
    return (m || 0) * 60 + (s || 0);
  };
  const beforeReloadText = await page.locator('#timer-value').textContent();
  const beforeReloadSec = parseSec(beforeReloadText);
  await page.waitForTimeout(3500);
  await page.reload();
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  await expect(page.locator('#resume-modal')).toBeHidden();
  await expect(page.locator('#quiz-screen')).toBeVisible();
  const afterReloadText = await page.locator('#timer-value').textContent();
  const afterReloadSec = parseSec(afterReloadText);
  expect(afterReloadSec).toBeLessThan(beforeReloadSec);
  expect(afterReloadSec).toBeLessThanOrEqual(beforeReloadSec - 2);

  // 6. Verify Split-View guard (simulate width < 78% of screen.width)
  await page.evaluate(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => 580 });
    Object.defineProperty(window, 'outerWidth', { configurable: true, get: () => 580 });
    Object.defineProperty(window.screen, 'width', { configurable: true, get: () => 1280 });
    Object.defineProperty(window.screen, 'height', { configurable: true, get: () => 800 });
    window.dispatchEvent(new Event('resize'));
  });
  const splitOverlay = page.locator('#remedial-split-screen-overlay');
  await expect(splitOverlay).toBeVisible();
  await expect(page.locator('#remedial-proctor-badge')).toContainText('สลับจอ: 1/3');

  await saveScreenshot(page, 'remedial_split_view_blocked.png');

  // Restore full width -> overlay hides
  await page.evaluate(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => 1280 });
    Object.defineProperty(window, 'outerWidth', { configurable: true, get: () => 1280 });
    window.dispatchEvent(new Event('resize'));
  });
  await expect(splitOverlay).toBeHidden();

  // 7. Trigger remaining tab-switch strikes (strikes 2, 3 warn; strike 4 disqualifies!)
  for (let strike = 2; strike <= 3; strike++) {
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.locator('#remedial-proctor-badge')).toContainText(`สลับจอ: ${strike}/3`);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.locator('#quiz-screen')).toBeVisible();
    if (strike === 2) {
      await page.evaluate(() => {
        window.dispatchEvent(new Event('focus'));
      });
      await expect(page.locator('#remedial-proctor-badge')).toContainText('สลับจอ: 2/3');
    }
  }

  // Strike 4 -> immediate disqualification
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

  await expect(page.locator('#result-screen')).toBeVisible({ timeout: 10000 });
  const proofCard = page.locator('#remedial-proof-card');
  await expect(proofCard).toBeVisible();
  await expect(proofCard).toContainText('ไม่ผ่านเกณฑ์ (สลับหน้าจอเกินกำหนด)');
  await expect(proofCard).toContainText('สลับหน้าจอ 4/3 ครั้ง');
  await expect(proofCard).toContainText('แบ่งจอ 1 ครั้ง');
  await expect(proofCard).toContainText('หัก XP จริง');
  await expect(page.locator('#restart-btn')).toBeHidden();
  await expect(page.locator('#main-header-brand-link')).not.toHaveAttribute('aria-disabled', 'true');

  await saveScreenshot(page, 'remedial_disqualified_proof.png', { fullPage: true });

  // 8. Verify Home Hub card lock (no edit button, direct view_results)
  await page.goto('./?dev=true');
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
  await page.locator('#create-custom-quiz-btn').click({ force: true });
  await expect(page.locator('#custom-quiz-hub-modal')).toBeVisible({ timeout: 15000 });

  const remedialCard = page.locator('.custom-quiz-item[data-quiz-id^="remedial_"]').first();
  await expect(remedialCard).toBeVisible({ timeout: 15000 });
  await expect(remedialCard.locator('button[data-action="edit"]')).toHaveCount(0);
  await expect(remedialCard).toContainText('ไม่ผ่านสอบซ่อม (สลับหน้าจอเกินกำหนด)');

  const viewResultLink = remedialCard.locator('a.start-custom-quiz-btn');
  await expect(viewResultLink).toHaveText('ดูผลสอบซ่อม');
  await viewResultLink.click();

  await page.waitForURL(/action=view_results/, { timeout: 15000 });
  await expect(page.locator('#result-screen')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#remedial-proof-card')).toBeVisible();
  await expect(page.locator('#completed-quiz-modal')).toBeHidden();

  // 9. Console & page errors
  const fatalConsoleErrors = consoleErrors.filter(
    (e) => !e.includes('favicon') && !e.includes('fonts.googleapis') && !e.includes('firebase')
  );
  expect(pageErrors).toEqual([]);
  expect(fatalConsoleErrors).toEqual([]);
});

test('remedial hint genuinely deducts 10 XP immediately, blocks when XP < 10, and does not double-charge after reload', async ({ page }) => {
  const remedialId = 'remedial_hint_test_001';
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?dev=true');
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  // Seed a remedial quiz with a hint and start with only 5 XP (cannot afford -10 XP hint)
  await page.evaluate((id) => {
    const existingList = JSON.parse(localStorage.getItem('customQuizzesList') || '[]');
    existingList.push({
      customId: id,
      title: 'สอบซ่อม: ทดสอบคำใบ้',
      description: 'ทดสอบการหัก XP คำใบ้',
      questions: [
        { type: 'fill-in-number', question: '2 + 2 = ?', answer: 4, hint: 'ลองนับนิ้วดูนะ', explanation: '2 + 2 = 4' },
        { type: 'fill-in-number', question: '3 + 3 = ?', answer: 6, hint: 'สองเท่าของ 3', explanation: '3 + 3 = 6' },
      ],
      timerMode: 'overall',
      customTime: 600,
      category: 'Custom',
      categoryDisplay: 'แบบทดสอบสอบซ่อม',
      isRemedial: true,
      passingScore: 2,
      storageKey: `quizState-${id}`,
    });
    localStorage.setItem('customQuizzesList', JSON.stringify(existingList));
    const existingGame = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
    localStorage.setItem('app_gamification_data', JSON.stringify({ ...existingGame, xp: 5 }));
  }, remedialId);

  await page.goto(`./quiz/index.html?id=${remedialId}&dev=true`);
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
  await page.locator('#start-btn').click();
  await expect(page.locator('#hint-btn')).toBeVisible();
  await expect(page.locator('#hint-btn')).toContainText('-10 XP ทันที');

  // With 5 XP: hint MUST stay hidden and XP stays 5
  await page.locator('#hint-btn').click();
  await expect(page.locator('#hint-text')).toBeHidden();
  let gameData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(gameData.xp).toBe(5);

  // Give 25 XP and reload -> auto-resume active exam
  await page.evaluate(() => {
    const existingGame = JSON.parse(localStorage.getItem('app_gamification_data') || '{}');
    localStorage.setItem('app_gamification_data', JSON.stringify({ ...existingGame, xp: 25 }));
  });
  await page.reload();
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
  await expect(page.locator('#quiz-screen')).toBeVisible();

  // Clicking hint deducts 10 XP immediately (25 -> 15) and shows hint text
  await page.locator('#hint-btn').click();
  await expect(page.locator('#hint-text')).toBeVisible();
  gameData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(gameData.xp).toBe(15);

  // Reload and open the same hint again -> MUST NOT double-charge (stays 15)
  await page.reload();
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });
  await expect(page.locator('#hint-btn')).toContainText('จ่ายแล้ว');
  await page.locator('#hint-btn').click();
  await expect(page.locator('#hint-text')).toBeVisible();
  gameData = await page.evaluate(() => JSON.parse(localStorage.getItem('app_gamification_data') || '{}'));
  expect(gameData.xp).toBe(15);
});

test('in-progress remedial card locks delete and close-tab gap > 45s auto-disqualifies', async ({ page }) => {
  const remedialId = 'remedial_tabclose_test_001';
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./?dev=true');
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  // Seed an in-progress remedial quiz
  await page.evaluate((id) => {
    const existingList = JSON.parse(localStorage.getItem('customQuizzesList') || '[]');
    existingList.push({
      customId: id,
      title: 'สอบซ่อม: ทดสอบปิดแท็บหนี',
      description: 'ทดสอบปิดแท็บและล็อกลบ',
      questions: [
        { type: 'fill-in-number', question: '1 + 1 = ?', answer: 2 },
        { type: 'fill-in-number', question: '2 + 3 = ?', answer: 5 },
      ],
      timerMode: 'overall',
      customTime: 600,
      category: 'Custom',
      categoryDisplay: 'แบบทดสอบสอบซ่อม',
      isRemedial: true,
      passingScore: 2,
      storageKey: `quizState-${id}`,
    });
    localStorage.setItem('customQuizzesList', JSON.stringify(existingList));
    localStorage.setItem(`quizState-${id}`, JSON.stringify({
      currentQuestionIndex: 0,
      score: 0,
      shuffledQuestions: [
        { type: 'fill-in-number', question: '1 + 1 = ?', answer: 2 },
        { type: 'fill-in-number', question: '2 + 3 = ?', answer: 5 },
      ],
      userAnswers: [null, null],
      timerMode: 'overall',
      timeLeft: 590,
      initialTime: 600,
      deadlineTimestamp: Date.now() + 590_000,
      lastUnloadTimestamp: Date.now() - 5_000,
      tabSwitchCount: 0,
      awaySeconds: 0,
      splitScreenCount: 0,
      isFinished: false,
      isRemedial: true,
      passingScore: 2,
    }));
  }, remedialId);

  // 1. In Hub: delete button must be locked/hidden while remedial quiz is in progress
  await page.reload();
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  // 1a. Hamburger menu must NOT show any remedial quizzes
  await page.locator('#main-menu-btn').click();
  await expect(page.locator('#main-menu-dropdown')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#main-menu-dropdown a[href*="remedial_"]')).toHaveCount(0);
  await page.locator('#sidebar-collapse-btn').click();
  await expect(page.locator('#main-menu-dropdown')).toBeHidden({ timeout: 10000 });

  await page.locator('#create-custom-quiz-btn').click();
  await expect(page.locator('#custom-quiz-hub-modal')).toBeVisible({ timeout: 15000 });
  const card = page.locator(`.custom-quiz-item[data-quiz-id="${remedialId}"]`);
  await expect(card).toBeVisible({ timeout: 15000 });
  await expect(card.locator('button[data-action="delete"]')).toHaveCount(0);
  await expect(card.locator('button[data-action="edit"]')).toHaveCount(0);

  // 1b. Attempting to create a new remedial quiz while one is active must be blocked
  await page.locator('#open-remedial-quiz-modal-btn').click();
  const generatorModal = page.locator('#custom-quiz-modal');
  await expect(generatorModal).toBeVisible({ timeout: 30000 });
  const ch4Checkbox = generatorModal.locator('input.remedial-chapter-checkbox[data-chapter*="บทที่ 4"]').first();
  await ch4Checkbox.waitFor({ state: 'attached', timeout: 20000 });
  if (!(await ch4Checkbox.isVisible())) {
    await generatorModal.locator('.subject-accordion-toggle', { hasText: 'ฟิสิกส์ ม.4' }).first().click();
    await expect(ch4Checkbox).toBeVisible({ timeout: 10000 });
  }
  await ch4Checkbox.check({ force: true });
  await page.locator('#remedial-quiz-start-btn').click();
  await page.waitForTimeout(800);
  expect(page.url()).not.toContain('quiz/index.html');
  await expect(generatorModal).toBeVisible();

  // 2. Simulate closing tab and returning 50 seconds later (> 10s grace & > 45s cumulative away cap)
  await page.evaluate((id) => {
    const key = `quizState-${id}`;
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    saved.lastUnloadTimestamp = Date.now() - 50_000;
    localStorage.setItem(key, JSON.stringify(saved));
  }, remedialId);

  await page.goto(`./quiz/index.html?id=${remedialId}&dev=true`);
  await page.waitForSelector('body[data-app-initialized="true"]', { timeout: 30000 });

  await expect(page.locator('#result-screen')).toBeVisible({ timeout: 15000 });
  const proofCard = page.locator('#remedial-proof-card');
  await expect(proofCard).toBeVisible();
  await expect(proofCard).toContainText('ไม่ผ่านเกณฑ์ (ออกนอกจอนานเกินกำหนด)');
  await expect(proofCard).toContainText('สลับหน้าจอ 1/3 ครั้ง');
  await expect(proofCard).toContainText('/45 วิ');
  await expect(page.locator('#restart-btn')).toBeHidden();
  await expect(page.locator('#main-header-brand-link')).not.toHaveAttribute('aria-disabled', 'true');
});
