/**
 * A reusable class to manage accessible modal dialogs with smooth animations.
 *
 * Features:
 * - Toggles visibility with CSS transitions.
 * - Traps focus within the modal.
 * - Closes on 'Escape' key press.
 * - Closes on backdrop click.
 * - Disables body scroll when open.
 * - Restores focus to the trigger element on close.
 * - Prevents state issues from rapid clicks.
 */
const modalRegistry = new Map();
const openModalStack = [];

function pruneDisconnectedModals() {
    let pruned = false;
    for (let i = openModalStack.length - 1; i >= 0; i--) {
        const entry = openModalStack[i];
        if (!entry || !entry.modal || !entry.modal.isConnected || !entry.isOpen) {
            openModalStack.splice(i, 1);
            pruned = true;
        }
    }
    if (pruned && openModalStack.length === 0) {
        document.body.style.overflow = "";
    }
}

export class ModalHandler {
    /**
     * @param {string} modalId The ID of the modal element.
     * @param {{ closeOnBackdropClick?: boolean, closeOnEscape?: boolean }} [options]
     */
    constructor(modalId, options = {}) {
        const normalizedOptions = {
            closeOnBackdropClick: options.closeOnBackdropClick !== false,
            closeOnEscape: options.closeOnEscape !== false,
        };
        const existing = modalRegistry.get(modalId);
        if (existing && existing.modal && existing.modal.isConnected) {
            if (options.closeOnBackdropClick !== undefined) {
                existing.options.closeOnBackdropClick = normalizedOptions.closeOnBackdropClick;
            }
            if (options.closeOnEscape !== undefined) {
                existing.options.closeOnEscape = normalizedOptions.closeOnEscape;
            }
            return existing;
        }

        this.modalId = modalId;
        this.options = normalizedOptions;
        this.modal = document.getElementById(modalId);

        // Bind methods before early return so lazy resolution in open() keeps valid handlers.
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.open = this.open.bind(this);
        this.close = this.close.bind(this);

        this.isAnimating = false;
        this.isOpen = false;
        this.pendingClose = false;
        this.triggerElement = null; // The element that opened the modal
        this.modalContainer = null;

        if (!this.modal) {
            console.warn(`[ModalHandler] Modal element "#${modalId}" is not present on this page.`);
            return;
        }

        this._initializeModal();
    }

    _initializeModal() {
        modalRegistry.set(this.modalId, this);

        // Find the container that has the transition classes
        this.modalContainer = this.modal.querySelector('.modal-container');
        if (!this.modalContainer) {
            console.warn(`Modal with id "${this.modalId}" is missing a .modal-container child. Transitions might not work correctly.`);
            this.modalContainer = this.modal; // Fallback to the modal itself
        }

        if (!this.modal.dataset.modalHandlerBound) {
            this.modal.dataset.modalHandlerBound = 'true';
            // Add event listeners
            const closeButtons = this.modal.querySelectorAll("[data-modal-close]");
            closeButtons.forEach((btn) => btn.addEventListener("click", this.close));
            // Updated to handle a separate overlay div for backdrop clicks
            this.modal.addEventListener("click", (e) => {
                if (!this.options.closeOnBackdropClick) return;
                // Close if the click is on the modal's immediate background (the flex container) or on a specific overlay element.
                if (e.target === this.modal || e.target.hasAttribute('data-modal-overlay')) {
                    this.close();
                }
            });
        }
    }

    /**
     * Opens the modal with a fade-in and scale-up animation.
     * @param {HTMLElement} [triggerElement] - The element that triggered the modal opening.
     */
    open(triggerElement = null) {
        // Fallback: If the modal wasn't found during construction (race condition), try fetching it now.
        if (!this.modal || !this.modal.isConnected) {
            this.modal = document.getElementById(this.modalId);
            if (this.modal) {
                this._initializeModal();
            }
        }

        if (!this.modal || this.isOpen || this.isAnimating) return;

        this.isOpen = true;
        this.isAnimating = true;
        this.pendingClose = false;
        this.triggerElement = triggerElement || document.activeElement;

        pruneDisconnectedModals();
        if (!openModalStack.includes(this)) {
            openModalStack.push(this);
        }

        document.body.style.overflow = "hidden";
        this.modal.classList.remove("hidden");

        // Force reflow to ensure the 'hidden' class removal is processed before adding 'is-open'
        void this.modal.offsetWidth;
        this.modal.classList.add("is-open");

        document.addEventListener("keydown", this.handleKeyDown);

        // Check if transitions are enabled
        const style = window.getComputedStyle(this.modalContainer || this.modal);
        const hasTransition = style.transitionDuration !== '0s' && style.transitionProperty !== 'none';

        let safetyTimeout = null;

        // Wait for the animation to finish before setting focus
        const onOpenEnd = () => {
            if (!this.isAnimating) return;
            this.isAnimating = false;
            if (safetyTimeout) clearTimeout(safetyTimeout);
            this.modal.querySelector('.modal-container')?.removeEventListener('transitionend', onOpenEnd);
            if (this.pendingClose) {
                this.pendingClose = false;
                this.close();
                return;
            }
            this.setFocus();
        };

        if (!hasTransition) {
            onOpenEnd();
        } else {
            safetyTimeout = setTimeout(onOpenEnd, 500); // Safety fallback
            this.modal.querySelector('.modal-container')?.addEventListener('transitionend', onOpenEnd, { once: true });
        }
    }

