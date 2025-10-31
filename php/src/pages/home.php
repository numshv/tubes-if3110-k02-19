<?php

require_once __DIR__ . '/../includes/utils.php';

if (isset($_SESSION['user_id']) && isset($_SESSION['user_role'])) {
  $userRole = $_SESSION['user_role'];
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
    <link rel="stylesheet" href="../public/css/components/Loading.css">
    <link rel="stylesheet" href="../public/css/home.css">
    <link rel="stylesheet" href="../public/css/components/Modal.css">
  </head>

  <body style="margin: 0;">
    <?php loadNavbar(); ?>
    <?php renderLoginRequiredModal();  ?>
    <?php renderTopUpModal();  ?>
    <?php renderLoadingOverlay();?>


    <main>
      <h1>Welcome to wbdpedia</h1>
      <p>This is the home page.</p>
      <?php
        echo '<p>Session ID: ' . session_id() . '</p>';
      ?>
      <h2><?php echo $welcomeMessage; ?></h2>
      <h2>Daftar Produk:</h2>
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
    </main>
    <?php renderToastContainer(); ?>
    <script src="/public/js/global.js"></script>
    <script src="../public/js/components/ModalTrigger.js"></script> 
    <script src="../public/js/components/TopupModal.js"></script>
  </body>
</html>