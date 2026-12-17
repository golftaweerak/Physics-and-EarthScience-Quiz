import{a as $}from"./auth-manager-AEe2bvXV.js";import{c as J,a as K,q as R,o as V,l as G,v as Q,x as Y,y as W}from"./firebase-config-D2ElzwY6.js";import{PROFICIENCY_GROUPS as h,TRACK_TITLES as C,getLevelBorderClass as Z,getAvatarFrameClass as ee,XP_THRESHOLDS as te}from"./gamification-SY-Fz9Ip.js";import{o as ae}from"./profile-modal-BjPcjVAV.js";import{e as p}from"./utils-BgZHJkwT.js";import"./preload-helper-DP0d4xQl.js";import"./site-config-I-RQ9TTj.js";const re=/^(?:\.\/|\/|assets\/|https:\/\/)[^"'<>`\s]+$/i;function se(c,d){let f="overall";d==="physicsTrackXP"&&(f="physics"),d==="earthTrackXP"&&(f="earth");for(const o of Object.values(h))if(o.field===d){f=o.track;break}let a=1;for(const o of te)if(c>=o.xp)a=o.level;else break;const i=C[f]||C.overall,T=Math.min(a-1,i.length-1),P=i[T];return{level:a,title:P}}async function ue(){const c=document.getElementById("leaderboard-list-full"),d=document.querySelectorAll(".leaderboard-tab");if(!c||d.length===0)return;const f=async a=>{c.innerHTML=`
            <div class="flex flex-col items-center justify-center h-64 text-gray-500">
                <svg class="animate-spin h-8 w-8 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <span>กำลังโหลดอันดับ...</span>
            </div>
        `;try{const i=J(K,"users"),T=R(i,V(a,"desc"),G(50)),P=await $.retryOperation(()=>Q(T)),o=[];if(P.forEach(e=>{o.push({id:e.id,...e.data()})}),o.length===0){c.innerHTML='<div class="text-center py-16 text-gray-500">ยังไม่มีข้อมูลการจัดอันดับ</div>';return}const L=$?.currentUser,x=L?L.uid:null,b=await $.loadUserData()||{},I=o.some(e=>e.id===x);let u=null;if(!I&&x)try{const e=b[a]||0,r=R(i,Y(a,">",e));u={rank:(await $.retryOperation(()=>W(r))).data().count+1,id:x,displayName:b.displayName,avatar:b.avatar,selectedTitle:b.selectedTitle,score:e,isMe:!0}}catch(e){console.warn("Failed to fetch user rank:",e)}let j=null;if(x){let e=null;if(I?e=o.findIndex(r=>r.id===x)+1:u&&(e=u.rank),e){const r=`lb_last_rank_${a}_${x}`;let n=null;try{n=JSON.parse(localStorage.getItem(r))}catch{n=null}n&&(j=n.rank-e),localStorage.setItem(r,JSON.stringify({rank:e,timestamp:Date.now()}))}}const E=(e,r,n)=>{let y="";const v=n?j:e.rankChange||null;if(v!==null&&v!==0){const t=v>0;y=`<div class="text-[10px] font-bold ${t?"text-green-500":"text-red-500"} flex items-center justify-center -mt-1">${t?"▲":"▼"} ${Math.abs(v)}</div>`}else v===0&&(y='<div class="text-[10px] font-bold text-gray-400 flex items-center justify-center -mt-1">-</div>');let k=r,w="text-gray-500 text-lg";r===1?(k="🥇",w="text-3xl"):r===2?(k="🥈",w="text-3xl"):r===3&&(k="🥉",w="text-3xl");const A=`
                    <div class="flex flex-col items-center justify-center w-8">
                        <span class="font-bold ${w}">${k}</span>
                        ${y}
                    </div>
                `;let l;if(n&&e.score!==void 0)l=e.score;else if(l=e[a]||0,a==="physicsTrackXP"){let t=0;for(const s of Object.values(h))s.track==="physics"&&(t+=e[s.field]||0);l=Math.max(l,t)}else if(a==="earthTrackXP"){let t=0;for(const s of Object.values(h))s.track==="earth"&&(t+=e[s.field]||0);l=Math.max(l,t)}else if(a==="posnEarthTrackXP"){let t=0;for(const s of Object.values(h))s.track==="posn_earth"&&(t+=e[s.field]||0);l=Math.max(l,t)}else if(a==="posnAstroTrackXP"){let t=0;for(const s of Object.values(h))s.track==="posn_astro"&&(t+=e[s.field]||0);l=Math.max(l,t)}const X=l.toLocaleString();let m,S;if(a==="xp"){m=e.level||1;const t=C.overall,s=Math.min(m-1,t.length-1);S=t[s]}else{const t=se(l,a);m=t.level,S=t.title}const g=String(e.avatar||"🧑‍🎓"),_=g.includes("/")||g.includes("."),H=re.test(g),N=_?H?`<img src="${p(g)}" alt="Avatar" class="w-full h-full rounded-full object-cover">`:'<span class="text-3xl">🧑‍🎓</span>':`<span class="text-3xl">${p(g)}</span>`,D=Z(m),U=ee(g,"small"),F=p(e.displayName||"ผู้เรียน"),q=p(S),O=e.selectedTitle?p(e.selectedTitle):"",B=p(JSON.stringify(e)),z=`
                    <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-full p-0.5 shadow-md ${D}">
                        <div class="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center overflow-hidden ${U}">
                            ${N}
                        </div>
                    </div>
                `;return`
                    <div onclick="window.openProfileModal(this)" data-user="${B}" class="cursor-pointer flex items-center gap-4 p-3 rounded-xl ${n?"bg-blue-50 border-2 border-blue-200 dark:bg-blue-900/50 dark:border-blue-700 shadow-lg scale-[1.01] z-10 relative":"bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"} transition-all duration-200">
                        <div class="flex-shrink-0">${A}</div>
                        <div class="flex-shrink-0">${z}</div>
                        <div class="flex-grow min-w-0 flex flex-col justify-center">
                            <div class="font-bold text-lg text-gray-800 dark:text-gray-200 truncate">
                                ${F} ${n?'<span class="text-sm text-blue-600 dark:text-blue-400 ml-1">(คุณ)</span>':""}
                            </div>
                            <div class="text-sm text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-2">
                                <span class="font-bold text-gray-600 dark:text-gray-300">(Lv.${m})</span>
                                <span class="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">${q}</span>
                                ${O?`<span class="hidden sm:inline text-gray-400 dark:text-gray-600">•</span> <span class="truncate max-w-[150px] sm:max-w-none">《 ${O} 》</span>`:""}
                            </div>
                        </div>
                        <div class="flex-shrink-0 text-right">
                            <div class="font-mono font-bold text-blue-600 dark:text-blue-400 text-lg">
                                ${X}
                            </div>
                            <div class="text-xs text-gray-400 dark:text-gray-500 font-medium uppercase">XP</div>
                        </div>
                    </div>
                `};window.openProfileModal=e=>{try{const r=JSON.parse(e.dataset.user);ae(r)}catch(r){console.error("Error opening profile",r)}};let M=o.map((e,r)=>E(e,r+1,e.id===x)).join("");u&&(M+=`
                    <div class="flex items-center justify-center py-2 opacity-60">
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                    </div>
                    ${E(u,u.rank,!0)}
                `),c.innerHTML=M}catch(i){console.error("Leaderboard error:",i),c.innerHTML='<div class="text-center py-16 text-red-500">ไม่สามารถโหลดข้อมูลได้<br>กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</div>'}};d.forEach(a=>{a.addEventListener("click",()=>{d.forEach(i=>i.className="leaderboard-tab whitespace-nowrap py-2 px-4 rounded-full text-sm font-bold transition-all bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"),a.className="leaderboard-tab whitespace-nowrap py-2 px-4 rounded-full text-sm font-bold transition-all bg-blue-600 text-white shadow-md",f(a.dataset.type)})}),f("xp")}export{ue as initializeLeaderboard};
