// File: public/assets/js/components/topUpModal.js

document.addEventListener('DOMContentLoaded', () => {
    // --- Elemen Trigger ---
    const triggerButton = document.getElementById('top-up-button'); 

    // --- Elemen Modal ---
    const modalId = 'topup-modal'; 
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById(modalId + '-overlay');
    const closeBtn = modal ? modal.querySelector('.modal-close-btn') : null;
    // === UBAH: Ambil input yang terlihat ===
    const amountDisplayInput = document.getElementById(modalId + '-amount-display'); 
    const amountHiddenInput = document.getElementById(modalId + '-amount-input'); 
    const clearBtn = document.getElementById(modalId + '-clear-btn');
    const presetButtons = modal ? modal.querySelectorAll('.preset-amount-btn') : [];
    const submitBtn = document.getElementById(modalId + '-submit-btn');
    const form = document.getElementById(modalId + '-form');

    // Pastikan elemen penting ada
    if (!triggerButton || !modal || !overlay || !closeBtn || !amountDisplayInput || !amountHiddenInput || !clearBtn || !submitBtn || !form) {
        console.warn("Elemen modal Top-Up tidak lengkap.");
        return; 
    }

    // --- Fungsi Helper ---
    const formatCurrencyForDisplay = (value) => {
        // Hanya format jika ada nilai valid
        return value > 0 ? new Intl.NumberFormat('id-ID').format(value) : ''; 
    };

    const updateAmountState = (value) => {
        const numericValue = parseInt(value, 10) || 0;
        
        // Update input tersembunyi (nilai bersih)
        amountHiddenInput.value = numericValue;

        // Enable/disable tombol submit
        submitBtn.disabled = (numericValue <= 0);

        // Update placeholder input yang terlihat
        amountDisplayInput.placeholder = formatCurrencyForDisplay(numericValue) || '0';
        
        // Update data-value untuk styling tombol clear (jika perlu)
        // amountDisplayInput.dataset.value = numericValue; 

        // Tampilkan/sembunyikan tombol clear (opsional, CSS sudah handle)
        // clearBtn.style.display = numericValue > 0 ? 'block' : 'none'; 
    };

    const resetModal = () => {
        amountDisplayInput.value = ''; // Kosongkan input yang terlihat
        updateAmountState(0); // Reset state
        presetButtons.forEach(btn => btn.classList.remove('selected')); // Deselect preset
    };

    const showModal = () => {
        resetModal(); // Reset saat modal dibuka
        modal.classList.add('show');
        overlay.classList.add('show');
        // Fokus ke input saat modal muncul (opsional)
        // setTimeout(() => amountDisplayInput.focus(), 100); 
    };

    const hideModal = () => {
        modal.classList.remove('show');
        overlay.classList.remove('show');
    };

    // --- Event Listeners ---
    triggerButton.addEventListener('click', showModal);
    closeBtn.addEventListener('click', hideModal);
    overlay.addEventListener('click', hideModal);
    clearBtn.addEventListener('click', resetModal);

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.classList.contains('show')) {
            hideModal();
        }
    });

    // === Listener untuk input manual ===
    amountDisplayInput.addEventListener('input', () => {
        // Ambil nilai dari input, bersihkan karakter non-digit
        const rawValue = amountDisplayInput.value.replace(/[^0-9]/g, ''); 
        const numericValue = parseInt(rawValue, 10) || 0;
        
        // Update state (hidden input, submit button)
        updateAmountState(numericValue);

        // Format tampilan input (opsional: tambahkan titik ribuan saat mengetik)
        // amountDisplayInput.value = formatCurrencyForDisplay(numericValue); 

        // Deselect semua preset jika user mengetik
        presetButtons.forEach(btn => btn.classList.remove('selected'));
    });
    // Validasi saat user selesai mengetik (misal: cek minimum)
    amountDisplayInput.addEventListener('change', () => {
        const numericValue = parseInt(amountHiddenInput.value, 10) || 0;
        const minAmount = parseInt(amountDisplayInput.min, 10) || 0;
        if (numericValue > 0 && numericValue < minAmount) {
             // Tampilkan pesan error atau set ke minimum
             console.warn(`Jumlah minimum top-up adalah ${minAmount}`);
             amountDisplayInput.value = formatCurrencyForDisplay(minAmount); // Set ke minimum
             updateAmountState(minAmount);
        } else {
             // Format ulang tampilan dengan titik ribuan
             amountDisplayInput.value = formatCurrencyForDisplay(numericValue);
        }
    });


    // Listener untuk preset buttons
    presetButtons.forEach(button => {
        button.addEventListener('click', () => {
            const amount = parseInt(button.dataset.amount, 10);
            const isAlreadySelected = button.classList.contains('selected');
            
            presetButtons.forEach(btn => btn.classList.remove('selected'));
            
            if (isAlreadySelected) {
                amountDisplayInput.value = '';
                updateAmountState(0);
            } else {
                button.classList.add('selected');
                updateAmountState(amount);
                amountDisplayInput.value = formatCurrencyForDisplay(amount);
            }
        });
    });

    // ... (Handle submit form jika perlu) ...
});