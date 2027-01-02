import{G as h}from"./gamification-CFKWtCiv.js";import{showToast as i}from"./toast-Bsaslt2y.js";import{e as b,g as v}from"./utils-DEfL2XSd.js";function f(d,g){let t,n;typeof d=="string"?(n=d,t=new h):(t=d,n=g);const a=document.getElementById(n);if(!a)return;const c=t.state.activeQuests||[],m=t.state.rerolls||0;if(c.length===0){a.innerHTML='<p class="text-center text-sm text-gray-500 dark:text-gray-400 py-4">ไม่มีภารกิจประจำวันในขณะนี้</p>';return}a.innerHTML=c.map((e,l)=>{const r=Math.min(100,e.progress/e.target*100),o=e.completed;let x="bg-blue-500";o&&(x="bg-green-500");const y=["quiz_complete","quiz_category","high_score"].includes(e.type)?'<span class="text-[10px] text-orange-500 dark:text-orange-400 font-normal">(ต้องทำ 20 ข้อขึ้นไป)</span>':"";return`
            <div class="daily-quest-item p-3.5 rounded-2xl flex items-center gap-3.5 ${o?"bg-emerald-500/[0.08]":"bg-slate-900/[0.03] dark:bg-white/[0.04]"}">
                <div class="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-base border ${o?"bg-emerald-500/15 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold":"bg-amber-500/15 border-amber-500/20 text-amber-600 dark:text-amber-400"}" aria-hidden="true">
                    ${o?"✓":"📜"}
                </div>
                <div class="flex-grow min-w-0">
                    <div class="flex flex-col sm:flex-row sm:items-baseline sm:gap-1">
                        <p class="font-bold text-sm text-slate-800 dark:text-slate-100 truncate" title="${b(e.desc)}">${b(e.desc)}</p>
                        ${y}
                    </div>
                    <div class="flex items-center gap-2 mt-1.5">
                        <div class="w-full bg-slate-900/10 dark:bg-white/10 rounded-full h-1.5">
                            <div class="${x} h-1.5 rounded-full transition-all duration-500" style="width: ${r}%"></div>
                        </div>
                        <span class="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex-shrink-0">${e.progress}/${e.target}</span>
                    </div>
                </div>
                <div class="flex-shrink-0 flex flex-col items-center gap-1">
                    <span class="text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">+${e.xp} XP</span>
                    <button 
                        data-quest-index="${l}" 
                        class="reroll-quest-btn sidebar-interactive w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer ${o||m===0?"hidden":""}"
                        title="เปลี่ยนภารกิจ (เหลือ ${m} ครั้ง)"
                        aria-label="เปลี่ยนภารกิจ">
                        <span class="text-sm font-bold leading-none inline-block transition-transform duration-200 hover:rotate-180" aria-hidden="true">↻</span>
                    </button>
                </div>
            </div>
        `}).join("");const p=t.canClaimMysteryChest(),u=v(),s=t.state.mysteryChestClaimedDate===u;if(p||s){const e=`
            <div class="mt-4 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border-2 ${s?"border-gray-300 dark:border-gray-700 opacity-80":"border-amber-400 dark:border-amber-500 animate-pulse"} flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <span class="text-3xl">${s?"🎁":"✨🎁✨"}</span>
                    <div>
                        <p class="font-bold text-sm text-gray-800 dark:text-gray-100 font-kanit">กล่องสุ่มสมบัติรายวัน</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400">${s?"คุณเปิดรับของขวัญวันนี้ไปแล้ว":"ภารกิจครบแล้ว! กดเพื่อรับของขวัญฟรี"}</p>
                    </div>
                </div>
                <button id="claim-mystery-chest-btn" ${s?"disabled":""} class="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white font-bold text-xs rounded-lg shadow-md transition-all transform ${s?"opacity-50 cursor-not-allowed":"hover:scale-105 active:scale-95 cursor-pointer"}">
                    ${s?"รับแล้ว ✓":"เปิดกล่อง! 🎉"}
                </button>
            </div>
        `;a.insertAdjacentHTML("beforeend",e);const l=a.querySelector("#claim-mystery-chest-btn");l&&!s&&l.addEventListener("click",()=>{const r=t.claimMysteryChest();r.success?(i("เปิดกล่องสุ่มสมบัติสำเร็จ! 🎁",`คุณได้รับ: ${r.reward.icon} ${r.reward.name}`,"✨","gold"),f(t,n)):i("ไม่สามารถรับได้",r.message,"⚠️","error")})}a.querySelectorAll(".reroll-quest-btn").forEach(e=>{e.addEventListener("click",()=>{const l=parseInt(e.dataset.questIndex,10),r=t.rerollQuest(l);r.success?(i("เปลี่ยนภารกิจสำเร็จ",`คุณมีสิทธิ์เปลี่ยนภารกิจอีก ${r.rerollsLeft} ครั้ง`,"🔄"),f(t,n)):i("ไม่สำเร็จ",r.message,"❌","error")})})}export{f as r};
