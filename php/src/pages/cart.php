<?php
require_once __DIR__ . '/../includes/utils.php';
$isLoggedIn = isLoggedIn();
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <title>Keranjang Belanja - wbdpedia</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/QuantitySelector.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/cart.css">
    <link rel="stylesheet" href="/public/css/components/ConfirmModal.css">
</head>
<body style="margin: 0;">
    <?php loadNavbar(); ?>
    <?php renderTopUpModal();  ?>
    <?php renderConfirmModal(); ?>
    <?php renderLoadingOverlay();?>
    <?php renderToastContainer();?>

    <main class="cart-page-container">
        <h1 class="cart-page-title">Keranjang</h1>
        
        <form class="cart-layout" method="POST" action="/checkout">
            
            <div class="cart-main-content">
                <?php if (empty($cartItems)): ?>
                    
                    <div class="empty-cart-container">
                        <div class="empty-cart-inner">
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
                        <div class="cart-controls">
                            <label class="checkbox-label" for="select-all">
                                <input type="checkbox" 
                                    class="cart-checkbox" 
                                    id="select-all"
                                    aria-label="Pilih semua item">
                                Pilih Semua (<?php echo count($groupedCart); ?>)
                            </label>
                            <button type="button" class="button-link" id="delete-selected">Hapus</button>
                        </div>
                        
                        <?php foreach ($groupedCart as $storeName => $items): ?>
                        <div class="store-group">
                            <div class="store-header">
                                <label class="checkbox-label" for="store-check-<?php echo htmlspecialchars($storeName); ?>">
                                    <input type="checkbox" 
                                        class="cart-checkbox store-checkbox" 
                                        id="store-check-<?php echo htmlspecialchars($storeName); ?>"
                                        aria-label="Pilih semua item dari <?php echo htmlspecialchars($storeName); ?>">
                                    <span class="store-name"><?php echo htmlspecialchars($storeName); ?></span>
                                </label>
                            </div>
                            
                            <?php foreach ($items['items'] as $item): ?>
                                <?php 
                                    $isDisabled = !$item['is_available']; 
                                    $isOverstocked = $item['is_overstocked'] ?? false;
                                    $isDeleted = in_array($item['status_type'] ?? '', ['deleted', 'out_of_stock']);
                                ?>

                                <div class="cart-item <?php echo $isDisabled ? 'disabled' : ''; ?> <?php echo $isOverstocked ? 'overstocked' : ''; ?>" 
                                    data-price="<?php echo $item['product_price'] ?? 0; ?>">
                                    
                                    <label class="checkbox-label" for="item-check-<?php echo $item['cart_item_id']; ?>">
                                        <input type="checkbox" 
                                            class="item-checkbox cart-checkbox" 
                                            name="selected_items[]"
                                            value="<?php echo $item['cart_item_id']; ?>"
                                            <?php echo $isDisabled ? 'disabled' : ''; ?>
                                            id="item-check-<?php echo $item['cart_item_id']; ?>"
                                            aria-label="Pilih <?php echo htmlspecialchars($item['product_name'] ?? 'Produk'); ?>">
                                    </label>
                                    
                                    <img src="<?php echo htmlspecialchars($item['main_image_path'] ?? '/public/assets/icons/image-off.svg'); ?>" 
                                        alt="<?php echo htmlspecialchars($item['product_name']); ?>" 
                                        class="cart-item-image">
                                    
                                    <div class="cart-item-details">
                                        <span class="item-name"><?php echo htmlspecialchars($item['product_name'] ?? 'Produk Dihapus'); ?></span>
                                        <span class="item-price-unit">Harga satuan: Rp <?php echo number_format($item['product_price'] ?? 0); ?></span>
                                        <span class="item-price-total">Rp <?php echo number_format(($item['product_price'] ?? 0) * $item['quantity']); ?></span>
                                    </div>
                                    
                                    <div class="cart-item-actions">
                                        <?php if ($item['status_message']): ?>
                                            <span class="item-status-warning <?php echo $isOverstocked ? 'warning-overstocked' : ''; ?>">
                                                <img src="/public/assets/icons/circle-alert.svg" alt="Warning">
                                                <?php echo htmlspecialchars($item['status_message']); ?>
                                            </span>
                                        <?php endif; ?>

                                        <div class="cart-item-actions-buttons">
                                        
                                        <button type="button" class="button-icon delete-item-btn" title="Hapus" data-always-active="true">
                                            <img src="/public/assets/icons/trash.svg" alt="Hapus">
                                        </button>
                                        
                                        <?php if ($isDeleted): ?>
                                            <?php 
                                            renderQuantitySelector(
                                                $item['quantity'], 
                                                $isOverstocked ? $item['quantity'] : $item['product_stock'], // Max = current qty jika overstocked
                                                $isDeleted ? $item['quantity'] : 1, // Max = current qty jika overstocked
                                                'cart-' . $item['cart_item_id'], 
                                                'quantity[' . $item['cart_item_id'] . ']'
                                            ); 
                                            ?>
                                        <?php else: ?>
                                            <?php 
                                            renderQuantitySelector(
                                                $item['quantity'], 
                                                $isOverstocked ? $item['quantity'] : $item['product_stock'], // Max = current qty jika overstocked
                                                $isDeleted ? $item['quantity'] : 1, // Max = current qty jika overstocked
                                                'cart-' . $item['cart_item_id'], 
                                                'quantity[' . $item['cart_item_id'] . ']'
                                            ); 
                                            ?>
                                        <?php endif; ?>
                                        </div>

                                    </div>
                                </div>
                                <?php endforeach; ?>
                        </div>
                        <?php endforeach; ?>
                    </div>
                    
            <?php endif; ?>
            </div>
            
            <aside class="cart-summary">
                <div class="cart-summary-box">
                    <h2>Ringkasan belanja</h2>
                    <div class="summary-details">
                        <div class="summary-itemization">
                            <div class="summary-row">
                                <span>Total item</span>
                                <span id="summary-total-item"><?php echo $cartSummary['total_item'] > 0 ? $cartSummary['total_item'] : '-'; ?></span>
                            </div>
                            <div class="summary-row">
                                <span>Total harga</span>
                                <span id="summary-total-price"><?php echo $cartSummary['total_price'] > 0 ? 'Rp ' . number_format($cartSummary['total_price']) : '-'; ?></span>
                            </div>
                        </div>
                        <hr class="summary-divider">
                        
                        <button 
                            type="submit" 
                            class="button summary-checkout-btn" 
                            id="checkout-button"
                            <?php echo empty($groupedCart) || $cartSummary['total_item'] == 0 ? 'disabled' : ''; ?>>
                            Beli
                        </button>
                    </div>
                </div>
            </aside>
            
        </form> </main>
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/modalTrigger.js"></script>
    <script src="/public/js/components/QuantitySelector.js"></script>
    <script src="/public/js/components/topUpModal.js"></script>
    <script src="/public/js/cart.js"></script>
    <script src="/public/js/components/ConfirmModal.js"></script>
</body>
</html>