// Asumsi ada modal overlay dan modal elemen dengan ID 'confirm-modal-overlay' dan 'confirm-modal'
const confirmModalOverlay = document.getElementById('confirm-modal-overlay');
const confirmModal = document.getElementById('confirm-modal');
const confirmModalTitle = document.getElementById('confirm-modal-title');
const confirmModalMessage = document.getElementById('confirm-modal-message');
const confirmModalCancelBtn = document.getElementById('confirm-modal-cancel');
const confirmModalConfirmBtn = document.getElementById('confirm-modal-confirm');

let currentOnConfirmCallback = null;

if (confirmModal && confirmModalOverlay) {
    // Fungsi untuk menampilkan modal
    // Parameter options: { title: string, message: string, isHtml: boolean, confirmText: string, cancelText: string, onConfirm: function, confirmBtnClass: string }
    window.showConfirmModal = function(options) {
        if (!options || typeof options.onConfirm !== 'function') {
            console.error('showConfirmModal requires an onConfirm callback.');
            return;
        }

        confirmModalTitle.textContent = options.title || 'Konfirmasi';

        if (options.isHtml) {
            confirmModalMessage.innerHTML = options.message || '';
        } else {
            confirmModalMessage.textContent = options.message || '';
        }

        confirmModalCancelBtn.textContent = options.cancelText || 'Batal';
        confirmModalConfirmBtn.textContent = options.confirmText || 'Konfirmasi';

        // Reset dan atur kelas tombol konfirmasi
        confirmModalConfirmBtn.className = 'button'; // Reset ke kelas dasar
        confirmModalConfirmBtn.classList.add(options.confirmBtnClass || 'button-solid-red'); // Default merah

        currentOnConfirmCallback = options.onConfirm;

        confirmModal.classList.add('show');
        confirmModalOverlay.classList.add('show');
    };

    // Fungsi untuk menyembunyikan modal
    window.hideConfirmModal = function() {
        confirmModal.classList.remove('show');
        confirmModalOverlay.classList.remove('show');
        currentOnConfirmCallback = null; // Hapus callback setelah modal ditutup
    };

    // Event listener untuk tombol 'Batal'
    confirmModalCancelBtn.addEventListener('click', hideConfirmModal);

    // Event listener untuk tombol 'Konfirmasi'
    confirmModalConfirmBtn.addEventListener('click', () => {
        if (typeof currentOnConfirmCallback === 'function') {
            currentOnConfirmCallback(); // Jalankan callback yang disimpan
        }
        hideConfirmModal(); // Sembunyikan modal setelah konfirmasi
    });

    // Event listener untuk overlay (klik di luar modal)
    confirmModalOverlay.addEventListener('click', hideConfirmModal);
} else {
    console.error('Confirm modal not found. Make sure HTML elements with IDs "confirm-modal-overlay" and "confirm-modal" exist.');
}