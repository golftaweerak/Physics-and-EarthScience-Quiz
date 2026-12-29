/**
 * Tap-to-Zoom native <dialog> lightbox for quiz/review/preview diagrams
 * with Vanilla Pointer Events gestures (double-tap 250%, 2-finger pinch 100%-400%,
 * bounded 1-finger pan, swipe-down to close at 100%), choice-safe zoom triggers,
 * Paper Mat contrast toggle (white/dark), remedial anti-save guard, and KaTeX
 * horizontal scroll hints.
 */

export const LIGHTBOX_MIN_SCALE = 1;
export const LIGHTBOX_MAX_SCALE = 4;
export const LIGHTBOX_DOUBLE_TAP_SCALE = 2.5;

let lbScale = 1;
let lbX = 0;
let lbY = 0;
let lbDarkMat = false;
let lbLastTapTime = 0;
let lbLastTapX = 0;
let lbLastTapY = 0;
let lbActivePointers = new Map();
let lbPinchStartDist = 0;
let lbPinchStartScale = 1;
let lbPanStartX = 0;
let lbPanStartY = 0;
let lbPanOriginX = 0;
let lbPanOriginY = 0;
let lbSwipeStartX = 0;
let lbSwipeStartY = 0;
let lbIsSwiping = false;

/**
 * Clamps zoom scale into [1, 4] rounded to 2 decimals.
 * @param {number} scale
 * @returns {number}
 */
export function clampLightboxScale(scale) {
    const num = Number(scale);
    if (!Number.isFinite(num)) return LIGHTBOX_MIN_SCALE;
    return Math.round(Math.min(LIGHTBOX_MAX_SCALE, Math.max(LIGHTBOX_MIN_SCALE, num)) * 100) / 100;
}

/**
 * Clamps pan offsets so the scaled image cannot be dragged off-stage.
 * @param {object} params
 * @returns {{x: number, y: number}}
 */
export function clampLightboxPan({
    x = 0,
    y = 0,
    scale = 1,
    stageWidth = 0,
    stageHeight = 0,
    contentWidth = 0,
    contentHeight = 0,
} = {}) {
    if (scale <= LIGHTBOX_MIN_SCALE) return { x: 0, y: 0 };
    const maxX = Math.max(0, (contentWidth * scale - stageWidth) / 2);
    const maxY = Math.max(0, (contentHeight * scale - stageHeight) / 2);
    return {
        x: Math.round(Math.min(maxX, Math.max(-maxX, x))) || 0,
        y: Math.round(Math.min(maxY, Math.max(-maxY, y))) || 0,
    };
}

/**
 * Returns true if a downward single-finger swipe at 100% scale should dismiss the lightbox.
 * @param {{scale?: number, dx?: number, dy?: number}} params
 * @returns {boolean}
 */
export function shouldSwipeCloseLightbox({ scale = 1, dx = 0, dy = 0 } = {}) {
    return scale <= 1.02 && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4;
}

function isRemedialModeActive() {
    if (typeof document === 'undefined') return false;
    const badge = document.getElementById('remedial-proctor-badge');
    return Boolean(badge && !badge.classList.contains('hidden'));
}

function getPointerDistance(p1, p2) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.hypot(dx, dy);
}

function applyTransform(extraY = 0, animate = false) {
    const surface = document.getElementById('image-lightbox-surface');
    const readout = document.getElementById('image-lightbox-zoom-reset-btn');
    const zoomOutBtn = document.getElementById('image-lightbox-zoom-out-btn');
    const zoomInBtn = document.getElementById('image-lightbox-zoom-in-btn');

    if (surface) {
        surface.style.transition = animate
            ? 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease'
            : 'background-color 0.2s ease';
        surface.style.transform = `translate3d(${lbX}px, ${lbY + extraY}px, 0px) scale(${lbScale})`;
    }
    if (readout) {
        readout.textContent = `${Math.round(lbScale * 100)}%`;
    }
    if (zoomOutBtn) zoomOutBtn.disabled = lbScale <= LIGHTBOX_MIN_SCALE + 0.01;
    if (zoomInBtn) zoomInBtn.disabled = lbScale >= LIGHTBOX_MAX_SCALE - 0.01;
}

