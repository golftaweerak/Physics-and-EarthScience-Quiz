import { ModalHandler } from './modal-handler.js';
import { authManager } from './auth-manager.js';
import { isTeacherAccount, verifyDevPassword } from './access-control.js';

/**
 * Initializes the developer tools access functionality.
 * Logged-in teacher accounts bypass the password prompt; otherwise the password
 * is checked strictly against a SHA-256 hash (`VITE_DEV_PASSWORD_HASH`).
 */
export function initializeDevTools() {
    const devToolsLink = document.getElementById('dev-tools-link');
    if (!devToolsLink) return;

    const devPasswordModal = new ModalHandler('dev-password-modal');
    const devPasswordForm = document.getElementById('dev-password-form');
    const devPasswordInput = document.getElementById('dev-password-input');
    const devPasswordError = document.getElementById('dev-password-error');

    if (!devPasswordModal.modal || !devPasswordForm || !devPasswordInput) {
        console.warn("Developer password modal elements not found. Cannot initialize dev tools.");
        return;
    }

    // --- Trigger Listener ---
    devToolsLink.addEventListener('click', async (event) => {
        event.preventDefault();
        if (await isTeacherAccount(authManager.currentUser)) {
            window.location.href = './preview-data.html';
            return;
        }
        if (devPasswordInput) devPasswordInput.value = '';
        if (devPasswordError) devPasswordError.textContent = '';
        devPasswordModal.open(devToolsLink);
    });

    // --- Form Submission Listener ---
    devPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = devPasswordInput.value;
        const allowed = (await isTeacherAccount(authManager.currentUser)) || (await verifyDevPassword(password));
        if (allowed) {
            devPasswordModal.close();
            window.location.href = './preview-data.html';
        } else {
            if (devPasswordError) {
                devPasswordError.textContent = "ต้องเข้าสู่ระบบด้วยบัญชีผู้สอน หรือใส่รหัสผ่านที่ถูกต้อง";
            }
            const modalContent = devPasswordModal.modal?.querySelector('.modal-container');
            if (modalContent) {
                modalContent.classList.add('anim-shake');
                setTimeout(() => modalContent.classList.remove('anim-shake'), 500);
            }
        }
    });
}
