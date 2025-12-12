<?php
require_once __DIR__ . '/../../includes/utils.php';

if (!isset($productId)) {
    $productId = null;
}
if (!isset($product)) {
    $product = null;
}
$pageTitle = "Review Produk";
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/seller_product_reviews.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
</head>
<body>
    <div class="seller-layout">
        <?php loadNavbar(); ?>

        <main class="seller-main-content main-content">
            <h1>Ulasan Produk</h1>

            <div id="loading-state" class="loading-state">
                <div class="spinner"></div>
                <p>Memuat ulasan...</p>
            </div>

            <div id="empty-state" class="empty-state" style="display: none;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" class="empty-icon">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke-width="2"/>
                </svg>
                <h3>Belum Ada Ulasan</h3>
                <p>Produk ini belum memiliki ulasan dari pembeli.</p>
            </div>

            <div id="reviews-container" class="reviews-container" style="display: none;">
                <div id="reviews-list" class="reviews-list">
                </div>

                <div id="pagination" class="pagination" style="display: none;">
                    <button id="prev-btn" class="btn-pagination" disabled>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M15 18l-6-6 6-6" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                        Prev
                    </button>
                    <span id="page-info">Halaman 1 dari 1</span>
                    <button id="next-btn" class="btn-pagination" disabled>
                        Next
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M9 18l6-6-6-6" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
            </div>
        </main>
    </div>

    <div id="image-modal" class="modal-overlay" style="display: none;">
        <div class="image-modal-content">
            <button class="close-modal" id="close-image-modal">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M18 6L6 18M6 6l12 12" stroke-width="2" stroke-linecap="round"/>
                </svg>
            </button>
            <img id="modal-image" src="" alt="Review Image">
            <div class="image-nav">
                <button id="prev-image" class="image-nav-btn">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M15 18l-6-6 6-6" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                </button>
                <span id="image-counter">1 / 1</span>
                <button id="next-image" class="image-nav-btn">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M9 18l6-6-6-6" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                </button>
            </div>
        </div>
    </div>

    <div id="toast" class="toast"></div>

    <script>
        const productId = <?php echo json_encode($productId); ?>;
        console.log('PHP productId value:', <?php echo json_encode($productId); ?>);
        console.log('typeof productId:', typeof productId);
    </script>
    <script src="/public/js/seller_product_reviews.js"></script>
</body>
</html>