function clampCurrentPan() {
    const stage = document.getElementById('image-lightbox-stage');
    const surface = document.getElementById('image-lightbox-surface');
    if (!stage || !surface) return;
    const clamped = clampLightboxPan({
        x: lbX,
        y: lbY,
        scale: lbScale,
        stageWidth: stage.clientWidth || 360,
        stageHeight: stage.clientHeight || 480,
        contentWidth: surface.offsetWidth || 300,
        contentHeight: surface.offsetHeight || 220,
    });
    lbX = clamped.x;
    lbY = clamped.y;
}

function setZoom(nextScale, animate = true) {
    lbScale = clampLightboxScale(nextScale);
    if (lbScale <= LIGHTBOX_MIN_SCALE) {
        lbX = 0;
        lbY = 0;
    } else {
        clampCurrentPan();
    }
    applyTransform(0, animate);
}

function applyPaperMat() {
    const surface = document.getElementById('image-lightbox-surface');
    const toggleBtn = document.getElementById('image-lightbox-bg-toggle-btn');
    if (surface) {
        surface.className = lbDarkMat
            ? 'rounded-xl bg-slate-900 border border-slate-700 p-2 sm:p-3 shadow-2xl will-change-transform origin-center'
            : 'rounded-xl bg-white/95 border border-transparent p-2 sm:p-3 shadow-2xl will-change-transform origin-center';
    }
    if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(lbDarkMat));
        toggleBtn.title = lbDarkMat ? 'สลับเป็นพื้นหลังสีขาว' : 'สลับเป็นพื้นหลังสีเข้ม';
        toggleBtn.className = lbDarkMat
            ? 'inline-flex items-center justify-center w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-500 text-amber-300 border border-indigo-400 ring-2 ring-indigo-400/50 transition-colors cursor-pointer'
            : 'inline-flex items-center justify-center w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-700 transition-colors cursor-pointer';
        toggleBtn.innerHTML = lbDarkMat
            ? `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>`
            : `<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>`;
    }
}

/**
 * Determines whether an <img> element should receive tap-to-zoom enhancement.
 * Allows images inside MCQ choice buttons (.option-btn / .option-checkbox-wrapper)
 * so they get the choice-safe corner zoom badge.
 * @param {HTMLImageElement} img
 * @returns {boolean}
 */
export function isZoomableImage(img) {
    if (!img || img.tagName !== 'IMG') return false;
    if (img.classList.contains('no-zoom')) return false;
    if (typeof img.closest === 'function') {
        if (img.closest('.no-zoom, dialog, a, .sim-embed-card')) return false;
        const btn = img.closest('button');
        if (btn && !btn.classList.contains('option-btn')) return false;
    }
    if (img.naturalWidth > 0 && img.naturalWidth < 60 && img.naturalHeight > 0 && img.naturalHeight < 60) {
        return false;
    }
    return true;
}

