import {
    Gamification,
    initializeGamification,
    getAvatarFrameClass,
    getLevelBorderClass,
    PROFICIENCY_GROUPS,
    TRACK_TITLES,
    BADGES, // Imported for profile display
    ACHIEVEMENTS,
    SHOP_ITEMS, // Imported for shop display
    XP_THRESHOLDS,
    THEME_DEFINITIONS,
    SKILL_TREE_PERKS,
    WEEKLY_BOSSES
} from './gamification.js';
import { openProfileModal } from './profile-modal.js';
import { getDetailedProgressForAllQuizzes, calculateStrengthsAndWeaknesses, getCategoryDisplayName } from './data-manager.js';
import { renderDailyQuests } from './daily-quests-renderer.js';
import { ModalHandler } from './modal-handler.js';
import { showToast } from './toast.js';
import { collection, query, orderBy, limit, getDocs, where, getCountFromServer } from "firebase/firestore";
import { db } from './firebase-config.js';
import { escapeHtml, isSafeAvatarUrl, toSafeInt, formatLeaderboardDisplayName } from './utils.js';
import { computeLeaderboardScore, rankLeaderboardEntries, getDailyRankDelta } from './leaderboard-utils.js';
import { SiteConfig } from './site-config.js';
import { resolveSimAsset } from './sims-catalog.js';
import { subCategoryData } from '../data/sub-category-data.js';
import {
    getAllStats, calculateSummary, renderSummaryCards,
    calculateScoreTrend, renderScoreTrendChart,
    calculateSubjectPerformance, renderSubjectPerformanceChart,
    calculateGroupedPerformance, renderPerformanceAccordions,
    renderDetailedList, setupActionListeners, renderInDepthStats,
    calculateScoreDistribution, renderScoreDistributionChart
} from './stats.js';
import { getSavedCustomQuizzes } from './custom-quiz-handler.js';
import { bindChartZoomTrigger, syncChartZoomTriggerState, formatMobileAxisLabel, clampTooltipPosition } from './chart-zoom.js';
import { initAnimatedIcons } from './animated-icons.js';

export function formatThemeButtonLabel(selectedTheme) {
    if (!selectedTheme) return '🎨 ธีม: มาตรฐาน';
    const item = SHOP_ITEMS.find(i => i.type === 'theme' && i.value === selectedTheme);
    if (item && item.name) {
        const cleanName = item.name.replace(/\s*\([^)]*\)\s*/g, '').trim() || item.name;
        return `${item.icon || '🎨'} ธีม: ${cleanName}`;
    }
    return '🎨 ธีม: กำหนดเอง';
}

const AVATARS = [
    '🧑‍🎓', '👩‍🎓', '👨‍🔬', '👩‍🔬', '👨‍🚀', '👩‍🚀', '👽', '🤖', '👻', '💩'
];



let lastSyncTime = null;
let previousXP = null;
let previousAvatar = null;
let previousTitle = null;
let gamificationUpdateHandler = null;
let authSyncedHandler = null;
let activeShopTab = 'consumable';
let activeHistoryRange = 'all';
let activeProficiencyMode = 'overall';
let activeProficiencyTrack = 'highschool'; // 'highschool' or 'posn'
let historySearchQuery = ''; // Track search in History panel
let activeAnalysisSyllabus = 'overall';
let activeReportTrendRange = '7'; // Default for Analysis tab
let latestAnalysisStats = [];
let chartsInitialized = { dashboard: false, analysis: false };

export async function initializeProfile(gameInstance) {
    const game = gameInstance || new Gamification();

    // 1. เรนเดอร์ UI ทั่วไปทันที (รวดเร็ว)
    renderUserInfo(game);
    renderTrackProgress(game);
    renderQuestHistory(game);
    renderShop(game);
    renderDailyQuests(game, 'profile-daily-quests-container');
    setupQuestSubTabs();
    updateQuestNotificationDots(game);
    renderSyncStatus(game);

    // 2. ติดตั้งระบบต่างๆ
    setupShopSystem(game);
    setupAvatarSystem(game);
    setupNameEditSystem(game);
    setupTitleSystem(game);
    setupThemeSystem(game);
    setupResetSystem(game);
    setupRecalculateSystem(game); // NEW: Add recalculate button setup
    setupCollapsibleSections();
    setupManualSync(game);
    setupLeaderboardSystem(game);
    setupShopShortcut();
    setupBadgeInteractions(game);
    setupAchievementInteractions(game); // NEW: Achievement modal
    setupHubTabs(game); // NEW: Hub navigation logic
    initAnimatedIcons(document);

    // 3. เรนเดอร์กราฟ (Asynchronous/ช้ากว่า)
    document.getElementById('radar-chart-loader')?.classList.remove('hidden');
    document.getElementById('history-chart-loader')?.classList.remove('hidden');
    document.getElementById('strengths-weaknesses-loader')?.classList.remove('hidden');

    setupRefreshChartsSystem(game); // Setup once

    const allProgress = await getDetailedProgressForAllQuizzes();
    setupHistoryRangeSystem(game, allProgress); // NEW: Add history range selector setup
    setupProficiencyModeSystem(game, allProgress); // NEW: Add proficiency mode selector setup
    renderLearningHeatmap(allProgress);

    const chartsRendered = await Promise.all([
        renderRadarChart(game, allProgress),
        renderProficiencyHistoryChart(game, allProgress),
        renderStrengthsWeaknesses(allProgress)
    ]);
    if (chartsRendered.every(Boolean)) {
        document.getElementById('refresh-charts-btn')?.classList.add('hidden');
    }

    // 4. NEW: Auto-refresh when data changes (e.g., after login/sync)
    // FIX: Remove existing listener to prevent duplicates/memory leaks
    if (gamificationUpdateHandler) {
        window.removeEventListener('gamification-updated', gamificationUpdateHandler);
    }

    gamificationUpdateHandler = async () => {
        // Update UI elements
        renderUserInfo(game);
        renderTrackProgress(game);
        renderQuestHistory(game);
        renderShop(game);
        renderDailyQuests(game, 'profile-daily-quests-container');
        updateQuestNotificationDots(game);
        renderSyncStatus(game);

        // Re-render charts to reflect merged data
        const updatedProgress = await getDetailedProgressForAllQuizzes();
        renderLearningHeatmap(updatedProgress);
        await Promise.all([
            renderRadarChart(game, updatedProgress),
            renderProficiencyHistoryChart(game, updatedProgress),
            renderStrengthsWeaknesses(updatedProgress)
        ]);
    };

    window.addEventListener('gamification-updated', gamificationUpdateHandler);

    // Single tracked auth-synced listener (prevents exponential stacking inside renderProficiencyHistoryChart)
    if (authSyncedHandler) {
        window.removeEventListener('auth-synced', authSyncedHandler);
    }
    authSyncedHandler = async () => {
        const refreshedProgress = await getDetailedProgressForAllQuizzes();
        if (typeof renderRadarChart === 'function') {
            renderRadarChart(game, refreshedProgress, activeProficiencyMode);
        }
        const activeTab = document.querySelector('.primary-tab-btn.active');
        if (activeTab) {
            const target = activeTab.dataset.tabTarget;
            if (target === 'analysis' && typeof renderAnalysisTab === 'function') {
                chartsInitialized.analysis = false;
                renderAnalysisTab(game);
            } else if (target === 'history' && typeof renderHistoryTab === 'function') {
                renderHistoryTab(game);
            }
        }
    };
    window.addEventListener('auth-synced', authSyncedHandler);
}

/**
 * Handles Tab Switching for the Main Hub
 */
