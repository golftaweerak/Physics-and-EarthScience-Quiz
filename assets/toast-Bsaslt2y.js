import{e as l}from"./utils-DEfL2XSd.js";function v(g,b,h="🔔",a="success",s=null){let t=document.getElementById("toast-container");t||(t=document.createElement("div"),t.id="toast-container",t.className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2.5 pointer-events-none",document.body.appendChild(t));const e=document.createElement("div");e.setAttribute("role","status"),e.setAttribute("aria-live","polite");let r="bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.75)]";a==="success"?r="bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]":a==="error"?r="bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]":(a==="gold"||a==="warning")&&(r="bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]"),e.className="glass-toast pointer-events-auto rounded-2xl px-4 py-3 flex items-start gap-3 translate-x-8 opacity-0 max-w-[90vw] w-80";let i="";const d=s?.url?String(s.url).trim():"",f=/^(?:\.\/|\.\.\/|\/(?!\/)|https:\/\/)/i.test(d);s&&s.label&&f&&(i=`
            <a href="${l(d)}" class="mt-2 inline-block px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-full no-underline shadow-xs">
                ${l(String(s.label))}
            </a>
        `),e.innerHTML=`
        <span class="w-2 h-2 rounded-full shrink-0 mt-1.5 ${r}" aria-hidden="true"></span>
        <div class="flex-grow min-w-0">
            <h4 class="font-bold text-sm font-kanit leading-snug text-slate-900 dark:text-slate-100">${l(String(g??""))}</h4>
            <p class="text-xs mt-0.5 leading-snug text-slate-600 dark:text-slate-300">${l(String(b??""))}</p>
            ${i}
        </div>
        <button type="button" class="toast-close-btn shrink-0 -mr-1 -mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.1] cursor-pointer" aria-label="ปิดการแจ้งเตือน">✕</button>
    `,t.appendChild(e);let c=!1,n=null,o=null;const u=()=>{if(c)return;c=!0,n&&clearTimeout(n),e.classList.add("translate-x-8","opacity-0");const x=()=>{o&&clearTimeout(o),e.remove(),t&&t.children.length===0&&t.remove()};e.addEventListener("transitionend",x,{once:!0}),o=setTimeout(x,340)},m=e.querySelector(".toast-close-btn");return m&&m.addEventListener("click",u),requestAnimationFrame(()=>{e.classList.remove("translate-x-8","opacity-0")}),n=setTimeout(u,4e3),e}export{v as showToast};