function ensureImageLightboxDialog() {
    let dialog = document.getElementById('image-lightbox-dialog');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'image-lightbox-dialog';
    dialog.className = 'image-lightbox-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'image-lightbox-title');

    dialog.innerHTML = `
        <header class="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 border-b border-gray-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 shrink-0">
            <h1 id="image-lightbox-title" class="text-sm sm:text-base font-extrabold font-kanit text-gray-900 dark:text-white truncate min-w-0 flex-1">🔍 ขยายรูปประกอบ</h1>
            <div class="flex items-center gap-2 shrink-0">
                <button type="button" id="image-lightbox-bg-toggle-btn" aria-pressed="false" aria-label="สลับพื้นหลังรูปภาพ สว่าง/มืด" title="สลับเป็นพื้นหลังสีเข้ม"
                    class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-700 transition-colors cursor-pointer">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.364-6.364-1.414 1.414M7.05 16.95l-1.414 1.414m12.728 0-1.414-1.414M7.05 7.05 5.636 5.636M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/>
                    </svg>
                </button>
                <button type="button" id="image-lightbox-close-btn" autofocus aria-label="ปิดหน้าต่างขยายรูป"
                    class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-gray-100 hover:bg-rose-600 hover:text-white dark:bg-slate-800 dark:hover:bg-rose-600 text-gray-700 dark:text-slate-200 border border-gray-200/80 dark:border-slate-700 transition-colors cursor-pointer font-bold">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/>
                    </svg>
                </button>
            </div>
        </header>

        <div id="image-lightbox-stage" class="relative flex-1 w-full overflow-hidden flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-3 sm:p-6 select-none" style="touch-action: none;">
            <div id="image-lightbox-surface" class="rounded-xl bg-white/95 border border-transparent p-2 sm:p-3 shadow-2xl will-change-transform origin-center" style="transform: translate3d(0px, 0px, 0px) scale(1);">
                <img id="image-lightbox-img" alt="รูปประกอบขยายเต็มจอ" draggable="false" class="block max-w-[90vw] max-h-[68dvh] w-auto h-auto object-contain pointer-events-none select-none rounded-lg" />
            </div>
        </div>

        <footer class="px-4 py-2.5 sm:px-5 border-t border-gray-200/80 dark:border-slate-700/80 bg-gray-50 dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
            <span class="text-[11px] text-gray-600 dark:text-slate-400 text-center">แตะ 2 ครั้งซูม 250% • ถ่าง 2 นิ้วซูม 100–400% • ปัดลงเพื่อปิด</span>
            <div class="inline-flex items-center gap-1 p-1 rounded-full bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-sm" role="group" aria-label="ควบคุมระดับการซูมรูป">
                <button type="button" id="image-lightbox-zoom-out-btn" aria-label="ซูมออก"
                    class="w-10 h-10 rounded-full inline-flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 transition-all disabled:opacity-40 cursor-pointer font-bold text-lg">−</button>
                <button type="button" id="image-lightbox-zoom-reset-btn" aria-label="รีเซ็ตขนาดซูมเป็น 100 เปอร์เซ็นต์"
                    class="min-w-[3.75rem] px-3 h-10 rounded-full text-xs font-bold font-kanit tabular-nums text-blue-600 dark:text-cyan-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">100%</button>
                <button type="button" id="image-lightbox-zoom-in-btn" aria-label="ซูมเข้า"
                    class="w-10 h-10 rounded-full inline-flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 active:scale-95 transition-all disabled:opacity-40 cursor-pointer font-bold text-lg">+</button>
            </div>
        </footer>
    `;

    document.body.appendChild(dialog);

    const closeBtn = dialog.querySelector('#image-lightbox-close-btn');
    const bgToggleBtn = dialog.querySelector('#image-lightbox-bg-toggle-btn');
    const zoomOutBtn = dialog.querySelector('#image-lightbox-zoom-out-btn');
    const zoomResetBtn = dialog.querySelector('#image-lightbox-zoom-reset-btn');
    const zoomInBtn = dialog.querySelector('#image-lightbox-zoom-in-btn');
    const stage = dialog.querySelector('#image-lightbox-stage');

    if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());

    if (bgToggleBtn) {
        bgToggleBtn.addEventListener('click', () => {
            lbDarkMat = !lbDarkMat;
            applyPaperMat();
        });
    }

    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => setZoom(lbScale - 0.5, true));
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => setZoom(1, true));
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => setZoom(lbScale + 0.5, true));

    // Remedial anti-save / anti-contextmenu guard inside lightbox
    dialog.addEventListener('contextmenu', (e) => {
        if (isRemedialModeActive()) {
            e.preventDefault();
        }
    });
    dialog.addEventListener('dragstart', (e) => {
        if (isRemedialModeActive()) {
            e.preventDefault();
        }
    });

    // Pointer Events Gesture Engine (Double-Tap, 2-Finger Pinch, Pan, Swipe-Down)
    if (stage) {
        stage.addEventListener('pointerdown', (e) => {
            if (e.button && e.button !== 0) return;
            try { stage.setPointerCapture?.(e.pointerId); } catch (_) {}
            lbActivePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (lbActivePointers.size === 2) {
                const pts = Array.from(lbActivePointers.values());
                lbPinchStartDist = Math.max(10, getPointerDistance(pts[0], pts[1]));
                lbPinchStartScale = lbScale;
                lbIsSwiping = false;
                return;
            }

            if (lbActivePointers.size === 1) {
                const now = Date.now();
                const distFromLast = Math.hypot(e.clientX - lbLastTapX, e.clientY - lbLastTapY);
                if (now - lbLastTapTime <= 300 && distFromLast < 30) {
                    lbLastTapTime = 0;
                    if (lbScale <= 1.05) {
                        const rect = stage.getBoundingClientRect();
                        const cx = rect.left + rect.width / 2;
                        const cy = rect.top + rect.height / 2;
                        lbScale = LIGHTBOX_DOUBLE_TAP_SCALE;
                        lbX = -(e.clientX - cx) * (LIGHTBOX_DOUBLE_TAP_SCALE - 1);
                        lbY = -(e.clientY - cy) * (LIGHTBOX_DOUBLE_TAP_SCALE - 1);
                        clampCurrentPan();
                    } else {
                        lbScale = LIGHTBOX_MIN_SCALE;
                        lbX = 0;
                        lbY = 0;
                    }
                    applyTransform(0, true);
                    lbIsSwiping = false;
                    return;
                }

                lbLastTapTime = now;
                lbLastTapX = e.clientX;
                lbLastTapY = e.clientY;
                lbPanStartX = e.clientX;
                lbPanStartY = e.clientY;
                lbPanOriginX = lbX;
                lbPanOriginY = lbY;
                lbSwipeStartX = e.clientX;
                lbSwipeStartY = e.clientY;
                lbIsSwiping = lbScale <= 1.02;
            }
        });

        stage.addEventListener('pointermove', (e) => {
            if (!lbActivePointers.has(e.pointerId)) return;
            lbActivePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (lbActivePointers.size === 2) {
                const pts = Array.from(lbActivePointers.values());
                const dist = getPointerDistance(pts[0], pts[1]);
                if (lbPinchStartDist > 0) {
                    lbScale = clampLightboxScale(lbPinchStartScale * (dist / lbPinchStartDist));
                    clampCurrentPan();
                    applyTransform(0, false);
                }
                return;
            }

            if (lbActivePointers.size === 1) {
                if (lbScale > 1.02) {
                    lbX = lbPanOriginX + (e.clientX - lbPanStartX);
                    lbY = lbPanOriginY + (e.clientY - lbPanStartY);
                    clampCurrentPan();
                    applyTransform(0, false);
                } else if (lbIsSwiping) {
                    const dy = e.clientY - lbSwipeStartY;
                    if (dy > 0) {
                        applyTransform(dy * 0.45, false);
                    }
                }
            }
        });

        const onPointerEnd = (e) => {
            const wasSingleSwipe = lbActivePointers.size === 1 && lbIsSwiping;
            const dx = e.clientX - lbSwipeStartX;
            const dy = e.clientY - lbSwipeStartY;
            lbActivePointers.delete(e.pointerId);
            if (lbActivePointers.size < 2) {
                lbPinchStartDist = 0;
            }
            if (wasSingleSwipe) {
                lbIsSwiping = false;
                if (shouldSwipeCloseLightbox({ scale: lbScale, dx, dy })) {
                    dialog.close();
                    return;
                }
                applyTransform(0, true);
            }
        };
        stage.addEventListener('pointerup', onPointerEnd);
        stage.addEventListener('pointercancel', onPointerEnd);

        // Desktop mouse-wheel zoom
        stage.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.25 : -0.25;
            setZoom(lbScale + delta, false);
        }, { passive: false });
    }

    // Safari fallback for closedby="any" light dismiss
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => {
            pressedOutside = isOutside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && isOutside(e)) {
                dialog.close();
            }
        });
    }

    dialog.addEventListener('close', () => {
        dialog.returnValue = '';
        lbActivePointers.clear();
        lbIsSwiping = false;
        lbPinchStartDist = 0;
        lbScale = LIGHTBOX_MIN_SCALE;
        lbX = 0;
        lbY = 0;
        applyTransform(0, false);
    });

    return dialog;
}