function setupHubTabs(game) {
    const tabs = document.querySelectorAll('.primary-tab-btn');
    const panels = document.querySelectorAll('.hub-panel');
    const indicator = document.getElementById('tab-sliding-indicator');

    const updateIndicator = (activeTab) => {
        if (!indicator || !activeTab) return;

        const rect = activeTab.getBoundingClientRect();
        const parentRect = activeTab.parentElement.getBoundingClientRect();

        indicator.style.display = 'block';
        indicator.style.width = `${rect.width}px`;
        indicator.style.left = `${rect.left - parentRect.left}px`;

        // Ensure opacity is set after first position
        setTimeout(() => {
            indicator.style.opacity = '1';
        }, 50);
    };

    // Initial update
    const initialActive = document.querySelector('.primary-tab-btn.active');
    if (initialActive) {
        setTimeout(() => updateIndicator(initialActive), 100);
    }

    window.addEventListener('resize', () => {
        const active = document.querySelector('.primary-tab-btn.active');
        if (active) updateIndicator(active);
    });

    tabs.forEach(tab => {
        tab.addEventListener('click', async () => {
            const target = tab.dataset.tabTarget;

            // UI Update: Buttons
            tabs.forEach(t => {
                t.classList.remove('active', 'text-blue-600', 'dark:text-blue-400');
                t.classList.add('text-gray-500', 'dark:text-gray-400', 'hover:text-gray-900', 'dark:hover:text-gray-100');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active', 'text-blue-600', 'dark:text-blue-400');
            tab.classList.remove('text-gray-500', 'dark:text-gray-400', 'hover:text-gray-900', 'dark:hover:text-gray-100');
            tab.setAttribute('aria-selected', 'true');

            updateIndicator(tab);

            // UI Update: Panels
            panels.forEach(p => p.classList.add('hidden'));
            const activePanel = document.getElementById(`panel-${target}`);
            if (activePanel) {
                activePanel.classList.remove('hidden');
                activePanel.classList.add('animate-fade-in');
            }

            // Lazy Load / Trigger Specific Logic
            if (target === 'analysis') {
                if (!chartsInitialized.analysis) {
                    await renderAnalysisTab(game);
                } else if (typeof Chart !== 'undefined' && activePanel) {
                    activePanel.querySelectorAll('canvas').forEach(c => Chart.getChart(c)?.resize());
                }
            } else if (target === 'history') {
                await renderHistoryTab(game);
            }
        });
    });
}

async function renderAnalysisTab(game) {
    const container = document.getElementById('panel-analysis');
    if (!container) return;

    const customQuizzes = await getSavedCustomQuizzes();
    const allStats = await getAllStats(customQuizzes);

    const strStatEl = document.getElementById('rpg-stat-str');
    if (strStatEl) {
        strStatEl.textContent = `${game?.state?.streak || 0} วัน`;
    }

    const spdStatEl = document.getElementById('rpg-stat-spd');
    let totalTimeSpentSeconds = 0;
    let totalQuestionsAnswered = 0;
    allStats.forEach(quiz => {
        const answeredCount = Array.isArray(quiz.userAnswers) ? quiz.userAnswers.filter(a => a !== null).length : 0;
        if (quiz.totalTimeSpent && answeredCount > 0) {
            totalTimeSpentSeconds += quiz.totalTimeSpent;
            totalQuestionsAnswered += answeredCount;
        }
    });
    if (spdStatEl) {
        spdStatEl.textContent = totalQuestionsAnswered > 0
            ? `${(totalTimeSpentSeconds / totalQuestionsAnswered).toFixed(1)}s/ข้อ`
            : '--';
    }

    latestAnalysisStats = allStats;

    if (allStats.length === 0) {
        const summaryGrid = document.getElementById('analysis-summary-grid');
        if (summaryGrid) {
            summaryGrid.innerHTML = `<div class="col-span-full glass-card rounded-2xl p-8 text-center text-gray-500 dark:text-gray-400">ยังไม่มีสถิติการทำแบบทดสอบสำหรับวิเคราะห์</div>`;
        }
        syncChartZoomTriggerState('score-trend-chart', false);
        syncChartZoomTriggerState('subject-performance-chart', false);
        return;
    }

    const { getQuizzesList } = await import('./data-manager.js');
    const quizList = await getQuizzesList();
    const summary = calculateSummary(allStats, quizList.length + customQuizzes.length);
    renderSummaryCards(summary);

    const trendData = calculateScoreTrend(allStats, activeReportTrendRange);
    renderScoreTrendChart(trendData);

    const subjectData = calculateSubjectPerformance(allStats);
    renderSubjectPerformanceChart(subjectData);

    const groupedData = calculateGroupedPerformance(allStats, activeAnalysisSyllabus);
    renderPerformanceAccordions(groupedData);

    renderInDepthStats(allStats);

    // Setup local filters for analysis tab
    setupAnalysisFilters(game, allStats);

    chartsInitialized.analysis = true;
}

async function renderHistoryTab(game) {
    renderBadges(game);
    renderAchievements(game);

    const customQuizzes = await getSavedCustomQuizzes();
    const allStats = await getAllStats(customQuizzes);

    // Filter history based on search
    const filteredHistory = allStats.filter(s =>
        s.title.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
        getCategoryDisplayName(s.category).toLowerCase().includes(historySearchQuery.toLowerCase())
    );

    renderDetailedList(filteredHistory);
    setupActionListeners();

    // Setup history search listener
    const searchInput = document.getElementById('history-search-input');
    if (searchInput && !searchInput.dataset.initialized) {
        searchInput.addEventListener('input', (e) => {
            historySearchQuery = e.target.value;
            renderHistoryTab(game);
        });
        searchInput.dataset.initialized = "true";
    }
}

function setupAnalysisFilters(game, allStats) {
    latestAnalysisStats = allStats;
    const trendBtns = document.querySelectorAll('.trend-range-btn');
    const activeClasses = ['active', 'bg-white', 'dark:bg-gray-600', 'shadow', 'text-blue-600', 'dark:text-blue-300'];
    const inactiveClasses = ['text-gray-500', 'dark:text-gray-400', 'hover:text-gray-700', 'dark:hover:text-gray-200'];

    const syncTrendBtnClasses = () => {
        trendBtns.forEach(b => {
            const isActive = b.dataset.range === activeReportTrendRange;
            b.classList.remove(...activeClasses, ...inactiveClasses);
            b.classList.add(...(isActive ? activeClasses : inactiveClasses));
        });
    };
    syncTrendBtnClasses();

    // Trend filter
    trendBtns.forEach(btn => {
        if (btn.dataset.listenerBound) return;
        btn.dataset.listenerBound = 'true';
        btn.addEventListener('click', () => {
            activeReportTrendRange = btn.dataset.range;
            syncTrendBtnClasses();
            const trendData = calculateScoreTrend(latestAnalysisStats, activeReportTrendRange);
            renderScoreTrendChart(trendData);
        });
    });

    // Syllabus filter
    const topicSelect = document.getElementById('topic-syllabus-select');
    if (topicSelect && !topicSelect.dataset.listenerBound) {
        topicSelect.dataset.listenerBound = 'true';
        topicSelect.addEventListener('change', (e) => {
            activeAnalysisSyllabus = e.target.value;
            const groupedData = calculateGroupedPerformance(latestAnalysisStats, activeAnalysisSyllabus);
            renderPerformanceAccordions(groupedData);
        });
    }
}


/**
 * Animates a numeric value in a specified element and applies a temporary color flash.
 * @param {string} elementId - The ID of the element to update.
 * @param {number|null} startValue - The starting value for the animation.
* @param {number} endValue - The final value.
 */
function animateXpDisplay(elementId, startValue, endValue) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (startValue !== null && startValue !== endValue) {
        animateValue(el, startValue, endValue, 1000);
        const isDecrease = endValue < startValue;
        const colorClass = isDecrease ? 'text-red-500' : 'text-green-500';
        el.classList.add(colorClass, 'scale-125', 'inline-block', 'transition-transform');
        setTimeout(() => el.classList.remove(colorClass, 'scale-125'), 500);
    } else {
        el.textContent = endValue.toLocaleString();
    }
}

function renderUserInfo(game) {
    const overall = game.getCurrentLevel();
    const currentTitle = overall.title;

    // NEW: Check for title change and show toast
    if (previousTitle !== null && previousTitle !== currentTitle) {
        showToast('ปลดล็อกฉายาใหม่!', `คุณได้รับฉายา: "${currentTitle}"`, '🌟', 'gold');
    }

    const rankTitleEl = document.getElementById('user-rank-title');
    if (rankTitleEl) rankTitleEl.textContent = `${currentTitle} (Lv.${overall.level})`;

    const levelEl = document.getElementById('user-level');
    if (levelEl) levelEl.textContent = overall.level;

    const currentXP = game.state.xp;
    animateXpDisplay('current-xp', previousXP, currentXP);

    // Update Level Progress Bar & Quest
    const nextLevelTargetXpEl = document.getElementById('next-level-xp');
    const xpNeededEl = document.getElementById('xp-needed');
    const progressBarEl = document.getElementById('xp-progress-bar');
    const questContainerEl = document.getElementById('next-level-quest-container');
    const questDescEl = document.getElementById('next-level-quest-desc');
    const questProgressEl = document.getElementById('next-level-quest-progress');

    // Calculate XP Progress relative to current level
    const currentThreshold = XP_THRESHOLDS[overall.level - 1];
    const nextThreshold = XP_THRESHOLDS[overall.level]; // level is 1-based, array is 0-based

    if (nextThreshold) {
        const xpNeededForLevel = nextThreshold.xp - currentThreshold.xp; // Range for this level
        const xpGainedInLevel = Math.max(0, game.state.xp - currentThreshold.xp);
        const xpRemaining = Math.max(0, nextThreshold.xp - game.state.xp);
        const xpPercent = Math.min(100, Math.max(0, (xpGainedInLevel / xpNeededForLevel) * 100));

        if (progressBarEl) {
            progressBarEl.style.width = '0%';
            setTimeout(() => {
                progressBarEl.style.width = `${xpPercent}%`;
            }, 100);
        }
        if (nextLevelTargetXpEl) nextLevelTargetXpEl.textContent = nextThreshold.xp.toLocaleString();
        if (xpNeededEl) xpNeededEl.textContent = xpRemaining.toLocaleString();
    } else {
        if (progressBarEl) progressBarEl.style.width = '100%';
        if (nextLevelTargetXpEl) nextLevelTargetXpEl.textContent = 'MAX';
        if (xpNeededEl) xpNeededEl.textContent = '0';
    }

    if (questContainerEl) {
        if (overall.nextLevelQuest) {
            questContainerEl.classList.remove('hidden');
            if (questDescEl) questDescEl.textContent = overall.nextLevelQuest.desc;

            const questProgress = game.getQuestProgressValue(overall.nextLevelQuest);
            const questTarget = overall.nextLevelQuest.target;
            if (questProgressEl) questProgressEl.textContent = `(${questProgress}/${questTarget})`;
        } else {
            questContainerEl.classList.add('hidden');
        }
    }

    // Update display name
    const nameEl = document.getElementById('profile-display-name');
    if (nameEl) nameEl.textContent = game.state.displayName || 'ผู้เรียน (Guest)';

    // Update email
    const emailEl = document.getElementById('profile-email-display');
    if (emailEl) {
        const user = game.authManager.currentUser;
        if (user && user.email) {
            emailEl.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 shrink-0 opacity-70" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                </svg>
                <span class="truncate max-w-[200px] sm:max-w-[320px] md:max-w-[450px]" title="${escapeHtml(user.email)}">${escapeHtml(user.email)}</span>
            `;
            emailEl.classList.remove('hidden');
            emailEl.classList.add('inline-flex');
        } else {
            emailEl.innerHTML = '';
            emailEl.classList.remove('inline-flex');
            emailEl.classList.add('hidden');
        }
    }

    // Update avatar display
    const avatarEl = document.getElementById('profile-avatar-display');
    const levelFrameEl = document.getElementById('level-frame-container');

    if (avatarEl && levelFrameEl) {
        const avatar = String(game.state.avatar || '🧑‍🎓');
        if (previousAvatar !== avatar) {
            const isImage = avatar.includes('/') || avatar.includes('.');
            if (isImage) {
                avatarEl.innerHTML = isSafeAvatarUrl(avatar)
                    ? `<img src="${escapeHtml(avatar)}" alt="Profile Avatar" class="w-full h-full rounded-full object-cover">`
                    : '🧑‍🎓';
            } else {
                avatarEl.innerHTML = escapeHtml(avatar);
            }
            avatarEl.classList.remove('anim-avatar-pop');
            void avatarEl.offsetWidth; // Force reflow
            avatarEl.classList.add('anim-avatar-pop');
            previousAvatar = avatar;
        }

        // Update border class based on price/rarity
        const frameClass = getAvatarFrameClass(avatar);
        avatarEl.className = `w-full h-full rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-4xl cursor-pointer transition-transform transform ${frameClass}`;

        // NEW: Update level border (outer ring)
        const levelBorderClass = getLevelBorderClass(overall.level);
        levelFrameEl.className = 'w-full h-full rounded-full p-1 transition-all duration-300'; // Reset and use p-1 for visibility
        levelFrameEl.classList.add(...levelBorderClass.split(' '));
    }

    // Update Title
    const titleBtn = document.getElementById('edit-title-btn');
    if (titleBtn) {
        if (game.state.selectedTitle) {
            titleBtn.innerHTML = `<span class="ua-icon w-3.5 h-3.5" data-useanim="bookmark" aria-hidden="true"></span><span class="text-indigo-600 dark:text-indigo-300 font-bold">《 ${escapeHtml(game.state.selectedTitle)} 》</span>`;
        } else {
            titleBtn.innerHTML = `<span class="ua-icon w-3.5 h-3.5" data-useanim="bookmark" aria-hidden="true"></span><span>เปลี่ยนฉายา</span>`;
        }
        initAnimatedIcons(titleBtn);
    }

    // Update Shop XP
    animateXpDisplay('shop-user-xp', previousXP, currentXP);

    // Update Theme Display (show actual equipped theme name with monochrome Lottie icon)
    const themeBtn = document.getElementById('edit-theme-btn');
    if (themeBtn) {
        const cleanThemeText = formatThemeButtonLabel(game.state.selectedTheme).replace(/^[^\p{L}\p{N}]+/u, '').trim() || 'ธีม: มาตรฐาน';
        themeBtn.innerHTML = `<span class="ua-icon w-3.5 h-3.5" data-useanim="settings" aria-hidden="true"></span><span>${escapeHtml(cleanThemeText)}</span>`;
        initAnimatedIcons(themeBtn);
    }

    renderRecentBadges(game);
    renderWeeklyBossCard(game);
    renderBossLeaderboard(game);
    renderSkillTreeSection(game);
    renderWeeklyAndMonthlyQuests(game);
    renderBadges(game);
    renderAchievements(game);

    previousTitle = currentTitle;
    previousXP = currentXP;

    // FIX: Force update header avatar to ensure it matches profile
    game.updateHeaderAvatar();
}

function renderWeeklyBossCard(game) {
    const boss = game.getCurrentWeeklyBoss();
    let container = document.getElementById('boss-card-slot-perks-tab');

    if (!container) {
        let fallbackParent = document.getElementById('weekly-boss-card-container');
        if (!fallbackParent) {
            const questBox = document.getElementById('next-level-quest-container');
            if (questBox && questBox.parentElement) {
                container = document.createElement('div');
                container.id = 'weekly-boss-card-container';
                container.className = 'mt-4';
                questBox.parentElement.insertBefore(container, questBox.nextSibling);
            }
        } else {
            container = fallbackParent;
        }
    }
    if (!container) return;

    const hpPercent = Math.min(100, Math.max(0, (boss.currentHp / boss.maxHp) * 100));
    const isDefeated = boss.currentHp <= 0;

    container.innerHTML = `
        <div class="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50 to-slate-100 dark:from-purple-950/40 dark:via-indigo-950/40 dark:to-slate-900/60 border-2 border-purple-300/70 dark:border-purple-500/40 shadow-xl relative overflow-hidden group">
            

            <!-- Main Info & CTA Layout -->
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3 relative z-10 pr-10">
                <!-- Boss Icon & Details -->
                <div class="flex items-center gap-3">
                    <span class="text-4xl p-2 rounded-xl bg-purple-200/70 dark:bg-purple-900/50 border border-purple-300/60 dark:border-purple-500/30 shadow-inner shrink-0">${boss.icon}</span>
                    <div class="min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h4 class="font-extrabold text-base sm:text-lg text-gray-900 dark:text-white font-kanit tracking-wide leading-snug">
                                ⚔️ บอสประจำสัปดาห์: <span class="text-purple-700 dark:text-purple-300">${escapeHtml(boss.name)}</span>
                            </h4>
                            <button id="boss-info-btn" type="button" aria-label="รายละเอียดกติกาบอส" title="รายละเอียดกติกาบอส" class="w-5 h-5 rounded-full border border-purple-400/60 bg-purple-500/10 text-purple-700 dark:text-purple-300 font-serif font-bold text-xs flex items-center justify-center hover:bg-purple-600 hover:text-white transition shadow-xs cursor-pointer">
                                i
                            </button>
                        </div>
                        <p class="text-xs text-gray-600 dark:text-purple-300/80 mt-1">
                            ภารกิจรายบุคคล: ตอบถูก 1 ข้อ = โจมตี ${5 + (game.getPerkLevel('raid_veteran') > 0 ? (SKILL_TREE_PERKS.find(p => p.id === 'raid_veteran')?.levels?.find(l => l.level === game.getPerkLevel('raid_veteran'))?.bonusDamage || 0) : 0)} HP | รางวัลพิชิต: <span class="text-yellow-700 dark:text-yellow-400 font-extrabold">+${boss.bonusXp} XP</span>
                        </p>
                    </div>
                </div>
                
                <!-- Separate HP Pill and Challenge CTA Button -->
                <div class="flex flex-col sm:items-end gap-2 shrink-0">
                    <!-- HP Status Pill -->
                    <span class="text-xs font-mono font-bold px-3 py-1 rounded-full self-start sm:self-end ${isDefeated ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40' : 'bg-red-500/20 text-red-700 dark:text-red-300 border border-red-500/40 shadow-xs'}">
                        ${isDefeated ? 'พิชิตแล้ว 🏆' : `HP: ${boss.currentHp} / ${boss.maxHp}`}
                    </span>
                    <!-- Prominent Challenge Button -->
                    <a href="./quiz/index.html?id=random&category=${boss.category || 'all'}&mode=boss" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white text-xs sm:text-sm font-extrabold font-kanit rounded-xl shadow-lg shadow-red-500/30 transition transform hover:scale-105 active:scale-95 border border-red-300/30 tracking-wide animate-pulse hover:animate-none">
                        ⚔️ ลุยบอสตัวนี้!
                    </a>
                </div>
            </div>

            <!-- Health Bar -->
            <div class="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-3.5 border border-purple-500/20 p-0.5 shadow-inner mt-1">
                <div class="h-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-400 transition-all duration-500 rounded-full shadow-xs" style="width: ${hpPercent}%"></div>
            </div>
        </div>
    `;

    const infoBtn = container.querySelector('#boss-info-btn');
    if (infoBtn) {
        infoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openBossRulesModal(boss);
        });
    }
}

function renderBossLeaderboard(game) {
    const listEl = document.getElementById('boss-leaderboard-list');
    if (!listEl) return;

    const userDmg = game.state.bossDamageDealt || 0;
    const userName = game.state.displayName || 'ผู้เรียน';

    // Mock top slayer leaderboard merged with user's actual progress
    const mockSlayers = [
        { name: 'Dr. AstroStar', dmg: Math.max(140, userDmg + 35), title: 'ผู้พิชิต Astro-Behemoth', isUser: false },
        { name: 'QuantumMaster', dmg: Math.max(110, userDmg + 15), title: 'ผู้พิชิต Quantum-Overlord', isUser: false },
        { name: userName, dmg: userDmg, title: game.state.selectedTitle || 'นักต่อสู้บอส', isUser: true }
    ].sort((a, b) => b.dmg - a.dmg).slice(0, 3);

    const ranks = ['🥇', '🥈', '🥉'];
    const rankColors = [
        'border-amber-400/60 bg-amber-500/10 text-amber-600 dark:text-amber-300',
        'border-slate-400/60 bg-slate-500/10 text-slate-600 dark:text-slate-300',
        'border-orange-400/60 bg-orange-500/10 text-orange-600 dark:text-orange-300'
    ];

    listEl.innerHTML = mockSlayers.map((s, idx) => `
        <div class="p-3 rounded-xl border flex items-center justify-between gap-3 ${s.isUser ? 'bg-purple-100/90 dark:bg-purple-950/80 border-purple-400/70 dark:border-purple-500/60 shadow-md text-purple-950 dark:text-white' : 'bg-white/80 dark:bg-gray-800/90 border-gray-200 dark:border-gray-700'} transition">
            <div class="flex items-center gap-2.5 min-w-0">
                <span class="text-xl shrink-0">${ranks[idx]}</span>
                <div class="min-w-0">
                    <div class="flex items-center gap-1.5 truncate">
                        <span class="font-extrabold text-xs text-gray-900 dark:text-white font-kanit truncate">${escapeHtml(s.isUser ? s.name : s.name)}</span>
                        ${s.isUser
                            ? '<span class="px-1.5 py-0.5 rounded-full bg-purple-600 dark:bg-purple-500 text-white text-[9px] font-extrabold shrink-0 shadow-xs">คุณ</span>'
                            : '<span class="px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[9px] font-bold shrink-0">NPC</span>'}
                    </div>
                    <span class="text-[10px] ${s.isUser ? 'text-purple-700 dark:text-purple-300' : 'text-gray-500 dark:text-gray-400'} truncate block font-medium">${escapeHtml(s.title)}</span>
                </div>
            </div>
            <span class="text-xs font-extrabold font-mono ${s.isUser ? 'text-amber-700 dark:text-yellow-300' : 'text-purple-700 dark:text-purple-300'} shrink-0">
                ${s.dmg} HP
            </span>
        </div>
    `).join('');
}

function openBossRulesModal(boss) {
    const existing = document.getElementById('boss-rules-modal');
    if (existing) existing.remove();

    const isDark = document.documentElement.classList.contains('dark');

    const modal = document.createElement('div');
    modal.id = 'boss-rules-modal';
    modal.className = `fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in ${isDark ? 'dark' : ''}`;

    const cardBg = isDark 
        ? 'bg-slate-900 text-slate-100 border-purple-500/50 shadow-2xl' 
        : 'bg-white text-slate-800 border-purple-200 shadow-2xl';
    const titleColor = isDark ? 'text-white' : 'text-slate-900';
    const bodyTextColor = isDark ? 'text-slate-300' : 'text-slate-600';
    const closeBtnBg = isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200';

    const getCatName = (cat) => cat === 'physics' ? 'ฟิสิกส์' : cat === 'earth' ? 'วิทย์โลก & ธรณีวิทยา' : 'ดาราศาสตร์';
    const getCatColor = (cat) => {
        if (cat === 'physics') return isDark ? 'text-blue-300' : 'text-blue-700';
        if (cat === 'earth') return isDark ? 'text-emerald-300' : 'text-emerald-700';
        return isDark ? 'text-purple-300' : 'text-purple-700';
    };
    const getCatBg = (cat) => {
        if (cat === 'physics') return isDark ? 'bg-blue-950/60 border-blue-700/50' : 'bg-blue-50 border-blue-200';
        if (cat === 'earth') return isDark ? 'bg-emerald-950/60 border-emerald-700/50' : 'bg-emerald-50 border-emerald-200';
        return isDark ? 'bg-purple-950/60 border-purple-700/50' : 'bg-purple-50 border-purple-200';
    };

    // Build all bosses list
    const allBossesHtml = (WEEKLY_BOSSES || []).map(b => {
        const isCurrent = b.id === boss.id;
        return `
            <div class="flex items-center gap-3 p-2.5 rounded-xl ${isCurrent ? (isDark ? 'bg-purple-900/40 border border-purple-500/50' : 'bg-purple-50 border border-purple-300') : ''} transition-all">
                <span class="text-2xl shrink-0">${b.icon}</span>
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-extrabold text-sm ${titleColor} font-kanit">${b.name}</span>
                        ${isCurrent ? `<span class="text-[10px] px-1.5 py-0.5 rounded-full ${isDark ? 'bg-amber-900/60 text-amber-300 border border-amber-600/50' : 'bg-amber-100 text-amber-700 border border-amber-300'} font-bold">ตัวปัจจุบัน</span>` : ''}
                    </div>
                    <p class="text-xs ${bodyTextColor}">
                        หมวด: <span class="font-bold ${getCatColor(b.category)}">${getCatName(b.category)}</span> · HP: ${b.maxHp} · รางวัล: <span class="${isDark ? 'text-amber-300' : 'text-amber-600'} font-bold">+${b.bonusXp} XP</span>
                    </p>
                </div>
            </div>
        `;
    }).join('');

    modal.innerHTML = `
        <div class="${cardBg} rounded-3xl max-w-md w-full p-6 sm:p-7 border relative overflow-hidden font-sarabun">
            <!-- Top Gradient Accent -->
            <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-500 via-purple-500 to-indigo-500"></div>

            <button id="close-boss-modal-btn" class="absolute top-5 right-5 w-8 h-8 rounded-full ${closeBtnBg} flex items-center justify-center transition font-bold cursor-pointer">
                ✕
            </button>

            <!-- Header -->
            <div class="flex items-center gap-3 mb-6">
                <span class="text-3xl shrink-0">⚔️</span>
                <div>
                    <h3 class="font-extrabold text-xl ${titleColor} font-kanit leading-tight">กติกาบอสประจำสัปดาห์</h3>
                    <p class="text-xs ${isDark ? 'text-purple-300' : 'text-purple-600'} font-bold mt-0.5">บอสปัจจุบัน: ${escapeHtml(boss.name)}</p>
                </div>
            </div>

            <!-- Rules List -->
            <div class="space-y-5 mb-6 text-xs sm:text-sm">
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-red-950/80 text-red-300 border border-red-700/50' : 'bg-red-100 text-red-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">🎯</div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">เป้าหมายสัปดาห์ (รายบุคคล)</h4>
                        <p class="${bodyTextColor} leading-relaxed">ภารกิจปราบบอสประจำสัปดาห์รายบุคคล ทำควิซเพื่อลด HP บอสของคุณจาก <span class="${isDark ? 'text-red-300 font-bold' : 'text-red-700 font-bold'}">${boss.maxHp} HP</span> ให้เหลือ 0 ก่อนสิ้นสุดสัปดาห์</p>
                    </div>
                </div>
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-orange-950/80 text-orange-300 border border-orange-700/50' : 'bg-orange-100 text-orange-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">💥</div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">พลังโจมตี</h4>
                        <p class="${bodyTextColor} leading-relaxed">ตอบคำถามถูก 1 ข้อ = ลด HP บอสลง <span class="${isDark ? 'text-orange-300 font-bold' : 'text-orange-700 font-bold'}">5 HP</span> ทันที (บวกเพิ่มตามเลเวลสกิลนักล่าบอสระดับเซียน สูงสุด +3 HP/ข้อ)</p>
                    </div>
                </div>
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-amber-950/80 text-amber-300 border border-amber-700/50' : 'bg-amber-100 text-amber-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">🏆</div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">รางวัลพิชิต & เหรียญตรา</h4>
                        <p class="${bodyTextColor} leading-relaxed">ล้มบอสสำเร็จ รับโบนัส <span class="${isDark ? 'text-amber-300 font-bold' : 'text-amber-600 font-bold'}">+${boss.bonusXp} XP</span> และปลดล็อกเหรียญตราเกียรติยศประจำบอสตัวนั้น!</p>
                    </div>
                </div>
            </div>

            <!-- All Bosses Section -->
            <div class="mb-5">
                <h4 class="font-extrabold text-sm ${titleColor} font-kanit mb-3 flex items-center gap-2">
                    <span>📋</span> รายชื่อบอสทั้งหมด (สลับทุกสัปดาห์)
                </h4>
                <div class="space-y-2 ${isDark ? 'bg-slate-800/60 border-slate-700/60' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-3">
                    ${allBossesHtml}
                </div>
            </div>

            <!-- Action Button -->
            <button id="confirm-boss-modal-btn" class="w-full py-3 bg-gradient-to-r from-red-600 via-purple-600 to-indigo-600 hover:from-red-700 hover:to-indigo-700 text-white font-extrabold font-kanit text-sm rounded-2xl shadow-lg transition active:scale-95 cursor-pointer">
                รับทราบ & พร้อมลุย! ⚔️
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => modal.remove();
    modal.querySelector('#close-boss-modal-btn').onclick = closeModal;
    modal.querySelector('#confirm-boss-modal-btn').onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
}

function openSkillTreeInfoModal() {
    const existing = document.getElementById('skill-tree-info-modal');
    if (existing) existing.remove();

    const isDark = document.documentElement.classList.contains('dark');

    const modal = document.createElement('div');
    modal.id = 'skill-tree-info-modal';
    modal.className = `fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in ${isDark ? 'dark' : ''}`;

    const cardBg = isDark 
        ? 'bg-slate-900 text-slate-100 border-purple-500/50 shadow-2xl' 
        : 'bg-white text-slate-800 border-purple-200 shadow-2xl';

    const titleColor = isDark ? 'text-white' : 'text-slate-900';
    const subtitleColor = isDark ? 'text-purple-300' : 'text-purple-600';
    const bodyTextColor = isDark ? 'text-slate-300' : 'text-slate-600';
    const closeBtnBg = isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200';

    modal.innerHTML = `
        <div class="${cardBg} rounded-3xl max-w-md w-full p-6 sm:p-7 border relative overflow-hidden font-sarabun">
            <!-- Top Gradient Accent -->
            <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500"></div>

            <button id="close-skill-info-modal" class="absolute top-5 right-5 w-8 h-8 rounded-full ${closeBtnBg} flex items-center justify-center transition font-bold cursor-pointer">
                ✕
            </button>

            <!-- Header -->
            <div class="flex items-center gap-3 mb-6">
                <span class="text-3xl shrink-0">🌳</span>
                <div>
                    <h3 class="font-extrabold text-xl ${titleColor} font-kanit leading-tight">คู่มือ Perks</h3>
                    <p class="text-xs ${subtitleColor} font-bold mt-0.5">การสะสม SP และการเพิ่มระดับความสามารถติดตัว</p>
                </div>
            </div>

            <!-- Content List (Spacious & Clean, No heavy nested borders) -->
            <div class="space-y-5 my-6 text-xs sm:text-sm">
                <!-- Item 1: SP Source -->
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-purple-950/80 text-purple-300 border border-purple-700/50' : 'bg-purple-100 text-purple-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                        🌟
                    </div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">แต้ม SP หาจากไหน?</h4>
                        <p class="${bodyTextColor} leading-relaxed">
                            รับทันที <span class="${isDark ? 'text-purple-300 font-bold' : 'text-purple-700 font-bold'}">+1 SP ทุกครั้งที่เลเวลอัป</span> และสามารถรับ <span class="${isDark ? 'text-amber-300 font-bold' : 'text-amber-600 font-bold'}">+1 SP ฟรี</span> จากเควสประจำ 2 สัปดาห์!
                        </p>
                    </div>
                </div>

                <!-- Item 2: Multi-Level -->
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-700/50' : 'bg-indigo-100 text-indigo-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                        📈
                    </div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">การอัปทักษะเป็นลำดับขั้น</h4>
                        <p class="${bodyTextColor} leading-relaxed">
                            อัปเกรดได้หลายระดับ เช่น <span class="${isDark ? 'text-indigo-300 font-bold' : 'text-indigo-700 font-bold'}">Lv.1 (+5%) ➔ Lv.3 (+15%) ➔ Lv.5 (+30%)</span> โดยระดับที่สูงขึ้นจะใช้ SP เพิ่มขึ้น (1-3 SP)
                        </p>
                    </div>
                </div>

                <!-- Item 3: Passive Effects -->
                <div class="flex items-start gap-3.5">
                    <div class="w-9 h-9 rounded-2xl ${isDark ? 'bg-amber-950/80 text-amber-300 border border-amber-700/50' : 'bg-amber-100 text-amber-700'} flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                        ⚡
                    </div>
                    <div>
                        <h4 class="font-extrabold ${titleColor} font-kanit text-sm mb-1">ผลของทักษะติดตัว (Passive Perks)</h4>
                        <p class="${bodyTextColor} leading-relaxed">
                            ทักษะที่อัปเกรดแล้วจะมีผลทำงานถาวร ช่วยเพิ่ม XP ควิซ, เพิ่มโบนัส Combo และลดราคาไอเทมในร้านค้า
                        </p>
                    </div>
                </div>
            </div>

            <!-- Action Button -->
            <button id="confirm-close-skill-info" class="w-full mt-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold font-kanit text-sm rounded-2xl shadow-lg transition active:scale-95 cursor-pointer">
                เข้าใจแล้ว!
            </button>
        </div>
    `;

    document.body.appendChild(modal);

    const closeModal = () => modal.remove();
    modal.querySelector('#close-skill-info-modal').onclick = closeModal;
    modal.querySelector('#confirm-close-skill-info').onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
}

function renderSkillTreeSection(game) {
    const availableSP = game.getAvailableSkillPoints();
    const container = document.getElementById('skill-tree-container');
    if (!container) return;

    // Bi-Weekly Quest progress
    const biWeeklyProgress = game.getBiWeeklyQuestProgress();
    const { quest, currentCount, targetCount, isCompleted, isClaimed } = biWeeklyProgress;
    const progressPercent = Math.min(100, Math.round((currentCount / targetCount) * 100));

    const perkItemsHtml = (SKILL_TREE_PERKS || []).map(perk => {
        const currentLevel = game.getPerkLevel(perk.id);
        const maxLevel = perk.maxLevel || 1;
        const isMaxLevel = currentLevel >= maxLevel;

        const nextLevelDef = perk.levels ? perk.levels.find(l => l.level === currentLevel + 1) : null;
        const currentLevelDef = perk.levels ? perk.levels.find(l => l.level === currentLevel) : null;
        const costSP = nextLevelDef ? nextLevelDef.costSP : 1;
        const canAfford = availableSP >= costSP && !isMaxLevel;

        // Level Pips HTML
        const pipsHtml = Array.from({ length: maxLevel }, (_, i) => {
            const isActive = i < currentLevel;
            return `<div class="w-2.5 h-2.5 rounded-full ${isActive ? 'bg-purple-500 shadow-xs' : 'bg-gray-300 dark:bg-gray-700'}" title="Level ${i + 1}"></div>`;
        }).join('');

        let currentDescText = '';
        if (currentLevel === 0) {
            currentDescText = nextLevelDef ? nextLevelDef.desc : 'ยังไม่เคยอัปเกรด';
        } else {
            currentDescText = currentLevelDef ? currentLevelDef.desc : '';
        }

        let nextPreviewText = '';
        if (!isMaxLevel && currentLevel > 0 && nextLevelDef) {
            nextPreviewText = ` <span class="text-purple-600 dark:text-purple-400 font-bold">(ขั้นถัดไป: ${nextLevelDef.desc})</span>`;
        }

        return `
            <div class="p-4 rounded-2xl ${currentLevel > 0 ? 'bg-purple-50/90 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-800/80 shadow-xs' : 'bg-white dark:bg-gray-800/90 border border-gray-200/90 dark:border-gray-700 shadow-xs'} flex flex-col justify-between gap-3.5 transition-all">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-start gap-3 min-w-0">
                        <span class="text-3xl p-2.5 rounded-2xl ${currentLevel > 0 ? 'bg-purple-200/80 dark:bg-purple-900/60' : 'bg-gray-100 dark:bg-gray-700/80'} shrink-0 shadow-inner">${perk.icon}</span>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap mb-1">
                                <h4 class="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white font-kanit">${escapeHtml(perk.name)}</h4>
                                <span class="px-2 py-0.5 rounded-full ${isMaxLevel ? 'bg-green-100 dark:bg-green-950/80 text-green-700 dark:text-green-300 border border-green-300/40' : currentLevel > 0 ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-300/40' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'} text-[11px] font-bold font-mono">
                                    Lv. ${currentLevel} / ${maxLevel}
                                </span>
                            </div>
                            <p class="text-xs text-gray-600 dark:text-gray-300 font-medium leading-relaxed">
                                ${escapeHtml(currentDescText)}${nextPreviewText}
                            </p>
                        </div>
                    </div>
                </div>

                <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-gray-200/80 dark:border-gray-700/60">
                    <div class="flex items-center gap-1.5" title="ระดับขั้นทักษะ">
                        ${pipsHtml}
                    </div>
                    <button data-perk-id="${perk.id}" ${isMaxLevel || !canAfford ? 'disabled' : ''} class="unlock-perk-btn px-4 py-1.5 rounded-xl text-xs font-black font-kanit transition-all shrink-0 ${isMaxLevel ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border border-green-300/40 cursor-default' : canAfford ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white cursor-pointer shadow-md hover:scale-105 active:scale-95' : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed'}">
                        ${isMaxLevel ? 'สูงสุดแล้ว ✓' : `อัปเกรด (ใช้ ${costSP} SP)`}
                    </button>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div class="flex items-center gap-3">
                <span class="text-2xl p-2 bg-purple-100 dark:bg-purple-950/70 rounded-2xl shrink-0">🌳</span>
                <div>
                    <div class="flex items-center gap-2">
                        <h3 class="font-extrabold text-lg text-gray-900 dark:text-white font-kanit">Perks</h3>
                        <!-- Info Button -->
                        <button id="skill-tree-info-btn" type="button" title="คู่มือ Perks" class="w-5 h-5 rounded-full border border-purple-400/60 bg-purple-500/10 text-purple-600 dark:text-purple-300 font-serif font-bold text-xs flex items-center justify-center hover:bg-purple-600 hover:text-white transition shadow-xs cursor-pointer">
                            i
                        </button>
                        <!-- Respec / Reset SP Button -->
                        <button id="respec-sp-btn" type="button" title="รีเซ็ตแต้ม SP ทั้งหมด" class="px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 hover:bg-red-500 hover:text-white text-slate-600 dark:text-slate-300 font-kanit font-bold text-xs transition border border-slate-300 dark:border-slate-600 cursor-pointer flex items-center gap-1">
                            <span>🔄</span> รีเซ็ต SP
                        </button>
                    </div>
                    <p class="text-xs text-gray-500 dark:text-gray-400 font-medium">สะสม SP เพื่อพัฒนาความสามารถติดตัวถาวรของผู้เรียน</p>
                </div>
            </div>
            <span class="px-4 py-1.5 rounded-full bg-purple-600 text-white text-xs sm:text-sm font-black font-mono border border-purple-400 shadow-lg">
                มี ${availableSP} SP
            </span>
        </div>

        <!-- Bi-Weekly Quest Banner -->
        <div class="mb-5 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-300/80 dark:border-amber-600/40 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2 mb-1">
                    <span class="text-lg">🎯</span>
                    <h4 class="font-extrabold text-sm text-gray-900 dark:text-white font-kanit">${escapeHtml(quest.title)}</h4>
                    <span class="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 text-[10px] font-bold border border-amber-300/40">ภารกิจ 2 สัปดาห์</span>
                </div>
                <p class="text-xs text-gray-600 dark:text-gray-300 mb-2">${escapeHtml(quest.desc)}</p>
                <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden max-w-md">
                    <div class="bg-gradient-to-r from-amber-500 to-purple-600 h-full rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
                </div>
                <div class="flex items-center justify-between text-[11px] font-mono font-bold text-gray-500 dark:text-gray-400 mt-1 max-w-md">
                    <span>ความคืบหน้า: ${currentCount} / ${targetCount} ${quest.type === 'boss_damage' ? 'HP' : quest.type === 'perfect_scores' || quest.type === 'quizzes_completed' ? 'ครั้ง' : 'ข้อ'}</span>
                    <span>รางวัล: +${quest.rewardSP} SP 🎁 +${quest.rewardXP || 100} XP</span>
                </div>
            </div>
            <button id="claim-biweekly-btn" ${!isCompleted || isClaimed ? 'disabled' : ''} class="px-4 py-2 rounded-xl text-xs font-black font-kanit transition-all shrink-0 ${isClaimed ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-default' : isCompleted ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white cursor-pointer shadow-lg animate-bounce' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-300/40 cursor-not-allowed'}">
                ${isClaimed ? 'รับแล้ว ✓' : isCompleted ? '🎁 รับ 1 SP ฟรี!' : `${currentCount}/${targetCount}`}
            </button>
        </div>

        <!-- Perks Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${perkItemsHtml}
        </div>
    `;

    const infoBtn = container.querySelector('#skill-tree-info-btn');
    if (infoBtn) {
        infoBtn.onclick = () => openSkillTreeInfoModal();
    }

    const respecBtn = container.querySelector('#respec-sp-btn');
    if (respecBtn) {
        respecBtn.onclick = () => {
            const spent = game.state.allocatedSkillPoints || 0;
            if (spent <= 0) {
                showToast('ยังไม่ได้ใช้ SP', 'ยังไม่มีการใช้อัปเกรดทักษะใดๆ', 'ℹ️', 'info');
                return;
            }

            const isFree = !game.state.hasUsedFreeRespec;
            const confirmMsg = isFree
                ? `คุณต้องการคืนแต้ม ${spent} SP ทั้งหมดเพื่อจัดสายทักษะใหม่หรือไม่?\n\n✨ สิทธิ์รีเซ็ตฟรีครั้งแรก! (ครั้งถัดไปจะใช้ 1,000 XP)`
                : `คุณต้องการคืนแต้ม ${spent} SP ทั้งหมดเพื่อจัดสายทักษะใหม่หรือไม่?\n\n⚠️ การรีเซ็ตครั้งนี้จะใช้ 1,000 XP`;

            if (confirm(confirmMsg)) {
                const res = game.resetSkillPoints();
                if (res.success) {
                    showToast('รีเซ็ตทักษะสำเร็จ! 🔄', `ได้รับคืน ${res.refundedSP} SP เรียบร้อยแล้ว!`, '✨', 'gold');
                    renderUserInfo(game);
                } else {
                    showToast('ไม่สามารถรีเซ็ตได้', res.message, '⚠️', 'error');
                }
            }
        };
    }

    const claimBiWeeklyBtn = container.querySelector('#claim-biweekly-btn');
    if (claimBiWeeklyBtn && isCompleted && !isClaimed) {
        claimBiWeeklyBtn.onclick = () => {
            const res = game.claimBiWeeklyQuestReward();
            if (res.success) {
                showToast('รับรางวัลสำเร็จ! 🎁', `ได้รับ +1 SP และ +${res.rewardXP} XP ถาวร!`, '✨', 'gold');
                renderUserInfo(game);
            }
        };
    }

    container.querySelectorAll('.unlock-perk-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const perkId = e.currentTarget.dataset.perkId;
            const rect = e.currentTarget.getBoundingClientRect();
            const res = game.allocateSkillPoint(perkId);
            if (res.success) {
                createPurchaseParticles(rect.left + rect.width / 2, rect.top + rect.height / 2);
                showToast('อัปเกรดทักษะสำเร็จ! 🌳', `ทักษะ "${res.perk.name}" เป็นระดับ ${res.newLevel} แล้ว!`, '✨', 'gold');
                renderUserInfo(game);
            } else {
                showToast('ไม่สามารถอัปเกรดได้', res.message, '⚠️', 'error');
            }
        });
    });
}

function setupQuestSubTabs() {
    const buttons = document.querySelectorAll('.quest-subtab-btn');
    if (buttons.length === 0) return;

    const activeClasses = ['bg-white', 'dark:bg-gray-600', 'text-blue-600', 'dark:text-blue-300', 'shadow-xs'];
    const inactiveClasses = ['text-gray-500', 'dark:text-gray-400', 'hover:text-gray-800', 'dark:hover:text-gray-200'];

    buttons.forEach((btn) => {
        if (btn.dataset.questTabsBound === 'true') return;
        btn.dataset.questTabsBound = 'true';
        btn.addEventListener('click', () => {
            const target = btn.dataset.questTab;
            buttons.forEach((b) => {
                const isActive = b.dataset.questTab === target;
                b.setAttribute('aria-selected', String(isActive));
                b.classList.remove(...activeClasses, ...inactiveClasses);
                b.classList.add(...(isActive ? activeClasses : inactiveClasses));
            });

            ['daily', 'weekly', 'monthly'].forEach((name) => {
                const panel = document.getElementById(`quest-panel-${name}`);
                if (panel) panel.classList.toggle('hidden', name !== target);
            });
        });
    });
}

function updateQuestNotificationDots(game) {
    const dailyDot = document.getElementById('quest-dot-daily');
    if (dailyDot && typeof game?.canClaimMysteryChest === 'function') {
        dailyDot.classList.toggle('hidden', !game.canClaimMysteryChest());
    }

    const weeklyDot = document.getElementById('quest-dot-weekly');
    if (weeklyDot && typeof game?.getWeeklyQuestProgress === 'function') {
        const w = game.getWeeklyQuestProgress();
        weeklyDot.classList.toggle('hidden', !(w && w.isCompleted && !w.isClaimed));
    }

    const monthlyDot = document.getElementById('quest-dot-monthly');
    if (monthlyDot && typeof game?.getMonthlyQuestProgress === 'function') {
        const m = game.getMonthlyQuestProgress();
        monthlyDot.classList.toggle('hidden', !(m && m.isCompleted && !m.isClaimed));
    }
}

function renderWeeklyAndMonthlyQuests(game) {
    const weeklyContainer = document.getElementById('profile-weekly-quest-container');
    const monthlyContainer = document.getElementById('profile-monthly-quest-container');

    if (weeklyContainer) {
        const wProgress = game.getWeeklyQuestProgress();
        const { quest, currentCount, targetCount, isCompleted, isClaimed } = wProgress;
        const pct = Math.min(100, Math.round((currentCount / targetCount) * 100));

        weeklyContainer.innerHTML = `
            <div class="space-y-3">
                <h4 class="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-widest flex items-center justify-between">
                    <span class="flex items-center gap-1.5">
                        <span aria-hidden="true">📅</span>
                        <span>ภารกิจประจำสัปดาห์ (Weekly)</span>
                    </span>
                    <span class="text-[10px] text-slate-400 font-bold normal-case">รีเซ็ตทุกวันจันทร์</span>
                </h4>
                <div class="p-4 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] relative overflow-hidden">
                    <div class="flex items-start gap-3">
                        <span class="w-10 h-10 shrink-0 rounded-xl bg-blue-500/15 border border-blue-500/20 text-lg flex items-center justify-center" aria-hidden="true">📜</span>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center justify-between gap-2 mb-0.5">
                                <h5 class="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white font-kanit truncate">${escapeHtml(quest.title)}</h5>
                                <span class="text-xs font-black font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">+${quest.rewardXP} XP</span>
                            </div>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-2.5">${escapeHtml(quest.desc)}</p>
                            <div class="w-full bg-slate-900/10 dark:bg-white/10 rounded-full h-1.5 overflow-hidden mb-1.5">
                                <div class="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                                <span>${currentCount} / ${targetCount}</span>
                                <button id="claim-weekly-btn" ${!isCompleted || isClaimed ? 'disabled' : ''} class="px-3 py-1 rounded-full text-xs font-bold font-kanit ${isClaimed ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-default' : isCompleted ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white cursor-pointer shadow-md' : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 cursor-not-allowed'}">
                                    ${isClaimed ? 'รับแล้ว ✓' : isCompleted ? 'รับรางวัล!' : `${currentCount}/${targetCount}`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const btn = weeklyContainer.querySelector('#claim-weekly-btn');
        if (btn && isCompleted && !isClaimed) {
            btn.onclick = () => {
                const res = game.claimWeeklyQuestReward();
                if (res.success) {
                    showToast('รับรางวัลสำเร็จ! 🎁', `ได้รับ +${res.rewardXP} XP ถาวร!`, '✨', 'gold');
                    renderUserInfo(game);
                }
            };
        }
    }

    if (monthlyContainer) {
        const mProgress = game.getMonthlyQuestProgress();
        const { quest, currentCount, targetCount, isCompleted, isClaimed } = mProgress;
        const pct = Math.min(100, Math.round((currentCount / targetCount) * 100));

        monthlyContainer.innerHTML = `
            <div class="space-y-3">
                <h4 class="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400 tracking-widest flex items-center justify-between">
                    <span class="flex items-center gap-1.5">
                        <span aria-hidden="true">🗓️</span>
                        <span>ภารกิจประจำเดือน (Monthly)</span>
                    </span>
                    <span class="text-[10px] text-slate-400 font-bold normal-case">รีเซ็ตทุกวันที่ 1</span>
                </h4>
                <div class="p-4 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] relative overflow-hidden">
                    <div class="flex items-start gap-3">
                        <span class="w-10 h-10 shrink-0 rounded-xl bg-emerald-500/15 border border-emerald-500/20 text-lg flex items-center justify-center" aria-hidden="true">🏆</span>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center justify-between gap-2 mb-0.5">
                                <h5 class="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white font-kanit truncate">${escapeHtml(quest.title)}</h5>
                                <span class="text-xs font-black font-mono tabular-nums text-purple-600 dark:text-purple-300 shrink-0">+${quest.rewardSP} SP · +${quest.rewardXP} XP</span>
                            </div>
                            <p class="text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-2.5">${escapeHtml(quest.desc)}</p>
                            <div class="w-full bg-slate-900/10 dark:bg-white/10 rounded-full h-1.5 overflow-hidden mb-1.5">
                                <div class="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                            </div>
                            <div class="flex items-center justify-between text-[11px] font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                                <span>${currentCount} / ${targetCount}</span>
                                <button id="claim-monthly-btn" ${!isCompleted || isClaimed ? 'disabled' : ''} class="px-3 py-1 rounded-full text-xs font-bold font-kanit ${isClaimed ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-default' : isCompleted ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white cursor-pointer shadow-md' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-not-allowed'}">
                                    ${isClaimed ? 'รับแล้ว ✓' : isCompleted ? 'รับรางวัล!' : `${currentCount}/${targetCount}`}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const btn = monthlyContainer.querySelector('#claim-monthly-btn');
        if (btn && isCompleted && !isClaimed) {
            btn.onclick = () => {
                const res = game.claimMonthlyQuestReward();
                if (res.success) {
                    showToast('รับรางวัลสำเร็จ! 🎁', `ได้รับ +${res.rewardSP} SP และ +${res.rewardXP} XP ถาวร!`, '✨', 'gold');
                    renderUserInfo(game);
                }
            };
        }
    }

    updateQuestNotificationDots(game);
}

function renderSyncStatus(game) {
    const wrapper = document.getElementById('sync-status-wrapper');
    const statusEl = document.getElementById('connection-status');
    const lastSyncEl = document.getElementById('last-sync-display');

    if (!wrapper || !statusEl) return;

    wrapper.classList.remove('hidden');

    // Access authManager from game instance if available
    const user = game.authManager?.currentUser;
    const isOnline = navigator.onLine;

    if (!user) {
        // Guest Mode
        statusEl.innerHTML = `
            <span class="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
            <span>Guest (Local)</span>
        `;
        statusEl.className = "inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-slate-400";
        if (lastSyncEl) lastSyncEl.textContent = "";
    } else {
        if (isOnline) {
            statusEl.innerHTML = `
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Cloud Synced</span>
            `;
            statusEl.className = "inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400";
        } else {
            statusEl.innerHTML = `
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <span>Offline</span>
            `;
            statusEl.className = "inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400";
        }

        if (lastSyncEl && lastSyncTime) {
            const timeStr = lastSyncTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
            lastSyncEl.textContent = `ล่าสุด: ${timeStr}`;
        }
    }
}

function renderBadgeIconHtml(item, imgSizeClass = 'w-11 h-11 sm:w-12 sm:h-12') {
    if (item && typeof item.iconImg === 'string' && item.iconImg.trim()) {
        const altText = escapeHtml(item.name || item.title || '');
        const src = escapeHtml(resolveSimAsset(item.iconImg));
        return `<img src="${src}" alt="${altText}" class="${imgSizeClass} object-contain mx-auto pointer-events-none">`;
    }
    return item?.icon || '';
}

function renderRecentBadges(game) {
    const container = document.getElementById('recent-badges');
    if (!container) return;

    const recentBadges = game.getEarnedBadges().slice(-3).reverse();

    if (recentBadges.length === 0) {
        container.innerHTML = '<span class="text-sm text-gray-400">ยังไม่มีเหรียญรางวัล</span>';
    } else {
        container.innerHTML = recentBadges.map(b => `
            <div class="recent-badge-item w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center text-xl shadow-sm border border-yellow-200 dark:border-yellow-700/50 transition-transform hover:scale-110 cursor-pointer" title="${b.name}: ${b.desc}" data-id="${b.id}">
                ${renderBadgeIconHtml(b, 'w-6 h-6')}
            </div>
        `).join('');
    }
}

function setupNameEditSystem(game) {
    const nameModal = new ModalHandler('name-edit-modal');
    const editBtn = document.getElementById('edit-name-btn');
    const saveBtn = document.getElementById('save-name-btn');
    const nameInput = document.getElementById('new-display-name');
    const currentXpEl = document.getElementById('name-change-current-xp');
    const NAME_CHANGE_COST = 50;

    if (editBtn) {
        editBtn.addEventListener('click', () => {
            if (nameInput) nameInput.value = game.state.displayName || '';
            if (currentXpEl) currentXpEl.textContent = game.state.xp.toLocaleString();

            // Disable save button if not enough XP
            if (saveBtn) {
                const isFree = game.state.freeNameChangeAvailable;

                if (isFree) {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = `<span>บันทึก (ฟรี 1 ครั้ง)</span>`;
                    saveBtn.classList.remove('opacity-50', 'cursor-not-allowed', 'bg-gray-400');
                    saveBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
                } else if (game.state.xp < NAME_CHANGE_COST) {
                    saveBtn.disabled = true;
                    saveBtn.innerHTML = `<span>ต้องการ ${NAME_CHANGE_COST} XP</span>`;
                    saveBtn.classList.add('opacity-50', 'cursor-not-allowed', 'bg-gray-400');
                    saveBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
                } else {
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = `<span>บันทึก (ใช้ ${NAME_CHANGE_COST} XP)</span>`;
                    saveBtn.classList.remove('opacity-50', 'cursor-not-allowed', 'bg-gray-400');
                    saveBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
                }
            }

            nameModal.open();
            // Focus input after modal opens
            setTimeout(() => nameInput?.focus(), 100);
        });
    }

    if (saveBtn && nameInput) {
        const saveName = () => {
            const isFree = game.state.freeNameChangeAvailable;

            if (!isFree && game.state.xp < NAME_CHANGE_COST) {
                showToast('XP ไม่พอ', `คุณต้องการ ${NAME_CHANGE_COST} XP เพื่อเปลี่ยนชื่อ`, '⚠️', 'error');
                return;
            }

            const newName = nameInput.value.trim();
            if (newName) {
                if (newName === (game.state.displayName || '').trim()) {
                    showToast('ไม่มีการเปลี่ยนแปลง', 'ชื่อนี้ตรงกับชื่อปัจจุบันของคุณอยู่แล้ว', 'ℹ️');
                    nameModal.close();
                    return;
                }
                let toastMsg = '';
                if (isFree) {
                    game.state.freeNameChangeAvailable = false;
                    toastMsg = `เปลี่ยนชื่อเรียบร้อยแล้ว (ฟรี)`;
                    game.setDisplayName(newName);
                    renderUserInfo(game);
                    nameModal.close();
                    showToast('บันทึกสำเร็จ', toastMsg, '✏️');
                } else {
                    // FIX: ใช้ spendXP เพื่อบันทึกประวัติการใช้จ่าย (ป้องกัน XP เด้งคืนตอนคำนวณใหม่)
                    if (game.spendXP(NAME_CHANGE_COST)) {
                        toastMsg = `เปลี่ยนชื่อเรียบร้อยแล้ว (-${NAME_CHANGE_COST} XP)`;
                        game.setDisplayName(newName);
                        renderUserInfo(game);
                        nameModal.close();
                        showToast('บันทึกสำเร็จ', toastMsg, '✏️');
                    } else {
                        showToast('ข้อผิดพลาด', 'XP ไม่เพียงพอ', '❌', 'error');
                    }
                }
            } else {
                showToast('ข้อผิดพลาด', 'กรุณาระบุชื่อ', '⚠️', 'error');
            }
        };

        saveBtn.addEventListener('click', saveName);

        // Allow Enter key to save
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') saveName();
        });
    }
}

