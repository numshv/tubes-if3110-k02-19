<?php
require_once __DIR__ . '/../../includes/utils.php';

$products = $products ?? [];
$categories = $categories ?? [];
$pageTitle = "Manajemen Produk";
$auctionActiveProductId = $auctionActiveProductId ?? null; 
$hasActiveAuction = $auctionActiveProductId !== null;
$activeAuctionId = $activeAuctionId ?? null;
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/seller_products.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <style>
    .modal-overlay.show, .modal.show {
        display: block !important;
        z-index: 9999 !important; /* Paksa di paling atas */
    }
</style>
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
                    <img src="/public/assets/icons/add.svg" alt="tambah" style="width: 18px; height: 18px; filter: brightness(0) invert(1);">
                    Tambah Produk Baru
                </a>
            </header>

            <div class="controls-section">
                <div class="search-box">
                    <input type="text" id="search-input" placeholder="Cari produk..." class="search-input">
                </div>

                <div class="filters">
                    <select id="category-filter" class="filter-select">
                        <option value="">Semua Kategori</option>
                        <?php foreach ($categories as $cat): ?>
                            <option value="<?php echo htmlspecialchars($cat['category_id']); ?>">
                                <?php echo htmlspecialchars($cat['name']); ?>
                            </option>
                        <?php endforeach; ?>
                    </select>

                    <select id="sort-select" class="filter-select">
                        <option value="name_asc">Nama (A-Z)</option>
                        <option value="name_desc">Nama (Z-A)</option>
                        <option value="price_asc">Harga (Terendah)</option>
                        <option value="price_desc">Harga (Tertinggi)</option>
                        <option value="stock_asc">Stok (Sedikit)</option>
                        <option value="stock_desc">Stok (Banyak)</option>
                    </select>
                </div>
            </div>

            <div id="loading-state" class="loading-state" style="display: none;">
                <div class="spinner"></div>
                <p>Memuat produk...</p>
            </div>

            <div id="empty-state" class="empty-state" style="display: none;">
                <img src="/public/assets/icons/image-off.svg" alt="Empty" class="empty-icon" style="width: 64px; opacity: 0.5;">
                <h3>Belum ada produk</h3>
                <p>Mulai tambahkan produk untuk dijual di toko Anda.</p>
            </div>

            <div id="no-results-state" class="no-results-state" style="display: none;">
                <p>Tidak ada produk yang cocok dengan pencarian atau filter Anda.</p>
            </div>

            <div id="products-container" class="products-container">
                <div class="table-wrapper">
                    <table class="products-table">
                        <thead>
                            <tr>
                                <th style="width: 80px;">Foto</th>
                                <th style="width: 50px;"></th> <th>Nama Produk</th>
                                <th>Kategori</th> <th>Harga</th> <th>Stok</th> <th>Status</th> <th style="width: 220px;">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="products-table-body">
                            <?php foreach ($products as $p): ?>
                                <?php 
                                    $productId = (int)$p['product_id'];
                                    $isThisProductAuctioned = $auctionActiveProductId === $productId;
                                    $canStartAuction = $p['stock'] > 0 && !$hasActiveAuction;
                                ?>
                                <tr>
                                    <td><img src="<?php echo htmlspecialchars($p['main_image_path'] ?? '/public/assets/icons/image-off.svg'); ?>" 
                                            class="product-thumbnail" 
                                            alt="Thumbnail">
                                    </td>
                                    
                                    <td><?php if ($isThisProductAuctioned): ?>
                                            <span class="auction-badge-inline">
                                                Dalam Lelang
                                            </span>
                                        <?php endif; ?>
                                    </td>

                                    <td class="product-name" title="<?php echo htmlspecialchars($p['product_name']); ?>">
                                        <?php echo htmlspecialchars($p['product_name']); ?>
                                    </td>
                                    
                                    <td class="category-list">...</td>
                                    <td class="product-price">...</td>
                                    <td class="product-stock">...</td>
                                    <td>...</td>
                                    <td><div class="action-buttons">
                                            <?php if ($isThisProductAuctioned): ?>
                                                <a href="/app/auction/<?php echo $activeAuctionId; ?>" class="btn btn-sm btn-info btn-view-auction" target="_blank">
                                                    Lihat Lelang
                                                </a>
                                            <?php elseif ($canStartAuction): ?>
                                                <button 
                                                    class="btn btn-sm btn-outline-success btn-auction" 
                                                    data-id="<?php echo $p['product_id']; ?>"
                                                    data-name="<?php echo htmlspecialchars($p['product_name']); ?>"
                                                    data-stock="<?php echo $p['stock']; ?>"
                                                    data-price="<?php echo $p['price']; ?>"
                                                >
                                                    Jadikan Lelang
                                                </button>
                                            <?php endif; ?>
                                            
                                            <a href="/products/edit/<?php echo $p['product_id']; ?>" class="btn-icon btn-edit" title="Edit">Edit</a>
                                            <button class="btn-icon btn-delete" data-id="<?php echo $p['product_id']; ?>" title="Hapus">Hapus</button>
                                        </div>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    </div>

    <!-- Auction Modal -->
    <div class="modal-overlay" id="auction-modal-overlay"></div>
    <div class="modal" id="auction-modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2>Buat Lelang Baru</h2>
                <button class="modal-close-btn" id="close-auction-modal">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
            
            <div class="modal-body">
                <div class="product-info-section">
                    <h3 class="modal-label">Informasi Produk</h3>
                    <h3 class="modal-product-name" id="auction-product-name"></h3>
                    <h3 class="modal-stock-info">Stok tersedia: <strong id="auction-product-stock"></strong> unit</h3>
                </div>
                
                <form id="create-auction-form">
                    <input type="hidden" name="product_id" id="auction-product-id">
                    
                    <div class="form-grid">
                        <div class="form-group">
                            <label for="auction-quantity">
                                Jumlah Dilelang <span class="required">*</span>
                            </label>
                            <input 
                                type="number" 
                                name="quantity" 
                                id="auction-quantity" 
                                min="1" 
                                placeholder="Masukkan jumlah"
                                required
                            >
                            <small class="form-hint">Maksimal sesuai stok tersedia</small>
                        </div>
                        
                        <div class="form-group">
                            <label for="auction-start-price">
                                Harga Awal <span class="required">*</span>
                            </label>
                            <div class="input-with-prefix">
                                <span class="input-prefix">Rp</span>
                                <input 
                                    type="number" 
                                    name="starting_price" 
                                    id="auction-start-price"
                                    min="1000"
                                    step="1000"
                                    placeholder="0"
                                    required
                                >
                            </div>
                            <small class="form-hint">Minimal Rp 1.000</small>
                        </div>
                    </div>

                    <div class="form-group">
                        <label for="auction-increment">
                            Minimal Kelipatan Bid <span class="required">*</span>
                        </label>
                        <div class="input-with-prefix">
                            <span class="input-prefix">Rp</span>
                            <input 
                                type="number" 
                                name="min_increment" 
                                id="auction-increment" 
                                min="1000" 
                                step="1000" 
                                value="10000"
                                placeholder="0"
                                required
                            >
                        </div>
                        <small class="form-hint">Kelipatan minimum untuk setiap bid</small>
                    </div>

                    <div class="form-grid">
                        <div class="form-group">
                            <label for="auction-start-time">
                                Waktu Mulai <span class="required">*</span>
                            </label>
                            <input 
                                type="datetime-local" 
                                name="start_time" 
                                id="auction-start-time"
                                required
                            >
                            <small class="form-hint">Kapan lelang dimulai</small>
                        </div>
                        
                        <!-- <div class="form-group">
                            <label for="auction-end-time">
                                Waktu Selesai <span class="required">*</span>
                            </label>
                            <input 
                                type="datetime-local" 
                                name="end_time" 
                                id="auction-end-time"
                                required
                            >
                            <small class="form-hint">Kapan lelang berakhir</small>
                        </div> -->
                    </div>

                    <div class="modal-error" id="auction-error" style="display: none;">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="12" y1="8" x2="12" y2="12"></line>
                            <line x1="12" y1="16" x2="12.01" y2="16"></line>
                        </svg>
                        <span id="auction-error-text"></span>
                    </div>

                    <div class="modal-actions">
                        <button type="button" id="cancel-auction-btn" class="btn btn-secondary">
                            Batal
                        </button>
                        <button type="submit" id="submit-auction-btn" class="btn btn-primary">
                            <span id="auction-submit-text">Buat Lelang</span>
                            <div class="btn-spinner" id="auction-spinner" style="display: none;"></div>
                        </button>
                    </div>
                </form>
            </div>
        </div>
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
        window.auctionActiveProductId = <?php echo json_encode($auctionActiveProductId); ?>;
        window.hasActiveAuction = <?php echo json_encode($hasActiveAuction); ?>;
        window.activeAuctionId = <?php echo json_encode($activeAuctionId); ?>;
    </script>
    <script src="/public/js/seller_products.js"></script>
</body>
</html>