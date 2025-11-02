/**
 * Menampilkan overlay loading global.
 * @param {string} id ID overlay loading (default: global-loading-overlay).
 */
function showLoading(id = 'global-loading-overlay') {
    const overlay = document.getElementById(id);
    if (overlay) {
        overlay.classList.add('show');
    }
}

/**
 * Menyembunyikan overlay loading global.
 * @param {string} id ID overlay loading (default: global-loading-overlay).
 */
function hideLoading(id = 'global-loading-overlay') {
    const overlay = document.getElementById(id);
    if (overlay) {
        overlay.classList.remove('show');
    }
}


/**
 * Menampilkan toast notification.
 * @param {string} message Pesan utama toast.
 * @param {string} type Tipe toast ('success' atau 'error').
 * @param {number} duration Durasi tampil (ms), default 5000.
 * @param {string} title Judul toast (opsional).
 */
function showToast(message, type = 'success', duration = 5000, title = null) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    if (!title) {
        title = type === 'success' ? 'Berhasil!' : 'Gagal!';
    }

    let iconHtml = type === 'success'
        ? '<img src="/public/assets/icons/check.svg" alt="Success" class="toast-icon">'
        : '<img src="/public/assets/icons/cross-white.svg" alt="Error" class="toast-icon">'; 

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`; 
    toast.innerHTML = `
        <div class="toast-sidebar"></div>
        <div class="toast-content">
            <div class="toast-icon-container">
                ${iconHtml}
            </div>
            <div class="toast-text">
                <p class="toast-title">${title}</p>
                <p class="toast-message">${message}</p>
            </div>
            <button class="toast-close-btn">
                <img src="/public/assets/icons/cross.svg" alt="Close" class="toast-close-icon">
            </button>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10); 

    const removeToast = () => {
        toast.classList.remove('show'); 
        toast.addEventListener('transitionend', () => {
            if (toast.parentNode === container) { 
                 container.removeChild(toast);
            }
        }, { once: true }); 
    };

    const timer = setTimeout(removeToast, duration);

    toast.querySelector('.toast-close-btn').addEventListener('click', () => {
        clearTimeout(timer); 
        removeToast();
    });
}