function setupResetSystem(game) {
    const resetBtn = document.getElementById('reset-gamification-btn');
    if (!resetBtn) return;

    // Reuse the common confirmation modal
    const confirmModal = new ModalHandler('confirm-action-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const descEl = document.getElementById('confirm-modal-description');

    resetBtn.addEventListener('click', () => {
        if (titleEl) titleEl.textContent = 'รีเซ็ตข้อมูลความคืบหน้า?';
        if (descEl) descEl.innerHTML = 'คุณแน่ใจหรือไม่ที่จะลบข้อมูลเลเวล, XP, และเหรียญรางวัลทั้งหมด? <br><strong class="text-red-600 dark:text-red-500">การกระทำนี้ไม่สามารถย้อนกลับได้</strong>';

        const confirmBtn = document.getElementById('confirm-action-btn');
        if (!confirmBtn) return;

        // Clone button to remove old listeners
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        newConfirmBtn.addEventListener('click', async () => {
            newConfirmBtn.disabled = true;
            newConfirmBtn.textContent = 'กำลังล้างข้อมูล...';
            try {
                if (game.authManager && typeof game.authManager.clearAllCloudHistory === 'function') {
                    await game.authManager.clearAllCloudHistory();
                }
                game.resetProgress();
                if (game.authManager && typeof game.authManager.saveUserData === 'function') {
                    await game.authManager.saveUserData(game.state);
                }
            } catch (err) {
                console.warn('Reset cloud sync error:', err);
            }

            // Clear all quiz history & analysis cache from localStorage for a complete reset
            Object.keys(localStorage).forEach(key => {
                if (key.startsWith('quizState-') || key === 'strengths_weaknesses_cache_v3') {
                    localStorage.removeItem(key);
                }
            });

            confirmModal.close();
            window.location.reload(); // Reload to reflect changes
        });

        confirmModal.open();
    });
}

function setupRecalculateSystem(game) {
    const recalcBtn = document.getElementById('recalculate-xp-btn');
    if (!recalcBtn) return;

    recalcBtn.addEventListener('click', () => {
        // Add loading animation
        const icon = recalcBtn.querySelector('svg');
        if (icon) icon.classList.add('animate-spin');
        recalcBtn.disabled = true;
        recalcBtn.classList.add('opacity-75', 'cursor-not-allowed');

        setTimeout(() => {
            try {
                const result = game.recalculateFromHistory();
                renderUserInfo(game);
                renderTrackProgress(game);
                showToast('คำนวณใหม่สำเร็จ', `คะแนนของคุณคือ ${result.totalXP.toLocaleString()} XP จาก ${result.completed} แบบทดสอบ`, '✅');
            } catch (e) {
                console.error(e);
                showToast('เกิดข้อผิดพลาด', 'ไม่สามารถคำนวณคะแนนใหม่ได้', '❌', 'error');
            } finally {
                if (icon) icon.classList.remove('animate-spin');
                recalcBtn.disabled = false;
                recalcBtn.classList.remove('opacity-75', 'cursor-not-allowed');
            }
        }, 500); // Fake delay for UX
    });
}

function setupRefreshChartsSystem(game) {
    const refreshBtn = document.getElementById('refresh-charts-btn');
    if (!refreshBtn) return;

    refreshBtn.addEventListener('click', async () => {
        // Add rotation animation class
        const icon = refreshBtn.querySelector('svg');
        if (icon) icon.classList.add('animate-spin');

        // Show loaders
        document.getElementById('radar-chart-loader')?.classList.remove('hidden');
        document.getElementById('history-chart-loader')?.classList.remove('hidden');
        document.getElementById('strengths-weaknesses-loader')?.classList.remove('hidden');

        const allProgress = await getDetailedProgressForAllQuizzes();
        const [r1, r2, r3] = await Promise.all([
            renderRadarChart(game, allProgress),
            renderProficiencyHistoryChart(game, allProgress),
            renderStrengthsWeaknesses(allProgress)
        ]);

        if (r1 && r2 && r3) {
            refreshBtn.classList.add('hidden');
        }

        // Remove animation
        if (icon) icon.classList.remove('animate-spin');

        showToast('อัปเดตข้อมูล', 'โหลดข้อมูลกราฟล่าสุดเรียบร้อยแล้ว', '🔄');
    });
}

function setupManualSync(game) {
    const btn = document.getElementById('manual-sync-btn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        const icon = btn.querySelector('svg');
        if (icon) icon.classList.add('animate-spin');

        // Disable button
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');

        try {
            const success = await game.forceCloudSync();
            if (success) {
                lastSyncTime = new Date();
                renderSyncStatus(game);
                showToast('ซิงค์ข้อมูลสำเร็จ', 'ข้อมูลล่าสุดถูกโหลดเรียบร้อยแล้ว', '☁️');
            } else {
                if (!game.authManager.currentUser) {
                    showToast('ไม่ได้เข้าสู่ระบบ', 'ระบบบันทึกข้อมูลในเครื่อง (Local) เท่านั้น', '💻');
                } else {
                    showToast('ซิงค์ไม่สำเร็จ', 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้', '⚠️', 'error');
                }
            }
        } catch (e) {
            console.error(e);
            showToast('ข้อผิดพลาด', 'เกิดข้อผิดพลาดในการซิงค์', '❌', 'error');
        } finally {
            if (icon) icon.classList.remove('animate-spin');
            btn.disabled = false;
            btn.classList.remove('opacity-50', 'cursor-not-allowed');
        }
    });
}

/**
 * Calculates the level and rank title for a given XP score and leaderboard type.
 * This is a helper for leaderboard rendering.
 * @param {number} xp The XP score.
 * @param {string} type The type of leaderboard (e.g., 'xp', 'astronomyTrackXP').
 * @returns {{level: number, title: string}}
 */
function getLevelInfoForLeaderboard(xp, type) {
    let track = 'overall';

    const configCat = SiteConfig.categories.find(c => c.id === type);
    if (configCat && configCat.track) track = configCat.track;

    // Map specific proficiency fields to their main tracks
    for (const group of Object.values(PROFICIENCY_GROUPS)) {
        if (group.field === type) {
            track = group.track;
            break;
        }
    }

    let level = 1;
    for (const threshold of XP_THRESHOLDS) {
        if (xp >= threshold.xp) {
            level = threshold.level;
        } else {
            break;
        }
    }

    const titles = TRACK_TITLES[track] || TRACK_TITLES.overall;
    const titleIndex = Math.min(level - 1, titles.length - 1);
    const title = titles[titleIndex];
    return { level, title };
}

function setupLeaderboardSystem(game) {
    const listContainer = document.getElementById('leaderboard-list');
    const tabs = document.querySelectorAll('.leaderboard-tab');

    if (!listContainer) return;

    const renderList = async (type) => {
        // Show loading
        listContainer.innerHTML = `
            <div class="flex flex-col items-center justify-center h-40 text-gray-500">
                <svg class="animate-spin h-6 w-6 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <span>กำลังโหลดอันดับ...</span>
            </div>
        `;

        try {
            // OPTIMIZATION: Don't wait for Auth to fetch Top 10. 
            // Rules are public (read: if true). If user logs in later, 
            // the 'gamification-updated' event will trigger a re-render to highlight 'Me'.
            const usersRef = collection(db, 'users');
            const q = query(usersRef, orderBy(type, 'desc'), limit(10));
            const querySnapshot = await game.authManager.retryOperation(() => getDocs(q));

            const leaderboard = [];
            querySnapshot.forEach((doc) => {
                leaderboard.push({ id: doc.id, ...doc.data() });
            });

            if (leaderboard.length === 0) {
                listContainer.innerHTML = `<div class="text-center py-8 text-gray-500">ยังไม่มีข้อมูลการจัดอันดับ</div>`;
                return;
            }

            const rankedLeaderboard = rankLeaderboardEntries(leaderboard, type);

            const currentUser = game.authManager?.currentUser;
            const currentUserId = currentUser ? currentUser.uid : null;

            // Check if user is in top 10
            const userInTop10 = rankedLeaderboard.some(entry => entry.user.id === currentUserId);
            let userRankData = null;

            // If user not in top 10 and logged in, fetch their rank
            if (!userInTop10 && currentUserId) {
                try {
                    const userScore = computeLeaderboardScore(game.state, type);

                    // -- BEGIN CACHE LOGIC --
                    const cacheKey = `cached_rank_${type}_${currentUserId}`;
                    const cachedDataStr = localStorage.getItem(cacheKey);
                    let cachedData = null;
                    if (cachedDataStr) {
                        try { cachedData = JSON.parse(cachedDataStr); } catch (e) { }
                    }

                    // For normal fetches, use 5 minutes. For rate-limited fallbacks, wait 4 hours to avoid spam.
                    const CACHE_TTL = cachedData?.isFailure ? 4 * 60 * 60 * 1000 : 5 * 60 * 1000;
                    let rank = null;

                    if (cachedData && cachedData.score === userScore && (Date.now() - cachedData.timestamp < CACHE_TTL)) {
                        rank = cachedData.rank;
                    } else {
                        // Cache miss or expired, count users with higher score
                        const rankQuery = query(usersRef, where(type, '>', userScore));
                        const snapshot = await game.authManager.retryOperation(() => getCountFromServer(rankQuery));
                        rank = snapshot.data().count + 1;

                        // Save to cache
                        localStorage.setItem(cacheKey, JSON.stringify({
                            rank: rank,
                            score: userScore,
                            timestamp: Date.now()
                        }));
                    }
                    // -- END CACHE LOGIC --

                    userRankData = {
                        rank: rank,
                        id: currentUserId,
                        displayName: game.state.displayName,
                        avatar: game.state.avatar,
                        selectedTitle: game.state.selectedTitle,
                        score: userScore,
                        _computedScore: userScore,
                        isMe: true,
                        level: game.state.level // เพิ่ม level เพื่อให้ renderRow ใช้งานได้
                    };
                } catch (err) {
                    // Suppress loud quota errors to keep console clean, but provide a fallback rank
                    if (err.code === 'resource-exhausted' || err?.message?.includes('Quota') || err?.message?.includes('exceeded')) {
                        console.debug("Leaderboard rank fetch quota exceeded (falling back to cached/50+)");

                        // Prevent spamming the network by caching the failure state
                        const CACHE_KEY = `cached_rank_${type}_${currentUserId}`;
                        const cachedDataStr = localStorage.getItem(CACHE_KEY);
                        let fallbackRank = '50+';
                        if (cachedDataStr) {
                            try {
                                const parsedCache = JSON.parse(cachedDataStr);
                                if (parsedCache && parsedCache.rank !== undefined) fallbackRank = parsedCache.rank;
                            } catch {
                                fallbackRank = '50+';
                            }
                        }

                        const fallbackScore = computeLeaderboardScore(game.state, type);
                        localStorage.setItem(CACHE_KEY, JSON.stringify({
                            rank: fallbackRank,
                            score: fallbackScore, // Use current score for consistency
                            timestamp: Date.now(), // Set timestamp
                            isFailure: true // Flag so we wait 4 hours instead of 5 mins
                        }));

                        userRankData = {
                            rank: fallbackRank,
                            id: currentUserId,
                            displayName: game.state.displayName,
                            avatar: game.state.avatar,
                            selectedTitle: game.state.selectedTitle,
                            score: fallbackScore,
                            _computedScore: fallbackScore,
                            isMe: true,
                            level: game.state.level
                        };
                    } else {
                        console.warn("Failed to fetch user rank:", err);
                    }
                }
            }

            // --- DAILY RANK CHANGE LOGIC (Shared with leaderboard.html) ---
            let rankChangeHtml = '';
            if (userInTop10 || userRankData) {
                const myCurrentRank = userInTop10
                    ? (rankedLeaderboard.find(entry => entry.user.id === currentUserId)?.rank ?? null)
                    : userRankData.rank;

                const delta = getDailyRankDelta(type, currentUserId, myCurrentRank);

                if (delta !== null && delta > 0) {
                    rankChangeHtml = `<span class="text-[10px] sm:text-xs font-bold text-green-500 flex items-center gap-0.5" title="อันดับขึ้น ${delta} อันดับจากต้นวัน">▲ ${delta}</span>`;
                } else if (delta !== null && delta < 0) {
                    rankChangeHtml = `<span class="text-[10px] sm:text-xs font-bold text-red-500 flex items-center gap-0.5" title="อันดับลง ${Math.abs(delta)} อันดับจากต้นวัน">▼ ${Math.abs(delta)}</span>`;
                } else if (delta === 0) {
                    rankChangeHtml = `<span class="text-[10px] sm:text-xs font-bold text-gray-300 dark:text-gray-600" title="อันดับคงที่">-</span>`;
                }
            }

            const leaderboardRowsData = [];

            const renderRow = (user, rank, isMe) => {

                let rankDisplay = `<span class="font-bold text-gray-500 w-6 text-center text-sm sm:text-base">${rank}</span>`;
                const score = isMe && user.score !== undefined
                    ? toSafeInt(user.score, 0)
                    : (user._computedScore !== undefined ? toSafeInt(user._computedScore, 0) : computeLeaderboardScore(user, type));
                if (score > 0) {
                    if (rank === 1) rankDisplay = `<span class="text-xl sm:text-2xl">🥇</span>`;
                    if (rank === 2) rankDisplay = `<span class="text-xl sm:text-2xl">🥈</span>`;
                    if (rank === 3) rankDisplay = `<span class="text-xl sm:text-2xl">🥉</span>`;
                }
                const scoreFormatted = score.toLocaleString();

                let track = 'overall';

                const configCat = SiteConfig.categories.find(c => c.id === type);
                if (configCat && configCat.track) track = configCat.track;

                let level = 1;
                let rankTitle = 'ผู้เริ่มต้น';

                if (track === 'overall') {
                    // FIX: สำหรับ Overall ให้ใช้ level ของ user นั้นๆ โดยตรง (เพราะ level ไม่ได้ขึ้นกับ XP อย่างเดียวแล้ว)
                    level = Math.max(1, toSafeInt(user.level, 1));
                    const titles = TRACK_TITLES.overall;
                    const titleIndex = Math.min(Math.max(0, level - 1), titles.length - 1);
                    rankTitle = titles[titleIndex];
                } else {
                    // สำหรับสายวิชาอื่น คำนวณจาก XP ได้เลย
                    const levelInfo = game.getLevelInfo(score, track);
                    level = levelInfo.level;
                    rankTitle = levelInfo.title;
                }

                const avatar = String(user.avatar || '🧑‍🎓');
                const isImage = avatar.includes('/') || avatar.includes('.');
                const avatarContent = isImage
                    ? (isSafeAvatarUrl(avatar)
                        ? `<img src="${escapeHtml(avatar)}" alt="Avatar" class="w-full h-full rounded-full object-cover">`
                        : `<span class="text-2xl sm:text-3xl">🧑‍🎓</span>`)
                    : `<span class="text-2xl sm:text-3xl">${escapeHtml(avatar)}</span>`;

                const levelBorderClass = getLevelBorderClass(level);
                const avatarFrameClass = getAvatarFrameClass(avatar, 'small');
                const safeDisplayName = escapeHtml(formatLeaderboardDisplayName(user.displayName));
                const safeRankTitle = escapeHtml(rankTitle);
                const safeSelectedTitle = user.selectedTitle ? escapeHtml(user.selectedTitle) : '';
                const rowIndex = leaderboardRowsData.push(user) - 1;
                const avatarHtml = `
                    <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-full p-0.5 shadow-md ${levelBorderClass}">
                        <div class="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center overflow-hidden ${avatarFrameClass}">
                            ${avatarContent}
                        </div>
                    </div>
                `;

                return `
                    <div role="button" tabindex="0" data-row-index="${rowIndex}" class="profile-lb-row cursor-pointer flex items-center gap-2 sm:gap-4 p-2 sm:p-3 rounded-lg ${isMe ? 'bg-blue-50 border border-blue-200 dark:bg-blue-900/20 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30 hover:shadow-md hover:scale-[1.02] z-10 relative' : 'hover:bg-gray-50 dark:hover:bg-gray-700/30'} transition-all duration-200">
                        <div class="flex items-center justify-center w-6 sm:w-8 flex-shrink-0">
                            ${rankDisplay}
                        </div>
                    <div class="flex-shrink-0 relative">
                            ${avatarHtml}
                        </div>
                        <div class="flex-grow min-w-0 flex flex-col justify-center">
                            <div class="font-bold text-sm sm:text-base text-gray-800 dark:text-gray-200 truncate flex items-center gap-2">
                                ${safeDisplayName} 
                                ${isMe ? `<span class="text-xs text-blue-600 dark:text-blue-400 font-bold bg-blue-100 dark:bg-blue-900/40 px-1.5 py-0.5 rounded-md">(คุณ)</span> ${rankChangeHtml}` : ''}
                            </div>
                            <div class="text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-tight">
                                <span class="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">${safeRankTitle}</span>
                                ${safeSelectedTitle ? `<span class="hidden sm:inline text-gray-300 dark:text-gray-600">•</span> <span class="truncate max-w-[100px] sm:max-w-none">《 ${safeSelectedTitle} 》</span>` : ''}
                            </div>
                        </div>
                        <div class="flex-shrink-0 text-right">
                            <div class="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm sm:text-base">
                                ${scoreFormatted}
                            </div>
                            <div class="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 font-medium uppercase">XP</div>
                        </div>
                    </div>
                `;
            };

            let listHtml = rankedLeaderboard.map(({ user, rank }) => renderRow(user, rank, user.id === currentUserId)).join('');

            if (userRankData) {
                listHtml += `
                    <div class="flex items-center justify-center py-1 opacity-50">
                        <div class="h-1 w-1 bg-gray-400 rounded-full mx-0.5"></div>
                        <div class="h-1 w-1 bg-gray-400 rounded-full mx-0.5"></div>
                        <div class="h-1 w-1 bg-gray-400 rounded-full mx-0.5"></div>
                    </div>
                    ${renderRow(userRankData, userRankData.rank, true)}
                `;
            }

            listHtml += `
                <div class="mt-3 text-center">
                    <a href="./leaderboard.html" class="text-sm font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors">
                        ดูอันดับทั้งหมด &rarr;
                    </a>
                </div>
            `;
            listContainer.innerHTML = listHtml;
            listContainer._leaderboardRowsData = leaderboardRowsData;
            if (!listContainer.dataset.profileLbDelegated) {
                listContainer.dataset.profileLbDelegated = 'true';
                const handleOpenRow = (e) => {
                    const row = e.target.closest('.profile-lb-row');
                    if (!row) return;
                    const idx = Number(row.dataset.rowIndex);
                    const userData = listContainer._leaderboardRowsData?.[idx];
                    if (userData) openProfileModal(userData, row);
                };
                listContainer.addEventListener('click', handleOpenRow);
                listContainer.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        const row = e.target.closest('.profile-lb-row');
                        if (!row) return;
                        e.preventDefault();
                        handleOpenRow(e);
                    }
                });
            }

        } catch (error) {
            console.error("Leaderboard error:", error);
            listContainer.innerHTML = `<div class="text-center py-8 text-red-500 text-sm">ไม่สามารถโหลดข้อมูลได้<br>(ต้องเชื่อมต่ออินเทอร์เน็ต)</div>`;
        }
    };

    // Tab switching logic
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.className = "leaderboard-tab flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200");
            tab.className = "leaderboard-tab flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300";
            renderList(tab.dataset.type);
        });
    });

    // Initial load
    renderList('xp');
}