/**
 * Closes the image lightbox dialog if currently open.
 * Called by the Remedial Split-Screen Blocking Overlay so a top-layer dialog
 * cannot cover the violation warning.
 */
export function closeImageLightbox() {
    if (typeof document === 'undefined') return;
    const dialog = document.getElementById('image-lightbox-dialog');
    if (dialog && dialog.open) {
        dialog.close();
    }
}

/**
 * Opens the native fullscreen lightbox modal for the given image element or URL.
 * @param {HTMLImageElement|string} imgOrSrc
 * @param {string} [altText='']
 * @returns {boolean}
 */
export function openImageLightbox(imgOrSrc, altText = '') {
    const src = typeof imgOrSrc === 'string' ? imgOrSrc : (imgOrSrc?.currentSrc || imgOrSrc?.src || '');
    if (!src) return false;

    const resolvedAlt = altText || (typeof imgOrSrc !== 'string' ? imgOrSrc?.alt : '') || '';
    const dialog = ensureImageLightboxDialog();
    const titleEl = dialog.querySelector('#image-lightbox-title');
    const imgEl = dialog.querySelector('#image-lightbox-img');

    if (titleEl) {
        titleEl.textContent = resolvedAlt.trim() ? `🔍 ${resolvedAlt.trim()}` : '🔍 ขยายรูปประกอบ';
    }
    if (imgEl) {
        imgEl.src = src;
        imgEl.alt = resolvedAlt.trim() || 'รูปประกอบขยายเต็มจอ';
    }

    lbScale = LIGHTBOX_MIN_SCALE;
    lbX = 0;
    lbY = 0;
    applyPaperMat();
    applyTransform(0, false);

    if (!dialog.open) {
        dialog.showModal();
    }
    return true;
}

