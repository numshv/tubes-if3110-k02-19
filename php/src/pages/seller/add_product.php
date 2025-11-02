<?php
require_once __DIR__ . '/../../includes/utils.php';

$categories = $categories ?? [];
$pageTitle = "Tambah Produk Baru";
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="/public/css/seller_add_product.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link href="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css" rel="stylesheet" />
</head>
<body>
    <div class="seller-layout">
        
        <?php loadNavbar(); ?>

        <main class="seller-main-content main-content">
            <header class="page-header">
                <div class="header-content">
                    <h1>Tambah Produk Baru</h1>
                    <p>Lengkapi formulir di bawah untuk menambahkan produk ke toko Anda.</p>
                </div>
            </header>

            <div class="form-container">
                <form id="add-product-form" enctype="multipart/form-data">
                    
                    <div class="form-section">
                        <h2>Foto Produk</h2>
                        <div class="form-group">
                            <label>Foto Produk <span class="required">*</span></label>
                            <div class="image-upload-container">
                                <div class="image-preview-wrapper" id="image-preview-wrapper">
                                    <img id="image-preview" src="/public/assets/icons/image-off.svg" alt="Preview" class="image-preview">
                                    <div class="image-overlay">
                                        <span>Klik untuk pilih foto</span>
                                    </div>
                                </div>
                                <input type="file" id="product-image" name="product_image" accept="image/jpeg,image/jpg,image/png,image/webp" style="display: none;" required>
                                <button type="button" id="change-image-btn" class="btn btn-secondary" style="display: none;">
                                    <img src="/public/assets/icons/repeat.svg" alt="change-photo" style="width: 18px; height: 18px;">
                                    Ganti Foto
                                </button>
                            </div>
                            <small class="form-hint">Format: JPG, JPEG, PNG, WEBP. Maksimal 2MB.</small>
                            <div class="error-message" id="image-error"></div>
                        </div>
                    </div>

                    <div class="form-section">
                        <h2>Informasi Produk</h2>
                        
                        <div class="form-group">
                            <label for="product-name">Nama Produk <span class="required">*</span></label>
                            <input type="text" id="product-name" name="product_name" maxlength="200" required>
                            <div class="char-counter">
                                <span id="name-counter">0</span>/200
                            </div>
                            <div class="error-message" id="name-error"></div>
                        </div>

                        <div class="form-group">
                            <label>Deskripsi Produk <span class="required">*</span></label>
                            <div id="product-description"></div>
                            <input type="hidden" name="product_description" id="product-description-hidden" required>
                            <div class="char-counter">
                                <span id="desc-counter">0</span>/1000
                            </div>
                            <div class="error-message" id="description-error"></div>
                        </div>                        <div class="form-row">
                            <div class="form-group">
                                <label>Kategori <span class="required">*</span></label>
                                <div id="categories-container">
                                    <div class="category-item">
                                        <select class="product-category" name="product_category[]" required>
                                            <option value="">Pilih Kategori</option>
                                            <?php foreach ($categories as $category): ?>
                                                <option value="<?php echo htmlspecialchars($category['category_id']); ?>">
                                                    <?php echo htmlspecialchars($category['name']); ?>
                                                </option>
                                            <?php endforeach; ?>
                                        </select>
                                        <button type="button" class="btn-remove-category" style="display: none;" title="Hapus kategori">
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                                <path d="M18 6L6 18M6 6l12 12"/>
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                <button type="button" id="add-category-btn" class="btn-add-category">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M12 5v14M5 12h14"/>
                                    </svg>
                                    Tambah Kategori
                                </button>
                                <div class="error-message" id="category-error"></div>
                            </div>

                            <div class="form-group">
                                <label for="product-price">Harga <span class="required">*</span></label>
                                <div class="input-with-prefix">
                                    <div class="prefix">Rp</div>
                                    <input type="text" id="product-price" name="product_price" inputmode="numeric" required>
                                </div>
                                <small class="form-hint">Minimal Rp 1.000</small>
                                <div class="error-message" id="price-error"></div>
                            </div>
                        </div>

                        <div class="form-group">
                            <label for="product-stock">Stok <span class="required">*</span></label>
                            <input type="number" id="product-stock" name="product_stock" min="0" value="1" required>
                            <small class="form-hint">Minimal 0</small>
                            <div class="error-message" id="stock-error"></div>
                        </div>
                    </div>

                    <div class="upload-progress" id="upload-progress" style="display: none;">
                        <div class="progress-bar">
                            <div class="progress-fill" id="progress-fill"></div>
                        </div>
                        <span class="progress-text" id="progress-text">Uploading... 0%</span>
                    </div>

                    <div class="form-actions">
                        <button type="button" id="cancel-btn" class="btn btn-secondary">Batal</button>
                        <button type="submit" id="submit-btn" class="btn btn-primary">
                            <span id="submit-text">Simpan Produk</span>
                            <div class="btn-spinner" id="submit-spinner" style="display: none;"></div>
                        </button>
                    </div>
                </form>
            </div>
        </main>
    </div>
    <div class="modal-overlay" id="cancel-modal-overlay"></div>
    <div class="modal" id="cancel-modal">
        <div class="modal-content">
            <h2>Batalkan Penambahan Produk?</h2>
            <p>Apakah Anda yakin ingin membatalkan? Semua data yang Anda masukkan akan hilang.</p>
            <div class="modal-actions">
                <button type="button" id="cancel-modal-close-btn" class="btn btn-secondary">Lanjut Mengisi</button>
                <button type="button" id="cancel-modal-confirm-btn" class="btn btn-danger">Ya, Batalkan</button>
            </div>
        </div>
    </div>
    <div id="toast" class="toast"></div>

    <script src="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js"></script>
    <script src="/public/js/seller_add_product.js"></script>
</body>
</html>