function setupShopShortcut() {
    const shortcutBtn = document.getElementById('goto-shop-btn');
    const shopSection = document.getElementById('shop-section');
    const shopContent = document.getElementById('shop-content');
    const shopHeader = shopContent?.previousElementSibling;

    if (!shortcutBtn || !shopSection || !shopContent || !shopHeader) return;

    shortcutBtn.addEventListener('click', (e) => {
        e.preventDefault();

        // Expand the shop if it's collapsed
        const isCollapsed = shopContent.style.maxHeight === '0px';
        if (isCollapsed) {
            const icon = shopHeader.querySelector('.chevron-icon');
            shopContent.style.maxHeight = shopContent.scrollHeight + "px";
            shopContent.style.opacity = "1";
            if (icon) icon.classList.remove('-rotate-90');

            // FIX: เพิ่ม listener เพื่อรอให้ animation เปิดจบก่อน
            // แล้วจึงปลดล็อกความสูง (max-height: none) เพื่อให้ accordion ย่อยขยายตัวได้
            const onTransitionEnd = () => {
                if (shopContent.style.opacity === "1") { // ตรวจสอบว่ายังเปิดอยู่
                    shopContent.style.maxHeight = "none";
                    shopContent.style.overflow = "visible";
                }
                shopContent.removeEventListener('transitionend', onTransitionEnd);
            };
            shopContent.addEventListener('transitionend', onTransitionEnd);
        }

        // หน่วงเวลาเล็กน้อยเพื่อให้ browser ได้ render layout ใหม่ก่อนเลื่อนจอ
        setTimeout(() => {
            shopSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

            // Highlight effect: เพิ่มขอบสีเหลืองและขยายขนาดเล็กน้อยชั่วคราว
            shopSection.classList.add('ring-4', 'ring-yellow-400', 'scale-[1.02]', 'z-10');
            setTimeout(() => {
                shopSection.classList.remove('ring-4', 'ring-yellow-400', 'scale-[1.02]', 'z-10');
            }, 1500);
        }, 50);
    });
}

function setupCollapsibleSections() {
    const headers = document.querySelectorAll('.collapsible-header');
    const expandAllBtn = document.getElementById('expand-all-btn');
    const collapseAllBtn = document.getElementById('collapse-all-btn');

    // Function to toggle a single section
    const toggleSection = (header, forceExpand = null) => {
        const targetId = header.dataset.target;
        const content = document.getElementById(targetId); // This is the outer container
        const icon = header.querySelector('.chevron-icon');

        if (!content || !icon) return;

        // Check current state (if max-height is 0, it's collapsed)
        const isCollapsed = content.style.maxHeight === '0px';
        const shouldExpand = forceExpand !== null ? forceExpand : isCollapsed;

        if (shouldExpand) {
            // Expand
            // content.classList.remove('hidden'); // No longer using hidden class for animation
            content.style.maxHeight = content.scrollHeight + "px";
            content.style.opacity = "1";
            icon.classList.remove('-rotate-90'); // Point down

            // NEW: ปลดล็อกความสูงหลังจาก Animation จบ เพื่อให้ Accordion ซ้อนข้างในขยายได้
            const onTransitionEnd = () => {
                if (content.style.opacity === "1") {
                    content.style.maxHeight = "none";
                    content.style.overflow = "visible";
                }
                content.removeEventListener('transitionend', onTransitionEnd);
            };
            content.addEventListener('transitionend', onTransitionEnd);
        } else {
            // Collapse
            // ถ้าความสูงเป็น none อยู่ (เปิดค้างไว้) ต้องกำหนดค่าเป็น pixel ก่อนเพื่อให้ Animation ทำงาน
            if (content.style.maxHeight === 'none') {
                content.style.maxHeight = content.scrollHeight + "px";
                content.style.overflow = "hidden";
            }

            content.offsetHeight;
            content.style.maxHeight = "0px";
            content.style.opacity = "0";
            icon.classList.add('-rotate-90'); // Point right
        }
    };

    headers.forEach(header => {
        header.addEventListener('click', (e) => {
            // Prevent triggering if clicking on interactive elements inside header
            if (e.target.closest('button') || e.target.closest('a')) return;
            toggleSection(header);
        });
    });

    // Global controls
    if (expandAllBtn) {
        expandAllBtn.addEventListener('click', () => {
            headers.forEach(header => toggleSection(header, true));
        });
    }

    if (collapseAllBtn) {
        collapseAllBtn.addEventListener('click', () => {
            headers.forEach(header => toggleSection(header, false));
        });
    }
}

