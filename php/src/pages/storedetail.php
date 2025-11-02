<?php
require_once __DIR__ . '/../includes/utils.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <title><?php echo htmlspecialchars($storeData['store_name']); ?> - wbdpedia</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/storedetail.css">
    <link rel="stylesheet" href="/public/css/home.css">
</head>
<body style="margin: 0;">
    
    <?php loadNavbar(); ?>
    <?php renderLoginRequiredModal();  ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>
    <?php renderToastContainer(); ?>

    <main class="store-detail-page" id="store-detail-container" data-store-id="<?php echo $storeData['store_id']; ?>">
        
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
                    <?php echo sanitizeRichText($storeData['store_description']); ?>
                </div>
                <button class="expand-toggle" data-target="store-page-description-content">Lihat Selengkapnya</button>
            </div>
        </section>

        <hr class="section-divider">

        <section class="store-catalog">
            
            <form class="home-header" id="form-filter-search" method="GET">
                <div class="home-search">
                    <input type="text" class="search-bar" id="home-search-bar" placeholder="Cari di toko ini...">
                </div>
                <div class="home-categories">
                    <button type="button" class="category-button" id="home-category-button">
                        <span>Kategori</span>
                        <img src="/public/assets/icons/chevron-down.svg" alt="v">
                    </button>
                    <div class="category-dropdown" id="home-category-dropdown">
                        </div>
                </div>
                <div class="home-price">
                    <input type="number" class="price-input" id="min-price" placeholder="Harga Min">
                    <span> - </span>
                    <input type="number" class="price-input" id="max-price" placeholder="Harga Max">
                </div>
            </form>

            <h2 class="catalog-title">Semua Produk</h2>

            <div class="products-grid" id="home-products-grid">
                </div>
            
            <div class="pagination" id="home-pagination">
                </div>
            
        </section>

    </main>
    
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/ModalTrigger.js"></script>
    <script src="/public/js/components/TopupModal.js"></script>
    <script src="/public/js/storedetail.js"></script> 
</body>
</html>