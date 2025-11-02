<?php
require_once __DIR__ . '/../includes/utils.php';

$errorCode = $_GET['code'] ?? $_SESSION['error_code'] ?? 404;
$errorMessage = $_GET['message'] ?? $_SESSION['error_message'] ?? null;

if (isset($_SESSION['error_code'])) {
    unset($_SESSION['error_code']);
}
if (isset($_SESSION['error_message'])) {
    unset($_SESSION['error_message']);
}

http_response_code($errorCode);

if (!$errorMessage) {
    $errorMessage = 'Terjadi kesalahan yang tidak diketahui';
}

$redirectLink = '/';
if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
    $redirectLink = '/dashboard';
}
?>

<!DOCTYPE html>
<html>
  <head>
    <title>Error</title>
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
      <h1>Error <?php echo htmlspecialchars($errorCode, ENT_QUOTES, 'UTF-8'); ?></h1>
      <p><?php echo htmlspecialchars($errorMessage, ENT_QUOTES, 'UTF-8'); ?></p>
      <a href="<?php echo htmlspecialchars($redirectLink, ENT_QUOTES, 'UTF-8'); ?>" class="back-button">Kembali</a>
    </div>
    <script src="../public/js/global.js"></script>
    <script src="../public/js/components/TopupModal.js"></script>
  </body>
</html>