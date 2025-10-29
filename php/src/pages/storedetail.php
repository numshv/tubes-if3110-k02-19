<?php
require_once __DIR__ . '/../includes/utils.php';

$imagePath = $productData['main_image_path'] ?? null;
$isLoggedIn = isLoggedIn();

?>
<!DOCTYPE html>
<html>
<head>
    <title><?php echo htmlspecialchars($productData['product_name']); ?> - wbdpedia</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/storedetail.css">
    <link rel="stylesheet" href="/public/css/productdetail.css">
</head>
<body style="margin: 0;">
    
    <?php loadNavbar(); ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>

    <main class="store-detail-page">
        <section class="store-header">
            <div class="store-profile">
                <div class="store-avatar large">
                    <?php
                    $storeLogoPath = $storeData['store_logo_path'] ?? null;
                    if (empty($storeLogoPath)) {
                        echo '<img src="/public/assets/icons/user-round.svg" alt="Default Avatar" class="store-avatar-icon large">';
                    } else {
                        echo '<img src="' . htmlspecialchars($storeLogoPath) . '" alt="' . htmlspecialchars($storeData['store_name']) . ' Logo" class="store-avatar-image">';
                    }
                    ?>
                </div>
                <h1 class="store-name large"><?php echo htmlspecialchars($storeData['store_name']); ?></h1>
            </div>

            <div class="store-description expandable-section" id="store-page-description-section">
                <div class="description-content" id="store-page-description-content">
                    <?php echo $storeData['store_description']; // Assumes sanitized HTML ?>
                </div>
                <button class="expand-toggle" data-target="store-page-description-content">Lihat Selengkapnya</button>
            </div>
        </section>

        <hr class="section-divider">

        <section class="store-catalog">
            
            <div class="catalog-controls">
                <div class="top-controls">
                    <div class="search-bar">
                        <input type="search" placeholder="Cari di Toko <?php echo htmlspecialchars($storeData['store_name']); ?> ...">
                        <button>Cari</button> 
                    </div>
                    <div class="range-filter">
                        <span>Range harga: </span>
                        <input type="number" placeholder="Harga min">
                        <span>-</span>
                        <input type="number" placeholder="Harga max">
                    </div>
                </div>
                
                <div class="filters">
                     <div class="category-filter">
                         <span>Kategori:</span>
                         <div class="category-chips">
                            <button class="chip">Kategori 1</button>
                            <button class="chip">Kategori 2</button>
                            <button class="chip">Kategori 3</button>
                            </div>
                     </div>
                </div>
            </div>

            <h2 class="catalog-title">Katalog Produk di <?php echo htmlspecialchars($storeData['store_name']); ?></h2>

            <div class="product-grid">
                <?php if (empty($products)): ?>
                    <p class="empty-catalog-message">Toko ini belum memiliki produk.</p>
                <?php else: ?>
                    <?php endif; ?>
            </div>
            
            <div class="pagination">
                </div>
            
        </section>

    </main>
    
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/ModalTrigger.js"></script>
    <script src="/public/js/components/TopupModal.js"></script>
    <script src="/public/js/storedetail.js"></script> 
    <script src="/public/js/productdetail.js"></script> 
</body>
</html>