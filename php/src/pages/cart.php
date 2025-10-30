<?php

require_once __DIR__ . '/../includes/utils.php';

$isLoggedIn = isLoggedIn();
$currentCartQuantity = (int)($productData['current_cart_quantity'] ?? 0);

?>


<!DOCTYPE html>
<html>
<head>
    <title>
        Keranjang Belanja - wbdpedia
    </title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/QuantitySelector.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
        <link rel="stylesheet" href="/public/css/cart.css">
</head>
<body style="margin: 0;">
    <?php loadNavbar(); ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>
    <?php renderToastContainer();?>

    <main class="cart-page-container">
        <h1 class="cart-page-title">Keranjang</h1>
        
        <div class="cart-layout">
            
            <div class="cart-main-content">
                <?php if (empty($cartItems)): ?>
                    
                    <div class="empty-cart-container">
                        <div class="empty-cart-inner">
                            <!-- <div class="empty-cart-image">
                                gambar idk
                            </div> -->
                            <div class="empty-cart-text">
                                <h2>Wah, keranjang belanjamu kosong</h2>
                                <p>Yuk, isi dengan barang-barang impianmu!</p>
                                <a href="/" class="button button-solid empty-cart-text button-start-shopping">
                                    Mulai Belanja
                                </a>
                            </div>
                        </div>
                    </div>
                    
                <?php else: ?>
                    
                    <div class="cart-item-list">
                        <p>Daftar item di keranjang akan muncul di sini.</p>
                        </div>
                    
                <?php endif; ?>
            </div>
            
            <aside class="cart-summary">
                <div class="cart-summary-box">
                    <h3>Ringkasan belanja</h3>
                    <div class="summary-details">
                        <div class="summary-itemization">
                            <div class="summary-row">
                                <span>Total item</span>
                                <span><?php echo $cartSummary['total_item'] > 0 ? $cartSummary['total_item'] : '-'; ?></span>
                            </div>
                            <div class="summary-row">
                                <span>Total harga</span>
                                <span><?php echo $cartSummary['total_price'] > 0 ? 'Rp ' . number_format($cartSummary['total_price']) : '-'; ?></span>
                            </div>
                        </div>
                        <hr class="summary-divider">
                        <button 
                            type="button" 
                            class="button summary-checkout-btn" 
                            <?php echo empty($cartItems) ? 'disabled' : ''; ?>>
                            Beli
                        </button>
                    </div>
                </div>
            </aside>
            
        </div>
    </main>
    <script src="/public/assets/js/global.js"></script>
    <script src="/public/assets/js/components/modalTrigger.js"></script>
    <script src="/public/assets/js/components/topUpModal.js"></script>
</body>


</html>