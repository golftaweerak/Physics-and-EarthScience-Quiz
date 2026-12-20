import{TRACK_TITLES as h,ACHIEVEMENTS as y,BADGES as k,getAvatarFrameClass as w,getLevelBorderClass as $}from"./gamification-B2o8Htbd.js";import{t as d,a as A,e as c,f as L,g as S}from"./utils-DEfL2XSd.js";import{S as C}from"./site-config-I-RQ9TTj.js";function K(e,t=null){const a=t||(document.activeElement instanceof HTMLElement?document.activeElement:null),n=_(),r=M();setTimeout(()=>{r.classList.remove("scale-95","opacity-0"),r.classList.add("scale-100","opacity-100")},10);const o=T(e);r.innerHTML=`
        ${z(o)}
        <div class="flex-grow overflow-y-auto modern-scrollbar bg-gray-50 dark:bg-gray-900 relative z-10 flex flex-col">
            <div class="px-5 sm:px-8 pb-8 text-center flex-grow flex flex-col pt-6">
                ${B(o)}
                ${j(o)}
                <div class="space-y-3 animate-slide-up flex-grow" style="animation-delay: 0.3s;">
                    ${f("badges","🏅 เหรียญรางวัล",o.badges,H)}
                    ${f("achievements","🏆 ความสำเร็จ",o.achievements,I)}
                </div>
            </div>
        </div>
    `,n.appendChild(r),document.body.appendChild(n),N(r);const l=document.body.style.overflow;document.body.style.overflow="hidden";const s=r.querySelector("#close-profile-modal");requestAnimationFrame(()=>s?.focus?.());const u=i=>{if(i.key==="Escape"){if(document.getElementById("badge-detail-modal"))return;g()}};document.addEventListener("keydown",u);const g=()=>{document.removeEventListener("keydown",u),document.body.style.overflow=l,r.classList.replace("scale-100","scale-95"),r.classList.replace("opacity-100","opacity-0"),setTimeout(()=>{n.remove(),a&&a.isConnected&&typeof a.focus=="function"&&a.focus()},200)};n.onclick=i=>i.target===n&&g(),r.querySelector("#close-profile-modal").onclick=g,q(r,o.badges)}function T(e){const t=e||{},a=Math.max(1,d(t.level,1)),n=h.overall,r=Math.min(Math.max(0,a-1),n.length-1),o=d(t.quizzesCompleted,0),l=d(t.xp,0),s=d(t.totalCorrectAnswers,0),u=d(t.totalQuestionsAnswered,0)||o*20||0,g=u>0?Math.min(100,s/u*100).toFixed(0):0,i=String(t.avatar||"🧑‍🎓"),b=i.includes("/")||i.includes(".")?A(i)?`<img src="${c(i)}" alt="Avatar" class="w-full h-full rounded-full object-cover">`:'<span class="text-4xl sm:text-5xl">🧑‍🎓</span>':`<span class="text-4xl sm:text-5xl">${c(i)}</span>`,v=Array.isArray(t.badges)?t.badges:[],x=Array.isArray(t.unlockedAchievements)?t.unlockedAchievements:[];return{name:c(L(t.displayName)),level:a,levelBorder:$(a),avatarFrame:w(i),avatarHtml:b,rankTitle:c(n[r]),selectedTitle:t.selectedTitle?c(t.selectedTitle):"",xp:l.toLocaleString(),completed:o.toLocaleString(),accuracy:`${g}%`,badges:k.filter(m=>v.includes(m.id)),achievements:y.filter(m=>x.includes(m.id)),headerGradient:E(a)}}function E(e){return e>=30?"from-rose-500 via-red-500 to-red-600":e>=20?"from-fuchsia-500 via-purple-500 to-purple-600":e>=10?"from-amber-400 via-orange-400 to-orange-500":"from-cyan-500 via-cyan-600 to-blue-600"}function _(){const e=document.createElement("div");return e.className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in font-sarabun text-gray-800 dark:text-gray-100",e}function M(){const e=document.createElement("div");return e.setAttribute("role","dialog"),e.setAttribute("aria-modal","true"),e.setAttribute("aria-labelledby","profile-modal-title"),e.className="bg-white dark:bg-gray-900 w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden transform transition-all scale-95 opacity-0 flex flex-col max-h-[85vh] ring-1 ring-white/10",e}function z(e){return`
        <!-- Header Wrapper: Increased z-index to 20 to sit ABOVE the scrolling content (z-10) -->
        <div class="relative shrink-0 z-20 text-white shadow-xl">
             <!-- Background Container (Overflow Hidden) -->
             <div class="absolute inset-0 h-40 bg-gradient-to-br ${e.headerGradient} overflow-hidden rounded-t-[2rem]">
                <div class="absolute inset-0 bg-white/10 pattern-dots opacity-30"></div>
                <div class="absolute -top-12 -right-12 w-48 h-48 bg-white/20 rounded-full blur-3xl"></div>
                <div class="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full blur-2xl"></div>
             </div>

             <!-- Content Container (Overflow Visible for Badge) -->
             <div class="relative h-40 flex flex-col items-center justify-center pt-4 z-10">
                <div class="relative z-20 transform translate-y-2 group">
                     <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1.5 shadow-2xl ${e.levelBorder} bg-white/20 backdrop-blur-md ring-4 ring-white/30 transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
                        <div class="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center overflow-hidden ${e.avatarFrame} shadow-inner">
                            ${e.avatarHtml}
                        </div>
                    </div>
                    <!-- Level Badge: Positioned absolute related to avatar group, z-index high -->
                    <div class="absolute -bottom-3 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs sm:text-sm font-bold px-4 py-0.5 rounded-full border-2 border-white/20 shadow-xl whitespace-nowrap z-50 ring-2 ring-black/10 flex items-center gap-1">
                        <span class="text-[10px] opacity-70 uppercase tracking-widest">LVL</span>
                        <span>${e.level}</span>
                    </div>
                </div>
            </div>
            
            <button type="button" id="close-profile-modal" aria-label="ปิดหน้าต่าง" class="absolute top-4 right-4 bg-black/20 hover:bg-black/40 text-white rounded-full p-2 transition-all duration-300 backdrop-blur-md hover:scale-110 shadow-lg border border-white/10 z-50">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
    `}function B(e){return`
        <div class="mb-6 animate-slide-up" style="animation-delay: 0.1s;">
            <h2 id="profile-modal-title" class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white font-kanit tracking-tight leading-tight px-1 py-1 drop-shadow-sm">
                ${e.name}
            </h2>
            <div class="flex items-center justify-center gap-2 mt-1 flex-wrap">
                <span class="text-blue-600 dark:text-blue-400 font-medium text-sm sm:text-base tracking-wide">${e.rankTitle}</span>
                ${e.selectedTitle?`
                    <span class="text-gray-300 dark:text-gray-600">•</span>
                    <div class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/30 dark:to-orange-900/30 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-200 dark:border-amber-700/50 shadow-sm">
                        👑 ${e.selectedTitle}
                    </div>
                `:""}
            </div>
        </div>
    `}function j(e){return`
        <div class="grid grid-cols-3 gap-3 mb-6 animate-slide-up" style="animation-delay: 0.2s;">
            ${p("Total XP",e.xp,"blue","M13 10V3L4 14h7v7l9-11h-7z")}
            ${p("Quizzes",e.completed,"green","M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4")}
            ${p("Accuracy",e.accuracy,"purple","M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z")}
        </div>
    `}function p(e,t,a,n){const r={blue:"text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/20",green:"text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 border-green-100 dark:border-green-500/20",purple:"text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 border-purple-100 dark:border-purple-500/20"};return`
        <div class="flex flex-col items-center p-3 rounded-2xl border ${r[a]||r.blue} hover:scale-105 transition-transform duration-300 shadow-sm backdrop-blur-sm">
            <div class="w-8 h-8 rounded-full flex items-center justify-center mb-1.5 bg-white dark:bg-white/10 shadow-sm ring-1 ring-black/5 dark:ring-white/5">
                <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="${n}" clip-rule="evenodd"/></svg>
            </div>
            <div class="text-lg font-black font-mono leading-none mb-1 tracking-tight">${t}</div>
            <div class="text-[9px] font-bold opacity-80 uppercase tracking-widest">${e}</div>
        </div>
    `}function f(e,t,a,n){const r=a.length,o=`<span class="ml-2 text-[10px] font-bold bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">${r}</span>`,l=r>0?n(a):'<div class="text-center py-6 text-gray-400 text-sm italic">ยังไม่มีรายการนี้</div>';return`
      <div class="accordion-item bg-white dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden transition-all duration-300 hover:shadow-md" id="accordion-${e}">
          <button class="accordion-header w-full flex items-center justify-between p-4 py-3 text-left focus:outline-none group">
              <div class="font-bold text-gray-700 dark:text-gray-200 flex items-center text-sm sm:text-base">
                  ${t} ${o}
              </div>
              <div class="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 flex items-center justify-center transform transition-transform duration-300 group-hover:bg-gray-200 dark:group-hover:bg-gray-600">
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
              </div>
          </button>
          <div class="accordion-content transition-all duration-300 ease-in-out overflow-hidden" style="max-height: 0px; opacity: 0;">
              <div class="p-4 pt-0 border-t border-gray-100 dark:border-gray-700/50">
                  ${l}
              </div>
          </div>
      </div>
  `}function H(e){return`
        <div class="grid grid-cols-5 sm:grid-cols-6 gap-4 pt-4 px-2 justify-items-center">
            ${e.map(t=>`
                <button class="badge-item flex flex-col items-center gap-2 group relative outline-none focus:scale-110 transition-transform duration-300" data-badge-id="${t.id}">
                    <div class="w-12 h-12 rounded-full flex items-center justify-center text-3xl transition-all duration-300 transform group-hover:scale-125 group-hover:rotate-6 filter drop-shadow-sm group-hover:drop-shadow-lg relative">
                        <span class="relative z-10">${t.icon}</span>
                    </div>
                </button>
            `).join("")}
        </div>
    `}function I(e){return`
        <div class="grid grid-cols-1 gap-2 pt-2">
            ${e.map(t=>`
                <div class="flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 hover:border-amber-200 dark:hover:border-amber-900/50 transition-colors shadow-sm">
                    <div class="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 flex items-center justify-center text-lg shrink-0">
                        ${t.icon}
                    </div>
                    <div class="min-w-0 flex-grow text-left">
                        <div class="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200 truncate">${t.title}</div>
                        <div class="text-[10px] text-gray-500 dark:text-gray-400 truncate">${t.desc}</div>
                    </div>
                    ${t.rewardTitle?'<div class="text-[9px] px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-gray-500 font-mono tracking-tighter border border-gray-200 dark:border-gray-600">TITLE</div>':""}
                </div>
            `).join("")}
        </div>
    `}function N(e){e.querySelectorAll(".accordion-header").forEach(t=>{t.onclick=()=>{const a=t.closest(".accordion-item"),n=a.querySelector(".accordion-content"),r=t.querySelector("div:last-child");n.style.maxHeight==="0px"||n.style.maxHeight===""?(n.style.maxHeight=n.scrollHeight+100+"px",n.style.opacity="1",r.classList.add("rotate-180"),a.classList.add("ring-2","ring-blue-100","dark:ring-blue-900/30")):(n.style.maxHeight="0px",n.style.opacity="0",r.classList.remove("rotate-180"),a.classList.remove("ring-2","ring-blue-100","dark:ring-blue-900/30"))}})}function q(e,t){e.querySelectorAll(".badge-item").forEach(a=>{a.onclick=n=>{n.stopPropagation();const r=a.dataset.badgeId,o=t.find(l=>l.id===r);o&&P(o)}})}function P(e){const t=document.createElement("div");t.id="badge-detail-modal",t.className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4 animate-fade-in backdrop-blur-sm";const a={gold:"from-amber-500/10",yellow:"from-yellow-500/10",silver:"from-slate-400/10",bronze:"from-orange-500/10",blue:"from-blue-500/5",green:"from-green-500/5",purple:"from-purple-500/5",red:"from-red-500/5",pink:"from-pink-500/5",cyan:"from-cyan-500/5",indigo:"from-indigo-500/5"},n=a[e.color]||a[e.tier]||a.blue,r=document.createElement("div");r.setAttribute("role","dialog"),r.setAttribute("aria-modal","true"),r.setAttribute("aria-label",e.name?`รายละเอียดเหรียญ ${e.name}`:"รายละเอียดเหรียญรางวัล"),r.className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[2rem] p-8 shadow-2xl transform scale-95 opacity-0 transition-all duration-300 relative border border-gray-100 dark:border-gray-800 text-center",r.innerHTML=`
      <button type="button" id="close-badge-modal" aria-label="ปิดหน้าต่าง" class="absolute top-4 right-4 p-2 bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400 rounded-full transition-all z-50">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
      </button>

      <div class="absolute top-0 left-0 w-full h-32 bg-gradient-to-b ${n} to-transparent rounded-t-[2rem] pointer-events-none"></div>
      
      <div class="relative z-10 flex flex-col items-center pt-2">
          <!-- Icon Container -->
          <div class="w-24 h-24 rounded-3xl bg-white dark:bg-gray-800 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] dark:shadow-none flex items-center justify-center text-6xl mb-6 ring-1 ring-gray-100 dark:ring-gray-700 animate-float">
              ${c(e.icon)}
          </div>
          
          <h3 class="text-2xl font-bold text-gray-900 dark:text-white mb-2 font-kanit tracking-tight">
              ${c(e.name)}
          </h3>
          
          <div class="h-1 w-12 bg-gray-100 dark:bg-gray-700 rounded-full mb-4"></div>

          <p class="text-gray-500 dark:text-gray-400 text-sm leading-relaxed font-medium">
              ${c(e.desc)}
          </p>
      </div>
  `,t.appendChild(r),document.body.appendChild(t),requestAnimationFrame(()=>{r.classList.remove("scale-95","opacity-0"),r.classList.add("scale-100","opacity-100")});const o=s=>{s.key==="Escape"&&l()};document.addEventListener("keydown",o);const l=()=>{document.removeEventListener("keydown",o),r.classList.remove("scale-100","opacity-100"),r.classList.add("scale-95","opacity-0"),setTimeout(()=>t.remove(),200)};t.onclick=s=>s.target===t&&l(),r.querySelector("#close-badge-modal").onclick=l}const D={physicsTrackXP:"physics",earthTrackXP:"earth",posnEarthTrackXP:"posn_earth",posnAstroTrackXP:"posn_astro"};function F(e,t){let a=d(e?.[t],0);const n=D[t];if(n){let r=0;const o=C?.proficiencyGroups||{};for(const l of Object.values(o))l.track===n&&(r+=d(e?.[l.field],0));a=Math.max(a,r)}return a}function Q(e,t){if(!Array.isArray(e))return[];const a=e.map(o=>({...o,_computedScore:F(o,t),_safeLevel:Math.max(1,d(o?.level,1))}));a.sort((o,l)=>l._computedScore!==o._computedScore?l._computedScore-o._computedScore:l._safeLevel!==o._safeLevel?l._safeLevel-o._safeLevel:String(o.displayName||"").localeCompare(String(l.displayName||""),"th"));let n=null,r=0;return a.map((o,l)=>{const s=o._computedScore===n?r:l+1;return n=o._computedScore,r=s,{user:o,rank:s}})}function J(e,t,a,n=globalThis.localStorage,r=S()){if(!t||typeof a!="number"||!Number.isFinite(a)||a<1)return null;const o=`lb_daily_rank_${e}_${t}`;try{const l=n?.getItem(o);if(l){const s=JSON.parse(l);if(s&&s.date===r&&typeof s.rank=="number"&&Number.isFinite(s.rank))return s.rank-a}return n?.setItem(o,JSON.stringify({date:r,rank:a})),0}catch{return 0}}export{F as c,J as g,K as o,Q as r};
