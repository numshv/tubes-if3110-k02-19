document.addEventListener('DOMContentLoaded', () => {

    const topupBtnCheckout = document.getElementById('top-up-button-checkout');
    const topupBtnGlobal = document.getElementById('top-up-button'); 
    if (topupBtnCheckout && topupBtnGlobal) {
        topupBtnCheckout.addEventListener('click', () => {
            topupBtnGlobal.click(); 
        });
    }

    window.showValidationErrorModal = function(errorMessage) {
        showConfirmModal({
            title: 'Checkout Gagal',
            message: errorMessage,
            isHtml: false,
            confirmText: 'Kembali ke Keranjang',
            showCancel: false,
            onConfirm: () => {
                window.location.href = '/cart';
            },
            confirmBtnClass: 'button-solid'
            
        });
    };

    document.addEventListener('balanceUpdated', (event) => {
        const newBalance = event.detail.newBalanceRaw;
        if (typeof newBalance === 'undefined') return;

        const summaryContainer = document.querySelector('.cart-summary');
        const grandTotal = parseFloat(summaryContainer.dataset.grandTotal);
        
        const balanceContainer = document.getElementById('balance-summary-container');
        const checkoutBtn = document.getElementById('process-checkout-btn');
        const topUpLinkContainer = document.getElementById('top-up-link-container');

        if (!summaryContainer || !balanceContainer || !checkoutBtn || !topUpLinkContainer) return;

        const remainingBalance = newBalance - grandTotal;
        const isSufficient = remainingBalance >= 0;
        const numberFormatter = new Intl.NumberFormat('id-ID');

        balanceContainer.innerHTML = ''; 

        if (isSufficient) {
            balanceContainer.innerHTML = `
                <div class="summary-row balance-row">
                    <span class="summary-label">Balance anda</span>
                    <span class="summary-value user-balance">Rp ${numberFormatter.format(newBalance)}</span>
                </div>
                <div class="summary-row balance-row">
                    <span class="summary-label">Sisa Saldo</span>
                    <span class="summary-value">Rp ${numberFormatter.format(remainingBalance)}</span>
                </div>
            `;
            checkoutBtn.disabled = false;
            topUpLinkContainer.style.display = 'none';

        } else {
            balanceContainer.innerHTML = `
                <div class="summary-row balance-row">
                    <span class="summary-label">Balance anda</span>
                    <span class="summary-value">Rp ${numberFormatter.format(newBalance)}</span>
                </div>
                <div class="balance-warning-inline">
                    <img src="/public/assets/icons/warning.svg" alt="warning" class="warning-icon-inline">
                    <span>Balance tidak cukup</span>
                </div>
            `;
            checkoutBtn.disabled = true;
            topUpLinkContainer.style.display = 'block';
        }
    });

    const modalId = 'address-modal';
    const changeBtn = document.getElementById('change-address-btn');
    const modal = document.getElementById(modalId);
    const overlay = document.getElementById(modalId + '-overlay');
    const closeBtn = modal ? modal.querySelector('.modal-close-btn') : null;
    
    const textarea = document.getElementById(modalId + '-textarea');
    const errorText = document.getElementById(modalId + '-textarea-error');
    const submitBtn = document.getElementById(modalId + '-submit-btn'); 
    
    const addressDisplay = document.getElementById('current-address-display');
    const hiddenAddressInput = document.getElementById('shipping-address-input'); 

    if (!changeBtn || !modal || !overlay || !closeBtn || !textarea || !errorText || !submitBtn || !addressDisplay || !hiddenAddressInput) {
        console.warn('Satu atau lebih elemen modal alamat tidak ditemukan.');
        return; 
    }

    const showAddressModal = () => {
        textarea.value = addressDisplay.textContent.trim();
        errorText.style.display = 'none';
        textarea.classList.remove('error');
        modal.classList.add('show');
        overlay.classList.add('show');
    };

    const hideAddressModal = () => {
        modal.classList.remove('show');
        overlay.classList.remove('show');
    };

    changeBtn.addEventListener('click', showAddressModal);
    closeBtn.addEventListener('click', hideAddressModal);
    overlay.addEventListener('click', hideAddressModal);

    submitBtn.addEventListener('click', () => {
        const newAddressValue = textarea.value.trim();

        if (newAddressValue.length < 10) {
            errorText.textContent = 'Alamat harus minimal 10 karakter.';
            errorText.style.display = 'block';
            textarea.classList.add('error');
            return;
        } 
        
        errorText.style.display = 'none';
        textarea.classList.remove('error');
        
        addressDisplay.textContent = newAddressValue;
        
        hiddenAddressInput.value = newAddressValue;
        
        hideAddressModal();
    });

    const checkoutForm = document.querySelector('.cart-layout');
    const processCheckoutBtn = document.getElementById('process-checkout-btn');

    if (checkoutForm && processCheckoutBtn) {
        checkoutForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            showConfirmModal({
                title: 'Konfirmasi Pembayaran',
                message: 'Apakah Anda yakin ingin melanjutkan pembayaran? Saldo Anda akan dipotong.',
                isHtml: false,
                confirmText: 'Ya, Bayar',
                cancelText: 'Batal',
                onConfirm: () => {
                    processCheckout();
                },
                confirmBtnClass: 'button-solid-green'
            });
        });
    }

    function processCheckout() {
        showLoading();
        
        const formData = new FormData(checkoutForm);
        
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/checkout/process', true);
        
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                hideLoading();
                
                if (xhr.status === 200) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        
                        if (response.status === 'success') {
                            showToast(response.message, 'success');
                            setTimeout(() => {
                                window.location.href = response.redirect || '/order-history';
                            }, 1500);
                        } else {
                            if (response.validation_error) {
                                showValidationErrorModal(response.message);
                            } else {
                                if (response.redirect) {
                                    showToast(response.message, 'error');
                                    setTimeout(() => {
                                        window.location.href = response.redirect;
                                    }, 2000);
                                } else {
                                    showToast(response.message, 'error');
                                }
                            }
                        }
                    } catch (error) {
                        console.error('Error parsing response:', error);
                        showToast('Terjadi kesalahan saat memproses checkout', 'error');
                    }
                } else {
                    console.error('HTTP Error:', xhr.status, xhr.statusText);
                    showToast('Terjadi kesalahan saat mengirim data', 'error');
                }
            }
        };
        
        xhr.onerror = function() {
            hideLoading();
            console.error('Network error');
            showToast('Terjadi kesalahan jaringan', 'error');
        };
        
        xhr.send(formData);
    }
});