function setupAvatarSystem(game) {
    const avatarModal = new ModalHandler('avatar-modal');
    const editBtn = document.getElementById('edit-avatar-btn');
    const avatarDisplay = document.getElementById('profile-avatar-display');
    const grid = document.getElementById('avatar-grid');

    const openAvatarModal = () => {
        if (grid) renderAvatarGrid(game, grid);
        avatarModal.open();
    };

    // Open modal handlers
    if (editBtn) editBtn.addEventListener('click', openAvatarModal);
    if (avatarDisplay) avatarDisplay.addEventListener('click', openAvatarModal);

    // Render avatar grid
    if (grid) {
        renderAvatarGrid(game, grid);

        grid.addEventListener('click', (e) => {
            const btn = e.target.closest('.avatar-option');
            if (btn) {
                const newAvatar = btn.dataset.avatar;

                game.setAvatar(newAvatar);
                renderUserInfo(game); // Update UI immediately

                // Play success sound
                const audio = new Audio('./assets/audio/correct.mp3');
                audio.volume = 0.5;
                audio.play().catch(() => { }); // Ignore potential auto-play errors

                avatarModal.close();
                showToast('บันทึกสำเร็จ', 'เปลี่ยนรูปโปรไฟล์เรียบร้อยแล้ว', '😎');

                // Update selection highlight visually
                grid.querySelectorAll('.avatar-option').forEach(b => {
                    b.classList.remove('bg-blue-100', 'dark:bg-blue-900/50', 'ring-2', 'ring-blue-500');
                });
                btn.classList.add('bg-blue-100', 'dark:bg-blue-900/50', 'ring-2', 'ring-blue-500');
            }
        });
    }
}

function renderAvatarGrid(game, grid) {
    // Combine default avatars with purchased ones
    const inventory = game.getInventory ? (game.getInventory() || []) : [];
    const purchasedAvatars = SHOP_ITEMS.filter(i => i.type === 'avatar' && inventory.includes(i.id)).map(i => i.value);
    const allAvatars = [...AVATARS, ...purchasedAvatars];
    const uniqueAvatars = [...new Set(allAvatars)];

    grid.innerHTML = uniqueAvatars.map(avatar => {
        const avatarStr = String(avatar || '🧑‍🎓');
        const isImage = avatarStr.includes('/') || avatarStr.includes('.');
        const content = isImage
            ? (isSafeAvatarUrl(avatarStr)
                ? `<img src="${escapeHtml(avatarStr)}" alt="Avatar" class="w-8 h-8 rounded-full object-cover mx-auto">`
                : '🧑‍🎓')
            : escapeHtml(avatarStr);

        // Determine frame class based on price
        const shopItem = SHOP_ITEMS.find(i => i.value === avatarStr && i.type === 'avatar');
        const isSelected = game.state.avatar === avatarStr;
        const frameClass = getAvatarFrameClass(avatarStr);

        let classes = `avatar-option text-3xl p-2 rounded-full transition-all relative group ${frameClass}`;

        if (isSelected) {
            classes += " bg-blue-100 dark:bg-blue-900/50 scale-110 z-10";
        } else {
            classes += " hover:scale-105 hover:bg-gray-100 dark:hover:bg-gray-700";
        }

        return `
        <button type="button" class="${classes}" data-avatar="${escapeHtml(avatarStr)}" title="${escapeHtml(shopItem ? shopItem.name : '')}">
            ${content}
        </button>
    `}).join('');
}

function setupTitleSystem(game) {
    const titleModal = new ModalHandler('title-modal');
    const editBtn = document.getElementById('edit-title-btn');
    const grid = document.getElementById('title-grid');

    if (editBtn) editBtn.addEventListener('click', () => {
        renderTitleGrid(game, grid, titleModal);
        titleModal.open();
    });
}

function renderTitleGrid(game, grid, modal) {
    if (!grid) return;
    const unlockedIds = game.state.unlockedAchievements || [];
    const unlockedTitles = ACHIEVEMENTS.filter(a => unlockedIds.includes(a.id) && a.rewardTitle).map(a => a.rewardTitle);

    // Add purchased titles
    const inventory = game.getInventory();
    const purchasedTitles = SHOP_ITEMS.filter(i => i.type === 'title' && inventory.includes(i.id)).map(i => i.value);

    const allTitles = [...new Set([...unlockedTitles, ...purchasedTitles])];

    // Add "No Title" option
    let html = `
        <button class="title-option w-full text-left p-3 rounded-lg border transition-colors ${!game.state.selectedTitle ? 'bg-blue-100 border-blue-500 dark:bg-blue-900/50' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}" data-title="">
            <span class="font-bold text-gray-600 dark:text-gray-400">ไม่ใส่ฉายา</span>
        </button>
    `;

    allTitles.forEach(title => {
        const isSelected = game.state.selectedTitle === title;
        const activeClass = isSelected ? 'bg-blue-100 border-blue-500 dark:bg-blue-900/50' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700';
        const safeTitle = escapeHtml(title);
        html += `
            <button type="button" class="title-option w-full text-left p-3 rounded-lg border transition-colors ${activeClass}" data-title="${safeTitle}">
                <span class="font-bold text-gray-800 dark:text-gray-200">《 ${safeTitle} 》</span>
            </button>
        `;
    });

    if (allTitles.length === 0) {
        html += `<p class="text-center text-gray-500 dark:text-gray-400 py-4 text-sm">ปลดล็อกความสำเร็จเพื่อรับฉายาใหม่!</p>`;
    }

    grid.innerHTML = html;

    grid.querySelectorAll('.title-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const title = btn.dataset.title;
            game.equipTitle(title || null);
            renderUserInfo(game);
            modal.close();
            showToast('บันทึกสำเร็จ', title ? `เลือกฉายา "${title}" แล้ว` : 'ลบฉายาแล้ว', '🏷️');
        });
    });
}

function setupThemeSystem(game) {
    const themeModal = new ModalHandler('theme-modal');
    const editBtn = document.getElementById('edit-theme-btn');
    const grid = document.getElementById('theme-grid');

    if (editBtn) editBtn.addEventListener('click', () => {
        renderThemeGrid(game, grid, themeModal);
        themeModal.open();
    });
}

function renderThemeGrid(game, grid, modal) {
    if (!grid) return;
    const inventory = game.getInventory();
    const purchasedThemes = SHOP_ITEMS.filter(i => i.type === 'theme' && inventory.includes(i.id));

    let html = `
        <button class="theme-option w-full text-left p-3 rounded-lg border transition-colors ${!game.state.selectedTheme ? 'bg-blue-100 border-blue-500 dark:bg-blue-900/50' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'}" data-theme="">
            <span class="font-bold text-gray-800 dark:text-gray-200">🎨 ค่าเริ่มต้น (Default)</span>
        </button>
    `;

    purchasedThemes.forEach(item => {
        const isSelected = game.state.selectedTheme === item.value;
        const activeClass = isSelected ? 'bg-blue-100 border-blue-500 dark:bg-blue-900/50' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700';
        html += `
            <button class="theme-option w-full text-left p-3 rounded-lg border transition-colors ${activeClass}" data-theme="${item.value}">
                <span class="font-bold text-gray-800 dark:text-gray-200">${item.icon} ${item.name}</span>
            </button>
        `;
    });

    grid.innerHTML = html;

    grid.querySelectorAll('.theme-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.dataset.theme;
            game.equipTheme(theme || null);
            renderUserInfo(game);
            syncProfileChartsTheme(game);
            modal.close();
            showToast('บันทึกสำเร็จ', 'เปลี่ยนธีมเรียบร้อยแล้ว', '🎨');
        });
    });
}

function setupShopSystem(game) {
    const shopModal = new ModalHandler('shop-details-modal');
    const container = document.getElementById('shop-items-grid');
    const buyBtn = document.getElementById('shop-modal-buy-btn');

    // Elements in modal to update
    const iconEl = document.getElementById('shop-modal-icon');
    const titleEl = document.getElementById('shop-modal-title');
    const typeEl = document.getElementById('shop-modal-type');
    const descEl = document.getElementById('shop-modal-desc');
    const statusEl = document.getElementById('shop-modal-status');

    let currentItemId = null;

    if (container) {
        container.addEventListener('click', (e) => {
            const card = e.target.closest('.shop-item-card');
            if (card) {
                const itemId = card.dataset.id;
                const item = SHOP_ITEMS.find(i => i.id === itemId);
                if (item) {
                    currentItemId = itemId;

                    const SHOP_TYPE_LABELS = { consumable: 'Item / ตัวช่วย', avatar: 'Avatar', theme: 'Theme', title: 'Title' };
                    // Populate Modal
                    if (iconEl) iconEl.textContent = item.icon;
                    if (titleEl) titleEl.textContent = item.name;
                    if (typeEl) typeEl.textContent = SHOP_TYPE_LABELS[item.type] || 'Item';

                    if (descEl) {
                        if (item.type === 'theme') {
                            descEl.innerHTML = `<span>${escapeHtml(item.desc)}</span>
                            <div class="mt-4 text-left text-xs sm:text-sm bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg border border-gray-200 dark:border-gray-600">
                                <span class="font-bold block mb-1 text-gray-700 dark:text-gray-200">สิ่งที่เปลี่ยนแปลง:</span>
                                <ul class="list-disc list-inside space-y-0.5 text-gray-600 dark:text-gray-400">
                                    <li>สีหลักของปุ่มและไอคอน</li>
                                    <li>สีพื้นหลังและส่วนหัว (Header)</li>
                                    <li>สีไฮไลท์ข้อความและ Scrollbar</li>
                                    <li>เอฟเฟกต์เงาและการไล่ระดับสี</li>
                                </ul>
                            </div>`;
                        } else {
                            descEl.textContent = item.desc;
                        }
                    }

                    const inventory = game.getInventory();
                    const isOwned = inventory.includes(item.id);
                    const actualCost = game.getItemPrice(item);
                    const canBuy = game.state.xp >= actualCost;
                    const isConsumable = item.type === 'consumable';
                    const quantity = isConsumable ? game.getItemCount(item.id) : 0;

                    if (isOwned && !isConsumable) {
                        buyBtn.disabled = true;
                        buyBtn.className = 'w-full py-3 rounded-xl text-white font-bold text-lg shadow-md bg-gray-400 cursor-not-allowed';
                        buyBtn.innerHTML = '<span>เป็นเจ้าของแล้ว</span>';
                        statusEl.textContent = 'คุณมีสินค้านี้แล้ว';
                        statusEl.className = 'mt-2 text-sm font-medium text-green-600 dark:text-green-400';
                        statusEl.classList.remove('hidden');
                    } else if (!canBuy) {
                        buyBtn.disabled = true;
                        buyBtn.className = 'w-full py-3 rounded-xl text-white font-bold text-lg shadow-md bg-gray-400 cursor-not-allowed';
                        const missingPriceText = actualCost < item.cost
                            ? `<span class="line-through opacity-75 text-sm mr-1">${item.cost.toLocaleString()}</span>${actualCost.toLocaleString()} XP`
                            : `${actualCost.toLocaleString()} XP`;
                        buyBtn.innerHTML = `<span>XP ไม่พอ (${missingPriceText})</span>`;
                        statusEl.textContent = `ต้องการอีก ${(actualCost - game.state.xp).toLocaleString()} XP`;
                        statusEl.className = 'mt-2 text-sm font-medium text-red-500';
                        statusEl.classList.remove('hidden');
                    } else {
                        buyBtn.disabled = false;
                        buyBtn.className = 'w-full py-3 rounded-xl text-white font-bold text-lg shadow-md transition-transform transform hover:scale-105 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700';
                        const priceBadge = actualCost < item.cost
                            ? `<span class="line-through opacity-70 text-xs">${item.cost.toLocaleString()}</span> ${actualCost.toLocaleString()} XP`
                            : `${actualCost.toLocaleString()} XP`;
                        buyBtn.innerHTML = `<span>ยืนยันการแลก</span> <span class="bg-white/20 px-2 py-0.5 rounded text-sm">${priceBadge}</span>`;

                        if (isConsumable) {
                            statusEl.textContent = `คุณมีอยู่แล้ว: ${quantity} ชิ้น`;
                            statusEl.className = 'mt-2 text-sm font-medium text-blue-600 dark:text-blue-400';
                            statusEl.classList.remove('hidden');
                        } else {
                            statusEl.classList.add('hidden');
                        }
                    }

                    shopModal.open();
                }
            }
        });
    }

    if (buyBtn) {
        buyBtn.addEventListener('click', () => {
            if (!currentItemId) return;

            const result = game.buyItem(currentItemId);
            if (result.success) {
                showToast('ซื้อสำเร็จ', result.message, '🛒');

                const audio = new Audio('./assets/audio/badge-unlock.mp3');
                audio.volume = 0.7;
                audio.play().catch(() => { });

                // NEW: Play item flying animation
                const item = SHOP_ITEMS.find(i => i.id === currentItemId);
                const startEl = document.getElementById('shop-modal-icon');
                if (item && startEl) {
                    const rect = startEl.getBoundingClientRect();
                    const centerX = rect.left + rect.width / 2;
                    const centerY = rect.top + rect.height / 2;
                    createPurchaseParticles(centerX, centerY);
                    animateItemToBag(item.icon, startEl);
                }

                renderUserInfo(game);
                renderShop(game); // Re-render grid to update status
                shopModal.close();
            } else {
                showToast('ซื้อไม่สำเร็จ', result.message, '❌', 'error');
            }
        });
    }
}

function renderShop(game) {
    const container = document.getElementById('shop-items-grid');
    if (!container) return;

    container.className = 'flex flex-col gap-6 px-5 sm:px-8 pb-8 pt-2';
    const inventory = game.getInventory();

    const categories = [
        { type: 'consumable', label: 'ไอเทมตัวช่วย', icon: '⚡', desc: 'ตัวช่วยเพิ่มประสิทธิภาพการทำแบบทดสอบ' },
        { type: 'avatar', label: 'อวตารโปรไฟล์', icon: '👤', desc: 'เปลี่ยนกรอบรูปโปรไฟล์ระดับพิเศษ' },
        { type: 'theme', label: 'ธีมสีพรีเมียม', icon: '🎨', desc: 'เปลี่ยนธีมสีบรรยากาศเว็บไซต์' },
        { type: 'title', label: 'ฉายายศพิเศษ', icon: '🏷️', desc: 'ฉายาแสดงความเก่งต่อท้ายชื่อ' }
    ];

    // 1. Render Tabs
    const tabsHtml = `
        <div class="flex space-x-3 overflow-x-auto p-1.5 no-scrollbar select-none" role="tablist">
            ${categories.map(cat => {
                const isActive = cat.type === activeShopTab;
                const activeClass = isActive
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-400 dark:ring-blue-500 font-extrabold transform scale-105'
                    : 'bg-white/80 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/80 border border-gray-200 dark:border-gray-700 font-bold';

                return `
                    <button 
                        class="shop-tab-btn flex-shrink-0 flex items-center gap-2.5 px-5 py-3 rounded-2xl transition-all duration-200 cursor-pointer ${activeClass}"
                        data-type="${cat.type}"
                        role="tab"
                        aria-selected="${isActive}"
                        aria-controls="shop-tab-panel"
                    >
                        <span class="text-xl filter drop-shadow-xs">${cat.icon}</span>
                        <span class="text-xs sm:text-sm font-kanit whitespace-nowrap">${cat.label}</span>
                    </button>
                `;
            }).join('')}
        </div>
    `;

    // 2. Render Active Category Content
    const activeCat = categories.find(c => c.type === activeShopTab) || categories[0];
    const items = SHOP_ITEMS.filter(item => item.type === activeCat.type);

    let contentHtml = '';

    if (items.length === 0) {
        contentHtml = `
            <div class="flex flex-col items-center justify-center py-16 text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-gray-800/20 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700">
                <span class="text-5xl mb-3 opacity-40">🛒</span>
                <p class="font-bold text-sm font-kanit">ไม่มีสินค้าในหมวดหมู่นี้</p>
            </div>`;
    } else {
        const itemsGridHtml = items.map(item => {
            const isOwned = inventory.includes(item.id);
            const actualCost = game.getItemPrice(item);
            const canBuy = game.state.xp >= actualCost;
            const isConsumable = item.type === 'consumable';
            const quantity = isConsumable ? game.getItemCount(item.id) : 0;

            let statusBadge = '';
            let cardBorder = 'border-gray-200/90 dark:border-gray-700/80';
            let glowEffect = '';

            if (item.cost >= 500) {
                glowEffect = 'hover:shadow-purple-500/20 hover:border-purple-400/80';
            } else if (item.cost >= 200) {
                glowEffect = 'hover:shadow-blue-500/20 hover:border-blue-400/80';
            }

            if (isOwned && !isConsumable) {
                statusBadge = `<span class="absolute top-3 right-3 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-500/30">ครอบครองแล้ว ✓</span>`;
                cardBorder = 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/30 dark:bg-emerald-950/20';
            } else if (isConsumable && quantity > 0) {
                statusBadge = `<span class="absolute top-3 right-3 bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-blue-500/30">มี ${quantity} ชิ้น</span>`;
            }

            const costText = actualCost < item.cost
                ? `<span class="line-through text-[10px] opacity-60">${item.cost.toLocaleString()}</span> <span>${actualCost.toLocaleString()}</span>`
                : `<span>${actualCost.toLocaleString()}</span>`;
            const priceDisplay = (isOwned && !isConsumable)
                ? `<span class="text-xs text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-1"><svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg> ได้รับแล้ว</span>`
                : `<div class="flex items-center gap-1.5 ${canBuy ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-100/80 dark:bg-yellow-950/60 border border-yellow-300/50' : 'text-red-500 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40'} font-extrabold text-xs px-3 py-1.5 rounded-xl shadow-xs">
                     <span>🪙</span> ${costText} <span class="text-[10px] opacity-80">XP</span>
                   </div>`;

            return `
                <button type="button" class="shop-item-card relative bg-white/90 dark:bg-gray-800/90 p-5 rounded-3xl border ${cardBorder} shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 cursor-pointer group flex flex-col items-center text-center h-full w-full ${glowEffect}" data-id="${escapeHtml(item.id)}">
                    ${statusBadge}
                    <div class="w-20 h-20 mb-3 mt-1 rounded-2xl bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200 dark:from-gray-700 dark:via-gray-800 dark:to-gray-800 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300 relative overflow-hidden border border-gray-200/60 dark:border-gray-700/60">
                        <div class="text-5xl transform group-hover:rotate-6 transition-transform duration-300 filter drop-shadow-md relative z-10">${item.icon}</div>
                    </div>
                    <h4 class="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base w-full truncate px-1 mb-1.5 font-kanit">${escapeHtml(item.name)}</h4>
                    <p class="text-xs text-gray-500 dark:text-gray-400 font-medium line-clamp-2 mb-4 h-9 leading-relaxed w-full">${escapeHtml(item.desc)}</p>
                    <div class="mt-auto w-full flex justify-center">
                        ${priceDisplay}
                    </div>
                </button>
            `;
        }).join('');

        contentHtml = `
            <div id="shop-tab-panel" role="tabpanel" class="anim-fade-in space-y-4">
                <div class="px-1 flex items-center justify-between">
                    <div>
                        <h3 class="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2 font-kanit tracking-wide">
                            ${activeCat.label}
                        </h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 font-medium">${activeCat.desc}</p>
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 pb-2">
                    ${itemsGridHtml}
                </div>
            </div>
        `;
    }

    container.innerHTML = tabsHtml + contentHtml;

    // Add Event Listeners for Tabs
    container.querySelectorAll('.shop-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            activeShopTab = btn.dataset.type;
            renderShop(game); // Re-render with new tab
            container.querySelector(`.shop-tab-btn[data-type="${activeShopTab}"]`)?.focus?.();
        });
    });
}

function renderTrackProgress(game) {
    const container = document.getElementById('track-progress-container');
    if (!container) return;

    const createTrackHTML = (name, data, meta) => `
        <div class="bg-slate-900/[0.03] dark:bg-white/[0.04] p-3.5 rounded-2xl">
            <div class="flex justify-between items-center gap-2 mb-2">
                <span class="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2.5 min-w-0">
                    <span class="w-8 h-8 rounded-xl ${meta.tint} border ${meta.border} flex items-center justify-center shrink-0 p-1">
                        <img src="${meta.iconSrc}" alt="" class="w-5 h-5 object-contain" loading="lazy">
                    </span>
                    <span class="truncate">${name}</span>
                </span>
                <span class="text-[11px] font-bold font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-slate-900/[0.06] dark:bg-white/[0.08] px-2 py-0.5 rounded-full shrink-0">Lv.${data.level}</span>
            </div>
            <div class="w-full bg-slate-900/10 dark:bg-white/10 rounded-full h-1.5 overflow-hidden">
                <div class="${meta.color} h-1.5 rounded-full transition-all duration-1000 relative" style="width: ${data.progressPercent}%">
                </div>
            </div>
            <div class="flex justify-between text-xs mt-1.5 text-slate-500 dark:text-slate-400">
                <span class="font-medium truncate">${data.title}</span>
                <span class="font-mono tabular-nums shrink-0">${data.currentXP.toLocaleString()} / ${data.nextLevelXP ? data.nextLevelXP.toLocaleString() : 'MAX'} XP</span>
            </div>
        </div>
    `;

    // Distinct subject artwork icons from public/assets/icons/
    const trackMeta = [
        { iconSrc: './assets/icons/geology.png', color: 'bg-purple-500', tint: 'bg-purple-500/15', border: 'border-purple-500/20' },
        { iconSrc: './assets/icons/astronomy.png', color: 'bg-teal-500', tint: 'bg-teal-500/15', border: 'border-teal-500/20' },
        { iconSrc: './assets/icons/atom.png', color: 'bg-blue-500', tint: 'bg-blue-500/15', border: 'border-blue-500/20' },
        { iconSrc: './assets/icons/earth.png', color: 'bg-orange-500', tint: 'bg-orange-500/15', border: 'border-orange-500/20' },
        { iconSrc: './assets/icons/science.png', color: 'bg-pink-500', tint: 'bg-pink-500/15', border: 'border-pink-500/20' },
    ];

    container.innerHTML = SiteConfig.categories.map((cat, index) => {
        const xp = game.state[cat.id] || 0;
        const data = game.getLevelInfo(xp, cat.track);
        const meta = trackMeta[index % trackMeta.length];
        return createTrackHTML(cat.label, data, meta);
    }).join('');
}

