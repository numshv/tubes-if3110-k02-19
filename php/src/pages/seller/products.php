<?php
require_once __DIR__ . '/../../includes/utils.php';

$products = $products ?? [];
$categories = $categories ?? [];
$pageTitle = "Manajemen Produk";
?>

<!DOCTYPE html>
<html lang="id">
<head>    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/seller_products.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
</head>
<body>
    <div class="seller-layout">
        
        <?php loadNavbar(); ?>

        <main class="seller-main-content main-content">
            <header class="page-header">
                <div class="header-content">
                    <h1>Manajemen Produk</h1>
                    <p>Kelola semua produk di toko Anda.</p>
                </div>
                <a href="/products/add" class="btn btn-primary">
                    <img src="/public/assets/icons/add.svg" alt="tambah-produk" style="width: 18px; height: 18px; filter: brightness(0) invert(1);">
                    Tambah Produk Baru
                </a>
            </header>

            <!-- Search and Filter Section -->
            <div class="controls-section">
                <div class="search-box">
                    <input type="text" id="search-input" placeholder="Cari produk..." class="search-input">
                </div>
                
                <div class="filters">
                    <select id="category-filter" class="filter-select">
                        <option value="">Semua Kategori</option>
                        <?php foreach ($categories as $category): ?>
                            <option value="<?php echo htmlspecialchars($category['category_id']); ?>">
                                <?php echo htmlspecialchars($category['name']); ?>
                            </option>
                        <?php endforeach; ?>
                    </select>

                    <select id="sort-select" class="filter-select">
                        <option value="name_asc">Nama (A-Z)</option>
                        <option value="name_desc">Nama (Z-A)</option>
                        <option value="price_asc">Harga (Terendah)</option>
                        <option value="price_desc">Harga (Tertinggi)</option>
                        <option value="stock_asc">Stok (Terendah)</option>
                        <option value="stock_desc">Stok (Tertinggi)</option>
                    </select>
                </div>
            </div>

            <div id="loading-state" class="loading-state" style="display: none;">
                <div class="spinner"></div>
                <p>Memuat produk...</p>
            </div>

            <div id="empty-state" class="empty-state" style="display: none;">
                <img src="/public/assets/icons/package.svg" alt="package" class="empty-icon">
                <h3>Belum Ada Produk</h3>
                <p>Anda belum memiliki produk. Tambahkan produk pertama Anda sekarang!</p>
                <a href="/products/add" class="btn btn-primary">
                    <img src="/public/assets/icons/add.svg" alt="add-produk" style="width: 18px; height: 18px; filter: brightness(0) invert(1);">
                    Tambah Produk Pertama
                </a>
            </div>

            <div id="products-container" class="products-container">
                <div class="table-wrapper">
                    <table class="products-table">
                        <thead>
                            <tr>
                                <th style="width: 80px;">Foto</th>
                                <th>Nama Produk</th>
                                <th>Kategori</th>
                                <th>Harga</th>
                                <th>Stok</th>
                                <th>Status</th>
                                <th style="width: 150px;">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="products-table-body">
                        </tbody>
                    </table>
                </div>

                <div id="no-results-state" class="no-results-state" style="display: none;">
                    <p>Tidak ada produk yang cocok dengan pencarian Anda.</p>
                </div>
            </div>
        </main>
    </div>

    <div class="modal-overlay" id="delete-modal-overlay"></div>
    <div class="modal" id="delete-modal">
        <div class="modal-content">
            <h2>Konfirmasi Hapus Produk</h2>
            <p>Apakah Anda yakin ingin menghapus produk ini?</p>
            <p class="warning-text">
                <strong id="product-name-confirm"></strong>
            </p>
            <p class="warning-text" id="pending-orders-warning" style="display: none; color: #f44336;">
                Produk ini memiliki pesanan yang sedang diproses. Tidak dapat dihapus.
            </p>
            
            <div class="modal-loading" id="delete-loading" style="display: none;">
                <div class="spinner"></div>
                <span>Menghapus produk...</span>
            </div>

            <div class="modal-actions">
                <button type="button" id="cancel-delete-btn" class="btn btn-secondary">Batal</button>
                <button type="button" id="confirm-delete-btn" class="btn btn-danger">Hapus</button>
            </div>
        </div>
    </div>

    <div id="toast" class="toast"></div>

    <script>
        window.initialProducts = <?php echo json_encode($products); ?>;
    </script>
    <script src="/public/js/seller_products.js"></script>
</body>
</html>
