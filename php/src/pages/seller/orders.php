<?php
require_once __DIR__ . '/../../includes/utils.php';

$orderCounts = $orderCounts ?? [
    'all' => 0,
    'waiting_approval' => 0,
    'approved' => 0,
    'on_delivery' => 0,
    'received' => 0,
    'rejected' => 0
];
$pageTitle = "Order Management";
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="stylesheet" href="/public/css/style.css">
    <link rel="stylesheet" href="/public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="/public/css/seller_orders.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
</head>
<body>
    <div class="seller-layout">
        
        <?php loadNavbar(); ?>

        <main class="seller-main-content main-content">
            <header class="page-header">
                <div class="header-content">
                    <h1>Order Management</h1>
                    <p>Kelola pesanan yang masuk ke toko Anda</p>
                </div>
            </header>

            <div class="controls">
                <div class="search-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <path d="m21 21-4.35-4.35"></path>
                    </svg>
                    <input type="text" id="search-input" placeholder="Cari berdasarkan Order ID atau Nama Buyer...">
                </div>
            </div>
            
            <div class="status-tabs">
                <button class="tab-btn active" data-status="all">
                    Semua
                    <span class="badge" id="count-all"><?php echo $orderCounts['all']; ?></span>
                </button>
                <button class="tab-btn" data-status="waiting_approval">
                    Menunggu Persetujuan
                    <span class="badge waiting" id="count-waiting_approval"><?php echo $orderCounts['waiting_approval']; ?></span>
                </button>
                <button class="tab-btn" data-status="approved">
                    Disetujui
                    <span class="badge approved" id="count-approved"><?php echo $orderCounts['approved']; ?></span>
                </button>
                <button class="tab-btn" data-status="on_delivery">
                    Dalam Pengiriman
                    <span class="badge delivery" id="count-on_delivery"><?php echo $orderCounts['on_delivery']; ?></span>
                </button>
                <button class="tab-btn" data-status="received">
                    Selesai
                    <span class="badge received" id="count-received"><?php echo $orderCounts['received']; ?></span>
                </button>
                <button class="tab-btn" data-status="rejected">
                    Ditolak
                    <span class="badge rejected" id="count-rejected"><?php echo $orderCounts['rejected']; ?></span>
                </button>
            </div>

            <div id="loading-state" class="loading-state" style="display: none;">
                <div class="spinner"></div>
                <p>Memuat data order...</p>
            </div>

            <div id="empty-state" class="empty-state" style="display: none;">
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M20 7h-9"></path>
                    <path d="M14 17H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5.5"></path>
                    <path d="M4 15s1-1 4-1 5 2 8 2"></path>
                    <circle cx="18" cy="18" r="3"></circle>
                    <path d="m22 22-1.5-1.5"></path>
                </svg>
                <h3 id="empty-title">Tidak ada order</h3>
                <p id="empty-message">Belum ada order yang masuk untuk status ini.</p>
            </div>

            <div id="orders-table-container" style="display: none;">
                <div class="table-wrapper">
                    <table class="orders-table">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Tanggal</th>
                                <th>Nama Buyer</th>
                                <th>Produk</th>
                                <th>Total Harga</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="orders-tbody">
                            </tbody>
                    </table>
                </div>

                <div class="pagination" id="pagination">
                    </div>
            </div>
        </main>
    </div>

    <div id="detail-modal-overlay" class="modal-overlay"></div>
    <div id="detail-modal" class="modal order-detail-modal">
        <div class="modal-header">
            <h2>Detail Order</h2>
            <button class="close-btn" id="close-detail-modal">&times;</button>
        </div>
        <div class="modal-body" id="detail-modal-content">
            </div>
    </div>    <!-- Approve Modal -->
    <div id="approve-modal-overlay" class="modal-overlay"></div>
    <div id="approve-modal" class="modal approve-modal">
        <div class="modal-header">
            <h2>Setujui Order</h2>
            <button class="close-btn" id="close-approve-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Apakah Anda yakin ingin menyetujui order ini?</p>
            <p class="modal-warning">Setelah disetujui, Anda harus mengirimkan barang ke pembeli.</p>
            <input type="hidden" id="approve-order-id">
            <div class="error-message" id="approve-error"></div>
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" id="cancel-approve-btn">Batal</button>
                <button type="button" class="btn btn-success" id="submit-approve-btn">
                    <span id="approve-text">Ya, Setujui</span>
                    <span id="approve-spinner" class="spinner-small" style="display: none;"></span>
                </button>
            </div>
        </div>
    </div>

    <!-- Reject Modal -->
    <div id="reject-modal-overlay" class="modal-overlay"></div>
    <div id="reject-modal" class="modal reject-modal">
        <div class="modal-header">
            <h2>Tolak Order</h2>
            <button class="close-btn" id="close-reject-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Masukkan alasan penolakan order ini. Saldo buyer dan stok produk akan dikembalikan secara otomatis.</p>
            <form id="reject-form">
                <input type="hidden" id="reject-order-id">
                <div class="form-group">
                    <label for="reject-reason">Alasan Penolakan <span class="required">*</span></label>
                    <textarea id="reject-reason" rows="4" placeholder="Contoh: Stok habis, produk tidak tersedia, dll." required></textarea>
                    <div class="error-message" id="reject-error"></div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" id="cancel-reject-btn">Batal</button>
                    <button type="submit" class="btn btn-danger" id="submit-reject-btn">
                        <span id="reject-text">Tolak Order</span>
                        <span id="reject-spinner" class="spinner-small" style="display: none;"></span>
                    </button>
                </div>
            </form>
        </div>
    </div>

    <div id="delivery-modal-overlay" class="modal-overlay"></div>
    <div id="delivery-modal" class="modal delivery-modal">
        <div class="modal-header">
            <h2>Kirim Barang</h2>
            <button class="close-btn" id="close-delivery-modal">&times;</button>
        </div>
        <div class="modal-body">
            <p>Masukkan estimasi waktu pengiriman untuk order ini.</p>
            <form id="delivery-form">
                <input type="hidden" id="delivery-order-id">
                <div class="form-group">
                    <label for="delivery-time">Estimasi Waktu Pengiriman <span class="required">*</span></label>
                    <input type="date" id="delivery-time" required min="<?php echo date('Y-m-d'); ?>">
                    <small class="form-hint">Pilih tanggal estimasi barang akan sampai</small>
                    <div class="error-message" id="delivery-error"></div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" id="cancel-delivery-btn">Batal</button>
                    <button type="submit" class="btn btn-primary" id="submit-delivery-btn">
                        <span id="delivery-text">Kirim Barang</span>
                        <span id="delivery-spinner" class="spinner-small" style="display: none;"></span>
                    </button>
                </form>
            </div>
        </div>
    </div>

    <div id="toast" class="toast"></div>

    <script src="/public/js/components/SellerSidebar.js"></script>
    <script src="/public/js/seller_orders.js"></script>
</body>
</html>