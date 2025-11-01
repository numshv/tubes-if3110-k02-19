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
    <link rel="stylesheet" href="../public/css/order-history.css">
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,200..1000;1,6..12,200..1000&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">
  </head>

  <body>
    <?php loadNavbar(); ?>
    <?php renderTopUpModal(); ?>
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
    <script src="../public/js/components/TopupModal.js"></script>
    <script src="../public/js/order-history.js"></script>
  </body>

</html>