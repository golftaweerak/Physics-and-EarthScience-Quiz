const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/preview-CCVtefOI.js","assets/modal-handler-Cxr1Mig5.js","assets/data-manager-xolq4hmZ.js","assets/preload-helper-CHDy6NdX.js","assets/preload-helper-BuGeFXUN.css","assets/auth-manager-icAHbSys.js","assets/toast-Bsaslt2y.js","assets/utils-DEfL2XSd.js","assets/sub-category-data-Bkbt3HM0.js","assets/image-lightbox-BA_4PGdL.js","assets/component-loader-CRVmbKyK.js","assets/common-init-BcE9B-Wa.js","assets/custom-quiz-handler-Dy6jB765.js","assets/gamification-CFKWtCiv.js","assets/access-control-wabNhR5r.js","assets/animated-icons-D-bkQYje.js","assets/cosmic-starfield-B_6pClKX.js"])))=>i.map(i=>d[i]);
import{_ as l}from"./preload-helper-CHDy6NdX.js";import{e as w}from"./utils-DEfL2XSd.js";import{a as n}from"./auth-manager-icAHbSys.js";import{i as c,v}from"./access-control-wabNhR5r.js";function p(r){const t=document.querySelector("#preview-container")||document.body;t.innerHTML=`
        <div class="mt-8 mx-auto max-w-2xl text-center p-6 bg-red-50 border-l-4 border-red-400 text-red-800 rounded-r-lg shadow-md">
            <h2 class="text-2xl font-bold mb-3">เกิดข้อผิดพลาดร้ายแรง</h2>
            <p class="mb-4">ไม่สามารถแสดงผลหน้าพรีวิวได้ โปรดลองรีเฟรชหน้าอีกครั้ง หรือติดต่อผู้ดูแลระบบ</p>
            <p class="text-xs text-gray-600 bg-gray-100 p-2 rounded border"><strong>Developer Info:</strong> ${w(String(r??""))}</p>
        </div>
    `}async function m(){try{const{initializePreviewPage:r}=await l(async()=>{const{initializePreviewPage:t}=await import("./preview-CCVtefOI.js");return{initializePreviewPage:t}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9]));r()}catch(r){console.error("A critical error occurred while initializing the preview page:",r),p(`Error initializing preview page (preview.js): ${r.message}`)}}function x(r){const t=document.createElement("div");return t.id="preview-data-gate",t.className="container mx-auto px-4 max-w-md",t.style.paddingTop="calc(var(--header-height-offset, 5rem) + 2rem)",t.innerHTML=`
        <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 sm:p-8 text-center font-sarabun">
            <div class="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
            </div>
            <h1 class="text-xl font-bold text-gray-900 dark:text-white font-kanit">เครื่องมือผู้สอนเท่านั้น</h1>
            <p class="text-sm text-gray-600 dark:text-gray-300 mt-2">
                หน้าจัดการและส่งออกข้อมูลข้อสอบ (<span class="font-mono text-xs">preview-data</span>) จำกัดสิทธิ์เฉพาะบัญชีผู้สอนหรือรหัสผ่านผู้พัฒนา
            </p>
            <button type="button" id="preview-gate-login-btn"
                class="mt-5 w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition font-kanit shadow-sm">
                เข้าสู่ระบบด้วยบัญชีผู้สอน
            </button>
            <div class="my-4 flex items-center gap-2 text-xs text-gray-400">
                <div class="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                <span>หรือใช้รหัสผ่านผู้พัฒนา</span>
                <div class="flex-1 h-px bg-gray-200 dark:bg-gray-700"></div>
            </div>
            <form id="preview-gate-pwd-form" class="space-y-3 text-left">
                <label for="preview-gate-pwd-input" class="sr-only">รหัสผ่านผู้พัฒนา</label>
                <input type="password" id="preview-gate-pwd-input" autocomplete="current-password" placeholder="กรอกรหัสผ่านผู้พัฒนา..."
                    class="w-full px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none">
                <p id="preview-gate-error" class="hidden text-xs text-red-600 dark:text-red-400 font-medium"></p>
                <button type="submit"
                    class="w-full py-2.5 px-4 bg-gray-800 hover:bg-gray-900 dark:bg-gray-600 dark:hover:bg-gray-500 text-white font-bold rounded-xl transition text-sm font-kanit">
                    ปลดล็อกเครื่องมือ
                </button>
            </form>
            <a href="./index.html" class="inline-block mt-4 text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline">
                กลับหน้าหลัก
            </a>
        </div>
    `,r.parentNode.insertBefore(t,r),t}async function h(){const r=n.waitForAuthReady();try{const{loadComponent:e}=await l(async()=>{const{loadComponent:o}=await import("./component-loader-CRVmbKyK.js");return{loadComponent:o}},__vite__mapDeps([10,7]));await Promise.all([e("#main_header-placeholder","./components/main_header.html"),e("#footer-placeholder","./components/footer.html"),e("#modals-placeholder","./components/modals_common.html")])}catch(e){console.error("Failed to load core HTML components:",e),p(`Error loading HTML components (component-loader.js): ${e.message}`);return}try{const{initializeCommonComponents:e}=await l(async()=>{const{initializeCommonComponents:o}=await import("./common-init-BcE9B-Wa.js");return{initializeCommonComponents:o}},__vite__mapDeps([11,3,4,1,2,5,6,7,12,8,13,14,15,16]));await e()}catch(e){console.warn("A non-critical error occurred during common component initialization.",e)}const t=document.getElementById("preview-data-shell");if(!(!!t||window.location.pathname.endsWith("preview-data.html"))){await m();return}const g=await r,f=new URLSearchParams(window.location.search),u=!1;let i=!1;const s=async(e=null)=>{i||(i=!0,e?.remove(),t?.classList.remove("hidden"),await m())};if(u||await c(g)){await s();return}const a=x(t);a.querySelector("#preview-gate-login-btn")?.addEventListener("click",()=>{n.login().catch(console.warn)}),a.querySelector("#preview-gate-pwd-form")?.addEventListener("submit",async e=>{e.preventDefault();const o=a.querySelector("#preview-gate-pwd-input"),d=a.querySelector("#preview-gate-error");await v(o?.value||"")?await s(a):d&&(d.textContent="รหัสผ่านผู้พัฒนาไม่ถูกต้อง หรือยังไม่ได้เข้าสู่ระบบด้วยบัญชีผู้สอน",d.classList.remove("hidden"))}),typeof n.onUserChange=="function"&&n.onUserChange(async e=>{!i&&await c(e)&&await s(a)})}document.addEventListener("DOMContentLoaded",h);
