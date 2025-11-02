<?php
require_once __DIR__ . '/../../includes/utils.php';

$storeInfo = $storeInfo ?? [];

$pageTitle = "Dashboard Toko";

$storeName = htmlspecialchars($storeInfo['store_name'] ?? 'Toko Saya');
$storeDescription = $storeInfo['store_description'] ?? 'Deskripsi toko belum diatur.';
$storeLogo = htmlspecialchars($storeInfo['store_logo_path'] ?? '');
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/seller_dashboard.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link href="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css" rel="stylesheet" />
</head>
<body>
    <div class="seller-layout">
        
        <?php loadNavbar(); ?>

        <main class="seller-main-content main-content">
            <header class="dashboard-header">
                <h1>Selamat Datang, <?php echo htmlspecialchars($_SESSION['user_name']); ?>!</h1>
                <p>Kelola toko Anda dan lihat performanya di sini.</p>
            </header>
            
            <section class="quick-actions">
                <a href="/products/add" class="action-btn action-btn--primary">
                    <img src="/public/assets/icons/add.svg" alt="add-new-product">
                    Tambah Produk Baru
                </a>
                <a href="/dashboard/export" class="action-btn action-btn--export">
                    <img src="/public/assets/icons/export.svg" alt="export-laporan">
                    Export Laporan (CSV)
                </a>
            </section>

            <section class="stats-grid">
                <div class="stat-card">
                    <div class="card-content">
                        <span class="card-label">Total Pendapatan</span>
                        <span class="card-value" id="stat-revenue">Rp 0</span>
                    </div>
                    <img src="/public/assets/icons/dollar-sign.svg" alt="dollar" class="card-icon">
                </div>
                
                <div class="stat-card">
                    <div class="card-content">
                        <span class="card-label">Total Produk Unik</span>
                        <span class="card-value" id="stat-products">0</span>
                    </div>
                    <img src="/public/assets/icons/package.svg" alt="package" class="card-icon">
                </div>

                <div class="stat-card">
                    <div class="card-content">
                        <span class="card-label">Pesanan Perlu Diproses</span>
                        <span class="card-value" id="stat-pending-orders">0</span>
                    </div>
                    <img src="/public/assets/icons/process.svg" alt="process" class="card-icon card-icon--warning">
                </div>

                <div class="stat-card">
                    <div class="card-content">
                        <span class="card-label">Stok Menipis</span>
                        <span class="card-value" id="stat-low-stock">0</span>
                    </div>
                     <img src="/public/assets/icons/chart.svg" alt="chart" class="card-icon card-icon--danger">
                </div>
            </section>
            
            <section class="store-header-info">
                <h2>Informasi Toko</h2>
                <div class="store-details-card">
                    <div class="store-logo-container">
                        <img id="store-logo-display" src="<?php echo $storeLogo ? htmlspecialchars($storeLogo, ENT_QUOTES, 'UTF-8') : '/public/assets/icons/store.svg'; ?>" alt="Logo Toko" class="store-logo-preview">
                    </div>
                    <div class="store-text-info">
                        <h3 id="store-name-display" class="store-name-editable" data-field="store_name">
                            <?php echo htmlspecialchars($storeName, ENT_QUOTES, 'UTF-8'); ?>
                        </h3>
                        <p id="store-description-display" class="store-description-editable" data-field="store_description">
                            <?php echo sanitizeRichText($storeDescription); ?>
                        </p>
                    </div>
                    <button id="edit-store-info-btn" class="action-btn">Edit Info</button>
                </div>
            </section>

            <div class="modal-overlay" id="edit-store-overlay" style="display: none;"></div>
            
            <div class="modal" id="edit-store-modal" style="display: none;">
                <div class="modal-content">
                    <form id="edit-store-form">
                        <h2>Edit Informasi Toko</h2>
                        
                        <div class="modal-loading-overlay" style="display: none;">
                            <div class="spinner"></div>
                            <span>Menyimpan...</span>
                        </div>

                        <div class="modal-error-message" style="display: none;"></div>

                        <!-- Store Logo Preview (Clickable) -->
                        <div class="form-group">
                            <label>Logo Toko</label>
                            <div class="modal-logo-preview-container">
                                <img id="modal-logo-preview" src="/public/assets/icons/store.svg" alt="Logo Preview" class="modal-logo-preview">
                                <div class="modal-logo-overlay">
                                    <span>Klik untuk ubah</span>
                                </div>
                            </div>
                            <input type="file" id="modal-store-logo" name="store_logo" accept="image/*" style="display: none;">
                            <small>Klik gambar untuk mengganti logo toko.</small>
                        </div>

                        <div class="form-group">
                            <label for="modal-store-name">Nama Toko</label>
                            <input type="text" id="modal-store-name" name="store_name" required>
                        </div>

                        <div class="form-group">
                            <label>Deskripsi Toko</label>
                            <div id="modal-store-description"></div>
                            <input type="hidden" name="store_description">
                        </div>
                        
                        <div class="modal-actions">
                            <button type="button" id="modal-cancel-btn" class="action-btn action-btn--secondary">Batal</button>
                            <button type="submit" id="modal-save-btn" class="action-btn action-btn--primary">Simpan</button>
                        </div>
                    </form>
                </div>
            </div>
        </main>    </div>
    <!-- <script src="/public/js/components/SellerSidebar.js"></script> -->
    <script>
        // Pass PHP data to JavaScript (sama seperti di edit_product.php)
        window.originalStoreInfo = {
            store_name: <?php echo json_encode($storeName); ?>,
            store_description: <?php echo json_encode($storeDescription); ?>,
            store_logo_path: <?php echo json_encode($storeLogo); ?>
        };
    </script>
    <script src="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js"></script>
    <script src="/public/js/seller_dashboard.js"></script>
</body>
</html>