function renderBadges(game) {
    const container = document.getElementById('profile-badges-grid');
    if (!container) return;

    const earnedBadgeIds = game.state.badges;

    container.innerHTML = BADGES.map(badge => {
        const isEarned = earnedBadgeIds.includes(badge.id);
        const progress = !isEarned ? getBadgeProgress(game, badge.id) : null;

        // Base classes
        let cardClasses = "badge-card relative flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-300 group cursor-pointer overflow-hidden aspect-square";
        let iconClasses = "text-4xl sm:text-5xl mb-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3";
        let nameClasses = "text-[9px] sm:text-xs font-bold text-center w-full px-1 z-10 transition-colors leading-tight break-words";

        // Tier-specific styles
        let bgStyle = "";
        let borderStyle = "";
        let shadowStyle = "";
        let textStyle = "text-gray-700 dark:text-gray-300";

        if (isEarned) {
            if (badge.tier === 'gold') {
                bgStyle = "bg-gradient-to-br from-yellow-50 to-amber-100 dark:from-yellow-900/20 dark:to-amber-900/10";
                borderStyle = "border-2 border-yellow-400 dark:border-yellow-600";
                shadowStyle = "shadow-lg shadow-yellow-500/20 hover:shadow-yellow-500/40";
                textStyle = "text-yellow-800 dark:text-yellow-200";
            } else if (badge.tier === 'silver') {
                bgStyle = "bg-gradient-to-br from-gray-50 to-slate-100 dark:from-gray-800 dark:to-slate-800";
                borderStyle = "border-2 border-slate-300 dark:border-slate-500";
                shadowStyle = "shadow-lg shadow-slate-500/20 hover:shadow-slate-500/40";
                textStyle = "text-slate-700 dark:text-slate-300";
            } else { // bronze
                bgStyle = "bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-900/10";
                borderStyle = "border-2 border-orange-300 dark:border-orange-600";
                shadowStyle = "shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40";
                textStyle = "text-orange-800 dark:text-orange-200";
            }
            cardClasses += ` ${bgStyle} ${borderStyle} ${shadowStyle} hover:-translate-y-1`;
        } else {
            // Locked state
            cardClasses += " bg-gray-50 dark:bg-gray-800/50 border-2 border-dashed border-gray-200 dark:border-gray-700 opacity-70 hover:opacity-100";
            iconClasses += " grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-70";
            textStyle = "text-gray-400 dark:text-gray-500";
        }

        // Progress Overlay / Shine Effect
        let overlayHtml = '';
        if (!isEarned) {
            if (progress) {
                const percent = Math.min(100, Math.max(0, (progress.current / progress.target) * 100));
                overlayHtml = `
                    <div class="absolute inset-x-0 bottom-0 h-1 bg-gray-200 dark:bg-gray-700">
                        <div class="h-full bg-blue-500 transition-all duration-500" style="width: ${percent}%"></div>
                    </div>
                `;
            } else {
                // Lock icon for untracked badges
                overlayHtml = `
                    <div class="absolute top-2 right-2 text-gray-300 dark:text-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                `;
            }
        } else {
            // Earned badge shine effect
            overlayHtml = `
                <div class="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/40 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none transform -translate-x-full group-hover:translate-x-full transition-transform ease-in-out" style="transition-duration: 0.7s;"></div>
            `;
        }

        return `
            <div class="${cardClasses}" data-id="${badge.id}">
                <div class="${iconClasses}">${renderBadgeIconHtml(badge)}</div>
                <div class="${nameClasses} ${textStyle}">${badge.name}</div>
                ${overlayHtml}
                
                <!-- Tooltip -->
                <div class="absolute bottom-full mb-3 hidden group-hover:block w-48 p-3 bg-gray-900/95 dark:bg-gray-800/95 text-white text-xs rounded-xl shadow-xl z-50 text-center pointer-events-none backdrop-blur-sm border border-gray-700 transform translate-y-2 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <div class="font-bold text-${badge.tier === 'gold' ? 'yellow-400' : (badge.tier === 'silver' ? 'slate-300' : 'orange-300')} mb-1 text-sm">${badge.name}</div>
                    <div class="text-gray-300 leading-relaxed mb-2">${badge.desc}</div>
                    ${progress && !isEarned ? `
                        <div class="pt-2 border-t border-gray-700/50">
                            <div class="flex justify-between text-[10px] text-gray-400 mb-1">
                                <span>ความคืบหน้า</span>
                                <span class="font-mono">${progress.current}/${progress.target} ${progress.label}</span>
                            </div>
                            <div class="w-full bg-gray-700 rounded-full h-1.5 overflow-hidden">
                                <div class="bg-blue-500 h-1.5 rounded-full" style="width: ${(progress.current / progress.target) * 100}%"></div>
                            </div>
                        </div>
                    ` : ''}
                    ${isEarned ? `<div class="mt-1 text-[10px] text-green-400 font-bold">✓ ได้รับแล้ว</div>` : ''}
                    <!-- Arrow -->
                    <div class="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-gray-900/95 dark:bg-gray-800/95 rotate-45 border-r border-b border-gray-700"></div>
                </div>
            </div>
        `;
    }).join('');
}

function getBadgeProgress(game, badgeId) {
    const state = game.state;
    switch (badgeId) {
        case 'first_quiz': return { current: state.quizzesCompleted, target: 1, label: '' };
        case 'perfect_score': return { current: state.perfectScores > 0 ? 1 : 0, target: 1, label: '' };
        case 'streak_3': return { current: state.streak, target: 3, label: 'วัน' };
        case 'streak_7': return { current: state.streak, target: 7, label: 'วัน' };
        case 'streak_14': return { current: state.streak, target: 14, label: 'วัน' };
        case 'streak_30': return { current: state.streak, target: 30, label: 'วัน' };
        case 'streak_60': return { current: state.streak, target: 60, label: 'วัน' };
        case 'quiz_master_5': return { current: state.quizzesCompleted, target: 5, label: 'ครั้ง' };
        case 'quiz_master_10': return { current: state.quizzesCompleted, target: 10, label: 'ครั้ง' };
        case 'quiz_master_25': return { current: state.quizzesCompleted, target: 25, label: 'ครั้ง' };
        case 'quiz_master_50': return { current: state.quizzesCompleted, target: 50, label: 'ครั้ง' };
        case 'quiz_master_100': return { current: state.quizzesCompleted, target: 100, label: 'ครั้ง' };
        case 'high_scorer_3': return { current: state.highScores80 || 0, target: 3, label: 'ครั้ง' };
        case 'high_scorer_5': return { current: state.highScores80 || 0, target: 5, label: 'ครั้ง' };
        case 'high_scorer_10': return { current: state.highScores80 || 0, target: 10, label: 'ครั้ง' };
        case 'perfect_scorer_3': return { current: state.perfectScores || 0, target: 3, label: 'ครั้ง' };
        case 'perfect_scorer_5': return { current: state.perfectScores || 0, target: 5, label: 'ครั้ง' };

        case 'earth_lover': return { current: game.getEarthLevel().level, target: 3, label: 'Lv' };
        case 'earth_expert': return { current: game.getEarthLevel().level, target: 5, label: 'Lv' };
        case 'earth_master': return { current: game.getEarthLevel().level, target: 10, label: 'Lv' };
        case 'physics_lover': return { current: game.getPhysicsLevel().level, target: 3, label: 'Lv' };
        case 'physics_expert': return { current: game.getPhysicsLevel().level, target: 5, label: 'Lv' };
        case 'physics_master': return { current: game.getPhysicsLevel().level, target: 10, label: 'Lv' };
        case 'xp_5k': return { current: state.xp, target: 5000, label: 'XP' };
        case 'xp_10k': return { current: state.xp, target: 10000, label: 'XP' };
        case 'shop_spender': return { current: game.getInventory().length, target: 5, label: 'ชิ้น' };
        case 'dual_expert':
            const p = game.getPhysicsLevel().level;
            const e = game.getEarthLevel().level;
            return { current: Math.min(p, e), target: 5, label: 'Lv (Min)' };
        case 'weekend_learner_3': return { current: state.weekendQuizzesCompleted || 0, target: 3, label: 'ครั้ง' };
        case 'weekend_learner_5': return { current: state.weekendQuizzesCompleted || 0, target: 5, label: 'ครั้ง' };
        case 'weekend_learner_10': return { current: state.weekendQuizzesCompleted || 0, target: 10, label: 'ครั้ง' };
        case 'weekend_learner_15': return { current: state.weekendQuizzesCompleted || 0, target: 15, label: 'ครั้ง' };
        case 'marathon_runner':
            return { current: state.badges.includes('marathon_runner') ? 1 : 0, target: 1, label: '' };
        case 'sim_first_mission': {
            const count = Array.isArray(state.claimedSimMissions) ? state.claimedSimMissions.length : 0;
            return { current: Math.min(1, count), target: 1, label: 'ภารกิจ' };
        }
        case 'sim_mechanics_master': {
            const mastered = new Set(Array.isArray(state.claimedSimMastery) ? state.claimedSimMastery : []);
            const done = ['simple-machines', 'momentum-collisions', 'work-and-energy'].filter(s => mastered.has(s)).length;
            return { current: done, target: 3, label: 'แล็บ' };
        }
        case 'sim_cosmos_explorer': {
            const mastered = new Set(Array.isArray(state.claimedSimMastery) ? state.claimedSimMastery : []);
            const done = ['planisphere', 'spherical-astronomy', 'stellar-properties', 'lunar-phases'].filter(s => mastered.has(s)).length;
            return { current: done, target: 4, label: 'แล็บ' };
        }
        case 'sim_weather_seer': {
            const mastered = new Set(Array.isArray(state.claimedSimMastery) ? state.claimedSimMastery : []);
            const done = ['atmospheric-circulation', 'climate-change-energy', 'meteorological-info', 'atmospheric-stability-clouds'].filter(s => mastered.has(s)).length;
            return { current: done, target: 4, label: 'แล็บ' };
        }
        default: return null;
    }
}

function setupBadgeInteractions(game) {
    const container = document.getElementById('profile-badges-grid');
    const recentContainer = document.getElementById('recent-badges');
    const modal = new ModalHandler('badge-details-modal');

    const handleBadgeClick = (e) => {
        const card = e.target.closest('.badge-card, .recent-badge-item');
        if (card && card.dataset.id) {
            const badgeId = card.dataset.id;
            const badge = BADGES.find(b => b.id === badgeId);
            if (badge) {
                const isEarned = game.state.badges.includes(badgeId);

                const iconEl = document.getElementById('badge-modal-icon');
                const nameEl = document.getElementById('badge-modal-name');
                const descEl = document.getElementById('badge-modal-desc');
                const statusEl = document.getElementById('badge-modal-status');

                if (iconEl) {
                    if (badge.iconImg) {
                        iconEl.innerHTML = renderBadgeIconHtml(badge, 'w-16 h-16');
                    } else {
                        iconEl.textContent = badge.icon;
                    }
                    // ปรับ Effect รูปภาพตามสถานะ
                    if (isEarned) {
                        iconEl.classList.remove('grayscale', 'opacity-50');
                    } else {
                        iconEl.classList.add('grayscale', 'opacity-50');
                    }

                    // Add pop animation for smoother feel
                    iconEl.classList.remove('anim-item-pop');
                    void iconEl.offsetWidth; // Force reflow
                    iconEl.classList.add('anim-item-pop');
                }
                if (nameEl) nameEl.textContent = badge.name;
                if (descEl) descEl.textContent = badge.desc;

                if (statusEl) {
                    if (isEarned) {
                        statusEl.innerHTML = '<span class="px-3 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-sm font-bold">ได้รับแล้ว</span>';
                    } else {
                        statusEl.innerHTML = '<span class="px-3 py-1 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400 text-sm font-bold">ยังไม่ได้รับ</span>';
                    }
                }

                modal.open();
            }
        }
    };

    if (container) container.addEventListener('click', handleBadgeClick);
    if (recentContainer) recentContainer.addEventListener('click', handleBadgeClick);
}

function renderAchievements(game) {
    const container = document.getElementById('profile-achievements-list');
    if (!container) return;

    const unlockedIds = game.state.unlockedAchievements || [];

    container.innerHTML = ACHIEVEMENTS.map(ach => {
        const isUnlocked = unlockedIds.includes(ach.id);

        // Calculate Progress
        let currentProgress = 0;
        if (ach.type === 'level') {
            currentProgress = game.getCurrentLevel().level;
        } else if (ach.type === 'total_correct') {
            currentProgress = game.state.totalCorrectAnswers || 0;
        } else if (ach.type === 'total_quizzes') {
            currentProgress = game.state.quizzesCompleted || 0;
        } else if (ach.type === 'total_items') {
            currentProgress = game.getInventory().length;
        } else if (ach.type === 'total_avatars') {
            const inventory = game.getInventory();
            currentProgress = inventory.filter(id => {
                const item = SHOP_ITEMS.find(i => i.id === id);
                return item && item.type === 'avatar';
            }).length;
        } else if (ach.type === 'high_scores_80') {
            currentProgress = game.state.highScores80 || 0;
        } else if (ach.type === 'perfect_scores') {
            currentProgress = game.state.perfectScores || 0;
        } else if (ach.type === 'theory_xp') {
            currentProgress = game.state.theoryXP || 0;
        } else if (ach.type === 'calculation_xp') {
            currentProgress = game.state.calculationXP || 0;
        } else if (ach.type === 'item_usage') {
            currentProgress = game.state.itemUsageCount || 0;
        } else if (ach.type === 'total_xp') {
            currentProgress = game.state.xp || 0;
        } else if (ach.type === 'has_badge') {
            currentProgress = (game.state.badges || []).includes(ach.badgeId) ? 1 : 0;
        }

        const percent = Math.min(100, Math.max(0, (currentProgress / ach.target) * 100));

        // Base classes
        let cardClasses = "achievement-card relative flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-300 group cursor-pointer overflow-hidden aspect-square";
        let iconClasses = "text-4xl sm:text-5xl mb-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3";
        let nameClasses = "text-[9px] sm:text-xs font-bold text-center w-full px-1 z-10 transition-colors leading-tight break-words";

        // Styles
        let bgStyle = "";
        let borderStyle = "";
        let shadowStyle = "";
        let textStyle = "text-gray-700 dark:text-gray-300";

        if (isUnlocked) {
            bgStyle = "bg-gradient-to-br from-purple-50 to-indigo-100 dark:from-purple-900/20 dark:to-indigo-900/10";
            borderStyle = "border-2 border-purple-300 dark:border-purple-600";
            shadowStyle = "shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40";
            textStyle = "text-purple-800 dark:text-purple-200";
            cardClasses += ` ${bgStyle} ${borderStyle} ${shadowStyle} hover:-translate-y-1`;
        } else {
            cardClasses += " bg-gray-50 dark:bg-gray-800/50 border-2 border-dashed border-gray-200 dark:border-gray-700 opacity-70 hover:opacity-100";
            iconClasses += " grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-70";
            textStyle = "text-gray-400 dark:text-gray-500";
        }

        // Progress Overlay / Shine Effect
        let overlayHtml = '';
        if (!isUnlocked) {
            overlayHtml = `
                <div class="absolute inset-x-0 bottom-0 h-1 bg-gray-200 dark:bg-gray-700">
                    <div class="h-full bg-blue-500 transition-all duration-500" style="width: ${percent}%"></div>
                </div>
            `;
        } else {
            overlayHtml = `
                <div class="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/40 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none transform -translate-x-full group-hover:translate-x-full transition-transform ease-in-out" style="transition-duration: 0.7s;"></div>
            `;
        }

        return `
            <div class="${cardClasses}" data-id="${ach.id}" title="${ach.title}">
                <div class="${iconClasses}">${renderBadgeIconHtml(ach)}</div>
                <div class="${nameClasses} ${textStyle}">${ach.title}</div>
                ${overlayHtml}
                
                <!-- Tooltip -->
                <div class="absolute bottom-full mb-3 hidden group-hover:block w-48 p-3 bg-gray-900/95 dark:bg-gray-800/95 text-white text-xs rounded-xl shadow-xl z-50 text-center pointer-events-none backdrop-blur-sm border border-gray-700 transform translate-y-2 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <div class="font-bold text-purple-300 mb-1 text-sm">${ach.title}</div>
                    <div class="text-gray-300 leading-relaxed mb-2">${ach.desc}</div>
                    ${!isUnlocked ? `
                        <div class="pt-2 border-t border-gray-700/50">
                            <div class="flex justify-between text-[10px] text-gray-400 mb-1">
                                <span>ความคืบหน้า</span>
                                <span class="font-mono">${currentProgress}/${ach.target}</span>
                            </div>
                            <div class="w-full bg-gray-700 rounded-full h-1.5 overflow-hidden">
                                <div class="bg-blue-500 h-1.5 rounded-full" style="width: ${percent}%"></div>
                            </div>
                        </div>
                    ` : `<div class="mt-1 text-[10px] text-green-400 font-bold">✓ ปลดล็อกแล้ว</div>`}
                    ${ach.rewardTitle ? `<div class="mt-2 pt-2 border-t border-gray-700/50 text-[10px] text-yellow-400">🎁 รางวัล: ${ach.rewardTitle}</div>` : ''}
                    <!-- Arrow -->
                    <div class="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-gray-900/95 dark:bg-gray-800/95 rotate-45 border-r border-b border-gray-700"></div>
                </div>
            </div>
        `;
    }).join('');
}

function setupAchievementInteractions(game) {
    const container = document.getElementById('profile-achievements-list');
    const modal = new ModalHandler('achievement-details-modal');

    if (!container) return;

    container.addEventListener('click', (e) => {
        const card = e.target.closest('.achievement-card');
        if (card && card.dataset.id) {
            const achId = card.dataset.id;
            const ach = ACHIEVEMENTS.find(a => a.id === achId);
            if (ach) {
                const unlockedIds = game.state.unlockedAchievements || [];
                const isUnlocked = unlockedIds.includes(achId);

                const iconEl = document.getElementById('achievement-modal-icon');
                const nameEl = document.getElementById('achievement-modal-name');
                const descEl = document.getElementById('achievement-modal-desc');
                const statusEl = document.getElementById('achievement-modal-status');

                // Calculate Progress (Dry-run logic from renderAchievements)
                let currentProgress = 0;
                if (ach.type === 'level') currentProgress = game.getCurrentLevel().level;
                else if (ach.type === 'total_correct') currentProgress = game.state.totalCorrectAnswers || 0;
                else if (ach.type === 'total_quizzes') currentProgress = game.state.quizzesCompleted || 0;
                else if (ach.type === 'total_items') currentProgress = game.getInventory().length;
                else if (ach.type === 'total_avatars') {
                    currentProgress = game.getInventory().filter(id => {
                        const item = SHOP_ITEMS.find(i => i.id === id);
                        return item && item.type === 'avatar';
                    }).length;
                } else if (ach.type === 'high_scores_80') currentProgress = game.state.highScores80 || 0;
                else if (ach.type === 'perfect_scores') currentProgress = game.state.perfectScores || 0;
                else if (ach.type === 'theory_xp') currentProgress = game.state.theoryXP || 0;
                else if (ach.type === 'calculation_xp') currentProgress = game.state.calculationXP || 0;
                else if (ach.type === 'item_usage') currentProgress = game.state.itemUsageCount || 0;
                else if (ach.type === 'total_xp') currentProgress = game.state.xp || 0;
                else if (ach.type === 'has_badge') currentProgress = (game.state.badges || []).includes(ach.badgeId) ? 1 : 0;

                const percent = Math.min(100, Math.max(0, (currentProgress / ach.target) * 100));

                if (iconEl) {
                    if (ach.iconImg) {
                        iconEl.innerHTML = renderBadgeIconHtml(ach, 'w-16 h-16');
                    } else {
                        iconEl.textContent = ach.icon;
                    }
                    if (isUnlocked) iconEl.classList.remove('grayscale', 'opacity-50');
                    else iconEl.classList.add('grayscale', 'opacity-50');
                }

                if (nameEl) nameEl.textContent = ach.title;

                if (descEl) {
                    let descHtml = `<div class="mb-4">${ach.desc}</div>`;
                    if (!isUnlocked) {
                        descHtml += `
                            <div class="bg-gray-100 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-200 dark:border-gray-600">
                                <div class="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5 font-bold">
                                    <span>ความคืบหน้า</span>
                                    <span>${currentProgress.toLocaleString()} / ${ach.target.toLocaleString()}</span>
                                </div>
                                <div class="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 overflow-hidden">
                                    <div class="bg-blue-500 h-full transition-all duration-700" style="width: ${percent}%"></div>
                                </div>
                            </div>
                        `;
                    }
                    descEl.innerHTML = descHtml;
                }

                if (statusEl) {
                    if (isUnlocked) {
                        let statusHtml = '<div class="space-y-2">';
                        statusHtml += '<span class="px-3 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-sm font-bold block w-fit mx-auto">✓ ปลดล็อกแล้ว</span>';
                        if (ach.rewardTitle) {
                            statusHtml += `<div class="text-xs text-yellow-600 dark:text-yellow-400 font-bold">🎁 รางวัล: ฉายา "《 ${ach.rewardTitle} 》"</div>`;
                        }
                        statusHtml += '</div>';
                        statusEl.innerHTML = statusHtml;
                    } else {
                        statusEl.innerHTML = '<span class="px-3 py-1 rounded-full bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400 text-sm font-bold">ยังไม่ปลดล็อก</span>';
                    }
                }

                modal.open();
            }
        }
    });
}

