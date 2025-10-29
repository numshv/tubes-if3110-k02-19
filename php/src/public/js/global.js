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