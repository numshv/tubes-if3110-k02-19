<?php
require_once __DIR__ . '/../includes/utils.php';

$redirectLink = '/';
if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
    $redirectLink = '/dashboard';
}
?>

<!DOCTYPE html>
<html>
  <head>
    <title>Error Page</title>
    <link rel="stylesheet" href="../public/css/error.css">
    <link rel="stylesheet" href="../public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="../public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="../public/css/components/NavbarSeller.css">
    <link rel="stylesheet" href="../public/css/components/TopupModal.css">
    <link rel="stylesheet" href="../public/css/components/Toast.css">
    <link rel="stylesheet" href="../public/css/components/Modal.css">
  </head>

  <body>
    <?php loadNavbar(); ?>
    <?php renderTopUpModal();  ?>
    <?php renderToastContainer(); ?>
    <div class="error-container">
      <h1>Error 404</h1>
      <p>Oops! Halaman yang Anda cari tidak ditemukan</p>
      <a href="<?php echo htmlspecialchars($redirectLink, ENT_QUOTES, 'UTF-8'); ?>" class="back-button">Kembali</a>
    </div>
    <script src="../public/js/global.js"></script>
    <script src="../public/js/components/TopupModal.js"></script>
  </body>
</html>