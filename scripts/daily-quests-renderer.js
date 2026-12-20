import { Gamification } from './gamification.js';
import { showToast } from './toast.js';
import { escapeHtml, getLocalDateStr } from './utils.js';

/**
 * Renders the daily quests into a specified container.
 * @param {string} containerId - The ID of the element to render the quests into.
 */
export function renderDailyQuests(gameOrId, optionalId) {
    let game;
    let containerId;

    if (typeof gameOrId === 'string') {
        containerId = gameOrId;
        game = new Gamification();
    } else {
        game = gameOrId;
        containerId = optionalId;
    }

    const container = document.getElementById(containerId);
    if (!container) {
        // Container not found on this page, silently return
        return;
    }

    const quests = game.state.activeQuests || [];
    const rerollsLeft = game.state.rerolls || 0;

    if (quests.length === 0) {
        container.innerHTML = '<p class="text-center text-sm text-gray-500 dark:text-gray-400 py-4">ไม่มีภารกิจประจำวันในขณะนี้</p>';
        return;
    }

    container.innerHTML = quests.map((quest, index) => {
        const progressPercent = Math.min(100, (quest.progress / quest.target) * 100);
        const isCompleted = quest.completed;

        let statusClass = 'bg-blue-500';
        if (isCompleted) {
            statusClass = 'bg-green-500';
        }

        const is20Required = ['quiz_complete', 'quiz_category', 'high_score'].includes(quest.type);
        const questHint = is20Required ? '<span class="text-[10px] text-orange-500 dark:text-orange-400 font-normal">(ต้องทำ 20 ข้อขึ้นไป)</span>' : '';

        return `
            <div class="daily-quest-item p-3 rounded-lg flex items-center gap-4 ${isCompleted ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700' : 'bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700'}">
                <div class="text-3xl flex-shrink-0">${isCompleted ? '✅' : '📜'}</div>
                <div class="flex-grow min-w-0">
                    <div class="flex flex-col sm:flex-row sm:items-baseline sm:gap-1">
                        <p class="font-bold text-sm text-gray-800 dark:text-gray-100 truncate" title="${escapeHtml(quest.desc)}">${escapeHtml(quest.desc)}</p>
                        ${questHint}
                    </div>
                    <div class="flex items-center gap-2 mt-1.5">
                        <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                            <div class="${statusClass} h-2.5 rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
                        </div>
                        <span class="text-xs font-mono text-gray-500 dark:text-gray-400 flex-shrink-0">${quest.progress}/${quest.target}</span>
                    </div>
                </div>
                <div class="flex-shrink-0 flex flex-col items-center gap-1">
                    <span class="text-xs font-bold text-yellow-500 dark:text-yellow-400">+${quest.xp} XP</span>
                    <button 
                        data-quest-index="${index}" 
                        class="reroll-quest-btn p-1 rounded-full text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 hover:text-blue-500 transition-colors ${isCompleted || rerollsLeft === 0 ? 'hidden' : ''}"
                        title="เปลี่ยนภารกิจ (เหลือ ${rerollsLeft} ครั้ง)">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.51A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.51-1.276z" clip-rule="evenodd" />
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // --- FEATURE 3: DAILY MYSTERY CHEST ---
    const canClaimChest = game.canClaimMysteryChest();
    const today = getLocalDateStr();
    const isAlreadyClaimedToday = game.state.mysteryChestClaimedDate === today;

    if (canClaimChest || isAlreadyClaimedToday) {
        const chestHtml = `
            <div class="mt-4 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border-2 ${isAlreadyClaimedToday ? 'border-gray-300 dark:border-gray-700 opacity-80' : 'border-amber-400 dark:border-amber-500 animate-pulse'} flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <span class="text-3xl">${isAlreadyClaimedToday ? '🎁' : '✨🎁✨'}</span>
                    <div>
                        <p class="font-bold text-sm text-gray-800 dark:text-gray-100 font-kanit">กล่องสุ่มสมบัติรายวัน</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">${isAlreadyClaimedToday ? 'คุณเปิดรับของขวัญวันนี้ไปแล้ว' : 'ภารกิจครบแล้ว! กดเพื่อรับของขวัญฟรี'}</p>
                    </div>
                </div>
                <button id="claim-mystery-chest-btn" ${isAlreadyClaimedToday ? 'disabled' : ''} class="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white font-bold text-xs rounded-lg shadow-md transition-all transform ${isAlreadyClaimedToday ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105 active:scale-95 cursor-pointer'}">
                    ${isAlreadyClaimedToday ? 'รับแล้ว ✓' : 'เปิดกล่อง! 🎉'}
                </button>
            </div>
        `;
        container.insertAdjacentHTML('beforeend', chestHtml);

        const chestBtn = container.querySelector('#claim-mystery-chest-btn');
        if (chestBtn && !isAlreadyClaimedToday) {
            chestBtn.addEventListener('click', () => {
                const res = game.claimMysteryChest();
                if (res.success) {
                    showToast('เปิดกล่องสุ่มสมบัติสำเร็จ! 🎁', `คุณได้รับ: ${res.reward.icon} ${res.reward.name}`, '✨', 'gold');
                    renderDailyQuests(game, containerId);
                } else {
                    showToast('ไม่สามารถรับได้', res.message, '⚠️', 'error');
                }
            });
        }
    }

    // Add event listeners for reroll buttons
    container.querySelectorAll('.reroll-quest-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.questIndex, 10);
            const result = game.rerollQuest(index);
            if (result.success) {
                showToast('เปลี่ยนภารกิจสำเร็จ', `คุณมีสิทธิ์เปลี่ยนภารกิจอีก ${result.rerollsLeft} ครั้ง`, '🔄');
                renderDailyQuests(game, containerId); // Re-render the quests
            } else {
                showToast('ไม่สำเร็จ', result.message, '❌', 'error');
            }
        });
    });
}