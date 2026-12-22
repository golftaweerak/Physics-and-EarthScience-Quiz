import { escapeHtml } from './utils.js';

/**
 * แสดง Notification แคปซูลกระจกฝ้า (Anti-Slop Floating Glass Toast) มุมขวาล่างของหน้าจอ
 * @param {string} title - หัวข้อของแจ้งเตือน
 * @param {string} message - ข้อความรายละเอียด
 * @param {string} _icon - พารามิเตอร์เดิมเพื่อความเข้ากันได้ (ไม่แสดงอีโมจิแล้ว ใช้จุดไฟสถานะแทน)
 * @param {string} type - ประเภท ('success', 'gold', 'warning', 'info', 'error') เพื่อกำหนดสีจุดไฟ
 * @param {object} action - (Optional) ออบเจกต์ปุ่มแอคชั่น { label: string, url: string }
 */
export function showToast(title, message, _icon = '🔔', type = 'success', action = null) {
    let container = document.getElementById('toast-container');

    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed bottom-4 right-4 z-[200] flex flex-col gap-2.5 pointer-events-none';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    let dotClass = 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.75)]';
    if (type === 'success') {
        dotClass = 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]';
    } else if (type === 'error') {
        dotClass = 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]';
    } else if (type === 'gold' || type === 'warning') {
        dotClass = 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]';
    }

    toast.className = 'glass-toast pointer-events-auto rounded-2xl px-4 py-3 flex items-start gap-3 translate-x-8 opacity-0 max-w-[90vw] w-80';

    let actionHtml = '';
    const rawUrl = action?.url ? String(action.url).trim() : '';
    const isSafeUrl = /^(?:\.\/|\.\.\/|\/(?!\/)|https:\/\/)/i.test(rawUrl);
    if (action && action.label && isSafeUrl) {
        actionHtml = `
            <a href="${escapeHtml(rawUrl)}" class="mt-2 inline-block px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-full no-underline shadow-xs">
                ${escapeHtml(String(action.label))}
            </a>
        `;
    }

    toast.innerHTML = `
        <span class="w-2 h-2 rounded-full shrink-0 mt-1.5 ${dotClass}" aria-hidden="true"></span>
        <div class="flex-grow min-w-0">
            <h4 class="font-bold text-sm font-kanit leading-snug text-slate-900 dark:text-slate-100">${escapeHtml(String(title ?? ''))}</h4>
            <p class="text-xs mt-0.5 leading-snug text-slate-600 dark:text-slate-300">${escapeHtml(String(message ?? ''))}</p>
            ${actionHtml}
        </div>
        <button type="button" class="toast-close-btn shrink-0 -mr-1 -mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.1] cursor-pointer" aria-label="ปิดการแจ้งเตือน">✕</button>
    `;

    container.appendChild(toast);

    let dismissed = false;
    let autoTimer = null;
    let removeTimer = null;
    const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        if (autoTimer) clearTimeout(autoTimer);
        toast.classList.add('translate-x-8', 'opacity-0');
        const removeNode = () => {
            if (removeTimer) clearTimeout(removeTimer);
            toast.remove();
            if (container && container.children.length === 0) {
                container.remove();
            }
        };
        toast.addEventListener('transitionend', removeNode, { once: true });
        removeTimer = setTimeout(removeNode, 340);
    };

    const closeBtn = toast.querySelector('.toast-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', dismiss);

    requestAnimationFrame(() => {
        toast.classList.remove('translate-x-8', 'opacity-0');
    });

    autoTimer = setTimeout(dismiss, 4000);

    return toast;
}
