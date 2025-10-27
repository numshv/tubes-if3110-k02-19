<?php
require_once __DIR__ . '/../includes/utils.php';
?>
<!DOCTYPE html>
<html>
<head>
    <title><?php echo htmlspecialchars($product['product_name']); ?></title>
</head>
<body>
    <?php loadNavbar(); ?>
    <main class="main-content">
        <h1><?php echo htmlspecialchars($product['product_name']); ?></h1>
        <p><strong>Harga:</strong> Rp <?php echo number_format($product['price']); ?></p>
        <p><strong>Stok:</strong> <?php echo htmlspecialchars($product['stock']); ?></p>
        <div>
            <strong>Deskripsi:</strong>
            <p><?php echo nl2br(htmlspecialchars($product['description'])); ?></p>
        </div>
        <a href="/">Kembali</a>
    </main>
</body>
</html>