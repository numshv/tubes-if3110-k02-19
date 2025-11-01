<?php
require_once __DIR__ . '/../includes/utils.php';
?>

<!DOCTYPE html>
<html>
<head>
    <title>Checkout - wbdpedia</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/components/AddressModal.css">
    <link rel="stylesheet" href="/public/css/components/ConfirmModal.css">
    <link rel="stylesheet" href="/public/css/cart.css"> 
    <link rel="stylesheet" href="/public/css/checkout.css">
</head>
<body style="margin: 0;">
    
    <?php loadNavbar(); ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>
    <?php renderToastContainer();?>
    <?php renderConfirmModal(); ?>
    
    <?php renderAddressModal($userData['address']); ?>

    <main class="cart-page-container">
        <h1 class="cart-page-title">Checkout</h1>
        
        <form class="cart-layout" action="/checkout/process" method="POST">
            
            <input type="hidden" 
                   name="shipping_address" 
                   id="shipping-address-input" 
                   value="<?php echo htmlspecialchars($userData['address']); ?>">
            
            <div class="cart-main-content checkout-main-content">
                
                <div class="checkout-card address-card">
                    <h3>ALAMAT PENGIRIMAN</h3>
                    <p class="address-details">
                        <strong><?php echo htmlspecialchars($userData['name']); ?></strong><br>
                        <span id="current-address-display"><?php echo htmlspecialchars($userData['address']); ?></span>
                    </p>
                    <button type="button" class="button button-outline button-ganti" id="change-address-btn">Ganti</button>
                </div>

                <?php $orderIndex = 1; ?>
                <?php foreach ($groupedItems as $storeName => $storeData): ?>
                <div class="checkout-card store-order-card">
                    <div class="store-header">
                        <img src="../public/assets/icons/store.svg" alt="Toko" class="store-icon">
                        <span class="store-name"><?php echo htmlspecialchars('PESANAN ' . $orderIndex++ . ' - ' . $storeName); ?></span>
                    </div>
                    
                    <div class="order-item-list">
                        <?php foreach ($storeData['items'] as $item): ?>
                        <div class="order-item">
                            <img src="<?php echo htmlspecialchars($item['main_image_path'] ?? '/public/assets/icons/image-off.svg'); ?>" alt="" class="order-item-image">
                            <div class="order-item-details">
                                <span class="item-name"><?php echo htmlspecialchars($item['product_name']); ?></span>
                                <span class="item-qty">Qty: <?php echo $item['quantity']; ?></span>
                                <span class="item-price-unit">Harga satuan: Rp <?php echo number_format($item['product_price']); ?></span>
                            </div>
                            <span class="item-price-total">Rp <?php echo number_format($item['quantity'] * $item['product_price']); ?></span>
                        </div>
                        <?php endforeach; ?>
                    </div>

                    <div class="store-total">
                        <span>Total:</span>
                        <span>Rp <?php echo number_format($storeData['store_total']); ?></span>
                    </div>
                </div>
                <?php endforeach; ?>

            </div>
            
            <aside class="cart-summary" data-grand-total="<?php echo $grandTotal; ?>">
                <div class="cart-summary-box">
                    <h3>Ringkasan order</h3>
                    <div class="summary-details">
                        <div class="summary-itemization">
                            <div class="summary-row">
                                <span class="summary-label">Total item</span>
                                <span class="summary-value"><?php echo $totalItemCount; ?></span>
                            </div>
                            <div class="summary-row">
                                <span class="summary-label">Total harga</span>
                                <span class="summary-value">Rp <?php echo number_format($grandTotal); ?></span>
                            </div>
                        </div>
                        
                        <hr class="summary-divider">

                        <div id="balance-summary-container">
                            <?php if ($isBalanceSufficient): ?>
                                <div class="summary-row balance-row">
                                    <span class="summary-label">Balance anda</span>
                                    <span class="summary-value user-balance">Rp <?php echo number_format($userData['balance']); ?></span>
                                </div>
                                <div class="summary-row balance-row">
                                    <span class="summary-label">Sisa Saldo</span>
                                    <span class="summary-value">Rp <?php echo number_format($remainingBalance); ?></span>
                                </div>
                            <?php else: ?>
                                <div class="summary-row balance-row">
                                    <span class="summary-label">Balance anda</span>
                                    <span class="summary-value">Rp <?php echo number_format($userData['balance']); ?></span>
                                </div>
                                <div class="balance-warning-inline">
                                    <img src="/public/assets/icons/circle-alert.svg" alt="" class="warning-icon-inline">
                                    <span>Balance tidak cukup</span>
                                </div>
                            <?php endif; ?>
                        </div>
                        
                        <button type="submit" 
                                class="button summary-checkout-btn"
                                id="process-checkout-btn"
                                <?php echo !$isBalanceSufficient ? 'disabled' : ''; ?>>
                            Beli
                        </button>
                        
                        <div id="top-up-link-container" 
                             class="top-up-link-container" 
                             <?php echo $isBalanceSufficient ? 'style="display: none;"' : ''; ?>>
                            <span>Balance tidak cukup? </span>
                            <button type="button" class="button-link" id="top-up-button-checkout">Top-up balance anda</button>
                        </div>

                    </div>
                    </div>
            </aside>
            
        </form> 
    </main>
    
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/modalTrigger.js"></script>
    <script src="/public/js/components/topUpModal.js"></script>
    <script src="/public/js/components/ConfirmModal.js"></script>
    
    <script>
        document.addEventListener('DOMContentLoaded', () => {

            const topupBtnCheckout = document.getElementById('top-up-button-checkout');
            const topupBtnGlobal = document.getElementById('top-up-button'); 
            if (topupBtnCheckout && topupBtnGlobal) {
                topupBtnCheckout.addEventListener('click', () => {
                    topupBtnGlobal.click(); 
                });
            }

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
                            <img src="/public/assets/icons/warning.svg" alt="" class="warning-icon-inline">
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
                            showLoading();
                            checkoutForm.submit(); 
                        },
                        confirmBtnClass: 'button-solid-green'
                    });
                });
            }
        });
    </script>
</body>
</html>