function renderQuestHistory(game) {
    const container = document.getElementById('profile-quest-history');
    if (!container) return;

    const history = game.state.questHistory || [];

    if (history.length === 0) {
        container.innerHTML = `<p class="text-center text-gray-500 dark:text-gray-400 text-sm py-4">ยังไม่มีประวัติการทำภารกิจ</p>`;
        return;
    }

    container.innerHTML = history.map(item => `
        <div class="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700/30 rounded border border-gray-100 dark:border-gray-700">
            <div class="flex flex-col">
                <span class="text-xs font-medium text-gray-700 dark:text-gray-300">${escapeHtml(item.desc)}</span>
                <span class="text-[10px] text-gray-400">${escapeHtml(item.date)}</span>
            </div>
            <span class="text-xs font-bold text-green-600 dark:text-green-400">+${item.xp} XP</span>
        </div>
    `).join('');
}

async function renderRadarChart(game, allProgress = null, mode = 'overall') {
    const ctx = document.getElementById('skills-radar-chart')?.getContext('2d');
    const loader = document.getElementById('radar-chart-loader');
    if (!ctx) return false;

    if (loader) loader.classList.remove('hidden');

    try {
        if (!allProgress) allProgress = await getDetailedProgressForAllQuizzes();

        const track = activeProficiencyTrack; // 'highschool' or 'posn'
        let currentProgress = allProgress;
        let groupsToUse = {};

        // --- TRACK ISOLATION ---
        if (track === 'highschool') {
            // Filter out POSN specific content if not needed, or rely on keywords
            // Define Groups for High School
            if (mode === 'overall') {
                // Use Proficiency Groups from SiteConfig
                Object.entries(PROFICIENCY_GROUPS).forEach(([key, group]) => {
                    // Only include physics and earth tracks for High School
                    if (group.track === 'physics' || group.track === 'earth') {
                        groupsToUse[key] = {
                            label: group.label,
                            keywords: group.keywords
                        };
                    }
                });
            } else if (mode.startsWith('physics_')) {
                const grade = mode.split('_')[1]; // e.g., 'm4'
                const syllabus = subCategoryData.Physics?.[grade];

                if (syllabus?.chapters) {
                    syllabus.chapters.forEach(ch => {
                        const title = ch.shortTitle || ch.title.split(':')[0].trim();
                        // Add broad keywords to ensure matching
                        const keywords = [
                            ch.title,
                            ch.shortTitle,
                            title,
                            `บทที่ ${title.replace('บทที่', '').trim()}`,
                            ...(ch.keywords || [])
                        ].filter(Boolean);

                        groupsToUse[title] = { label: title, keywords: keywords };
                    });
                }
            } else if (mode === 'earth_basic') {
                const syllabus = subCategoryData.EarthSpaceScienceBasic;
                syllabus?.units?.forEach(unit => unit.chapters.forEach(ch => {
                    const title = ch.shortTitle || ch.title;
                    groupsToUse[title] = {
                        label: title,
                        keywords: [ch.title, ch.shortTitle, ...(ch.keywords || [])].filter(Boolean)
                    };
                }));
            } else if (mode === 'earth_adv') {
                const syllabus = subCategoryData.EarthSpaceScienceAdvance;
                syllabus?.chapters?.forEach(ch => {
                    const title = ch.shortTitle || ch.title;
                    groupsToUse[title] = {
                        label: title,
                        keywords: [ch.title, ch.shortTitle, ...(ch.keywords || [])].filter(Boolean)
                    };
                });
            }
        } else {
            // POSN Track
            if (mode === 'overall') {
                groupsToUse = {
                    "ธรณีวิทยา": { label: "ธรณีวิทยา", keywords: ["geology", "ธรณีวิทยา"] },
                    "บรรยากาศ": { label: "บรรยากาศ", keywords: ["meteorology", "อุตุนิยมวิทยา"] },
                    "มหาสมุทร": { label: "มหาสมุทร", keywords: ["oceanography", "สมุทรศาสตร์"] },
                    "ดาราศาสตร์": { label: "ดาราศาสตร์", keywords: ["astro", "ดาราศาสตร์"] },
                    "การคำนวณ": { label: "การคำนวณ", keywords: ["calc", "physics"] }
                };
            } else if (mode === 'posn_earth') {
                const syllabus = subCategoryData.EarthAndSpace;
                if (syllabus) Object.keys(syllabus).forEach(g => groupsToUse[g] = { label: g, keywords: [g] });
            } else if (mode === 'posn_astro') {
                const syllabus = subCategoryData.ASTRONOMY_POSN;
                syllabus?.forEach(item => groupsToUse[item.topic] = { label: item.topic, keywords: [item.topic] });
            }
        }

        // --- CALCULATION ---
        const stats = {};
        // Initialize stats for all groups
        Object.keys(groupsToUse).forEach(k => stats[k] = { correct: 0, total: 0, label: groupsToUse[k].label });

        currentProgress.forEach(quiz => {
            if (!quiz.userAnswers) return;
            quiz.userAnswers.forEach(ans => {
                if (!ans) return;

                // Construct a broad search string from all available categories
                const searchTerms = [
                    ans.subCategory,
                    typeof ans.subCategory === 'object' ? ans.subCategory?.main : '',
                    ans.sourceQuizCategory,
                    quiz.category,
                    quiz.title
                ].filter(Boolean).join(' ').toLowerCase();

                for (const [key, def] of Object.entries(groupsToUse)) {
                    if (def.keywords.some(k => searchTerms.includes(k.toLowerCase()))) {
                        stats[key].total++;
                        if (ans.isCorrect) stats[key].correct++;
                    }
                }
            });
        });

        // --- RENDER CHART ---
        if (typeof Chart !== 'undefined') {
            const labels = Object.values(stats).map(s => s.label);
            const dataPoints = Object.values(stats).map(s => s.total > 0 ? (s.correct / s.total) * 100 : 0);
            const isMobile = window.innerWidth < 640;
            const displayLabels = isMobile ? labels.map(l => formatMobileAxisLabel(l, 12)) : labels;

            const { gridColor, textColor, themeColors } = getChartJsTheme(game);
            const existingChart = Chart.getChart(ctx);
            if (existingChart) existingChart.destroy();

            ensureProfileChartsThemeObserver();
            const radarChart = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: displayLabels,
                    datasets: [{
                        label: 'ความถนัด',
                        data: dataPoints,
                        backgroundColor: themeColors.background,
                        borderColor: themeColors.border,
                        pointBackgroundColor: themeColors.point,
                        pointHoverRadius: 6,
                        fill: true
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false,
                    scales: {
                        r: {
                            angleLines: { color: gridColor },
                            grid: { color: gridColor },
                            pointLabels: { color: textColor, font: { family: 'Kanit', size: isMobile ? 10 : 11 } },
                            ticks: { display: false }, suggestedMin: 0, suggestedMax: 100
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: document.documentElement.classList.contains('dark') ? 'rgba(12, 17, 29, 0.84)' : 'rgba(255, 255, 255, 0.88)',
                            titleColor: document.documentElement.classList.contains('dark') ? '#f1f5f9' : '#0f172a',
                            bodyColor: document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#334155',
                            borderColor: document.documentElement.classList.contains('dark') ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.10)',
                            borderWidth: 1,
                            padding: 10,
                            cornerRadius: 12,
                            callbacks: {
                                title: (items) => {
                                    const idx = items?.[0]?.dataIndex;
                                    return idx !== undefined ? (labels[idx] || items[0].label) : '';
                                },
                                label: (context) => {
                                    const s = Object.values(stats)[context.dataIndex];
                                    return `ความแม่นยำ: ${context.raw.toFixed(1)}% (${s.correct}/${s.total})`;
                                }
                            }
                        }
                    }
                }
            });
            radarChart.$fullLabels = labels;
            syncChartZoomTriggerState('skills-radar-chart', labels.length > 0);
            bindChartZoomTrigger('skills-radar-chart', {
                title: '🎯 ความถนัดรายด้าน',
                getSubtitle: () => document.getElementById('proficiency-mode-select')?.selectedOptions?.[0]?.textContent || ''
            });
        } else {
            console.warn("Chart.js is not loaded. Skipping radar chart.");
            syncChartZoomTriggerState('skills-radar-chart', false);
        }

        // --- NEW: Mastery Tiers & Smart Focus ---
        updateMasteryTiers(stats, track, game);
        updateSmartFocus(stats, track);

        return true;
    } catch (e) {
        console.error("Radar Chart Error:", e);
        return false;
    } finally {
        if (loader) loader.classList.add('hidden');
    }
}

/**
 * Renders the 20-week learning activity heatmap from real quiz progress timestamps.
 * @param {Array<object>} allProgress - Detailed progress list from getDetailedProgressForAllQuizzes().
 */
function renderLearningHeatmap(allProgress) {
    const gridEl = document.getElementById('learning-heatmap-grid');
    const monthsEl = document.getElementById('learning-heatmap-months');
    if (!gridEl) return;

    const toLocalDateKey = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const countsByDate = {};
    if (Array.isArray(allProgress)) {
        allProgress.forEach(item => {
            const ts = item.lastAttemptTimestamp;
            if (!ts) return;
            const dateObj = new Date(ts);
            if (isNaN(dateObj.getTime())) return;
            const answeredCount = Array.isArray(item.userAnswers)
                ? item.userAnswers.filter(a => a !== null).length
                : 0;
            if (answeredCount <= 0) return;
            const key = toLocalDateKey(dateObj);
            countsByDate[key] = (countsByDate[key] || 0) + answeredCount;
        });
    }

    const WEEKS = 20;
    const TOTAL_DAYS = WEEKS * 7;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Align grid so the last column ends on Saturday of the current week
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + (6 - today.getDay()));
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (TOTAL_DAYS - 1));

    const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    if (monthsEl) {
        const monthLabels = [];
        let lastMonth = -1;
        for (let w = 0; w < WEEKS; w++) {
            const colDate = new Date(startDate);
            colDate.setDate(startDate.getDate() + w * 7);
            const m = colDate.getMonth();
            if (m !== lastMonth) {
                monthLabels.push(`<span>${thaiMonths[m]}</span>`);
                lastMonth = m;
            }
        }
        monthsEl.innerHTML = monthLabels.join('');
    }

    const cellsHtml = [];
    for (let i = 0; i < TOTAL_DAYS; i++) {
        const cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + i);
        const key = toLocalDateKey(cellDate);
        const count = cellDate > today ? 0 : (countsByDate[key] || 0);

        let levelClass = 'hm-lvl-0';
        if (count >= 16) levelClass = 'hm-lvl-4';
        else if (count >= 9) levelClass = 'hm-lvl-3';
        else if (count >= 4) levelClass = 'hm-lvl-2';
        else if (count >= 1) levelClass = 'hm-lvl-1';

        const dateLabel = `${cellDate.getDate()} ${thaiMonths[cellDate.getMonth()]}`;
        const opacityClass = cellDate > today ? ' opacity-30' : '';
        cellsHtml.push(`<div class="heatmap-cell ${levelClass}${opacityClass}" title="${dateLabel}: ${count} ข้อ"></div>`);
    }
    gridEl.innerHTML = cellsHtml.join('');
}

/**
 * Calculates and updates the Mastery Rank UI based on total accuracy and question counts.
 */
function updateMasteryTiers(stats, track, game) {
    const iconEl = document.getElementById('mastery-rank-icon');
    const nameEl = document.getElementById('mastery-rank-name');
    const subEl = document.getElementById('mastery-rank-subtitle');

    if (!iconEl || !nameEl) return;

    const statList = stats ? Object.values(stats) : [];
    const totalCorrect = statList.reduce((sum, s) => sum + (s.correct || 0), 0);
    const totalAnswered = statList.reduce((sum, s) => sum + (s.total || 0), 0);

    const avg = totalAnswered > 0 ? (totalCorrect / totalAnswered) * 100 : 0;

    let tier = { name: "Newbie (ผู้เริ่มต้น)", icon: "🌱", color: "text-gray-700 dark:text-gray-300" };

    if (totalAnswered === 0) {
        tier = { name: "Newbie (ผู้เริ่มต้น)", icon: "🌱", color: "text-gray-700 dark:text-gray-300" };
        if (subEl) subEl.textContent = "ทำโจทย์เพื่อปลดล็อกยศ";
    } else {
        if (track === 'highschool') {
            if (avg >= 85 && totalAnswered >= 10) tier = { name: "Master Physicist (เซียนสายวิทย์)", icon: "⚛️", color: "text-purple-700 dark:text-purple-300" };
            else if (avg >= 70) tier = { name: "Expert Learner (ผู้เชี่ยวชาญ)", icon: "🧠", color: "text-blue-700 dark:text-blue-300" };
            else if (avg >= 50) tier = { name: "Apprentice (นักเรียนฝึกหัด)", icon: "📐", color: "text-emerald-700 dark:text-emerald-300" };
            else tier = { name: "Learner (ผู้กำลังเรียนรู้)", icon: "📖", color: "text-amber-700 dark:text-amber-300" };
        } else {
            if (avg >= 85 && totalAnswered >= 10) tier = { name: "Olympian (ผู้แทน สอวน.)", icon: "🥇", color: "text-yellow-600 dark:text-yellow-300" };
            else if (avg >= 70) tier = { name: "Bronze Medalist (รอบชิงชนะเลิศ)", icon: "🥉", color: "text-orange-700 dark:text-orange-300" };
            else if (avg >= 50) tier = { name: "Qualifier (ผู้ผ่านการคัดเลือก)", icon: "📝", color: "text-blue-700 dark:text-blue-300" };
            else tier = { name: "Challenger (ผู้ท้าชิง สอวน.)", icon: "🏹", color: "text-amber-700 dark:text-amber-300" };
        }
        if (subEl) subEl.textContent = `ความแม่นยำรวม: ${avg.toFixed(1)}% (${totalCorrect}/${totalAnswered} ข้อ)`;
    }

    iconEl.textContent = tier.icon;
    nameEl.textContent = tier.name;
    nameEl.className = `text-lg font-black leading-tight ${tier.color}`;

    // ALSO update RPG Stats Sheet cards dynamically with real stats!
    const accStatEl = document.getElementById('rpg-stat-acc');
    const strStatEl = document.getElementById('rpg-stat-str');
    const spdStatEl = document.getElementById('rpg-stat-spd');
    const intStatEl = document.getElementById('rpg-stat-int');

    if (accStatEl) {
        accStatEl.textContent = totalAnswered > 0 ? `${avg.toFixed(1)}%` : '0%';
    }
    if (strStatEl && game?.state) {
        strStatEl.textContent = `${game.state.streak || 0} วัน`;
    }
    if (intStatEl) {
        if (totalAnswered === 0) intStatEl.textContent = "เริ่มต้น";
        else if (avg >= 80) intStatEl.textContent = "ระดับสูง";
        else if (avg >= 60) intStatEl.textContent = "ระดับท้าทาย";
        else intStatEl.textContent = "ปานกลาง";
    }
}

/**
 * Identifies the weakest area and suggests a direct quiz link.
 */
function updateSmartFocus(stats, track) {
    const weakestEl = document.getElementById('weakest-area-name');
    const focusBtn = document.getElementById('smart-focus-btn');
    const dashWeakestEl = document.getElementById('dashboard-weakest-area-name');
    const dashAccBadge = document.getElementById('dashboard-weakest-acc-badge');
    const dashFocusBtn = document.getElementById('dashboard-smart-focus-btn');

    const items = Object.entries(stats).filter(s => s[1].total > 0);
    if (items.length === 0) {
        if (weakestEl) weakestEl.textContent = "ยังไม่มีข้อมูลการฝึกฝนมากพอ";
        if (focusBtn) focusBtn.classList.add('opacity-50', 'pointer-events-none');
        if (dashWeakestEl) dashWeakestEl.textContent = "ยังไม่มีข้อมูลการฝึกฝนมากพอ";
        if (dashAccBadge) dashAccBadge.classList.add('hidden');
        if (dashFocusBtn) dashFocusBtn.classList.add('opacity-50', 'pointer-events-none');
        return;
    }

    items.sort((a, b) => (a[1].correct / a[1].total) - (b[1].correct / b[1].total));
    const weakest = items[0];
    const acc = ((weakest[1].correct / weakest[1].total) * 100).toFixed(0);
    const launchFocus = () => {
        const topicKey = weakest[0];
        showToast('Smart Focus', `กำลังเตรียมตะลุยโจทย์: ${weakest[1].label}`, '🔥');
        setTimeout(() => {
            window.location.href = `quiz/index.html?mode=smart_focus&topic=${encodeURIComponent(topicKey)}`;
        }, 1000);
    };

    if (weakestEl) weakestEl.textContent = `${weakest[1].label} (แม่นยำ ${acc}%)`;
    if (focusBtn) {
        focusBtn.classList.remove('opacity-50', 'pointer-events-none');
        focusBtn.onclick = launchFocus;
    }

    if (dashWeakestEl) dashWeakestEl.textContent = weakest[1].label;
    if (dashAccBadge) {
        dashAccBadge.textContent = `แม่นยำ ${acc}%`;
        dashAccBadge.classList.remove('hidden');
    }
    if (dashFocusBtn) {
        dashFocusBtn.classList.remove('opacity-50', 'pointer-events-none');
        dashFocusBtn.onclick = launchFocus;
    }
}

function animateValue(obj, start, end, duration) {
    if (!obj) return;
    if (obj.animationId) cancelAnimationFrame(obj.animationId);

    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 4); // Ease out quart
        const value = Math.floor(ease * (end - start) + start);
        obj.textContent = value.toLocaleString();
        if (progress < 1) {
            obj.animationId = window.requestAnimationFrame(step);
        } else {
            obj.textContent = end.toLocaleString();
            obj.animationId = null;
        }
    };
    obj.animationId = window.requestAnimationFrame(step);
}

function setupHistoryRangeSystem(game, allProgress) {
    const buttons = document.querySelectorAll('.history-range-btn');
    if (buttons.length === 0) return;

    const activeClasses = ['active', 'bg-white', 'dark:bg-gray-600', 'shadow', 'text-blue-600', 'dark:text-blue-300'];
    const inactiveClasses = ['text-gray-500', 'dark:text-gray-400', 'hover:text-gray-700', 'dark:hover:text-gray-200'];

    const syncButtons = () => {
        buttons.forEach(b => {
            const isActive = b.dataset.range === activeHistoryRange;
            b.classList.remove(...activeClasses, ...inactiveClasses);
            b.classList.add(...(isActive ? activeClasses : inactiveClasses));
        });
    };

    syncButtons();

    buttons.forEach(btn => {
        btn.addEventListener('click', async () => {
            const range = btn.dataset.range;
            if (range === activeHistoryRange) return;

            activeHistoryRange = range;
            syncButtons();

            const loader = document.getElementById('history-chart-loader');
            if (loader) loader.classList.remove('hidden');

            await renderProficiencyHistoryChart(game, allProgress, activeHistoryRange);
            if (loader) loader.classList.add('hidden');
        });
    });
}

function setupProficiencyModeSystem(game, allProgress) {
    const select = document.getElementById('proficiency-mode-select');
    const toggleHS = document.getElementById('track-toggle-highschool');
    const togglePOSN = document.getElementById('track-toggle-posn');

    const updateTrackUI = (track) => {
        activeProficiencyTrack = track;

        // Update selection dropdown options based on track
        if (select) {
            select.innerHTML = '';
            const defaultOpt = document.createElement('option');
            defaultOpt.value = 'overall';
            defaultOpt.textContent = track === 'highschool' ? 'ภาพรวม ม.ปลาย' : 'ภาพรวม สอวน.';
            select.appendChild(defaultOpt);

            if (track === 'highschool') {
                [
                    { v: 'physics_m4', t: 'ฟิสิกส์ ม.4' },
                    { v: 'physics_m5', t: 'ฟิสิกส์ ม.5' },
                    { v: 'physics_m6', t: 'ฟิสิกส์ ม.6' },
                    { v: 'earth_basic', t: 'วท. โลกพื้นฐาน' },
                    { v: 'earth_adv', t: 'วท. โลกเพิ่มเติม' }
                ].forEach(opt => {
                    const el = document.createElement('option');
                    el.value = opt.v; el.textContent = opt.t;
                    select.appendChild(el);
                });
            } else {
                [
                    { v: 'posn_earth', t: 'สอวน. วิทยาศาสตร์โลก' },
                    { v: 'posn_astro', t: 'สอวน. ดาราศาสตร์' }
                ].forEach(opt => {
                    const el = document.createElement('option');
                    el.value = opt.v; el.textContent = opt.t;
                    select.appendChild(el);
                });
            }
        }

        // Update Toggle Buttons CSS
        if (toggleHS && togglePOSN) {
            if (track === 'highschool') {
                toggleHS.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 bg-white dark:bg-blue-600 text-blue-600 dark:text-white shadow-sm";
                togglePOSN.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200";
            } else {
                togglePOSN.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 bg-white dark:bg-blue-600 text-blue-600 dark:text-white shadow-sm";
                toggleHS.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200";
            }
        }
    };

    if (toggleHS) toggleHS.addEventListener('click', () => {
        updateTrackUI('highschool');
        activeProficiencyMode = 'overall';
        renderRadarChart(game, allProgress, 'overall');
    });

    if (togglePOSN) togglePOSN.addEventListener('click', () => {
        updateTrackUI('posn');
        activeProficiencyMode = 'overall';
        renderRadarChart(game, allProgress, 'overall');
    });

    if (select) {
        select.addEventListener('change', async (e) => {
            const mode = e.target.value;
            if (mode === activeProficiencyMode) return;
            activeProficiencyMode = mode;
            renderRadarChart(game, allProgress, activeProficiencyMode);
        });
    }

    // Initial Trigger
    updateTrackUI(activeProficiencyTrack);
}

