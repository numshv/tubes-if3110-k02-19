document.addEventListener('DOMContentLoaded', () => {
    const triggerButton = document.getElementById('top-up-button');
    const modalId = 'topup-modal';
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById(modalId + '-overlay');
    const closeBtn = modal ? modal.querySelector('.modal-close-btn') : null;
    const amountDisplayInput = document.getElementById(modalId + '-amount-display');
    const amountHiddenInput = document.getElementById(modalId + '-amount-input');
    const clearBtn = document.getElementById(modalId + '-clear-btn');
    const presetButtons = modal ? modal.querySelectorAll('.preset-amount-btn') : [];
    const submitBtn = document.getElementById(modalId + '-submit-btn');
    const form = document.getElementById(modalId + '-form');
    const loadingOverlay = document.getElementById(modalId + '-loading');

    if (!triggerButton || !modal || !overlay || !closeBtn || !amountDisplayInput || !amountHiddenInput || !clearBtn || !submitBtn || !form) {
        return;
    }

    const formatCurrencyForDisplay = (value) => {
        return value > 0 ? new Intl.NumberFormat('id-ID').format(value) : '';
    };

    const updateAmountState = (numericValue) => {
        numericValue = parseInt(numericValue, 10) || 0;
        amountHiddenInput.value = numericValue;
        submitBtn.disabled = (numericValue <= 0);
    };

    const resetModal = () => {
        amountDisplayInput.value = '';
        updateAmountState(0);
        presetButtons.forEach(btn => btn.classList.remove('selected'));
    };

    const showModal = () => {
        resetModal();
        modal.classList.add('show');
        overlay.classList.add('show');
    };

    const hideModal = () => {
        modal.classList.remove('show');
        overlay.classList.remove('show');
    };

    triggerButton.addEventListener('click', showModal);
    closeBtn.addEventListener('click', hideModal);
    overlay.addEventListener('click', hideModal);
    clearBtn.addEventListener('click', resetModal);

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.classList.contains('show')) {
            hideModal();
        }
    });

    amountDisplayInput.addEventListener('input', () => {
        const displayValue = amountDisplayInput.value;
        const rawValue = displayValue.replace(/[^0-9]/g, '');
        const numericValue = parseInt(rawValue, 10) || 0;
        updateAmountState(numericValue);

        presetButtons.forEach(btn => btn.classList.remove('selected'));
    });

    amountDisplayInput.addEventListener('change', () => {
        const numericValue = parseInt(amountHiddenInput.value, 10) || 0;
        const minAmount = parseInt(amountDisplayInput.dataset.min, 10) || 0;

        if (numericValue > 0 && numericValue < minAmount) {
            amountDisplayInput.value = formatCurrencyForDisplay(minAmount);
            updateAmountState(minAmount);
        } else if (numericValue >= minAmount) {
            amountDisplayInput.value = formatCurrencyForDisplay(numericValue);
        } else {
            amountDisplayInput.value = '';
            updateAmountState(0);
        }
    });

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

    form.addEventListener('submit', async (event) => {
        event.preventDefault(); 

        const amount = amountHiddenInput.value;
        if (amount <= 0) return; 

        showLoading();
        submitBtn.disabled = true;
        closeBtn.disabled = true; 

        try {
            const formData = new FormData(form);
            const response = await fetch(form.action, { 
                method: 'POST',
                body: formData 
            });

            const result = await response.json(); 

            if (response.ok && result.status === 'success') {
                const balanceDisplay = document.getElementById('balance-display'); 
                if (balanceDisplay) {
                    balanceDisplay.textContent = result.new_balance_formatted;
                }
                hideModal();
                showToast(result.message || 'Top up berhasil!', 'success');
                // alert(result.message || 'Top up berhasil!'); 
            } else {
                showToast(result.message || 'Top up gagal. Silakan coba lagi.', 'error');   
                // alert(result.message || 'Top up gagal. Silakan coba lagi.');
            }

        } catch (error) {
            console.error('Fetch error:', error);
            // alert('Terjadi kesalahan koneksi. Silakan coba lagi.');
        } finally {
            hideLoading();
            updateAmountState(amountHiddenInput.value);
            closeBtn.disabled = false;
        }
    });

});