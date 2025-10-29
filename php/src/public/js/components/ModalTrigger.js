document.addEventListener('DOMContentLoaded', () => {
    const loginTriggers = document.querySelectorAll('.requires-login');
    
    const modal = document.getElementById('login-required-modal');
    const overlay = document.getElementById('login-required-modal-overlay');
    const closeBtn = modal ? modal.querySelector('.modal-close-btn') : null;

    const showModal = () => {
        if (modal && overlay) {
            modal.classList.add('show');
            overlay.classList.add('show');
        }
    };

    const hideModal = () => {
        if (modal && overlay) {
            modal.classList.remove('show');
            overlay.classList.remove('show');
        }
    };

    loginTriggers.forEach(button => {
        button.addEventListener('click', (event) => {
            event.preventDefault(); 
            showModal();
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', hideModal);
    }
    if (overlay) {
        overlay.addEventListener('click', hideModal);
    }

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal && modal.classList.contains('show')) {
            hideModal();
        }
    });
});