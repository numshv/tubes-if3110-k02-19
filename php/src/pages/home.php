<?php

require_once __DIR__ . '/../includes/utils.php';

if (isset($_SESSION['user_id']) && isset($_SESSION['role'])) {
  $userRole = $_SESSION['role'];
  $welcomeMessage = "Welcome, " . htmlspecialchars($_SESSION['username'] ?? 'User') . " (" . htmlspecialchars($userRole) . ")";
} else {
  $userRole = "GUEST";
  $welcomeMessage = "Welcome, GUEST" ;
}

?>

<!DOCTYPE html>
<html>
  <head>
    <title>Home</title>
    <link rel="stylesheet" href="../public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="../public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="../public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="../public/css/components/TopupModal.css">
    <link rel="stylesheet" href="../public/css/components/Toast.css">
    <link rel="stylesheet" href="../public/css/home.css">
    <link rel="stylesheet" href="../public/css/components/Modal.css">
  </head>

  <body style="margin: 0;">
    <?php loadNavbar(); ?>
    <?php renderLoginRequiredModal();  ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>
    <!-- navbar -->

    <div class="home-page">
      <form class="home-header" id="form-filter-search" method="GET" action="/products/filter-search">
        <div class="home-search">
          <input type="text" class="search-bar" id="home-search-bar" placeholder="Cari produk...">
        </div>
        <div class="home-categories">
          <button class="category-button" id="home-category-button">
            <span>Kategori</span>
            <span>▼</span>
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
      <div class="home-body">
        <div class="products-grid" id="home-products-grid">

        </div>

        <div class="pagination" id="home-pagination">

        </div>
      </div>

      <ul>
          <?php 
          if (empty($products)): 
          ?>
              <li>Belum ada produk untuk ditampilkan.</li>
          <?php 
          else: 
              foreach ($products as $product): 
          ?>
              <li>
                  <a href="/product/<?php echo htmlspecialchars($product['product_id']); ?>">
                      <?php echo htmlspecialchars($product['product_name']); ?>
                  </a>
              </li>
          <?php 
              endforeach; 
          endif;
          ?>
      </ul>
    </div>
    <?php renderToastContainer(); ?>
    <script src="/public/js/global.js"></script>
    <script src="../public/js/components/ModalTrigger.js"></script> 
    <script src="../public/js/components/TopupModal.js"></script>
    <script src="../public/js/home.js"></script>
  </body>
</html>