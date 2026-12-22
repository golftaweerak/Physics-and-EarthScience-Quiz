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
            <div class="daily-quest-item p-3.5 rounded-2xl flex items-center gap-3.5 ${isCompleted ? 'bg-emerald-500/[0.08]' : 'bg-slate-900/[0.03] dark:bg-white/[0.04]'}">
                <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base border ${isCompleted ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold' : 'bg-amber-500/15 border-amber-500/20 text-amber-600 dark:text-amber-400'}" aria-hidden="true">
                    ${isCompleted ? '✓' : '📜'}
                </div>
                <div class="flex-grow min-w-0">
                    <div class="flex flex-col sm:flex-row sm:items-baseline sm:gap-1">
                        <p class="font-bold text-sm text-slate-800 dark:text-slate-100 truncate" title="${escapeHtml(quest.desc)}">${escapeHtml(quest.desc)}</p>
                        ${questHint}
                    </div>
                    <div class="flex items-center gap-2 mt-1.5">
                        <div class="w-full bg-slate-900/10 dark:bg-white/10 rounded-full h-1.5">
                            <div class="${statusClass} h-1.5 rounded-full transition-all duration-500" style="width: ${progressPercent}%"></div>
                        </div>
                        <span class="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex-shrink-0">${quest.progress}/${quest.target}</span>
                    </div>
                </div>
                <div class="flex-shrink-0 flex flex-col items-center gap-1">
                    <span class="text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">+${quest.xp} XP</span>
                    <button 
                        data-quest-index="${index}" 
                        class="reroll-quest-btn sidebar-interactive w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer ${isCompleted || rerollsLeft === 0 ? 'hidden' : ''}"
                        title="เปลี่ยนภารกิจ (เหลือ ${rerollsLeft} ครั้ง)"
                        aria-label="เปลี่ยนภารกิจ">
                        <span class="text-sm font-bold leading-none inline-block transition-transform duration-200 hover:rotate-180" aria-hidden="true">↻</span>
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