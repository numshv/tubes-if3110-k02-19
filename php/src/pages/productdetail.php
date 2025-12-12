<?php
require_once __DIR__ . '/../includes/utils.php';

$imagePath = $productData['main_image_path'] ?? null;
$isLoggedIn = isLoggedIn();
$availableStock = (int)($productData['stock'] ?? 0);
$currentCartQuantity = (int)($productData['current_cart_quantity'] ?? 0);
$maxAddableQuantity = $availableStock - $currentCartQuantity;
$checkoutFeature = checkFeatureAccess('checkout_enabled');
$isCheckoutEnabled = $checkoutFeature['enabled'];
$isAddToCartDisabled = ($availableStock <= 0) || ($maxAddableQuantity <= 0) || !$isCheckoutEnabled;

?>
<!DOCTYPE html>
<html lang="id">
<head>
    <title><?php echo htmlspecialchars($productData['product_name']); ?> - wbdpedia</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/QuantitySelector.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/productdetail.css">
</head>
<body style="margin: 0;">
    
    <?php loadNavbar(); ?>
    <?php renderLoginRequiredModal();  ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>

    <div class="product-detail-page">

        <aside class="left-column">
            <div class="image-container">
                <?php if ($imagePath): ?>
                    <img src="<?php echo htmlspecialchars($imagePath); ?>" alt="<?php echo htmlspecialchars($productData['product_name']); ?>" class="product-image">
                <?php else: ?>
                    <div class="image-placeholder">
                        <img src="/public/assets/icons/image-off.svg" alt="Gambar tidak tersedia" class="placeholder-icon">
                    </div>
                <?php endif; ?>
            </div>
        </aside>

        <main class="middle-column">
            <section class="product-info">
                <h1><?php echo htmlspecialchars($productData['product_name']); ?></h1>
                <p class="product-price">Rp <?php echo number_format($productData['price']); ?></p>
                <p class="product-stock">Stok: <?php echo htmlspecialchars($productData['stock']); ?></p>
            </section>

            <section class="product-categories">
                <h2>Categories:</h2>
                <div class="category-tags">
                    <?php
                    $categories = $productData['categories'] ?? [];

                    if (!empty($categories)):
                        foreach ($categories as $category): ?>
                            <span class="category-tag"><?php echo htmlspecialchars($category); ?></span>
                        <?php endforeach;
                    else: ?>
                        <span class="no-category-info">Tidak ada kategori</span>
                    <?php endif; ?>
                </div>
            </section>

            <section class="product-description expandable-section" id="product-description-section">
                <h2>Deskripsi Produk</h2>
                <div class="description-content" id="product-description-content">
                    <?php 
                    echo sanitizeRichText($productData['description']); 
                    ?>
                </div>
                <button class="expand-toggle" data-target="product-description-content">Lihat Selengkapnya</button>
            </section>

            <hr class="section-divider"> 
            <section class="store-info">
                 <a href="/store/<?php echo htmlspecialchars($productData['store_id']); ?>" class="store-profile-link">
                    <div class="store-avatar">
                         <?php 
                         $storeLogoPath = $productData['store_logo_path'] ?? null;
                         if (empty($storeLogoPath)) {
                             echo '<img src="/public/assets/icons/user-round.svg" alt="Default Avatar" class="store-avatar-icon">';
                         } else {
                             echo '<img src="' . htmlspecialchars($storeLogoPath) . '" alt="' . htmlspecialchars($productData['store_name']) . ' Logo" class="store-avatar-image">';
                         } 
                         ?>
                    </div>
                    <span class="store-name"><?php echo htmlspecialchars($productData['store_name']); ?></span>
                 </a>
                 
                 <?php if ($isLoggedIn && $_SESSION['user_role'] === 'BUYER'): ?>
                 <button type="button" 
                         class="btn-start-chat" 
                         onclick="startChatWithStore(<?php echo htmlspecialchars($productData['store_id']); ?>)"
                         title="Chat dengan Toko">
                     <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                         <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                     </svg>
                     <span>Chat</span>
                 </button>
                 <?php endif; ?>
            </section>
             
            <section class="store-description expandable-section" id="store-description-section">
                 <h2>Deskripsi Toko</h2>
                 <div class="description-content" id="store-description-content">
                     <?php 
                     echo sanitizeRichText($productData['store_description']); 
                     ?>
                 </div>
                 <button class="expand-toggle" data-target="store-description-content">Lihat Selengkapnya</button>
            </section>

            <hr class="section-divider">
            <section class="product-reviews" id="reviews-section">
                <h2>Ulasan Pembeli</h2>
                
                <div id="review-stats-container" class="review-stats">
                </div>

                <div id="reviews-list" class="reviews-list">
                </div>
                
                <button id="load-more-reviews" class="button button-outline" style="display: none;">Muat Lebih Banyak</button>
            </section>    

        </main>

        <aside class="right-column">
            <div class="add-to-cart-top"> 
                Tambahkan ke Keranjang
            </div>
            <form id="add-to-cart-form" method="POST" action="/cart/add">
            <div class="action-box">
                <input type="hidden" name="product_id" value="<?php echo htmlspecialchars($productData['product_id']); ?>">
                <h3 class="action-box-title">Atur jumlah</h3>
                
                <div class="action-product-info">
                     <div class="action-product-image">
                         <?php if ($imagePath): ?>
                             <img src="<?php echo htmlspecialchars($imagePath); ?>" alt="">
                         <?php else: ?>
                            <div class="action-image-placeholder"> 
                                <img src="/public/assets/icons/image-off.svg" alt="" class="action-placeholder-icon">
                            </div>
                         <?php endif; ?>
                     </div>
                     <span class="action-product-name"><?php echo htmlspecialchars($productData['product_name']); ?></span>
                </div>

                <hr class="action-box-divider">

                <div class="quantity-section">
                    <?php 
                        renderQuantitySelector(
                            1, 
                            $maxAddableQuantity > 0 ? $maxAddableQuantity : 0,
                            1,
                            'detail-' . $productData['product_id'], 
                            'quantity' 
                        );
                    ?>
                    <div class="stock-info">
                        Stok: <span class="stock-remaining">Sisa <?php echo htmlspecialchars($productData['stock']); ?></span>
                    </div>
                </div>

                <button type="submit" 
                        class="button button-solid add-to-cart-box <?php echo !$isLoggedIn ? 'requires-login' : ''; ?>"
                        <?php echo $isAddToCartDisabled ? 'disabled' : ''; ?>
                        <?php if (!$isCheckoutEnabled): ?>title="Fitur checkout sedang tidak tersedia"<?php endif; ?>>
                    + Keranjang
                </button>

            </div>
            </form>
        </aside>

    </div> 
    <?php renderLoginRequiredModal(); ?>
    <?php renderToastContainer(); ?>
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/QuantitySelector.js"></script>
    <script src="/public/js/components/ModalTrigger.js"></script>
    <script src="/public/js/components/TopupModal.js"></script>
    <script src="/public/js/productdetail.js"></script> 
</body>
</html>