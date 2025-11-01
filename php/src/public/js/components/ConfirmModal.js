window.showConfirmModal = function(options = {}) {
    const {
        title = 'Konfirmasi',
        message = 'Apakah Anda yakin?',
        isHtml = false,
        onConfirm = () => {},
        onCancel = () => {},
        confirmText = 'Konfirmasi',
        cancelText = 'Batal',
        confirmBtnClass = 'button-solid-red',
        showCancel = true 
    } = options;

    const modalId = 'confirm-modal';
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById(modalId + '-overlay');
    const titleEl = document.getElementById(modalId + '-title');
    const messageEl = document.getElementById(modalId + '-message');
    const cancelBtn = document.getElementById(modalId + '-cancel');
    const confirmBtn = document.getElementById(modalId + '-confirm');

    if (!modal || !overlay || !titleEl || !messageEl || !cancelBtn || !confirmBtn) {
        console.error('Confirm modal elements not found');
        return;
    }

    titleEl.textContent = title;
    if (isHtml) {
        messageEl.innerHTML = message;
    } else {
        messageEl.textContent = message;
    }

    cancelBtn.textContent = cancelText;
    confirmBtn.textContent = confirmText;

    confirmBtn.className = 'button ' + confirmBtnClass;

    if (showCancel) {
        cancelBtn.style.display = '';
    } else {
        cancelBtn.style.display = 'none';
    }

    overlay.classList.add('show');
    modal.classList.add('show');

    const handleCancel = () => {
        hideModal();
        onCancel();
    };

    const handleConfirm = () => {
        hideModal();
        onConfirm();
    };

    const hideModal = () => {
        overlay.classList.remove('show');
        modal.classList.remove('show');
        cancelBtn.removeEventListener('click', handleCancel);
        confirmBtn.removeEventListener('click', handleConfirm);
        overlay.removeEventListener('click', handleOverlayClick);
    };

    const handleOverlayClick = (e) => {
        if (e.target === overlay && showCancel) {
            handleCancel();
        }
    };

    cancelBtn.addEventListener('click', handleCancel);
    confirmBtn.addEventListener('click', handleConfirm);
    overlay.addEventListener('click', handleOverlayClick);

    const handleEscKey = (e) => {
        if (e.key === 'Escape' && showCancel) {
            handleCancel();
            document.removeEventListener('keydown', handleEscKey);
        }
    };
    
    if (showCancel) {
        document.addEventListener('keydown', handleEscKey);
    }
};

if (!document.querySelector('style[data-confirm-modal-styles]')) {
    const style = document.createElement('style');
    style.setAttribute('data-confirm-modal-styles', 'true');
    style.textContent = `
        .confirm-modal-overlay,
        .confirm-modal {
            display: none;
            opacity: 0;
            transition: opacity 0.3s ease;
        }
        
        .confirm-modal-overlay.show {
            display: flex !important;
            align-items: center;
            justify-content: center;
            opacity: 1;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
        }
        
        .confirm-modal.show {
            display: flex !important;
            opacity: 1;
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
        }
    `;
    document.head.appendChild(style);
}