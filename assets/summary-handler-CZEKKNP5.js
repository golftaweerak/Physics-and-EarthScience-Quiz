import{j as P,k as I,l as K,s as q}from"./data-manager-xolq4hmZ.js";import{e as w}from"./utils-DEfL2XSd.js";import"./preload-helper-CHDy6NdX.js";import"./auth-manager-icAHbSys.js";import"./toast-Bsaslt2y.js";const W={ROOM:"room"};let j=P(),C=null,e={key:"room",direction:"asc"},O=[],i="overall",S=null,F=null;function Y(){F||typeof MutationObserver>"u"||(F=new MutationObserver(()=>{if(!S||!S.canvas?.isConnected)return;const t=document.documentElement.classList.contains("dark"),s=t?"rgba(173, 173, 173, 0.1)":"rgba(0, 0, 0, 0.1)",a=t?"#e5e7eb":"#1f2937",d=S.options?.scales;d?.y&&(d.y.title&&(d.y.title.color=a),d.y.ticks&&(d.y.ticks.color=a),d.y.grid&&(d.y.grid.color=s)),d?.x?.ticks&&(d.x.ticks.color=a),S.update("none")}),F.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}))}const H={4:{chart:"rgba(20, 184, 166, 0.7)",border:"#0d9488",chip:"bg-teal-500/20 text-teal-800 dark:text-teal-200 border-teal-500/30"},"3.5":{chart:"rgba(6, 182, 212, 0.7)",border:"#0891b2",chip:"bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 border-cyan-500/30"},3:{chart:"rgba(14, 165, 233, 0.7)",border:"#0284c7",chip:"bg-sky-500/20 text-sky-800 dark:text-sky-200 border-sky-500/30"},"2.5":{chart:"rgba(250, 204, 21, 0.7)",border:"#eab308",chip:"bg-yellow-400/20 text-yellow-800 dark:text-yellow-200 border-yellow-400/30"},2:{chart:"rgba(245, 158, 11, 0.7)",border:"#d97706",chip:"bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-500/30"},"1.5":{chart:"rgba(249, 115, 22, 0.7)",border:"#ea580c",chip:"bg-orange-500/20 text-orange-800 dark:text-orange-200 border-orange-500/30"},1:{chart:"rgba(239, 68, 68, 0.7)",border:"#dc2626",chip:"bg-red-500/20 text-red-800 dark:text-red-200 border-red-500/30"},0:{chart:"rgba(185, 28, 28, 0.7)",border:"#991b1b",chip:"bg-red-700/20 text-red-800 dark:text-red-200 border-red-700/30"},รอ:{chart:"rgba(168, 85, 247, 0.7)",border:"#9333ea",chip:"bg-purple-500/20 text-purple-800 dark:text-purple-200 border-purple-500/30"},มส:{chart:"rgba(236, 72, 153, 0.7)",border:"#db2777",chip:"bg-pink-500/20 text-pink-800 dark:text-pink-200 border-pink-500/30"},"N/A":{chart:"rgba(107, 114, 128, 0.7)",border:"#4b5563",chip:"bg-gray-500/20 text-gray-800 dark:text-gray-200 border-gray-500/30"}};function Z(t){if(typeof Chart>"u"){console.warn("Chart.js is not loaded. Skipping grade distribution chart.");return}const s=document.getElementById("grade-chart")?.getContext("2d");if(!s){console.error("Chart canvas element not found");return}const a=["4","3.5","3","2.5","2","1.5","1","0","รอ","มส","N/A"],d=[],k=[],u=[],l=[];a.forEach(b=>{if(t[b]!==void 0&&t[b]>0){d.push(`เกรด ${b}`),k.push(t[b]);const n=H[b]||H["N/A"];u.push(n.chart),l.push(n.border)}});const g=document.documentElement.classList.contains("dark"),$=g?"rgba(173, 173, 173, 0.1)":"rgba(0, 0, 0, 0.1)",c=g?"#e5e7eb":"#1f2937";S&&(S.destroy(),S=null),Chart.getChart(s)&&Chart.getChart(s).destroy(),Y(),S=new Chart(s,{type:"bar",data:{labels:d,datasets:[{label:"จำนวนนักเรียน",data:k,backgroundColor:u,borderColor:l,borderWidth:1,borderRadius:4}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1},tooltip:{callbacks:{label:function(b){let n=b.dataset.label||"";return n&&(n+=": "),b.parsed.y!==null&&(n+=`${b.parsed.y} คน`),n}}}},onClick:null,scales:{y:{beginAtZero:!0,title:{display:!0,text:"จำนวนนักเรียน (คน)",color:c,font:{family:"'Kanit', sans-serif",weight:"600"}},ticks:{color:c,precision:0,font:{weight:"500"}},grid:{color:$}},x:{ticks:{color:c,font:{family:"'Kanit', sans-serif",weight:"500"}},grid:{display:!1}}},onHover:(b,n)=>{b?.native?.target&&(b.native.target.style.cursor="default")}}})}function R(t){if(!C)return;const s=document.getElementById("grade-chart-title");s&&(s.textContent=t==="all"?"การกระจายของเกรดนักเรียนทั้งหมด":`การกระจายของเกรด (ห้อง ${t})`);let a;t==="all"?a=C.gradeDistribution||{}:a=C.summaryByRoom?.[t]?.gradeDistribution||{},Z(a);const d=document.getElementById("grade-summary-cards-container");if(d){const u=["4","3.5","3","2.5","2","1.5","1","0","รอ","มส","N/A"].filter(l=>Number(a[l])>0).map(l=>{const g=Number(a[l]);return`<span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-bold font-kanit ${(H[l]||H["N/A"]).chip}">
                    <span>เกรด ${w(l)}</span>
                    <span class="px-2 py-0.5 rounded-lg bg-white/70 dark:bg-gray-900/50 text-xs font-mono">${g} คน</span>
                </span>`}).join("");d.innerHTML=u||'<p class="text-sm text-gray-500 dark:text-gray-400">ยังไม่มีข้อมูลเกรด</p>'}}function A(t,s){if(isNaN(t))return"text-gray-500 dark:text-gray-400";for(const{limit:a,colorClass:d}of s)if(t>=a)return d;return"text-red-700 dark:text-red-400"}function B(t){if(t==null||String(t).trim()===""||String(t)==="N/A")return"N/A";const s=Number(t);return Number.isFinite(s)?s.toFixed(2):w(t)}const J=[{limit:80,colorClass:"text-teal-700 dark:text-teal-400"},{limit:70,colorClass:"text-sky-700 dark:text-sky-400"},{limit:60,colorClass:"text-green-700 dark:text-green-400"},{limit:50,colorClass:"text-amber-700 dark:text-amber-400"}],Q=[{limit:16,colorClass:"text-teal-700 dark:text-teal-400"},{limit:14,colorClass:"text-sky-700 dark:text-sky-400"},{limit:12,colorClass:"text-green-700 dark:text-green-400"},{limit:10,colorClass:"text-amber-700 dark:text-amber-400"}],U=[{limit:90,colorClass:"text-teal-700 dark:text-teal-400"},{limit:75,colorClass:"text-sky-700 dark:text-sky-400"},{limit:50,colorClass:"text-amber-700 dark:text-amber-400"}];function X(t){return A(t,J)}function tt(t){return A(t,Q)}const et=[{limit:24,colorClass:"text-teal-700 dark:text-teal-400"},{limit:21,colorClass:"text-sky-700 dark:text-sky-400"},{limit:18,colorClass:"text-green-700 dark:text-green-400"},{limit:15,colorClass:"text-amber-700 dark:text-amber-400"}];function rt(t){return A(t,et)}function at(t){return A(t,U)}function E(){const t=document.getElementById("room-summary-tbody"),s=document.getElementById("sort-indicator-room"),a=document.getElementById("sort-indicator-score"),d=document.getElementById("sort-indicator-grade"),k=document.getElementById("sort-indicator-completion"),u=document.getElementById("sort-indicator-midterm"),l=document.getElementById("sort-indicator-final");if(!t||!C)return;const g=Object.keys(C.summaryByRoom).sort((n,o)=>{if(e.key==="room")return e.direction==="asc"?n.localeCompare(o,void 0,{numeric:!0}):o.localeCompare(n,void 0,{numeric:!0});{const x=C.summaryByRoom[n],f=C.summaryByRoom[o],v=x[e.key],h=f[e.key],y=parseFloat(v),m=parseFloat(h),r=Number.isFinite(y),p=Number.isFinite(m);return!r&&!p?0:r?p?e.direction==="desc"?m-y:y-m:-1:1}});i==="midterm"?t.innerHTML=g.map(n=>{const o=C.summaryByRoom[n],x=parseFloat(o.averageMidtermTerm2),f=tt(x),v=o.passCountTerm2??0,h=o.failCountTerm2??0,y=v+h,m=y>0?Math.round(v/y*100):null,r=m!==null?`${m}%`:"N/A",p=m!==null?m:0,M=m===null?"bg-gray-400":m>=80?"bg-teal-500":m>=60?"bg-sky-500":m>=50?"bg-amber-500":"bg-red-500",T=w(n);return`
                <tr data-room="${T}" class="border-b dark:border-gray-700 last:border-b-0">
                    <td class="px-4 py-3 align-middle">
                        <div class="font-bold text-lg text-gray-900 dark:text-white">ห้อง ${T}</div>
                        <div class="text-sm text-gray-500 dark:text-gray-400">${w(o.studentCount)} คน</div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl ${f} tabular-nums">${B(o.averageMidtermTerm2)}</div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl text-gray-800 dark:text-gray-100 tabular-nums">${B(o.midtermSD)}</div>
                    </td>
                    <td class="px-4 py-3 align-middle">
                        <div class="flex items-center justify-between text-xs mb-1">
                            <span class="font-semibold text-gray-600 dark:text-gray-300">ผ่าน ${r}</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div class="${M} h-2.5 rounded-full" style="width: ${p}%"></div>
                        </div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="text-sm"><span class="font-bold text-green-700 dark:text-green-400">${v}</span> ผ่าน / <span class="font-bold text-red-700 dark:text-red-400">${h}</span> ไม่ผ่าน</div>
                    </td>
                </tr>
            `}).join(""):i==="final"?t.innerHTML=g.map(n=>{const o=C.summaryByRoom[n],x=parseFloat(o.averageFinalScore),f=rt(x),v=o.passCountFinal??0,h=o.failCountFinal??0,y=o.passCountFinal!==void 0&&v+h>0?(v/(v+h)*100).toFixed(0):"N/A",m=y>=80?"bg-teal-500":y>=60?"bg-sky-500":y>=50?"bg-amber-500":"bg-red-500";return`
                <tr data-room="${n}" class="border-b dark:border-gray-700 last:border-b-0">
                    <td class="px-4 py-3 align-middle">
                        <div class="font-bold text-lg text-gray-900 dark:text-white">ห้อง ${n}</div>
                        <div class="text-sm text-gray-500 dark:text-gray-400">${o.studentCount} คน</div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl ${f} tabular-nums">${B(o.averageFinalScore)}</div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl text-gray-800 dark:text-gray-100 tabular-nums">${B(o.finalSD)}</div>
                    </td>
                    <td class="px-4 py-3 align-middle">
                        <div class="flex items-center justify-between text-xs mb-1">
                            <span class="font-semibold text-gray-600 dark:text-gray-300">ผ่าน ${y==="N/A"?"N/A":`${y}%`}</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div class="${m} h-2.5 rounded-full" style="width: ${y==="N/A"?0:y}%"></div>
                        </div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="text-sm"><span class="font-bold text-green-700 dark:text-green-400">${o.passCountFinal??"-"}</span> ผ่าน / <span class="font-bold text-red-700 dark:text-red-400">${o.failCountFinal??"-"}</span> ไม่ผ่าน</div>
                    </td>
                </tr>
            `}).join(""):t.innerHTML=g.map(n=>{const o=C.summaryByRoom[n],x=parseFloat(o.averageScore),f=X(x),v=parseFloat(o.completionPercentage),h=at(v),y=v>=90?"bg-teal-500":v>=75?"bg-sky-500":v>=50?"bg-amber-500":"bg-red-500",m=parseFloat(o.averageGrade);let r="text-gray-800 dark:text-gray-200";return isNaN(m)||(m>=3.5?r="text-teal-700 dark:text-teal-400":m>=2.5?r="text-sky-700 dark:text-sky-400":m>=1.5?r="text-amber-700 dark:text-amber-400":r="text-red-700 dark:text-red-400"),`
                <tr data-room="${n}" class="border-b dark:border-gray-700 last:border-b-0">
                    <td class="px-4 py-3 align-middle">
                        <div class="font-bold text-lg text-gray-900 dark:text-white">ห้อง ${n}</div>
                        <div class="text-sm text-gray-500 dark:text-gray-400">${o.studentCount} คน</div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl ${f} tabular-nums">${B(o.averageScore)}</div>
                    </td>
                    <td class="px-4 py-3 align-middle">
                        <div class="flex items-center justify-between text-xs mb-1">
                            
                            <span class="font-semibold ${h} tabular-nums">${o.completionPercentage}%</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                            <div class="${y} h-2.5 rounded-full" style="width: ${o.completionPercentage}%"></div>
                        </div>
                    </td>
                    <td class="px-4 py-3 text-center align-middle">
                        <div class="font-bold text-xl ${r} tabular-nums">${B(o.averageGrade)}</div>
                    </td>
                </tr>
            `}).join(""),t.querySelectorAll("tr[data-room]").forEach(n=>{if(i==="midterm"||i==="final"){n.style.cursor="pointer",n.setAttribute("tabindex","0"),n.setAttribute("role","button"),n.classList.add("hover:bg-gray-50","dark:hover:bg-gray-700/30","transition-colors","focus:outline-none","focus:ring-2","focus:ring-inset","focus:ring-blue-500");const o=()=>{const x=n.getAttribute("data-room");nt(x,O)};n.addEventListener("click",o),n.addEventListener("keydown",x=>{(x.key==="Enter"||x.key===" ")&&(x.preventDefault(),o())})}else n.style.cursor="default"});const b=e.direction==="desc"?'<svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" /></svg>':'<svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clip-rule="evenodd" /></svg>';s&&(s.innerHTML=""),a&&(a.innerHTML=""),d&&(d.innerHTML=""),k&&(k.innerHTML=""),u&&(u.innerHTML=""),l&&(l.innerHTML=""),e.key==="room"&&s?s.innerHTML=b:e.key==="averageScore"&&a?a.innerHTML=b:e.key==="averageGrade"&&d?d.innerHTML=b:e.key==="completionPercentage"&&k?k.innerHTML=b:e.key==="averageMidtermTerm2"&&u?u.innerHTML=b:e.key==="averageFinalScore"&&l&&(l.innerHTML=b)}function ot(){const t=document.getElementById("sort-avg-score-btn"),s=document.getElementById("sort-room-btn"),a=document.getElementById("sort-avg-grade-btn"),d=document.getElementById("sort-completion-btn"),k=document.getElementById("sort-avg-midterm-btn"),u=document.getElementById("sort-avg-final-btn");t&&t.addEventListener("click",()=>{e.key==="averageScore"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="averageScore",e.direction="desc"),E()}),s&&s.addEventListener("click",()=>{e.key==="room"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="room",e.direction="asc"),E()}),a&&a.addEventListener("click",()=>{e.key==="averageGrade"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="averageGrade",e.direction="desc"),E()}),d&&d.addEventListener("click",()=>{e.key==="completionPercentage"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="completionPercentage",e.direction="desc"),E()}),k&&k.addEventListener("click",()=>{e.key==="averageMidtermTerm2"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="averageMidtermTerm2",e.direction="desc"),E()}),u&&u.addEventListener("click",()=>{e.key==="averageFinalScore"?e.direction=e.direction==="desc"?"asc":"desc":(e.key="averageFinalScore",e.direction="desc"),E()})}function L(t,s,a){const d=document.getElementById("summary-container");if(!d)return;O=s,i!=="overall"&&S&&(S.destroy(),S=null);const k=new Date(a),u=isNaN(k.getTime())?"-":k.toLocaleString("th-TH",{year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"}),g='<option value="all">นักเรียนทั้งหมด</option>'+(t.summaryByRoom?Object.keys(t.summaryByRoom).sort((f,v)=>f.localeCompare(v,void 0,{numeric:!0})):[]).map(f=>`<option value="${w(f)}">ห้อง ${w(f)}</option>`).join(""),n=i==="midterm"?`
        <tr>
            <th scope="col" class="px-4 py-3 text-left">
                <button id="sort-room-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>ห้องเรียน</span>
                    <span id="sort-indicator-room" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <button id="sort-avg-midterm-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>คะแนนกลางภาคเฉลี่ย</span>
                    <span id="sort-indicator-midterm" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <span>ส่วนเบี่ยงเบนมาตรฐาน (SD)</span>
            </th>
            <th scope="col" class="px-4 py-3 text-center w-1/4">
                <span>อัตราการผ่าน</span>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <span>จำนวนคน (ผ่าน/ไม่ผ่าน)</span>
            </th>
        </tr>
    `:i==="final"?`
        <tr>
            <th scope="col" class="px-4 py-3 text-left">
                <button id="sort-room-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>ห้องเรียน</span>
                    <span id="sort-indicator-room" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <button id="sort-avg-final-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>คะแนนปลายภาคเฉลี่ย</span>
                    <span id="sort-indicator-final" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <span>ส่วนเบี่ยงเบนมาตรฐาน (SD)</span>
            </th>
            <th scope="col" class="px-4 py-3 text-center w-1/4">
                <span>อัตราการผ่าน</span>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <span>จำนวนคน (ผ่าน/ไม่ผ่าน)</span>
            </th>
        </tr>
    `:`
        <tr>
            <th scope="col" class="px-4 py-3 text-left">
                <button id="sort-room-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>ห้องเรียน</span>
                    <span id="sort-indicator-room" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <button id="sort-avg-score-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>คะแนนรวมเฉลี่ย</span>
                    <span id="sort-indicator-score" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center w-1/4">
                <button id="sort-completion-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>การส่งงาน</span>
                    <span id="sort-indicator-completion" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
            <th scope="col" class="px-4 py-3 text-center">
                <button id="sort-avg-grade-btn" class="inline-flex items-center gap-1 group font-bold focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-md px-1">
                    <span>เกรดเฉลี่ย</span>
                    <span id="sort-indicator-grade" class="text-gray-500 dark:text-gray-400 transition-opacity"></span>
                </button>
            </th>
        </tr>
    `,o=`
        <!-- Student Search Section -->
        <div class="text-center text-sm text-gray-500 dark:text-gray-400 mb-6 -mt-4">อัปเดตข้อมูลล่าสุด: ${u} น.</div>

        <!-- Student Search Banner -->
        <div class="mb-8 p-5 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border border-blue-500/20 dark:border-blue-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div class="flex items-center gap-3">
                <div class="p-3 bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-xl">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
                <div class="text-left">
                    <h4 class="font-bold text-gray-800 dark:text-white font-kanit">ต้องการค้นหาคะแนนรายบุคคล?</h4>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">ค้นหาผลคะแนนรายวิชาด้วยรหัสประจำตัวนักเรียน 5 หลัก</p>
                </div>
            </div>
            <a href="./scores.html" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all duration-200 shadow-md hover:shadow-blue-500/20 flex items-center justify-center gap-2 transform active:scale-95 shrink-0">
                <span>ไปที่หน้าค้นหาคะแนน</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
            </a>
        </div>

        <!-- Mode Toggle Segmented Control -->
        <div class="flex justify-center mb-8">
            <div class="inline-flex flex-wrap justify-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-inner">
                <button id="btn-mode-overall" class="px-3 sm:px-5 py-2 rounded-lg font-kanit font-bold text-sm transition-all duration-200 flex items-center gap-2 ${i==="overall"?"bg-blue-600 text-white shadow-md":"text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                    <span>สรุปผลรวม</span>
                </button>
                <button id="btn-mode-midterm" class="px-3 sm:px-5 py-2 rounded-lg font-kanit font-bold text-sm transition-all duration-200 flex items-center gap-2 ${i==="midterm"?"bg-blue-600 text-white shadow-md":"text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>สถิติกลางภาค</span>
                </button>
                <button id="btn-mode-final" class="px-3 sm:px-5 py-2 rounded-lg font-kanit font-bold text-sm transition-all duration-200 flex items-center gap-2 ${i==="final"?"bg-blue-600 text-white shadow-md":"text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"}">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                    <span>สถิติปลายภาค</span>
                </button>
            </div>
        </div>

        <!-- Overall Stats Cards -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
            <!-- Student Counts Box -->
            <div class="bg-white dark:bg-gray-800/50 p-4 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 flex flex-col lg:col-span-1">
                <h3 class="text-lg font-bold text-gray-800 dark:text-white font-kanit mb-4">ภาพรวมนักเรียน</h3>
                <div class="grid grid-cols-3 gap-4 flex-grow">
                    <div id="card-all-students" class="p-4 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-center flex flex-col justify-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-default">
                        <div class="text-4xl font-bold text-blue-600 dark:text-blue-400 font-kanit">${t.totalStudents}</div>
                        <div class="text-xs font-medium text-gray-600 dark:text-gray-400 mt-1">นักเรียนทั้งหมด</div>
                    </div>
                    <div id="card-complete-students" class="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg text-center flex flex-col justify-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-default">
                        <div class="text-4xl font-bold text-green-600 dark:text-green-400 font-kanit">${t.studentsWithNoMissing}</div>
                        <div class="text-xs font-medium text-gray-600 dark:text-gray-400 mt-1">ส่งงานครบ</div>
                    </div>
                    <div id="card-missing-students" class="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg text-center flex flex-col justify-center transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-default">
                        <div class="text-4xl font-bold text-red-600 dark:text-red-400 font-kanit">${t.studentsWithMissing}</div>
                        <div class="text-xs font-medium text-gray-600 dark:text-gray-400 mt-1">ยังส่งงานไม่ครบ</div>
                    </div>
                </div>
            </div>

            <!-- Other Stats Box -->
            <div class="bg-white dark:bg-gray-800/50 p-4 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 lg:col-span-2">
                <h3 class="text-lg font-bold text-gray-800 dark:text-white font-kanit mb-4">${i==="midterm"?"ภาพรวมคะแนนสอบกลางภาค":i==="final"?"ภาพรวมคะแนนสอบปลายภาค":"ภาพรวมคะแนนและงาน"}</h3>
                <div class="grid ${i==="overall"?"grid-cols-2 sm:grid-cols-4":"grid-cols-2 sm:grid-cols-3"} gap-4">
                    ${i==="midterm"?`
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${B(t.averageMidtermScore)}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนเฉลี่ย</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${B(t.midtermSD)}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">ส่วนเบี่ยงเบนมาตรฐาน (SD)</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-green-600 dark:text-green-400 font-kanit">${t.highestMidtermScore}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนสูงสุด</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-red-600 dark:text-red-400 font-kanit">${t.lowestMidtermScore}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนต่ำสุด</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-teal-600 dark:text-teal-400 font-kanit">${t.midtermPassCount} คน${t.midtermPassPercentage!==void 0&&t.midtermPassPercentage!=="N/A"?` (${t.midtermPassPercentage}%)`:""}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">จำนวนคนผ่าน (>= 12)</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-rose-600 dark:text-rose-400 font-kanit">${t.midtermFailCount} คน${t.midtermPassPercentage!==void 0&&t.midtermPassPercentage!=="N/A"?` (${100-Number(t.midtermPassPercentage)}%)`:""}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">จำนวนคนตก (< 12)</div>
                        </div>
                    `:i==="final"?`
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${t.averageFinalScore??"N/A"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนเฉลี่ย</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${t.finalSD??"N/A"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">ส่วนเบี่ยงเบนมาตรฐาน (SD)</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-green-600 dark:text-green-400 font-kanit">${t.highestFinalScore??"N/A"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนสูงสุด</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-red-600 dark:text-red-400 font-kanit">${t.lowestFinalScore??"N/A"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">คะแนนต่ำสุด</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-teal-600 dark:text-teal-400 font-kanit">${t.finalPassCount!==void 0?`${t.finalPassCount} คน`:"-"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">จำนวนคนผ่าน (>= 15)</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-rose-600 dark:text-rose-400 font-kanit">${t.finalFailCount!==void 0?`${t.finalFailCount} คน`:"-"}</div>
                            <div class="text-xs font-medium text-gray-500 dark:text-gray-400 mt-1">จำนวนคนตก (< 15)</div>
                        </div>
                    `:`
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${t.averageScore}</div>
                            <div class="text-sm font-medium text-gray-500 dark:text-gray-400">คะแนนเฉลี่ย</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${t.completionPercentage}%</div>
                            <div class="text-sm font-medium text-gray-500 dark:text-gray-400">การส่งงาน</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-green-600 dark:text-green-400 font-kanit">${t.highestScore}</div>
                            <div class="text-sm font-medium text-gray-500 dark:text-gray-400">คะแนนสูงสุด</div>
                        </div>
                        <div class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-center">
                            <div class="text-2xl font-bold text-red-600 dark:text-red-400 font-kanit">${t.lowestScore}</div>
                            <div class="text-sm font-medium text-gray-500 dark:text-gray-400">คะแนนต่ำสุด</div>
                        </div>
                    `}
                </div>
            </div>
        </div>

        <!-- Grade Distribution Chart -->
        <div class="mt-8 bg-white dark:bg-gray-800/80 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60 ${i==="midterm"||i==="final"?"hidden":""}">
            <div class="flex flex-wrap justify-between items-center gap-4 mb-4">
                <h3 id="grade-chart-title" class="text-lg font-bold text-gray-800 dark:text-white font-kanit">การกระจายของเกรด</h3>
                <div class="relative">
                    <select id="grade-chart-room-filter" class="appearance-none mt-1 p-2 pr-10 bg-gray-100 dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm cursor-pointer">
                        ${g}
                    </select>
                    <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 group-hover:text-blue-500 transition-colors"><svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"></path></svg></div>
                </div>
            </div>
            <div class="relative h-64 sm:h-80 md:h-96">
                <canvas id="grade-chart" role="img" aria-label="แผนภูมิการกระจายเกรด"></canvas>
            </div>
            <!-- Grade Summary Chips Section (moved inside) -->
            <div class="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 class="text-lg font-bold text-gray-800 dark:text-white font-kanit mb-4">สรุปตามเกรด</h3>
                <div id="grade-summary-cards-container" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <!-- Grade summary cards will be injected here by the script -->
                </div>
            </div>
        </div>

        <!-- Per-Room Summary Table -->
        <div class="mt-8 bg-white dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60 overflow-hidden">
            <div class="p-4 flex items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-700">
                <h3 class="text-lg font-bold text-gray-800 dark:text-white font-kanit">สรุปรายห้องเรียน</h3>
                <span class="sm:hidden text-[11px] font-medium text-gray-500 dark:text-gray-400">เลื่อนดูตารางเพิ่มเติม →</span>
            </div>
            <div class="overflow-x-auto modern-scrollbar">
                <table class="w-full min-w-[600px] whitespace-nowrap text-left">
                    <thead class="bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-700 dark:text-gray-400 uppercase">
                        ${n}
                    </thead>
                    <tbody id="room-summary-tbody">
                        <!-- Table rows will be rendered by updateRoomSummaryTable() -->
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Container for detailed student table per room -->
        <div id="room-detail-container" class="mt-8">
            <!-- Detailed table will be rendered here -->
        </div>
    `;d.innerHTML=o,E(),((f,v,h)=>{ot();const y=document.getElementById("btn-mode-overall"),m=document.getElementById("btn-mode-midterm"),r=document.getElementById("btn-mode-final");y&&m&&r&&(y.addEventListener("click",()=>{i!=="overall"&&(i="overall",e={key:"room",direction:"asc"},L(f,v,h))}),m.addEventListener("click",()=>{i!=="midterm"&&(i="midterm",e={key:"room",direction:"asc"},L(f,v,h))}),r.addEventListener("click",()=>{i!=="final"&&(i="final",e={key:"room",direction:"asc"},L(f,v,h))}));const p=document.getElementById("grade-chart-room-filter");p&&p.addEventListener("change",M=>{R(M.target.value)}),i==="overall"&&R("all")})(t,s,a)}async function gt(){try{j=P();const t=I(),s=document.getElementById("course-code-display"),a=document.getElementById("title-course-code");s&&(s.textContent=t),a&&(a.textContent=t);const d=async l=>{j=l;const g=document.getElementById("summary-container");if(!g)return;const $=I();s&&(s.textContent=$),a&&(a.textContent=$);const c=document.getElementById("semester-selector");c&&(c.value=l);const b="summary_session_semester_selected";if(["1/2568","2/2568","1/2569","2/2569"].includes(l)){sessionStorage.setItem(b,l),g.innerHTML=`
                    <div id="loading-spinner" class="text-center py-16">
                        <svg class="animate-spin h-8 w-8 text-blue-600 dark:text-blue-400 mx-auto"
                            xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4">
                            </circle>
                            <path class="opacity-75" fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                            </path>
                        </svg>
                        <p class="mt-4 text-gray-500 dark:text-gray-400">กำลังโหลดข้อมูลสรุป...</p>
                    </div>
                `;let o=!1;try{const x=await K(l);if(x)try{C=x,L(C,[],x.lastUpdated),o=!0}catch(f){console.error("Error during rendering:",f),g.innerHTML=`
                                <div class="flex flex-col items-center justify-center py-16 px-4 text-center min-h-[400px]">
                                    <div class="bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl shadow-lg border border-red-200 dark:border-red-900 max-w-2xl text-center">
                                        <h3 class="text-xl font-bold text-red-800 dark:text-red-400 font-kanit mb-2">เกิดข้อผิดพลาดในการแสดงผลข้อมูล</h3>
                                        <p class="text-sm text-gray-600 dark:text-gray-300">กรุณาลองโหลดหน้าใหม่อีกครั้ง หากยังพบปัญหาโปรดแจ้งผู้ดูแลระบบ</p>
                                    </div>
                                </div>
                            `;return}}catch(x){console.warn(`Semester ${l} summary data not found or error loading:`,x)}o||(g.innerHTML=`
                        <div class="flex flex-col items-center justify-center py-16 px-4 text-center min-h-[400px]">
                            <div class="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 max-w-md">
                                <div class="bg-blue-50 dark:bg-blue-900/30 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <h3 class="text-2xl font-bold text-gray-800 dark:text-white font-kanit mb-2">ยังไม่เปิดภาคเรียน</h3>
                                <p class="text-gray-600 dark:text-gray-400">ข้อมูลสำหรับภาคเรียนที่ ${l} จะแสดงที่นี่เมื่อเริ่มภาคเรียน</p>
                            </div>
                        </div>
                    `)}else{g.innerHTML=`
                    <div class="flex flex-col items-center justify-center py-20 px-4 text-center min-h-[50vh]">
                        <div class="bg-blue-100 dark:bg-blue-900/40 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner ring-4 ring-blue-500/10">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-blue-400 font-bold" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <h3 class="text-3xl font-bold text-gray-800 dark:text-white font-kanit mb-4 tracking-wide">เริ่มต้นดูคะแนน</h3>
                        <p class="text-gray-500 dark:text-gray-400 font-sarabun text-lg max-w-md leading-relaxed">กรุณาเลือกภาคเรียนที่ต้องการจากเมนูด้านบน<br/>เพื่อแสดงข้อมูลสรุปและสถิติคะแนน</p>
                    </div>
                `;const x=document.getElementById("display-mode-toggle")?.closest("div.w-full");x&&x.classList.add("hidden")}},k="summary_session_semester_selected",u=document.getElementById("semester-selector");u&&(u.value="",u.addEventListener("change",l=>{const g=l.target.value;g?(q(g),d(g)):d("")})),d("")}catch(t){console.error("Failed to initialize summary page:",t);const s=document.getElementById("summary-container");s&&(s.innerHTML=`
                <div class="flex flex-col items-center justify-center py-16 px-4 text-center min-h-[400px]">
                    <div class="bg-red-50 dark:bg-red-900/20 p-5 rounded-full mb-6 animate-bounce">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 class="text-2xl md:text-3xl font-bold font-kanit text-gray-800 dark:text-white mb-3">ขออภัย ไม่สามารถโหลดข้อมูลได้</h3>
                    <p class="text-gray-600 dark:text-gray-300 max-w-md mb-8 text-base md:text-lg leading-relaxed">
                        ระบบไม่สามารถดึงข้อมูลสรุปคะแนนได้ในขณะนี้<br>อาจเกิดจากปัญหาการเชื่อมต่อหรือเซิร์ฟเวอร์ขัดข้อง
                    </p>
                    <div class="flex flex-col sm:flex-row gap-4 w-full max-w-md justify-center">
                        <button onclick="window.location.reload()" class="inline-flex items-center justify-center px-6 py-3.5 border border-transparent text-base font-bold rounded-xl text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-500/30 transform hover:-translate-y-0.5">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            ลองใหม่อีกครั้ง
                        </button>
                        <a href="./index.html" class="inline-flex items-center justify-center px-6 py-3.5 border border-gray-200 dark:border-gray-700 text-base font-bold rounded-xl text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm hover:shadow-md transform hover:-translate-y-0.5">
                            กลับสู่หน้าหลัก
                        </a>
                    </div>
                </div>`)}}function nt(t,s){const a=document.getElementById("room-detail-container");if(!a)return;if(!t||i!=="midterm"&&i!=="final"){a.innerHTML="";return}const d=s.filter(r=>String(r[W.ROOM])===String(t));if(d.length===0){const r=C?.summaryByRoom?.[t];if(!r){a.innerHTML="";return}const p=i==="final",M=p?"ปลายภาค":"กลางภาค",T=p?r.averageFinalScore??"N/A":r.averageMidtermTerm2??"N/A",z=p?r.finalSD??"N/A":r.midtermSD??"N/A",_=p?r.highestFinalScore??"-":r.highestMidtermScore??"-",G=p?r.lowestFinalScore??"-":r.lowestMidtermScore??"-",D=p?r.passCountFinal??0:r.passCountTerm2??0,V=p?r.failCountFinal??0:r.failCountTerm2??0,N=w(t);a.innerHTML=`
            <div class="bg-white dark:bg-gray-800/80 backdrop-blur-sm p-5 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60 mb-6">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div>
                        <h3 class="text-xl font-bold text-gray-800 dark:text-white font-kanit">สถิติการสอบ${M} ห้อง ${N}</h3>
                        <p class="text-sm text-gray-500 dark:text-gray-400">จำนวนนักเรียนทั้งหมด: ${w(r.studentCount??0)} คน</p>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <a href="./scores.html?room=${encodeURIComponent(t)}" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-sm transition-colors">ดูรายชื่อห้อง ${N}</a>
                        <button type="button" id="close-room-detail-btn" class="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold rounded-lg text-sm transition-colors">ปิดกล่องนี้</button>
                    </div>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div class="p-3 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl text-center">
                        <div class="text-xl font-bold text-blue-600 dark:text-blue-400 font-kanit">${w(T)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">คะแนนเฉลี่ย</div>
                    </div>
                    <div class="p-3 bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700/40 rounded-xl text-center">
                        <div class="text-xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${w(z)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">SD</div>
                    </div>
                    <div class="p-3 bg-green-50/50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-xl text-center">
                        <div class="text-xl font-bold text-green-600 dark:text-green-400 font-kanit">${w(_)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">สูงสุด</div>
                    </div>
                    <div class="p-3 bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl text-center">
                        <div class="text-xl font-bold text-red-600 dark:text-red-400 font-kanit">${w(G)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">ต่ำสุด</div>
                    </div>
                    <div class="p-3 bg-teal-50/50 dark:bg-teal-900/10 border border-teal-100 dark:border-teal-900/30 rounded-xl text-center">
                        <div class="text-xl font-bold text-teal-600 dark:text-teal-400 font-kanit">${w(D)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">ผ่าน</div>
                    </div>
                    <div class="p-3 bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-xl text-center">
                        <div class="text-xl font-bold text-rose-600 dark:text-rose-400 font-kanit">${w(V)}</div>
                        <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">ไม่ผ่าน</div>
                    </div>
                </div>
            </div>
        `,document.getElementById("close-room-detail-btn")?.addEventListener("click",()=>{a.innerHTML=""}),a.scrollIntoView({behavior:"smooth",block:"nearest"});return}const k=d.length,u=i==="final",l=u?"คะแนนปลายภาค":"คะแนนกลางภาค",g=u?15:12,$=u?"ปลายภาค":"กลางภาค",c=d.map(r=>parseFloat(r[l])).filter(r=>!isNaN(r)),b=c.length>0?(c.reduce((r,p)=>r+p,0)/c.length).toFixed(2):"N/A";let n="N/A";if(c.length>0){const r=c.reduce((M,T)=>M+T,0)/c.length,p=c.reduce((M,T)=>M+Math.pow(T-r,2),0);n=Math.sqrt(p/c.length).toFixed(2)}const o=c.length>0?Math.max(...c):"N/A",x=c.length>0?Math.min(...c):"N/A",f=c.filter(r=>r>=g).length,v=c.filter(r=>r<g).length,h=c.length>0?(f/c.length*100).toFixed(0):"0",y=`
        <div class="bg-white dark:bg-gray-800/80 backdrop-blur-sm p-5 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700/60 mb-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                    <h3 class="text-xl font-bold text-gray-800 dark:text-white font-kanit">สถิติการสอบ${$} ห้อง ${t}</h3>
                    <p class="text-sm text-gray-500 dark:text-gray-400">จำนวนนักเรียนที่เข้าสอบ: ${c.length} จาก ${k} คน</p>
                </div>
                <button id="close-room-detail-btn" class="self-start sm:self-center px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-bold rounded-lg text-sm transition-colors flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    <span>ปิดกล่องนี้</span>
                </button>
            </div>
            
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <div class="p-3 bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl text-center">
                    <div class="text-xl font-bold text-blue-600 dark:text-blue-400 font-kanit">${b}</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">คะแนนเฉลี่ย</div>
                </div>
                <div class="p-3 bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700/40 rounded-xl text-center">
                    <div class="text-xl font-bold text-gray-800 dark:text-gray-100 font-kanit">${n}</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">ส่วนเบี่ยงเบนมาตรฐาน (SD)</div>
                </div>
                <div class="p-3 bg-green-50/50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-xl text-center">
                    <div class="text-xl font-bold text-green-600 dark:text-green-400 font-kanit">${o}</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">คะแนนสูงสุด</div>
                </div>
                <div class="p-3 bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl text-center">
                    <div class="text-xl font-bold text-red-600 dark:text-red-400 font-kanit">${x}</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">คะแนนต่ำสุด</div>
                </div>
                <div class="p-3 bg-teal-50/50 dark:bg-teal-900/10 border border-teal-100 dark:border-teal-900/30 rounded-xl text-center">
                    <div class="text-xl font-bold text-teal-600 dark:text-teal-400 font-kanit">${f} คน (${h}%)</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">จำนวนคนผ่าน (>= ${g})</div>
                </div>
                <div class="p-3 bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-xl text-center">
                    <div class="text-xl font-bold text-rose-600 dark:text-rose-400 font-kanit">${v} คน</div>
                    <div class="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-1">จำนวนคนตก (< ${g})</div>
                </div>
            </div>
        </div>
    `;a.innerHTML=y;const m=a.querySelector("#close-room-detail-btn");m&&m.addEventListener("click",()=>{a.innerHTML=""}),a.scrollIntoView({behavior:"smooth",block:"start"})}export{gt as initializeSummaryPage};