    /**
     * Closes the modal with a fade-out and scale-down animation.
     */
    close() {
        if (!this.isOpen) return;
        if (this.isAnimating) {
            this.pendingClose = true;
            return;
        }

        this.pendingClose = false;
        this.isAnimating = true;
        // Force reflow
        void this.modal.offsetWidth;
        this.modal.classList.remove("is-open");

        // Check if transitions are enabled
        const style = window.getComputedStyle(this.modalContainer || this.modal);
        const hasTransition = style.transitionDuration !== '0s' && style.transitionProperty !== 'none';

        let safetyTimeout = null;

        // Wait for the animation to finish before hiding the modal completely
        const onCloseEnd = () => {
            if (!this.isAnimating) return;
            this.modal.classList.add("hidden");

            const stackIdx = openModalStack.lastIndexOf(this);
            if (stackIdx !== -1) {
                openModalStack.splice(stackIdx, 1);
            }
            this.isAnimating = false;
            this.isOpen = false;
            pruneDisconnectedModals();
            if (openModalStack.length === 0) {
                document.body.style.overflow = "";
            }
            document.removeEventListener("keydown", this.handleKeyDown);

            if (this.triggerElement && this.triggerElement.isConnected && typeof this.triggerElement.focus === "function") {
                this.triggerElement.focus();
            }

            if (safetyTimeout) clearTimeout(safetyTimeout);
            this.modal.querySelector('.modal-container')?.removeEventListener('transitionend', onCloseEnd);
        };

        if (!hasTransition) {
            onCloseEnd();
            return;
        }

        safetyTimeout = setTimeout(onCloseEnd, 500); // Safety fallback
        this.modal.querySelector('.modal-container')?.addEventListener('transitionend', onCloseEnd, { once: true });
    }

    _getFocusableElements() {
        const focusableSelector = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
        return Array.from(this.modal.querySelectorAll(focusableSelector))
            .filter(el => el.offsetParent !== null); // Ensure elements are visible
    }

    /**
     * Sets up and moves focus into the modal.
     */
    setFocus() {
        const focusableElements = this._getFocusableElements();
        const autofocusEl = this.modal.querySelector("[data-modal-autofocus]");

        this.firstFocusableElement = focusableElements[0];
        this.lastFocusableElement = focusableElements[focusableElements.length - 1];

        if (autofocusEl && focusableElements.includes(autofocusEl)) {
            autofocusEl.focus();
        } else if (this.firstFocusableElement) {
            this.firstFocusableElement.focus();
        } else {
            // Make modal focusable if it has no focusable children
            this.modal.setAttribute("tabindex", "-1");
            this.modal.focus();
        }
    }

    /**
     * Handles keydown events for accessibility (Escape key and focus trapping).
     * @param {KeyboardEvent} e
     */
    handleKeyDown(e) {
        pruneDisconnectedModals();
        if (openModalStack[openModalStack.length - 1] !== this) {
            return;
        }

        if (e.key === "Escape") {
            if (this.options.closeOnEscape) {
                this.close();
            }
            return;
        }

        if (e.key !== "Tab") return;

        const focusableElements = this._getFocusableElements();
        if (focusableElements.length === 0) return;

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
            if (document.activeElement === firstEl || !this.modal.contains(document.activeElement)) {
                lastEl.focus();
                e.preventDefault();
            }
        } else {
            if (document.activeElement === lastEl || !this.modal.contains(document.activeElement)) {
                firstEl.focus();
                e.preventDefault();
            }
        }
    }
}
