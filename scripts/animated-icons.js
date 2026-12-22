/**
 * Lightweight monochrome animated icons powered by useAnimations Lottie JSONs.
 * Dynamically imports `lottie-web` (SVG renderer only, zero React dependency).
 */

const jsonCache = new Map();
let lottiePromise = null;
let menuToggleAnim = null;
let desiredMenuOpenState = false;

function resolveIconUrl(name) {
    const rawBase = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL)
        ? String(import.meta.env.BASE_URL)
        : (window.location.pathname.includes('/quiz/') ? '../' : './');
    const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    return `${normalizedBase}assets/lottie/${name}.json`;
}

function prefersReducedMotion() {
    try {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
        return false;
    }
}

function loadLottie() {
    if (!lottiePromise) {
        lottiePromise = import('lottie-web').then((m) => m.default || m);
    }
    return lottiePromise;
}

async function fetchIconJson(name) {
    if (jsonCache.has(name)) return jsonCache.get(name);
    const url = resolveIconUrl(name);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load Lottie icon: ${name} (${res.status})`);
    const data = await res.json();
    jsonCache.set(name, data);
    return data;
}

function cloneJson(data) {
    if (typeof structuredClone === 'function') return structuredClone(data);
    return JSON.parse(JSON.stringify(data));
}

function getEndFrame(anim) {
    const total = Number(anim?.totalFrames || 0);
    if (total <= 1) return 0;
    return Math.max(0, Math.floor(total - 1));
}

function applyCurrentColor(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    container.querySelectorAll('svg [stroke]').forEach((node) => {
        const val = node.getAttribute('stroke');
        if (val && val !== 'none') {
            node.style.stroke = 'currentColor';
        }
    });
    container.querySelectorAll('svg [fill]').forEach((node) => {
        const val = node.getAttribute('fill');
        if (val && val !== 'none') {
            node.style.fill = 'currentColor';
        }
    });
}

function ensureThemeColorObserver() {
    if (typeof window === 'undefined' || window.__uaThemeObserverBound) return;
    if (typeof MutationObserver !== 'function' || !document.documentElement) return;
    window.__uaThemeObserverBound = true;

    const observer = new MutationObserver(() => {
        document.querySelectorAll('[data-ua-icon][data-ua-mounted="true"], [data-useanim][data-ua-mounted="true"]').forEach(applyCurrentColor);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

/**
 * Morphs the top-left `menu2` icon between hamburger (false) and close X (true).
 * @param {boolean} isOpen
 */
export function setMenuIconState(isOpen) {
    desiredMenuOpenState = Boolean(isOpen);
    const anim = menuToggleAnim;
    if (!anim) return;

    const endFrame = getEndFrame(anim);
    if (prefersReducedMotion()) {
        anim.goToAndStop(desiredMenuOpenState ? endFrame : 0, true);
        return;
    }

    try {
        anim.setSpeed(1.35);
        anim.setDirection(desiredMenuOpenState ? 1 : -1);
        anim.play();
    } catch (e) {
        anim.goToAndStop(desiredMenuOpenState ? endFrame : 0, true);
    }
}

/**
 * Mounts all `[data-ua-icon]` elements inside `root`.
 * Safe no-op in jsdom / environments without fetch or SVGElement.
 * @param {Document|Element|null} root
 */
export async function initAnimatedIcons(root = document) {
    if (!root || typeof window === 'undefined' || typeof fetch !== 'function' || typeof SVGElement === 'undefined') {
        return;
    }

    const targets = Array.from(root.querySelectorAll('[data-ua-icon], [data-useanim]')).filter(
        (el) => el.dataset.uaMounted !== 'true'
    );
    if (targets.length === 0) return;

    targets.forEach((el) => {
        el.dataset.uaMounted = 'true';
    });

    let lottie;
    try {
        lottie = await loadLottie();
    } catch (e) {
        targets.forEach((el) => {
            el.dataset.uaMounted = 'false';
        });
        console.warn('AnimatedIcons: lottie-web load skipped:', e);
        return;
    }

    await Promise.all(
        targets.map(async (el) => {
            const name = el.dataset.uaIcon || el.dataset.useanim;
            if (!name) return;

            try {
                const rawData = await fetchIconJson(name);
                const role = el.dataset.uaRole || '';
                el.innerHTML = '';

                const anim = lottie.loadAnimation({
                    container: el,
                    renderer: 'svg',
                    loop: false,
                    autoplay: false,
                    animationData: cloneJson(rawData),
                });

                el._uaAnim = anim;
                applyCurrentColor(el);
                if (typeof anim.addEventListener === 'function') {
                    anim.addEventListener('DOMLoaded', () => applyCurrentColor(el));
                }
                ensureThemeColorObserver();

                if (role === 'menu-toggle') {
                    menuToggleAnim = anim;
                    const endFrame = getEndFrame(anim);
                    anim.goToAndStop(desiredMenuOpenState ? endFrame : 0, true);
                    return;
                }

                // Hover/click micro-animation for monochrome nav/utility icons
                const triggerEl = el.closest('a, button') || el;
                const playForward = () => {
                    if (prefersReducedMotion()) return;
                    try {
                        anim.stop();
                        anim.setSpeed(1.25);
                        anim.setDirection(1);
                        anim.play();
                    } catch (e) {
                        // Ignore playback race errors
                    }
                };

                triggerEl.addEventListener('mouseenter', playForward, { passive: true });
                triggerEl.addEventListener('click', playForward, { passive: true });
            } catch (e) {
                el.dataset.uaMounted = 'false';
                console.warn(`AnimatedIcons: failed to mount "${name}":`, e);
            }
        })
    );
}
