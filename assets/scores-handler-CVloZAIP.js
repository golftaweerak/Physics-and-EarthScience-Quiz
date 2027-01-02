import{j as ye,s as Je,k as Ke,l as Xe,m as Ae,n as et}from"./data-manager-xolq4hmZ.js";import{M as Re}from"./modal-handler-Cxr1Mig5.js";import{e as x,c as ne}from"./utils-DEfL2XSd.js";import{a as L}from"./auth-manager-icAHbSys.js";import{i as ue,v as tt}from"./access-control-wabNhR5r.js";import"./preload-helper-CHDy6NdX.js";import"./toast-Bsaslt2y.js";function rt(r){const u=["กิจกรรม","แบบฝึก","quiz","ท้ายบท","ใบงาน"];if(!r.assignments||!Array.isArray(r.assignments))return{submitted:0,total:0,percentage:"0",missing:0};const l=r.assignments.filter(v=>v&&typeof v.name=="string"&&u.some(w=>v.name.toLowerCase().includes(w))),s=v=>{if(v==null)return!1;const w=String(v).trim().toLowerCase();return w!==""&&w!=="-"&&w!=="ยังไม่ส่ง"},g=l.filter(v=>s(v.score)).length,m=l.length,n=m>0?g/m*100:0,b=m-g;return{submitted:g,total:m,percentage:n.toFixed(0),missing:b}}function st(r,u,l){const{customFields:s,isClickable:g=!0}=l;if(!r||r.length===0){u.innerHTML='<p class="text-center text-gray-500 dark:text-gray-400 py-4">ไม่พบนักเรียนที่ตรงกับคำค้นหา</p>';return}const m=r.map(n=>{let b="";if(s&&s.length>0)b=`<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-center w-full sm:flex-1 sm:ml-4 mt-2 sm:mt-0">${s.map(O=>{const $=n[O.key],Q=$!=null&&$!==""?$:"-",X=typeof O.formatter=="function"?O.formatter(Q,n):`<p class="font-bold text-base sm:text-lg ${O.valueClass||"text-gray-800 dark:text-gray-200"}">${x(Q)}</p>`;return`
                    <div class="text-right">
                        <p class="text-xs text-gray-500 dark:text-gray-400">${x(O.label)}</p>
                        ${X}
                    </div>
                `}).join("")}</div>`;else{const U=n["รวม [100]"]!==void 0?n["รวม [100]"]:null,O=n.เกรด??"N/A",$=String(O??"").trim(),Q=Number($),X=$!==""&&$!=="-"&&$.toUpperCase()!=="N/A"&&Number.isFinite(Q);let T="bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200";X?Q>=4?T="bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300":Q>=3?T="bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300":Q>=2?T="bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300":Q>=1?T="bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300":T="bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300":($==="ร"||$==="มส"||$==="ขร"||$==="ขส")&&(T="bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300");const B=rt(n);let M="bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200";B.percentage>=90?M="bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300":B.percentage>=75?M="bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300":B.percentage>=50?M="bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300":M="bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300";const me=B.missing>0?"bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300":"bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300",ie=U!==null?String(U).trim():"",le=Number(ie),be=ie!==""&&Number.isFinite(le)?le.toFixed(2):x(U??"-");b=`
                <div class="flex items-center justify-start sm:justify-end gap-2 sm:gap-3 text-center w-full sm:w-auto mt-2 sm:mt-0">
                    ${U!==null?`
                    <div class="text-right">
                        <p class="text-xs text-gray-500 dark:text-gray-400">คะแนนรวม</p>
                        <p class="font-bold text-base sm:text-lg">${be}</p>
                    </div>
            `:""}
                    <div class="text-right">
                        <p class="text-xs text-gray-500 dark:text-gray-400">ค้างส่ง</p>
                        <p class="font-bold text-base sm:text-lg px-2 py-0.5 rounded-md ${me}">${B.missing}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-gray-500 dark:text-gray-400">ส่งงาน</p>
                        <p class="font-bold text-base sm:text-lg px-2 py-0.5 rounded-md ${M}">${B.percentage}%</p>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-gray-500 dark:text-gray-400">เกรด</p>
                        <p class="font-bold text-base sm:text-lg px-2 py-0.5 rounded-md ${T}">${x(O)}</p>
                    </div>
                </div>
            `}const v=x(n.name),w=x(n.id),A=x(n.room||"N/A"),H=x(n.ordinal||"N/A"),j=`
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pointer-events-none">
                <div class="w-full sm:w-auto">
                    <p class="font-bold text-gray-800 dark:text-gray-100 truncate">${v}</p>
                    <p class="text-sm text-gray-500 dark:text-gray-400">
                        รหัส: <span class="font-mono">${w}</span> | 
                        ห้อง: <span class="font-semibold">${A}</span> |
                        เลขที่: <span class="font-semibold">${H}</span>
                    </p>
                </div>
                ${b}
            </div>
        `,D=typeof g=="function"?g(n):g,W=`block w-full text-left p-3 bg-white dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 transition-all duration-200 shadow-sm ${D?"hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer":"cursor-default"}`;return D?`<button type="button" data-student-id="${w}" class="student-card-btn ${W}">${j}</button>`:`<div class="${W}">${j}</div>`}).join("");u.innerHTML=`<div class="space-y-2">${m}</div>`}function at(r){const u=new TextEncoder().encode(r);let l="";return u.forEach(s=>{l+=String.fromCharCode(s)}),btoa(l)}function ot(r){const u=atob(r),l=Uint8Array.from(u,s=>s.charCodeAt(0));return new TextDecoder().decode(l)}function nt(r){return r==="__proto__"||r==="constructor"||r==="prototype"}function Le(r){if(r==null||String(r).trim()==="")return"-";const u=Number(r);return Number.isFinite(u)?Number.isInteger(u)?String(u):String(parseFloat(u.toFixed(2))):x(r)}const Fe={"กิจกรรม 1.1":"https://forms.office.com/r/KFtWGZEb7S","แบบฝึก 1.1":"https://forms.office.com/r/abX7Vtwtww","แบบฝึก 1.2":"https://forms.office.com/r/Bsxg9Yx9JD","ท้ายบท 1":"https://forms.office.com/r/AFG3Ymt4Ni","Quiz 1":"https://forms.office.com/r/G4hdEDwbcX","แบบฝึก 2.1":"https://forms.office.com/r/tYmRtd438x","แบบฝึก 2.2":"https://forms.office.com/r/u785wcNf3X","ท้ายบท 2":"https://forms.office.com/r/MF4mget9mY","Quiz 2":"https://forms.office.com/r/a2AYEKGPPv","แบบฝึก 3.1":"https://forms.office.com/r/ubX306JhHy","ท้ายบท 3":"https://forms.office.com/r/VAic0B5szk","Quiz 3":"https://forms.office.com/r/2zMb0Xzrc9","แบบฝึก 4.1":"https://forms.office.com/r/ArkkdbnpXb","ท้ายบท 4":"https://forms.office.com/r/L8BwGLdh4V","Quiz 4":"https://forms.office.com/r/zfvAMhzHVq","แบบฝึก 5.1":"https://forms.cloud.microsoft/r/vEjY1BajQQ","แบบฝึก 5.2":"https://forms.cloud.microsoft/r/mmB2LXmSNn","ท้ายบท 5":"https://forms.cloud.microsoft/r/1uf2B3y7sM","Quiz 5":"https://forms.cloud.microsoft/r/gMTxMUjiT6","กิจกรรม 6.1":"https://forms.cloud.microsoft/r/NfU1LhDHqm","ใบงาน 6.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUNDdRUzEwTDVQMlVITE5RRkdON0tNNjNFQSQlQCNjPTEu","ใบงาน 6.2":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUMUFLVlY3TjBDQTkzTUxGUVQ5MUVaNEs1NiQlQCNjPTEu","ท้ายบท 6":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUMEw0MUVUNTVGME5KWElPWjhNWVM3MkdQSSQlQCNjPTEu","Quiz 6":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNURUFQMFJNNjZKTlNESElOTFM4Q0dFWjdNUCQlQCNjPTEu","กิจกรรม 7.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUM0RONlhITFc4RkE2VjEyRFVKTDU3NVhaWiQlQCNjPTEu","ใบงาน 7.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUNU00VkhCREk1STdSV0JGNExWU0ZXQ1ZRSCQlQCNjPTEu","ใบงาน 7.2":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUOEo1SFhaVlJEUVZRODJZVE0wVzVaMzc3QiQlQCNjPTEu","ใบงาน 7.3":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUQ05FOFdVQTlVNFNGTUdKVU5ZUDJMMFgwUSQlQCNjPTEu","ท้ายบท 7":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUMElKRjA2NERPTUkwQ1AzRUdYRDRBMlUxVCQlQCNjPTEu","Quiz 7":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUM0pZVE9BU1dWQlBIRDlLV0QyMkJGOThJOSQlQCNjPTEu","ใบงาน 8.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUMEdRTVBEOTk3TFdPR1ZHRkZHV1BMTFExWiQlQCNjPTEu","ใบงาน 8.2":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUN09HMExBMldXUks3MUw0Q1FPNVFLQzNRWCQlQCNjPTEu","ใบงาน 8.3":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNURUdTNzlTSzEwRkkxRUpUWDlPQzFPUUxZRSQlQCNjPTEu","ท้ายบท 8":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUQjJYMjZZTjdBQUFLQ1dVTEtVT0s0UlpGOCQlQCNjPTEu","Quiz 8":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUOTc0VFlNQjJEUE9IMTlLN0NWSVo4UTNISiQlQCNjPTEu","ใบงาน 9.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUQ0s0UlRIMkVKRDFLVzdZTFU3U0o3RVVMNCQlQCNjPTEu","ท้ายบท 9":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUREpCS0VWVkIxVU44Q0cxS1NYU1dVRElWMyQlQCNjPTEu","Quiz 9":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUN1k2VkdPU0U5VzUxOTQ2UUtLVkhSUjA0SiQlQCNjPTEu","ใบงาน 10.1":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNURTY4NDBYUkk2TkQxSU5MUEs4N1pMOUhXUCQlQCNjPTEu","ใบงาน 10.2":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUN1pTQzI5UjcwWjk2R1RZVElOQzJRUkRLMiQlQCNjPTEu","ใบงาน 10.3":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUMk1KSVpINTVWSDlLVDlXVEFHQ0FHUlFITSQlQCNjPTEu","ท้ายบท 10":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNUNU9MNzVDWkJDUzlIVzZJUkFUTjhOSlc0NyQlQCNjPTEu","Quiz 10":"https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=L1AzCCO-V0ms61pFZ_-G0Q9rqbywYjRCuIvOn_dVzCNURExFNlRIRDdTRUQ5ODhVQ1RaMkZBQjBZTyQlQCNjPTEu"},dt={"mid [20]":"คะแนนข้อกา (30)","mid [10]":"คะแนนข้อเขียน (10)","mid [20]2":"คะแนนกลางภาค (20)"},it=[/^บท(ที่)?\s*\d+\s*\[\d+\]$/,/ก่อนปลายภาค/,/นำเสนอ/],lt=["บทที่ 1","บทที่ 2","บทที่ 3","กลางภาค","บทที่ 4","บทที่ 5","บทที่ 6","บทที่ 7","บทที่ 8","บทที่ 9","บทที่ 10","อื่นๆ"];let de=!1,K=[],Me=[];async function ht(){const r=document.getElementById("student-id-input"),u=document.getElementById("search-btn"),l=document.getElementById("result-container"),s=document.getElementById("clear-btn"),g=document.getElementById("default-message");let m=await ue(L.currentUser);typeof L.onUserChange=="function"&&L.onUserChange(e=>{ue(e).then(a=>{m=a}).catch(()=>{m=!1})});const n=new Re("dev-password-modal"),b=document.getElementById("dev-password-form"),v=document.getElementById("dev-password-input"),w=document.getElementById("dev-password-error"),A=new Re("override-code-modal"),H=document.getElementById("override-code-content"),j=document.getElementById("copy-override-code-btn"),D=document.getElementById("log-data-content"),z=document.getElementById("copy-log-data-btn"),ve=document.getElementById("download-override-file-btn"),W=document.getElementById("semester-selector");let U=null;W&&(W.value=ye(),W.addEventListener("change",()=>{Je(W.value);const e=new URL(window.location.href),a=(r.value||U?.id||"").trim();/^\d{5}$/.test(a)&&(e.searchParams.set("id",a),e.searchParams.set("auto","1")),window.location.href=e.toString()}));const O=document.querySelector(".max-w-3xl.mx-auto"),$=document.querySelector("#student-id-input")?.closest(".bg-white"),Q=ye(),X=Ke(),T=document.getElementById("course-code-display"),B=document.getElementById("title-course-code");T&&(T.textContent=X),B&&(B.textContent=X);try{const e=await Xe(Q);if(e&&e.lastUpdated&&O&&$){const a=new Date(e.lastUpdated);if(!isNaN(a.getTime())){const d=a.toLocaleString("th-TH",{year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Bangkok"}),p=document.createElement("div");p.className="text-center text-sm text-gray-500 dark:text-gray-400 mb-4 -mt-4",p.textContent=`อัปเดตข้อมูลล่าสุด: ${d} น.`,O.insertBefore(p,$)}}}catch(e){console.warn("Could not load lastUpdated for semester",Q,e)}if(!r||!u||!l||!s){console.error("Required elements for score search are missing from the DOM.");return}const M=document.getElementById("quick-user-container");let me=!1;const ie=e=>{if(!M)return;if(!e||!e.email){M.classList.add("hidden"),M.innerHTML="";return}const a=e.email.trim().toLowerCase().match(/^(\d{5})@promma\.ac\.th$/);if(a){const d=a[1];M.innerHTML=`
                <span class="text-xs text-gray-500 dark:text-gray-400">เข้าสู่ระบบด้วย:</span>
                <button type="button" id="quick-my-score-btn" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700 transition shadow-sm cursor-pointer">
                    <span>👤 ดูคะแนนของฉัน (${d})</span>
                </button>
            `,M.classList.remove("hidden"),document.getElementById("quick-my-score-btn")?.addEventListener("click",()=>{r.value=d,s.classList.remove("hidden"),J()});const c=new URLSearchParams(window.location.search),te=c.get("id"),P=c.get("room");!me&&!te&&!P&&!r.value.trim()&&(me=!0,r.value=d,s.classList.remove("hidden"),J())}else M.classList.add("hidden"),M.innerHTML=""};L.currentUser&&ie(L.currentUser),L.onUserChange(e=>{ie(e),U&&l.querySelector(".student-card-container")&&ee(U)});function le(){de=!0;const e=document.querySelector(".student-card-container")?.dataset.studentId;if(e){const a=K.find(d=>d.id===e);a&&ee(a)}document.getElementById("edit-mode-btn")?.classList.add("bg-green-600","text-white"),document.getElementById("edit-mode-btn")?.classList.remove("bg-gray-200","text-gray-700")}b&&b.addEventListener("submit",async e=>{e.preventDefault(),await ue(L.currentUser)||await tt(v.value)?(n.close(),le()):w&&(w.textContent="ต้องเข้าสู่ระบบด้วยบัญชีผู้สอน หรือใส่รหัสผ่านที่ถูกต้อง")}),j&&j.addEventListener("click",()=>{navigator.clipboard?.writeText(H.value).then(()=>{j.textContent="คัดลอกแล้ว!",setTimeout(()=>{j.textContent="คัดลอกโค้ด"},2e3)}).catch(()=>{})}),z&&z.addEventListener("click",()=>{navigator.clipboard?.writeText(D.value).then(()=>{z.textContent="คัดลอกแล้ว!",setTimeout(()=>{z.textContent="คัดลอกข้อมูล Log"},2e3)}).catch(()=>{})}),ve&&ve.addEventListener("click",()=>{const e=H.value,a=new Blob([e],{type:"text/javascript;charset=utf-8;"}),d=URL.createObjectURL(a),p=document.createElement("a");p.href=d,p.download="score-overrides.js",document.body.appendChild(p),p.click(),document.body.removeChild(p),setTimeout(()=>URL.revokeObjectURL(d),1e3)}),l.addEventListener("click",async e=>{const a=e.target.closest(".student-card-btn");if(!a)return;const d=a.dataset.studentId;if(!d)return;Z("กำลังโหลดข้อมูล...","info");const p=K.find(c=>c.id===d);if(p){ee(p);return}try{const c=await Ae(d);c?ee(c):Z("ไม่พบข้อมูลนักเรียนนี้ในระบบ","error")}catch(c){console.warn("Cloud ID lookup failed on card click:",c),Z("ไม่สามารถดึงข้อมูลจากเซิร์ฟเวอร์ได้แบบเรียลไทม์ กรุณาลองใหม่","error")}});function be(e){const a=e.trim().toLowerCase(),d=a.match(/^ห้อง\s*(\d{1,2})$/);if(d)return String(parseInt(d[1],10));const p=a.match(/^(?:ม\.?\s*)?4\s*\/\s*(\d{1,2})$/);return p?String(parseInt(p[1],10)):/^\d{1,2}$/.test(a)?String(parseInt(a,10)):null}async function J(){const e=r.value.trim();if(e.length===0){Z("กรุณากรอกรหัสนักเรียนหรือห้องเรียนเพื่อค้นหา","error");return}const a=/^\d{5}$/.test(e),d=be(e);if(!a&&!d){Z("กรุณากรอกรหัสนักเรียน 5 หลัก หรือเลขห้องเรียนให้ถูกต้อง (เช่น 42472, ห้อง 1, 4/1, 1)","error");return}u.disabled=!0;const p=u.innerHTML;u.innerHTML=`
            <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            กำลังค้นหา...
        `;try{if(a){const c=await Ae(e);c?(K=[c],Me=JSON.parse(JSON.stringify(K)),ee(c)):Z("ไม่พบข้อมูลนักเรียนนี้ในระบบ","error")}else{const c=await et(d);if(c&&c.length>0){K=c,Me=JSON.parse(JSON.stringify(K)),l.innerHTML="";const te=L.currentUser,P=m||await ue(te),re={cardType:"button",isClickable:()=>!0};P||(re.customFields=[{label:"สถานะการส่งงาน",key:"assignments",formatter:(Oe,fe)=>{const se=(Array.isArray(fe.assignments)?fe.assignments:[]).filter(F=>F&&typeof F.name=="string"&&["กิจกรรม","แบบฝึก","quiz","ท้ายบท","ใบงาน"].some(je=>F.name.toLowerCase().includes(je))),ae=se.filter(F=>F.score!==null&&F.score!==void 0&&!["","-","ยังไม่ส่ง"].includes(String(F.score).trim().toLowerCase())).length,oe=Math.max(0,se.length-ae),xe=se.length>0?Math.round(ae/se.length*100):0;return`<p class="font-bold text-xs sm:text-sm px-2.5 py-0.5 rounded-md ${oe>0?"bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300":"bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300"}">${oe>0?`ค้าง ${oe} งาน`:"ครบแล้ว"} (${xe}%)</p>`}}]);const ce=document.createElement("div");ce.className="mb-4 text-left border-b border-gray-200 dark:border-gray-700 pb-2",ce.innerHTML=`
                        <h3 class="text-lg font-bold text-gray-800 dark:text-white font-kanit">รายชื่อนักเรียน ห้อง ม.4/${d}</h3>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">พบนักเรียนทั้งหมด ${c.length} คน (คลิกที่ชื่อเพื่อดูคะแนนเก็บและสถานะการส่งงาน)</p>
                    `,l.appendChild(ce);const ge=document.createElement("div");l.appendChild(ge),st(c,ge,re)}else Z(`ไม่พบข้อมูลนักเรียนสำหรับห้อง ม.4/${d} ในภาคเรียนนี้`,"error")}}catch(c){console.error("Search failed:",c),Z("เกิดข้อผิดพลาดในการดึงข้อมูลจากเซิร์ฟเวอร์ กรุณาลองใหม่","error")}finally{u.disabled=!1,u.innerHTML=p}}u.addEventListener("click",J),r.addEventListener("keydown",e=>{e.key==="Enter"&&J()});const ke=new URLSearchParams(window.location.search),we=ke.get("id"),pe=ke.get("room"),qe=ke.get("auto");if(we&&/^\d{5}$/.test(we))r.value=we,s.classList.remove("hidden"),qe==="1"&&(typeof L.waitForAuthReady=="function"&&await L.waitForAuthReady(),J());else if(pe){const e=be(pe);e&&(r.value=/^\d{1,2}$/.test(pe.trim())?`ห้อง ${e}`:pe.trim(),s.classList.remove("hidden"),typeof L.waitForAuthReady=="function"&&await L.waitForAuthReady(),J())}s.addEventListener("click",()=>{r.value="",g&&(l.innerHTML="",l.appendChild(g),g.classList.remove("hidden")),s.classList.add("hidden"),r.focus()}),r.addEventListener("input",()=>{s.classList.toggle("hidden",r.value.length===0)});function Z(e,a="info"){g&&g.classList.add("hidden");const d=a==="error",p=d?'<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>':'<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',c=d?"bg-red-100 dark:bg-red-900/30":"bg-blue-100 dark:bg-blue-900/30",te=d?"border-red-500":"border-blue-500",P=d?"text-red-700 dark:text-red-300":"text-blue-700 dark:text-blue-300",re=d?"เกิดข้อผิดพลาด":"ข้อมูล";l.innerHTML=`
            <div class="anim-card-pop-in p-4 rounded-lg shadow-md border-l-4 ${c} ${te}" role="alert">
                <div class="flex">
                    <div class="flex-shrink-0 ${P}">
                        ${p}
                    </div>
                    <div class="ml-3">
                        <p class="font-bold ${P}">${re}</p>
                        <p class="text-sm mt-1 ${P}">${e}</p>
                    </div>
                </div>
            </div>
        `}function Ce(e){const a=String(e??"").trim();if(a===""||a==="-"||a.toUpperCase()==="N/A")return{textClass:"text-gray-600 dark:text-gray-300",heroClass:"bg-gray-500 text-white",chipClass:"bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200"};const d=Number(a);return Number.isFinite(d)?d>=4?{textClass:"grade-text-4",heroClass:"grade-hero-4",chipClass:"chip-grade-4"}:d>=3?{textClass:"grade-text-3",heroClass:"grade-hero-3",chipClass:"chip-grade-3"}:d>=2?{textClass:"grade-text-2",heroClass:"grade-hero-2",chipClass:"chip-grade-2"}:d>=1?{textClass:"grade-text-1",heroClass:"grade-hero-1",chipClass:"chip-grade-1"}:{textClass:"grade-text-0",heroClass:"grade-hero-0",chipClass:"chip-grade-0"}:a==="ร"||a==="มส"||a==="ขร"||a==="ขส"?{textClass:"grade-text-0",heroClass:"grade-hero-0",chipClass:"chip-grade-0"}:{textClass:"text-gray-600 dark:text-gray-300",heroClass:"bg-gray-500 text-white",chipClass:"bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200"}}function He(e,a,d){const p=e[d];if(!Object.hasOwn(e,d)||p===null||String(p).trim()==="")return"";let c;return de?c=`<input type="number" data-key="${x(d)}" class="score-input w-20 text-right p-1 rounded bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600" value="${x(p??"")}">`:c=`<span class="font-mono text-sm text-gray-700 dark:text-gray-200">${Le(p)}</span>`,`
            <tr class="bg-gray-50/70 dark:bg-gray-900/50 border-b border-gray-100 dark:border-gray-700/50">
                <td class="py-2 px-4 pl-8 sm:pl-10 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                    <div class="flex items-center gap-1.5">
                        <svg class="h-3 w-3 text-gray-400 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12h15m0 0l-6.75-6.75M19.5 12l-6.75 6.75" />
                        </svg>
                        <span class="italic">${x(a)}</span>
                    </div>
                </td>
                <td class="py-2 px-4 text-right">
                    ${c}
                </td>
            </tr>
        `}function ee(e){U=e,g&&g.classList.add("hidden");const a=L.currentUser,d=m;let p=null;if(a&&a.email){const t=a.email.trim().toLowerCase().match(/^(\d{5})@promma\.ac\.th$/);t&&(p=t[1])}const c=!!(d||p&&p===e.id);e.assignments&&e.assignments.forEach(t=>{if(!(!t||nt(t.name))&&!Object.hasOwn(e,t.name)&&t.score!==null&&t.score!==void 0&&t.score!==""){const i=parseFloat(t.score);e[t.name]=isNaN(i)?t.score:i}});const P=ye()?.startsWith("2/");P&&(Object.hasOwn(e,"กลางภาค")&&!Object.hasOwn(e,"กลางภาค [20]")&&(e["กลางภาค [20]"]=e.กลางภาค),Object.hasOwn(e,"ปลายภาค")&&!Object.hasOwn(e,"ปลายภาค [30]")&&(e["ปลายภาค [30]"]=e.ปลายภาค));const re=["ก่อนกลางภาค [25]","กลางภาค [20]","หลังกลางภาค [25]","ก่อนปลายภาค [70]","ปลายภาค [30]","รวม [100]","เกรด"],ce=Object.hasOwn(e,"บทที่ 9 [5]")?"บทที่ 9 [5]":"บท 9 [5]",ge=P?{"ก่อนกลางภาค [25]":[{label:"บทที่ 6",key:"บท 6 [10]"},{label:"บทที่ 7",key:"บท 7 [10]"},{label:"นำเสนอ บทที่ 7",key:"บท 7 นำเสนอ [5]"},{label:"กิจกรรม ธรณีพิบัติภัย",key:"กิจกรรม [5]"}],"กลางภาค [20]":[{label:"คะแนนข้อกา (เต็ม 30)",key:"mid [20]"},{label:"คะแนนข้อเขียน (เต็ม 10)",key:"mid [10]"},{label:"คะแนนสอบซ่อมกลางภาค",key:"ซ่อมแล้วกลางภาค"}],"หลังกลางภาค [25]":[{label:"บทที่ 8",key:"บท 8 [10]"},{label:"บทที่ 9",key:ce},{label:"บทที่ 10",key:"บท 10 [10]"}]}:{"ก่อนกลางภาค [25]":[{label:"บทที่ 1",key:"บท 1 [10]"},{label:"บทที่ 2",key:"บท 2 [10]"},{label:"บทที่ 3",key:"บท 3 [5]"}],"หลังกลางภาค [25]":[{label:"บทที่ 4",key:"บท 4 [10]"},{label:"บทที่ 5",key:"บท 5 [10]"},{label:"นำเสนอ",key:"นำเสนอ [5]"}]},Oe=re.map(t=>{if(e.hasOwnProperty(t)){const i=e[t],o=t==="เกรด",f=t==="รวม [100]",C=t==="กลางภาค [20]",N=t==="ปลายภาค [30]",E=o||f||C||N,k=E?"bg-blue-50/70 dark:bg-gray-800/60":"",R=E?"font-bold text-blue-900 dark:text-blue-300":"font-medium text-gray-700 dark:text-gray-300";let h=E?"font-bold":"font-semibold",y="";if(!c&&(o||f||C||N||t==="ก่อนปลายภาค [70]"))o?y='<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600">🔒 เจ้าของบัญชีเท่านั้น</span>':y='<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600">🔒 ข้อมูลส่วนบุคคล</span>';else if(de)y=`<input type="${typeof i=="number"&&!o?"number":"text"}" data-key="${x(t)}" class="score-input w-24 text-right p-1 rounded bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600" value="${x(i??"")}">`;else{if(o){h+=" text-2xl ";const Y=Ce(i);h+=` ${Y.textClass} `}else if(f)h+=" text-xl text-green-600 dark:text-green-400";else if(C){const Y=parseFloat(i);isNaN(Y)?h+=" text-lg text-gray-900 dark:text-white":h+=Y>=12?" text-lg text-green-600 dark:text-green-400":" text-lg text-red-600 dark:text-red-400"}else if(N){const Y=parseFloat(i);isNaN(Y)?h+=" text-lg text-gray-900 dark:text-white":h+=Y>=15?" text-lg text-green-600 dark:text-green-400":" text-lg text-red-600 dark:text-red-400"}else h+=" text-gray-900 dark:text-white";const G=o?x(i??"-"):Le(i);y=`<span class="${h}">${G}</span>`}let V="";const S=e.ซ่อมมั้ย||e.ซ่อมกลางภาค,I=String(S??"").trim();t==="กลางภาค [20]"&&I&&I!=="-"&&(V=`<div class="mt-1"><span class="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-full border ${I.includes("ไม่ต้อง")||I.includes("ซ่อมแล้ว")?"bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-800":"bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-red-200 dark:border-red-800"}">ซ่อมมั้ย: ${x(I)}</span></div>`);let q=`
                    <tr class="border-b border-gray-200 dark:border-gray-700 last:border-b-0 ${k}">
                        <td class="py-3 px-4 align-middle ${R}">
                            <div>${x(t)}</div>
                            ${V}
                        </td>
                        <td class="py-3 px-4 text-right align-middle">
                            ${y}
                        </td>
                    </tr>
                `;return ge[t]&&(c||t==="ก่อนกลางภาค [25]"||t==="หลังกลางภาค [25]")&&(q+=ge[t].map(G=>!c&&(G.key.includes("กลางภาค [20]")||G.key.includes("ปลายภาค [30]"))?"":He(e,G.label,G.key)).join("")),q}return""}).join(""),fe=e["รวม [100]"]!==void 0&&e["รวม [100]"]!==null?Math.round(Number(e["รวม [100]"])):"-",Ne=e.เกรด!==void 0&&e.เกรด!==null?e.เกรด:"-",se=Ce(Ne),ae=Object.hasOwn(e,"กลางภาค [20]")&&e["กลางภาค [20]"]!==null&&String(e["กลางภาค [20]"]).trim()!=="",oe=ae?e["กลางภาค [20]"]:null,xe=ae?parseFloat(oe):NaN,Qe=Number.isNaN(xe)?"bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600":xe>=12?"chip-grade-4":"chip-grade-0",F=ae?`<span class="summary-pill ${Qe} hidden sm:inline-flex">กลางภาค: ${Le(oe)}/20</span>`:"",De=`
            <details class="summary-score-accordion group bg-white dark:bg-gray-800/80 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden my-6 transition-all duration-200">
                <summary class="bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700/80 transition-colors cursor-pointer list-none select-none">
                    <div class="flex items-center min-w-0 pr-1 sm:pr-2">
                        <div class="summary-header-icon shrink-0">
                            <svg class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <div class="min-w-0">
                            <span class="text-sm sm:text-base font-bold text-gray-900 dark:text-white font-kanit block leading-tight">
                                <span class="sm:hidden">สรุปคะแนน</span>
                                <span class="hidden sm:inline">สรุปคะแนนรายวิชา</span>
                            </span>
                            <span class="text-[10px] sm:text-[11px] text-gray-400 dark:text-gray-500 block leading-tight mt-0.5 truncate">แตะเพื่อดูรายละเอียด</span>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        ${c?`
            <div class="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0">
                ${F}
                <span class="summary-pill chip-total">
                    รวม: ${fe}
                </span>
                <span class="summary-pill ${se.chipClass}">
                    เกรด: ${Ne}
                </span>
            </div>
        `:`
            <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span class="inline-flex items-center justify-center px-2 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                    🔒 เพื่อนดู
                </span>
            </div>
        `}
                        <div class="p-1 text-gray-400 dark:text-gray-500 transition-transform duration-300 group-open:rotate-180 shrink-0">
                            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </summary>
                <div class="border-t border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-800/40">
                    <table class="w-full text-sm sm:text-base">
                        <tbody>
                            ${Oe}
                        </tbody>
                    </table>
                </div>
            </details>
        `,Ze=["กิจกรรม","แบบฝึก","quiz","ท้ายบท","ใบงาน"],_=Ve((e.assignments||[]).filter(t=>t&&t.name&&Ze.some(i=>t.name.toLowerCase().includes(i)))),he=_.filter(t=>{const i=t.score;if(i==null)return!1;const o=String(i).trim().toLowerCase();return o!==""&&o!=="-"&&o!=="ยังไม่ส่ง"}).length,$e=_.length-he,ze=_.length>0?he/_.length*100:0,Ue=ct(_),Ge=`
            <div class="kpi-grid">
                <button type="button" id="show-submitted-btn" class="kpi-card bg-green-50/80 dark:bg-green-950/30 border border-green-200 dark:border-green-800 transition-transform transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer shadow-sm hover:shadow">
                    <div class="text-2xl sm:text-4xl font-extrabold text-green-600 dark:text-green-400 font-kanit">${he}</div>
                    <div class="text-xs sm:text-sm font-medium text-green-800 dark:text-green-300 mt-1">งานที่ส่งแล้ว</div>
                </button>
                <button type="button" id="show-missing-btn" class="kpi-card bg-red-50/80 dark:bg-red-950/30 border ${$e>0?"border-red-300 dark:border-red-700":"border-red-200 dark:border-red-800"} transition-transform transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer shadow-sm hover:shadow">
                    <div class="text-2xl sm:text-4xl font-extrabold text-red-600 dark:text-red-400 font-kanit">${$e}</div>
                    <div class="text-xs sm:text-sm font-medium text-red-800 dark:text-red-300 mt-1">งานที่ค้างส่ง</div>
                </button>
                <div class="kpi-card bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 shadow-sm">
                    <div class="text-2xl sm:text-4xl font-extrabold text-blue-600 dark:text-blue-400 font-kanit">${ze.toFixed(0)}%</div>
                    <div class="text-xs sm:text-sm font-medium text-blue-800 dark:text-blue-300 mt-1">ความสมบูรณ์</div>
                </div>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mb-6 overflow-hidden shadow-inner">
                <div class="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full transition-all duration-700" style="width: ${ze}%"></div>
            </div>
        `,Ee=_.filter(t=>t.name.toLowerCase().includes("quiz"));Ee.sort((t,i)=>{const o=parseInt(t.name.match(/\d+/)?.[0]||0,10),f=parseInt(i.name.match(/\d+/)?.[0]||0,10);return o-f});let Te="";Ee.length>0&&(Te=`
                <figure class="mb-8">
                    <figcaption class="quiz-section-header text-base sm:text-lg font-bold text-left text-gray-900 bg-gray-100 dark:text-white dark:bg-gray-800 rounded-t-xl border-x border-t border-gray-200 dark:border-gray-700 font-kanit">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-purple-500 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                            <path fill-rule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clip-rule="evenodd" />
                        </svg>
                        <span>แบบทดสอบท้ายบท (Quiz)</span>
                    </figcaption>
                    <div class="p-4 sm:p-6 bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-b-xl shadow-sm">
                        <div class="quiz-grid">
                            ${Ee.map(i=>{const o=Fe[i.name]||null,f=i.score,C=f==null?"":String(f).trim(),N=C!==""&&C!=="-"&&C.toLowerCase()!=="ยังไม่ส่ง",E=parseFloat(C),k=N&&Number.isFinite(E)&&E>=8;let R,h,y,V;N?k?(R=`<span class="quiz-score-badge quiz-badge-gold shadow-xs">${c?`⭐ ${x(C)}`:"⭐ ดีเยี่ยม"}</span>`,h="quiz-card-gold hover:shadow-amber-500/10 hover:border-amber-400",y="quiz-text-gold",V=`
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                        `):(R=`<span class="quiz-score-badge text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-900/50 border border-green-200 dark:border-green-800">${c?`${x(C)}`:"ส่งแล้ว ✓"}</span>`,h="border-green-200 dark:border-green-800/80 bg-green-50/40 dark:bg-green-950/20 hover:bg-green-50 dark:hover:bg-green-900/30",y="text-green-600 dark:text-green-400",V=`
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                            </svg>
                        `):(R='<span class="quiz-score-badge text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-900/50 border border-red-200 dark:border-red-800">ยังไม่ทำ</span>',h="border-red-200 dark:border-red-800/80 bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50 dark:hover:bg-red-900/30",y="text-red-600 dark:text-red-400",V=`
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 sm:h-5 sm:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                        </svg>
                    `);const S=`
                        <div class="flex items-center gap-2 min-w-0 pr-1">
                            <div class="p-1 bg-white dark:bg-gray-800 rounded-lg shadow-2xs border border-gray-100 dark:border-gray-700 ${y} shrink-0">
                                ${V}
                            </div>
                            <span class="font-bold text-gray-900 dark:text-white font-kanit group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-xs sm:text-sm truncate leading-tight">${x(i.name)}</span>
                        </div>
                        <div class="shrink-0 ml-1">
                            ${R}
                        </div>`;return o?`<a href="${x(o)}" target="_blank" rel="noopener noreferrer" class="quiz-item-card group rounded-xl border ${h} transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">${S}</a>`:`<div class="quiz-item-card rounded-xl border ${h}">${S}</div>`}).join("")}
                        </div>
                    </div>
                </figure>
            `);let Pe="";if(Object.keys(Ue).length>0){const t=Object.entries(Ue).map(([i,o])=>{const f=o.filter(N=>{const E=N.score;if(E==null)return!0;const k=String(E).trim().toLowerCase();return k===""||k==="-"||k==="ยังไม่ส่ง"}).length,C=f>0?`<span class="chapter-badge px-2 py-0.5 text-xs font-bold bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 rounded-full border border-red-200 dark:border-red-800">ค้าง ${f} งาน</span>`:'<span class="chapter-badge px-2 py-0.5 text-xs font-semibold bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 rounded-full border border-green-200 dark:border-green-800">ครบแล้ว ✓</span>';return`
                    <details class="chapter-details group bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden transition-all duration-300 open:ring-2 open:ring-blue-500/50 open:shadow-md" data-has-missing="${f>0}">
                        <summary class="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <div class="chapter-header-left">
                                <h4 class="font-bold text-gray-800 dark:text-gray-200 font-kanit text-sm sm:text-base">${i}</h4>
                                ${C}
                            </div>
                            <svg class="h-5 w-5 text-gray-400 transition-transform duration-300 group-open:rotate-90 shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" />
                            </svg>
                        </summary>
                        <div class="border-t border-gray-200 dark:border-gray-700">
                            <ul class="divide-y divide-gray-200 dark:divide-gray-700/60">
                                ${o.map(_e).join("")}
                            </ul>
                        </div>
                    </details>
                `}).join("");Pe=`
                <figure class="mt-8">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <figcaption class="text-base sm:text-lg font-bold text-gray-900 dark:text-white font-kanit flex items-center gap-2">
                            <svg class="h-5 w-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <span>รายการงานที่ต้องส่ง</span>
                        </figcaption>
                        <!-- Filter Tabs -->
                        <div class="inline-flex items-center p-1 bg-gray-100 dark:bg-gray-800 rounded-xl text-xs font-semibold self-start sm:self-auto">
                            <button type="button" class="assignment-filter-btn px-3 py-1.5 rounded-lg transition active bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-sm cursor-pointer" data-filter="all">
                                ทั้งหมด (${_.length})
                            </button>
                            <button type="button" class="assignment-filter-btn px-3 py-1.5 rounded-lg transition text-gray-600 dark:text-gray-400 hover:text-red-600 cursor-pointer" data-filter="missing">
                                ค้างส่ง (${$e})
                            </button>
                            <button type="button" class="assignment-filter-btn px-3 py-1.5 rounded-lg transition text-gray-600 dark:text-gray-400 hover:text-green-600 cursor-pointer" data-filter="submitted">
                                ส่งแล้ว (${he})
                            </button>
                        </div>
                    </div>
                    <div id="assignment-accordion-list" class="space-y-3">
                        ${t}
                    </div>
                </figure>
            `}let Se="";if(c&&e.hasOwnProperty("เกรด")){const t=e.เกรด;Se=`
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg ${Ce(t).heroClass} text-white font-bold shadow-xs">
                    <span class="text-[11px] font-medium opacity-90">เกรดเฉลี่ย:</span>
                    <strong class="font-kanit text-sm sm:text-base leading-none">${t}</strong>
                </span>
            `}else c||(Se=`
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 text-xs font-semibold border border-gray-200 dark:border-gray-600 shadow-2xs">
                    <span>🤝 โหมดเพื่อนดู</span>
                </span>
            `);const Ye=c?"":`
            <div class="p-4 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 flex items-start gap-3 shadow-sm">
                <div class="text-2xl select-none">🤝</div>
                <div class="text-xs sm:text-sm">
                    <div class="font-bold flex items-center gap-2">
                        <span>โหมดเพื่อนช่วยเช็คงาน (Peer Assist View)</span>
                        <span class="px-2 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 rounded-full">ปกป้องข้อมูลส่วนตัว</span>
                    </div>
                    <p class="text-blue-700 dark:text-blue-300 mt-1 leading-relaxed">
                        ระบบแสดงคะแนนเก็บ รายการงานค้าง และสถานะการสอบซ่อม เพื่อให้เพื่อนช่วยเตือนกันได้สะดวก<br class="hidden sm:inline">
                        <span class="opacity-80">เกรดและคะแนนสอบทางการจะแสดงเมื่อเจ้าตัวเข้าสู่ระบบด้วยอีเมลโรงเรียน</span>
                    </p>
                </div>
            </div>
        `;l.innerHTML=`
            <div class="student-card-container bg-white dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden anim-card-pop-in" data-student-id="${x(e.id)}">
                <!-- Student Card Header -->
                <div class="student-card-header bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700">
                    <div class="flex-shrink-0 h-12 w-12 sm:h-14 sm:w-14 rounded-2xl flex items-center justify-center bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-md">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 sm:h-7 sm:w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h2 class="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white font-kanit break-words leading-tight">${x(e.name)}</h2>
                        <div class="student-meta-row text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-medium">
                            <span class="inline-flex items-center gap-1 bg-white dark:bg-gray-700 px-2.5 py-0.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-2xs">รหัส: <strong class="text-blue-600 dark:text-blue-400 font-mono">${x(e.id)}</strong></span>
                            ${e.room?`<span class="inline-flex items-center gap-1 bg-white dark:bg-gray-700 px-2.5 py-0.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-2xs">ห้อง: <strong class="text-blue-600 dark:text-blue-400">${x(e.room)}</strong></span>`:""}
                            ${e.ordinal?`<span class="inline-flex items-center gap-1 bg-white dark:bg-gray-700 px-2.5 py-0.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-2xs">เลขที่: <strong class="text-blue-600 dark:text-blue-400">${x(e.ordinal)}</strong></span>`:""}
                            ${Se}
                        </div>
                    </div>
                </div>

                <div class="student-card-body space-y-6">
                    ${Ye}
                    ${Ge}
                    ${De}
                    ${Te}
                    ${Pe}
                </div>

                <div id="edit-controls-container" class="p-4 bg-gray-100 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700 ${de?"":"hidden"}">
                    <button id="save-overrides-btn" data-studentid="${e.id}" class="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105">
                        สร้างโค้ดสำหรับบันทึกการแก้ไข
                    </button>
                </div>
            </div>
        `,document.getElementById("show-submitted-btn")?.addEventListener("click",()=>{const t=_.filter(i=>{const o=i.score;if(o==null)return!1;const f=String(o).trim().toLowerCase();return f!==""&&f!=="-"&&f!=="ยังไม่ส่ง"});Be("submitted",`งานที่ส่งแล้ว (${t.length} รายการ)`,t)}),document.getElementById("show-missing-btn")?.addEventListener("click",()=>{const t=_.filter(i=>{const o=i.score;if(o==null)return!0;const f=String(o).trim().toLowerCase();return f===""||f==="-"||f==="ยังไม่ส่ง"});Be("missing",`งานที่ค้างส่ง (${t.length} รายการ)`,t)});const Ie=document.querySelectorAll(".assignment-filter-btn"),We=document.querySelectorAll(".chapter-details");Ie.forEach(t=>{t.addEventListener("click",()=>{const i=t.dataset.filter;Ie.forEach(o=>{o.classList.remove("bg-white","dark:bg-gray-700","text-blue-600","dark:text-blue-400","shadow-sm"),o.classList.add("text-gray-600","dark:text-gray-400")}),t.classList.add("bg-white","dark:bg-gray-700","text-blue-600","dark:text-blue-400","shadow-sm"),t.classList.remove("text-gray-600","dark:text-gray-400"),We.forEach(o=>{const f=o.dataset.hasMissing==="true",C=o.querySelectorAll(".assignment-item");if(i==="missing")f?(o.classList.remove("hidden"),o.open=!0,C.forEach(N=>{N.classList.toggle("hidden",N.dataset.status!=="missing")})):o.classList.add("hidden");else if(i==="submitted"){let N=0;C.forEach(E=>{const k=E.dataset.status==="submitted";E.classList.toggle("hidden",!k),k&&N++}),N===0?o.classList.add("hidden"):o.classList.remove("hidden")}else o.classList.remove("hidden"),C.forEach(N=>N.classList.remove("hidden"))})})}),document.getElementById("edit-mode-btn")?.addEventListener("click",async()=>{de?(de=!1,ee(e)):await ue(L.currentUser)?le():n.open()}),document.getElementById("save-overrides-btn")?.addEventListener("click",async t=>{const i=t.target.dataset.studentid,o=K.find(k=>k.id===i),f=Me.find(k=>k.id===i);if(!f||!o){alert("Error: Could not find student data to compare.");return}const C={},N=[];let E=!1;if(document.querySelectorAll(".score-input").forEach(k=>{const R=k.dataset.key,h=f[R];let y=k.value;typeof h=="number"&&(y=y===""?null:parseFloat(y),isNaN(y)&&(y=null));const V=h!=null,S=y!=null;(V!==S||V&&S&&y!==h)&&(C[R]=y,E=!0,N.push({timestamp:new Date().toISOString(),student_id:i,student_name:o.name,score_key:R,original_value:h??"N/A",new_value:y??"N/A"}))}),E){let k={};try{const I=Object.assign({})["../data/score-overrides.js"],q=I?await I():null;q?.encryptedScoreOverrides&&q.encryptedScoreOverrides.trim()!==""?k=JSON.parse(ot(q.encryptedScoreOverrides)):q?.scoreOverrides&&typeof q.scoreOverrides=="object"&&(k={...q.scoreOverrides})}catch{console.log("No existing score-overrides.js found or it's empty, creating new one.")}const R={...k};R[i]={...k[i]||{},...C};const h=at(JSON.stringify(R,null,2));H.value=`export const encryptedScoreOverrides = "${h}";`;const y=`timestamp,student_id,student_name,score_key,original_value,new_value
`,V=N.map(S=>[ne(S.timestamp),ne(S.student_id),ne(S.student_name),ne(S.score_key),ne(S.original_value),ne(S.new_value)].join(",")).join(`
`);D.value=y+V,A.open()}else alert("ไม่มีการเปลี่ยนแปลงคะแนน")})}}function _e(r){const u=Fe[r.name]||null,l=r.name.toLowerCase(),s=dt[l]||r.name,g=r.score;let m,n=!1;if(isNaN(parseFloat(g))){n=!!(g&&g.toString().trim()!==""&&g.toString().trim()!=="-"&&g.toString().toLowerCase()!=="ยังไม่ส่ง");const w=n?"text-green-800 bg-green-100 dark:text-green-200 dark:bg-green-900/50 border border-green-200 dark:border-green-800":"text-red-800 bg-red-100 dark:text-red-200 dark:bg-red-900/50 border border-red-200 dark:border-red-800";let A=g||"ยังไม่ส่ง";!n&&l.includes("quiz")&&(A="ขาด"),m=`<span class="px-2.5 py-0.5 text-xs font-semibold ${w} rounded-full">${A}</span>`}else n=!0,parseFloat(g)>=8&&l.includes("quiz")?m=`<span class="inline-flex items-center gap-1 font-mono font-bold quiz-badge-gold px-2 py-0.5 rounded-full text-xs">⭐ ${g}</span>`:m=`<span class="font-mono font-bold text-gray-800 dark:text-gray-200 px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700">${g}</span>`;const b=n?"submitted":"missing",v=`
    <div class="flex-grow min-w-0 pr-4">
        <span class="text-gray-800 dark:text-gray-200 text-sm font-medium">${s}</span>
    </div>
    <div class="flex items-center gap-2.5 flex-shrink-0">
        ${m}
        ${u?`
            <span class="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-800 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/60 transition-colors">
                ทำทันที ↗
            </span>
        `:""}
    </div>
    `;return u?`<li class="assignment-item block" data-status="${b}"><a href="${u}" target="_blank" rel="noopener noreferrer" class="group flex justify-between items-center py-3 px-4 hover:bg-blue-50/50 dark:hover:bg-gray-700/50 transition-colors duration-200">${v}</a></li>`:`<li class="assignment-item flex justify-between items-center py-3 px-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors duration-200" data-status="${b}">${v}</li>`}function Be(r,u,l){const s=`interactive-assignment-modal-${r}`,g=document.getElementById(s);g&&g.remove();const m=`interactive-assignment-content-${r}`,n=`
        <div class="p-3 sm:p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 space-y-3">
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg class="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" /></svg>
                </div>
                <input type="text" id="modal-search-input-${r}" placeholder="ค้นหาชื่องาน..." class="w-full p-2 pl-10 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400">
            </div>
        </div>
    `,b=`
        <div id="${s}" class="modal fixed inset-0 flex items-center justify-center z-[9999] hidden" role="dialog" aria-modal="true" aria-labelledby="modal-title-${s}">
            <div data-modal-overlay class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" aria-hidden="true"></div>
            <div class="modal-container relative bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl m-4 max-h-[90vh] flex flex-col">
                <div class="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <h2 id="modal-title-${s}" class="text-xl font-bold text-gray-900 dark:text-white font-kanit">${u}</h2>
                    <button data-modal-close class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors" aria-label="Close modal">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                ${n}
                <div id="${m}" class="p-4 sm:p-6 flex-grow overflow-y-auto modern-scrollbar">
                    <!-- Assignment list will be rendered here -->
                </div>
            </div>
        </div>
    `,v=document.getElementById("modals-placeholder");if(!v)return;v.insertAdjacentHTML("beforeend",b),document.getElementById(s);const w=document.getElementById(m),A=document.getElementById(`modal-search-input-${r}`),H=()=>{const j=A.value.toLowerCase(),D=l.filter(z=>!j||z.name&&z.name.toLowerCase().includes(j));if(D.length===0)w.innerHTML='<p class="text-center text-gray-500 dark:text-gray-400 py-8">ไม่พบรายการที่ตรงกับคำค้นหา</p>';else{const z=D.map(_e).join("");w.innerHTML=`<ul class="divide-y divide-gray-200 dark:divide-gray-700">${z}</ul>`}};A.addEventListener("input",H),H(),new Re(s).open()}function Ve(r){if(!Array.isArray(r)||r.length===0)return[];const u=(l="")=>{const s=l.toLowerCase(),g=s.includes("mid")||s.includes("ซ่อมแล้วกลางภาค"),m=s.match(/(\d+)/),n=g?998:m?parseInt(m[1],10):999;let b=5;s.includes("กิจกรรม")?b=1:s.includes("ใบงาน")||s.includes("แบบฝึก")?b=2:s.includes("ท้ายบท")?b=3:s.includes("quiz")&&(b=4);const v=s.match(/\d+\.(\d+)/),w=v?parseInt(v[1],10):0;return{chapterNum:n,typeOrder:b,subNum:w}};return[...r].sort((l,s)=>{const g=l?.name||"",m=s?.name||"",n=u(g),b=u(m);return n.chapterNum!==b.chapterNum?n.chapterNum-b.chapterNum:n.typeOrder!==b.typeOrder?n.typeOrder-b.typeOrder:n.subNum!==b.subNum?n.subNum-b.subNum:g.localeCompare(m,"th",{numeric:!0})})}function ct(r){if(!r||r.length===0)return{};const u=r.reduce((s,g)=>{const m=g.name.toLowerCase();if(it.some(b=>b.test(m)))return s;let n;if(m.includes("mid")||m.includes("ซ่อมแล้วกลางภาค"))n="กลางภาค";else if(m.includes("quiz"))n="แบบทดสอบท้ายบท (Quiz)";else{const b=m.match(/(\d+)/);n=b?`บทที่ ${b[1]}`:"อื่นๆ"}return s[n]||(s[n]=[]),s[n].push(g),s},{}),l={};return lt.forEach(s=>{u[s]&&(l[s]=Ve(u[s]))}),Object.keys(u).forEach(s=>{l[s]||(l[s]=Ve(u[s]))}),ye()?.startsWith("2/")&&delete l["บทที่ 5"],delete l["แบบทดสอบท้ายบท (Quiz)"],l}export{ct as groupAssignments,ht as initializeScoreSearch,Ve as sortAssignments};
