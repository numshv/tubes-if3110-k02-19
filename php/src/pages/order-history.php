<?php
require_once __DIR__ . '/../includes/utils.php';

if (!isset($_SESSION['user_id']) || ($_SESSION['user_role'] !== 'BUYER')) {
  header('Location: /');
  exit;
}
  
?>

<!DOCTYPE html>
<html>
  <head>
    <title>Order History</title>
    <link rel="stylesheet" href="../public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="../public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="../public/css/components/TopupModal.css">
    <link rel="stylesheet" href="../public/css/components/Modal.css">
    <link rel="stylesheet" href="../public/css/components/Toast.css">
    <link rel="stylesheet" href="../public/css/order-history.css">
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,200..1000;1,6..12,200..1000&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">
  </head>

  <body>
    <?php loadNavbar(); ?>
    <?php renderTopUpModal(); ?>
    <?php renderToastContainer(); ?>
    
    <?php
    if (isset($_SESSION['toast_message'])) {
        $toastMessage = $_SESSION['toast_message'];
        echo "<script>
            document.addEventListener('DOMContentLoaded', function() {
                showToast('" . addslashes($flashMessage['message']) . "', '" . $flashMessage['type'] . "');
            });
        </script>";
        unset($_SESSION['toast_message']);
    }
    ?>
    
    <div class="order-history-container">
      <div class="order-history-header">
        <h1>
          Daftar Transaksi
        </h1>
  
        <div class="search-bar">
          <img src="../../public/assets/icons/search.svg" alt="search icon">
          <input type="text" id="order-search-input" placeholder="Cari transaksimu di sini...">
        </div>
  
        <div class="status-filter">
          <span class="filter-label">Status</span>
          <button class="status-badge-button active" data-status="all">All</button>
          <button class="status-badge-button" data-status="waiting_approval">Waiting Approval</button>
          <button class="status-badge-button" data-status="approved">Approved</button>
          <button class="status-badge-button" data-status="on_delivery">On Delivery</button>
          <button class="status-badge-button" data-status="received">Received</button>
          <button class="status-badge-button" data-status="rejected">Rejected</button>
        </div>
      </div>
      <div class="order-history-content">
        <div class="order-card">
          <div class="card-header">
            <span class="order-date">29 Okt 2025</span>
            <span class="status-badge received">Received</span>
            <span class="order-id"></span>
          </div>

          <div class="store-name">
            <img src="../../public/assets/icons/store-green.svg" alt="store icon">
            <p>Nama Toko</p>
          </div>

          <div class="card-body">
            <div class="product-section">
              <div class="product-item">
                <div class="product-image"></div>
                <div class="product-details">
                  <div class="product-name">Nama Produk</div>
                  <div class="product-quantity">Qty: 1</div>
                </div>
              </div>
            </div>
            <div class="order-summary">
              <div class="total-section">
                <div class="total-label">Total Belanja</div>
                <div class="total-amount">Rp 184.000</div>
              </div>
              <button class="order-detail-button">Lihat Detail</button>
            </div>
          </div>
        </div>
        <div class="order-none">
          <img src="../../public/assets/icons/no-order.svg">
          <div class="order-none-text">
            <h2>Oops! Transaksi tidak ditemukan</h2>
            <p>Coba reset atau ubah filter kamu, ya!</p>
          </div>
          <button class="reset-filter-button" id="reset-filter">Reset Filter</button>
        </div>
      </div>
    </div>

    <div class="modal-overlay" id="order-detail-modal-overlay"></div>
    <div class="modal" id="order-detail-modal">
      <div class="modal-content order-detail-modal">
        <button class="modal-close-btn" aria-label="Close modal">&times;</button>
        
        <h2 class="modal-title">Detail Transaksi</h2>
        <hr class="modal-separator">
        
        <div class="order-detail-content">
          <div class="order-detail-header">
            <div class="order-status-section">
              <span class="order-status-badge" id="modal-order-status"></span>
            </div>
            
            <div class="order-info-grid">
              <div class="order-info-item">
                <span class="info-label">No. Pesanan</span>
                <span class="info-value" id="modal-order-id"></span>
              </div>
              
              <div class="order-info-item">
                <span class="info-label">Tanggal Pembelian</span>
                <span class="info-value" id="modal-order-date"></span>
              </div>
              
              <div class="order-info-item" id="delivery-time-section" style="display: none;">
                <span class="info-label">Estimasi Delivery</span>
                <span class="info-value" id="modal-delivery-time"></span>
              </div>
              
              <div class="order-info-item" id="received-time-section" style="display: none;">
                <span class="info-label">Waktu Diterima</span>
                <span class="info-value" id="modal-received-time"></span>
              </div>
              
              <div class="order-info-item">
                <span class="info-label">Alamat Pengiriman</span>
                <span class="info-value" id="modal-shipping-address"></span>
              </div>
            </div>
            
            <div class="rejection-reason-section" id="rejection-reason-section" style="display: none;">
              <span class="info-label">Alasan Pembatalan</span>
              <p class="rejection-reason" id="modal-rejection-reason"></p>
            </div>
          </div>
          
          <div class="order-detail-body">
            <div class="detail-section-header">
              <h3>Detail Produk</h3>
              <a href="#" class="store-link" id="modal-store-link">
                <span id="modal-store-name"></span>
                <span class="store-link-arrow">></span>
              </a>
            </div>
            
            <div class="modal-products-list" id="modal-products-list">
            </div>
            
            <div class="modal-total-section">
              <div class="total-breakdown">
                <div class="total-row">
                  <span class="total-label" id="modal-total-label">Total Belanja</span>
                  <span class="total-amount" id="modal-total-amount"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <script src="../public/js/global.js"></script>
    <script src="../public/js/components/TopupModal.js"></script>
    <script src="../public/js/order-history.js"></script>
  </body>

</html>