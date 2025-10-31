function showConfirmModal(options = {}) {
    const modalId = 'confirm-modal';
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById(modalId + '-overlay');
    const titleEl = document.getElementById(modalId + '-title');
    const messageEl = document.getElementById(modalId + '-message');
    const confirmBtn = document.getElementById(modalId + '-confirm');
    const cancelBtn = document.getElementById(modalId + '-cancel');
    if (!modal) {
        console.error('Confirm modal not found');
        return;
    }
    const closeBtn = modal.querySelector('.confirm-modal-close');

    if (!modal) {
        console.error('Confirm modal not found');
        return;
    }

    // Set custom content
    if (options.title) titleEl.textContent = options.title;
    if (options.message) {
        // Support HTML formatting in message
        if (options.isHtml) {
            messageEl.innerHTML = options.message;
        } else {
            messageEl.textContent = options.message;
        }
    }
    if (options.confirmText) confirmBtn.textContent = options.confirmText;
    if (options.cancelText) cancelBtn.textContent = options.cancelText;

    // Show modal
    modal.classList.add('active');
    overlay.classList.add('active');

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Close function
    function closeModal() {
        modal.classList.remove('active');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        
        // Cleanup event listeners
        confirmBtn.removeEventListener('click', handleConfirm);
        cancelBtn.removeEventListener('click', handleCancel);
        closeBtn.removeEventListener('click', handleCancel);
        overlay.removeEventListener('click', handleCancel);
    }

    // Handle confirm
    function handleConfirm() {
        if (options.onConfirm && typeof options.onConfirm === 'function') {
            options.onConfirm();
        }
        closeModal();
    }

    // Handle cancel
    function handleCancel() {
        if (options.onCancel && typeof options.onCancel === 'function') {
            options.onCancel();
        }
        closeModal();
    }

    // Attach event listeners
    confirmBtn.addEventListener('click', handleConfirm);
    cancelBtn.addEventListener('click', handleCancel);
    closeBtn.addEventListener('click', handleCancel);
    overlay.addEventListener('click', handleCancel);
}

// Make it globally available
window.showConfirmModal = showConfirmModal;