/**
 * Wraps eligible images inside a container with a tap-to-zoom trigger badge.
 * Images inside MCQ choice buttons receive a choice-safe corner badge that stops
 * event propagation so users never accidentally submit an answer when zooming.
 * Safe to call repeatedly (idempotent via data-zoom-enhanced).
 * @param {HTMLElement} container
 */
export function enhanceZoomableImages(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;

    const images = container.querySelectorAll('img');
    images.forEach((img) => {
        if (img.dataset.zoomEnhanced === 'true') return;
        if (!isZoomableImage(img)) return;
        if (!img.parentNode) return;

        img.dataset.zoomEnhanced = 'true';
        const inChoice = Boolean(
            typeof img.closest === 'function' && img.closest('.option-btn, .option-checkbox-wrapper')
        );

        if (inChoice) {
            // Choice-image safe mode: ONLY corner icon opens lightbox; tapping image selects choice.
            const wrap = document.createElement('span');
            wrap.className = 'zoomable-img-wrap zoomable-choice-wrap relative inline-block max-w-full my-1.5';

            const badge = document.createElement('span');
            badge.setAttribute('role', 'button');
            badge.tabIndex = 0;
            badge.className = 'zoomable-choice-badge';
            badge.setAttribute('aria-label', 'ขยายรูปในตัวเลือกเต็มจอ');
            badge.title = 'ขยายรูป';
            badge.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path stroke-linecap="round" d="m20 20-3.5-3.5M11 8v6M8 11h6"/></svg>`;

            img.parentNode.insertBefore(wrap, img);
            wrap.appendChild(img);
            wrap.appendChild(badge);

            const stopAndOpen = (e) => {
                e.preventDefault();
                e.stopPropagation();
                openImageLightbox(img, img.alt);
            };
            badge.addEventListener('pointerdown', (e) => e.stopPropagation());
            badge.addEventListener('mousedown', (e) => e.stopPropagation());
            badge.addEventListener('click', stopAndOpen);
            badge.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    stopAndOpen(e);
                }
            });
            return;
        }

        // Standard diagram mode (question, hint, feedback, review, preview)
        img.classList.add('cursor-zoom-in');
        img.tabIndex = 0;
        const baseAlt = img.alt || 'รูปประกอบโจทย์';
        img.setAttribute('aria-label', `${baseAlt} (แตะเพื่อขยายเต็มจอ)`);

        const wrap = document.createElement('div');
        wrap.className = 'zoomable-img-wrap relative inline-block max-w-full mx-auto my-3 group';

        const badge = document.createElement('button');
        badge.type = 'button';
        badge.className = 'zoomable-img-badge';
        badge.setAttribute('aria-label', 'ขยายรูปเต็มจอ');
        badge.textContent = '🔍 แตะเพื่อขยาย';

        img.parentNode.insertBefore(wrap, img);
        wrap.appendChild(img);
        wrap.appendChild(badge);

        const open = (e) => {
            e.preventDefault();
            e.stopPropagation();
            openImageLightbox(img, img.alt);
        };

        img.addEventListener('click', open);
        badge.addEventListener('click', open);
        img.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                open(e);
            }
        });
    });
}

/**
 * Detects horizontally overflowing .katex-display blocks and applies right-edge
 * scroll hint shadow classes.
 * @param {HTMLElement} container
 */
export function enhanceScrollableMath(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;

    const blocks = container.querySelectorAll('.katex-display');
    if (blocks.length === 0) return;

    const measure = () => {
        blocks.forEach((el) => {
            const isOverflowing = el.scrollWidth > el.clientWidth + 4;
            el.classList.toggle('katex-is-overflowing', isOverflowing);
            if (!isOverflowing) {
                el.classList.remove('katex-scrolled-end');
                return;
            }
            const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
            el.classList.toggle('katex-scrolled-end', atEnd);

            if (el.dataset.scrollHintBound !== 'true') {
                el.dataset.scrollHintBound = 'true';
                el.addEventListener('scroll', () => {
                    const reachedEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
                    el.classList.toggle('katex-scrolled-end', reachedEnd);
                }, { passive: true });
            }
        });
    };

    measure();
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(measure);
    }
}