function getOrCreateTooltip(chart) {
    let tooltipEl = chart.canvas.parentNode.querySelector('div.chartjs-tooltip');

    if (!tooltipEl) {
        tooltipEl = document.createElement('div');
        tooltipEl.className = 'chartjs-tooltip glass-tooltip text-xs rounded-2xl pointer-events-auto absolute z-50 max-w-[230px] sm:max-w-xs break-words p-2.5';
        tooltipEl.style.opacity = 0;
        tooltipEl.style.transition = 'opacity 180ms ease';

        const table = document.createElement('table');
        table.style.margin = '0px';

        tooltipEl.appendChild(table);
        chart.canvas.parentNode.appendChild(tooltipEl);
    }

    return tooltipEl;
}

/**
 * Returns a theme object for Chart.js based on the current mode (dark/light) and game theme.
 */
let profileChartsThemeObserver = null;

function syncProfileChartsTheme(game = null) {
    if (typeof Chart === 'undefined') return;
    const { gridColor, textColor, themeColors } = getChartJsTheme(game);

    const radarEl = document.getElementById('skills-radar-chart');
    const radarChart = radarEl ? Chart.getChart(radarEl) : null;
    if (radarChart) {
        if (radarChart.options?.scales?.r) {
            const r = radarChart.options.scales.r;
            if (r.angleLines) r.angleLines.color = gridColor;
            if (r.grid) r.grid.color = gridColor;
            if (r.pointLabels) r.pointLabels.color = textColor;
        }
        if (radarChart.data?.datasets?.[0]) {
            radarChart.data.datasets[0].backgroundColor = themeColors.background;
            radarChart.data.datasets[0].borderColor = themeColors.border;
            radarChart.data.datasets[0].pointBackgroundColor = themeColors.point;
        }
        radarChart.update('none');
    }

    const historyEl = document.getElementById('proficiency-history-chart');
    const historyChart = historyEl ? Chart.getChart(historyEl) : null;
    if (historyChart?.options) {
        const scales = historyChart.options.scales;
        if (scales?.x) {
            if (scales.x.grid) scales.x.grid.color = gridColor;
            if (scales.x.ticks) scales.x.ticks.color = textColor;
        }
        if (scales?.y) {
            if (scales.y.grid) scales.y.grid.color = gridColor;
            if (scales.y.ticks) scales.y.ticks.color = textColor;
        }
        if (historyChart.options.plugins?.legend?.labels) {
            historyChart.options.plugins.legend.labels.color = textColor;
        }
        historyChart.update('none');
    }
}

function ensureProfileChartsThemeObserver() {
    if (profileChartsThemeObserver || typeof MutationObserver === 'undefined') return;
    profileChartsThemeObserver = new MutationObserver(() => {
        syncProfileChartsTheme(null);
    });
    profileChartsThemeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    if (document.body) {
        profileChartsThemeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
}

function detectActiveThemeKey(game) {
    if (game?.state?.selectedTheme) {
        return game.state.selectedTheme.replace('theme-', '');
    }
    if (typeof document !== 'undefined') {
        const candidates = [
            ...Array.from(document.documentElement?.classList || []),
            ...Array.from(document.body?.classList || [])
        ];
        const match = candidates.find(cls => cls.startsWith('theme-') && THEME_DEFINITIONS[cls.replace('theme-', '')]);
        if (match) return match.replace('theme-', '');
    }
    return 'default';
}

function getChartJsTheme(game) {
    const isDark = document.documentElement.classList.contains('dark');
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const textColor = isDark ? '#e5e7eb' : '#374151';

    // Get theme colors from definitions or fallback to default (blue-ish)
    const currentTheme = detectActiveThemeKey(game);
    const def = THEME_DEFINITIONS[currentTheme] || {
        main: '#3b82f6', // blue-500
        secondary: '#60a5fa'
    };

    const themeColors = {
        background: isDark ? `rgba(${hexToRgb(def.main)}, 0.2)` : `rgba(${hexToRgb(def.main)}, 0.1)`,
        border: def.main,
        point: def.secondary || def.main
    };

    return { gridColor, textColor, themeColors };
}

/**
 * Helper to convert hex to RGB for alpha channel support
 */
function hexToRgb(hex) {
    hex = hex.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `${r}, ${g}, ${b}`;
}

/**
 * Creates a flying animation of the item icon from the modal to the shop button/user hub.
 * @param {string} icon - The emoji/icon to animate.
 * @param {HTMLElement} startElement - The starting element (usually the icon in the modal).
 */
function animateItemToBag(icon, startElement) {
    // 1. Determine Target (Shop tab button or User Hub)
    const shopTabBtn = document.querySelector('[data-tab-target="shop"]');
    const userHubBtn = document.getElementById('user-hub-btn');

    let target = shopTabBtn || userHubBtn;

    if (!startElement || !target) return;

    // 2. Create Flying Element
    const flyer = document.createElement('div');
    flyer.textContent = icon;
    flyer.style.position = 'fixed';
    flyer.style.fontSize = '4rem'; // Large icon
    flyer.style.zIndex = '10000';
    flyer.style.pointerEvents = 'none';
    flyer.style.transition = 'all 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)';
    flyer.style.textShadow = '0 0 20px rgba(255, 255, 255, 0.8), 0 0 40px rgba(255, 215, 0, 0.6)';

    const startRect = startElement.getBoundingClientRect();

    // Center of start element
    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;

    flyer.style.left = `${startX}px`;
    flyer.style.top = `${startY}px`;
    flyer.style.transform = 'translate(-50%, -50%) scale(1) rotate(0deg)';
    flyer.style.opacity = '1';

    document.body.appendChild(flyer);

    // 3. Animate
    // Force reflow to ensure start position is applied
    void flyer.offsetWidth;

    requestAnimationFrame(() => {
        const targetRect = target.getBoundingClientRect();
        const targetX = targetRect.left + targetRect.width / 2;
        const targetY = targetRect.top + targetRect.height / 2;

        flyer.style.left = `${targetX}px`;
        flyer.style.top = `${targetY}px`;
        flyer.style.transform = 'translate(-50%, -50%) scale(0.2) rotate(720deg)'; // Shrink and spin
        flyer.style.opacity = '0'; // Fade out
    });

    // 4. Cleanup & Target Feedback
    flyer.addEventListener('transitionend', () => {
        flyer.remove();

        // Bounce effect on target
        if (target.animate) {
            target.animate([
                { transform: 'scale(1)' },
                { transform: 'scale(1.2)' },
                { transform: 'scale(1)' }
            ], {
                duration: 300,
                easing: 'ease-out'
            });
        }
    });
}

function createPurchaseParticles(x, y) {
    const colors = ['#FBBF24', '#F59E0B', '#3B82F6', '#60A5FA', '#FFFFFF'];
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'fixed z-[10001] rounded-full pointer-events-none';
        const size = Math.random() * 8 + 4;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        particle.style.left = `${x}px`;
        particle.style.top = `${y}px`;
        particle.style.boxShadow = `0 0 10px ${particle.style.backgroundColor}`;

        document.body.appendChild(particle);

        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 200 + 50;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;

        const animation = particle.animate([
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
        ], {
            duration: 600 + Math.random() * 400,
            easing: 'cubic-bezier(0, .9, .57, 1)'
        });

        animation.onfinish = () => particle.remove();
    }
}

function externalTooltipHandler(context) {
    // Tooltip Element
    const { chart, tooltip } = context;
    const tooltipEl = getOrCreateTooltip(chart);

    // Hide if no tooltip
    if (tooltip.opacity === 0) {
        tooltipEl.style.opacity = 0;
        tooltipEl.style.pointerEvents = 'none';
        return;
    } else {
        tooltipEl.style.pointerEvents = 'auto';
    }

    // Set Text
    if (tooltip.body) {
        const titleLines = tooltip.title || [];
        const bodyLines = tooltip.body.map(b => b.lines);

        const tableHead = document.createElement('thead');

        // Close button row
        const closeRow = document.createElement('tr');
        const closeCell = document.createElement('th');
        closeCell.colSpan = 2;
        closeCell.className = "text-right pb-1 border-b border-gray-600/50 mb-2";

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕';
        closeBtn.setAttribute('aria-label', 'ปิดคำอธิบายกราฟ');
        closeBtn.className = "w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer";
        closeBtn.type = "button";
        closeBtn.onclick = (e) => {
            e.stopPropagation();
            tooltipEl.style.opacity = 0;
            tooltipEl.style.pointerEvents = 'none';
            chart.setActiveElements([], { x: 0, y: 0 });
            chart.update();
        };

        closeCell.appendChild(closeBtn);
        closeRow.appendChild(closeCell);
        tableHead.appendChild(closeRow);

        titleLines.forEach(title => {
            const tr = document.createElement('tr');
            tr.style.borderWidth = 0;

            const th = document.createElement('th');
            th.style.borderWidth = 0;
            th.className = "text-left font-bold py-2 font-kanit text-sm";
            const text = document.createTextNode(title);

            th.appendChild(text);
            tr.appendChild(th);
            tableHead.appendChild(tr);
        });

        const tableBody = document.createElement('tbody');
        bodyLines.forEach((body, i) => {
            const colors = tooltip.labelColors[i];

            const span = document.createElement('span');
            span.style.background = colors.backgroundColor;
            span.style.borderColor = colors.borderColor;
            span.style.borderWidth = '2px';
            span.style.marginRight = '8px';
            span.style.height = '10px';
            span.style.width = '10px';
            span.style.display = 'inline-block';
            span.style.borderRadius = '50%';

            const tr = document.createElement('tr');
            tr.style.backgroundColor = 'inherit';
            tr.style.borderWidth = 0;

            const td = document.createElement('td');
            td.style.borderWidth = 0;
            td.className = "py-1 font-sarabun";

            const text = document.createTextNode(body);

            td.appendChild(span);
            td.appendChild(text);
            tr.appendChild(td);
            tableBody.appendChild(tr);
        });

        const tableRoot = tooltipEl.querySelector('table');

        // Remove old children
        while (tableRoot.firstChild) {
            tableRoot.firstChild.remove();
        }

        // Add new children
        tableRoot.appendChild(tableHead);
        tableRoot.appendChild(tableBody);
    }

    const { offsetLeft: positionX, offsetTop: positionY } = chart.canvas;
    const container = chart.canvas.parentNode;

    // Display, position, and clamp inside chart card bounds (prevents mobile clipping)
    tooltipEl.style.opacity = 1;
    tooltipEl.style.padding = '12px';

    const clamped = clampTooltipPosition({
        caretX: positionX + tooltip.caretX,
        caretY: positionY + tooltip.caretY,
        containerWidth: container?.clientWidth || chart.width || 320,
        containerHeight: container?.clientHeight || chart.height || 240,
        tooltipWidth: tooltipEl.offsetWidth || 180,
        tooltipHeight: tooltipEl.offsetHeight || 80
    });

    tooltipEl.style.left = `${clamped.left}px`;
    tooltipEl.style.top = `${clamped.top}px`;
    tooltipEl.style.transform = 'none';
    tooltipEl.style.marginTop = '0px';
}

async function renderProficiencyHistoryChart(game, allProgress = null, range = 'all') {
    const ctx = document.getElementById('proficiency-history-chart')?.getContext('2d');
    const loader = document.getElementById('history-chart-loader');
    if (!ctx) {
        if (loader) loader.classList.add('hidden');
        return false;
    }
    // Event listener for tab switching


    // Check if Chart.js is loaded (auth-synced listener is registered once in initializeProfile)
    if (typeof Chart === 'undefined') {
        console.warn("Chart.js is not loaded. Skipping history chart rendering.");
        if (loader) loader.classList.add('hidden');
        return false;
    }

    try {
        if (!allProgress) allProgress = await getDetailedProgressForAllQuizzes();

        // Prepare data structure: { 'Mechanics': [{date, score}, ...], ... }
        const historyData = {};
        Object.keys(PROFICIENCY_GROUPS).forEach(key => {
            historyData[key] = [];
        });

        // Calculate cutoff date if range is not 'all'
        let cutoffDate = null;
        if (range !== 'all') {
            const days = parseInt(range);
            cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);
        }

        // Process all quizzes
        allProgress.forEach(quiz => {
            if (!quiz.userAnswers || !quiz.lastAttemptTimestamp) return;

            const quizDate = new Date(quiz.lastAttemptTimestamp);
            if (cutoffDate && quizDate < cutoffDate) return; // Skip if out of range

            // Determine which group this quiz belongs to
            // We use the first answer's subcategory or quiz category to match keywords
            let matchedGroup = null;
            const firstAnswer = quiz.userAnswers.find(a => a);

            let searchString = (quiz.category || '').toLowerCase();
            if (firstAnswer && firstAnswer.subCategory) {
                if (typeof firstAnswer.subCategory === 'string') {
                    searchString += ' ' + String(firstAnswer.subCategory).toLowerCase();
                } else {
                    const mainStr = String(firstAnswer.subCategory.main || '').toLowerCase();
                    const specific = firstAnswer.subCategory.specific;
                    const specificStr = Array.isArray(specific) ? specific.join(' ') : String(specific || '');
                    searchString += ' ' + mainStr + ' ' + specificStr.toLowerCase();
                }
            }

            const matches = (text, keywords) => {
                if (!text) return false;
                const lowerText = text.toLowerCase();
                return keywords.some(k => lowerText.includes(k.toLowerCase()));
            };
            const matchedGroups = [];

            for (const [groupKey, groupDef] of Object.entries(PROFICIENCY_GROUPS)) {
                if (matches(searchString, groupDef.keywords)) {
                    matchedGroups.push(groupKey);
                    // No break here. A quiz can appear in multiple history lines if it spans topics.
                }
            }

            matchedGroups.forEach(matchedGroup => {
                if (matchedGroup) {
                    const score = quiz.score || 0;
                    const total = quiz.shuffledQuestions ? quiz.shuffledQuestions.length : (quiz.amount || 0);
                    const percentage = total > 0 ? (score / total) * 100 : 0;

                    historyData[matchedGroup].push({
                        x: new Date(quiz.lastAttemptTimestamp),
                        y: percentage,
                        title: quiz.title
                    });
                }
            });
        });

        // Sort data by date
        Object.keys(historyData).forEach(key => {
            historyData[key].sort((a, b) => a.x - b.x);
        });

        // Create Datasets
        const datasets = Object.keys(PROFICIENCY_GROUPS).map((key, index) => {
            const group = PROFICIENCY_GROUPS[key];
            const data = historyData[key];

            // Generate a color for this line (using HSL for distinct colors)
            const hue = (index * 360 / Object.keys(PROFICIENCY_GROUPS).length) % 360;
            const color = `hsla(${hue}, 70%, 50%, 1)`;
            const bg = `hsla(${hue}, 70%, 50%, 0.1)`;

            return {
                label: group.label,
                data: data,
                borderColor: color,
                backgroundColor: bg,
                borderWidth: 2,
                tension: 0.3, // Smooth lines
                pointRadius: 3,
                pointHoverRadius: 5,
                hidden: data.length === 0 // Hide empty datasets by default
            };
        }).filter(ds => ds.data.length > 0); // Only show groups with data

        const isDark = document.documentElement.classList.contains('dark');
        const textColor = isDark ? '#e5e7eb' : '#374151';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

        // Destroy existing chart if it exists to prevent canvas reuse errors
        const existingChart = Chart.getChart(ctx);
        if (existingChart) existingChart.destroy();

        const canvas = document.getElementById('proficiency-history-chart');
        const wrapper = canvas?.parentElement;
        let emptyState = wrapper?.querySelector('.chart-empty-state');

        if (datasets.length === 0) {
            if (canvas) canvas.classList.add('hidden');
            if (wrapper) {
                if (!emptyState) {
                    emptyState = document.createElement('div');
                    emptyState.className = 'chart-empty-state flex items-center justify-center h-full';
                    emptyState.innerHTML = `<p class="text-center text-sm text-gray-500 dark:text-gray-400">ยังไม่มีข้อมูลพัฒนาการในช่วงเวลานี้</p>`;
                    wrapper.appendChild(emptyState);
                }
                emptyState.classList.remove('hidden');
            }
            syncChartZoomTriggerState('proficiency-history-chart', false);
            return true;
        }

        if (canvas) canvas.classList.remove('hidden');
        if (emptyState) emptyState.classList.add('hidden');

        const isMobile = window.innerWidth < 640;
        ensureProfileChartsThemeObserver();
        new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: range === '7' ? 'day' : (range === '14' ? 'day' : (range === '30' ? 'week' : 'month')),
                            displayFormats: {
                                day: 'd MMM',
                                week: 'd MMM',
                                month: 'MMM yyyy'
                            },
                            tooltipFormat: 'd MMM yyyy HH:mm'
                        },
                        grid: { color: gridColor },
                        ticks: {
                            color: textColor,
                            ...(isMobile ? { maxTicksLimit: 5 } : {})
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 100,
                        grid: { color: gridColor },
                        ticks: { color: textColor, callback: v => v + '%' }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: textColor,
                            font: { family: "'Kanit', sans-serif", size: isMobile ? 11 : 12 },
                            ...(isMobile ? { boxWidth: 10 } : {})
                        }
                    },
                    tooltip: {
                        enabled: false,
                        external: externalTooltipHandler,
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw.y.toFixed(1)}% (${ctx.raw.title})`
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
        syncChartZoomTriggerState('proficiency-history-chart', true);
        bindChartZoomTrigger('proficiency-history-chart', {
            title: '💹 พัฒนาการสะสม',
            getSubtitle: () => activeHistoryRange === 'all' ? 'ทั้งหมด' : `${activeHistoryRange} วันล่าสุด`
        });
        return true;
    } catch (error) {
        console.error("Failed to render history chart:", error);
        return false;
    } finally {
        if (loader) loader.classList.add('hidden');
    }
}

async function renderStrengthsWeaknesses(allProgress = null) {
    const strengthsList = document.getElementById('strengths-list');
    const weaknessesList = document.getElementById('weaknesses-list');
    const loader = document.getElementById('strengths-weaknesses-loader');

    if (!strengthsList || !weaknessesList) {
        if (loader) loader.classList.add('hidden');
        return false;
    }

    try {
        const CACHE_KEY = 'strengths_weaknesses_cache_v3'; // Bump version to force refresh
        const LAST_COMPLETED_KEY = 'last_quiz_completed_timestamp';

        const lastCompletionTime = localStorage.getItem(LAST_COMPLETED_KEY) || '0';
        let cachedData = null;
        const cachedItem = localStorage.getItem(CACHE_KEY);
        if (cachedItem) {
            try {
                cachedData = JSON.parse(cachedItem);
            } catch (e) {
                console.warn('Could not parse strengths/weaknesses cache. Recalculating...', e);
                localStorage.removeItem(CACHE_KEY);
            }
        }

        // Cleanup old cache keys
        localStorage.removeItem('strengths_weaknesses_cache');
        localStorage.removeItem('strengths_weaknesses_cache_v2');

        let analysis;
        if (cachedData && cachedData.timestamp >= lastCompletionTime) {
            analysis = cachedData.analysis;
        } else {
            analysis = await calculateStrengthsAndWeaknesses(allProgress);
            localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: new Date().getTime(), analysis: analysis }));
        }

        const { strengths, weaknesses } = analysis;

        if (strengths.length > 0) {
            strengthsList.innerHTML = strengths.map(s => `
                <li class="bg-green-50 dark:bg-green-900/20 p-2 rounded border border-green-100 dark:border-green-800/30 flex justify-between items-center">
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300 truncate mr-2" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</span>
                    <span class="text-xs font-bold text-green-600 dark:text-green-400 bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded shadow-sm">${s.percentage.toFixed(0)}%</span>
                </li>
            `).join('');
        } else {
            strengthsList.innerHTML = `<li class="text-sm text-gray-500 dark:text-gray-400 italic">ยังไม่มีข้อมูลเพียงพอ</li>`;
        }

        if (weaknesses.length > 0) {
            weaknessesList.innerHTML = weaknesses.map(w => `
                <li class="bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded border border-yellow-100 dark:border-yellow-800/30 flex justify-between items-center">
                    <span class="text-sm font-medium text-gray-700 dark:text-gray-300 truncate mr-2" title="${escapeHtml(w.name)}">${escapeHtml(w.name)}</span>
                    <span class="text-xs font-bold text-yellow-600 dark:text-yellow-400 bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded shadow-sm">${w.percentage.toFixed(0)}%</span>
                </li>
            `).join('');
        } else {
            weaknessesList.innerHTML = `<li class="text-sm text-gray-500 dark:text-gray-400 italic">ยังไม่มีข้อมูลเพียงพอ</li>`;
        }
        return true;
    } catch (error) {
        console.error("Failed to render strengths and weaknesses:", error);
        if (strengthsList) strengthsList.innerHTML = `<li class="text-sm text-red-500">เกิดข้อผิดพลาดในการโหลดข้อมูล</li>`;
        if (weaknessesList) weaknessesList.innerHTML = `<li class="text-sm text-red-500">เกิดข้อผิดพลาดในการโหลดข้อมูล</li>`;
        return false;
    } finally {
        if (loader) loader.classList.add('hidden');
    }
}