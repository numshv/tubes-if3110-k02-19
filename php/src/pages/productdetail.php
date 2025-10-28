<?php
require_once __DIR__ . '/../includes/utils.php';

// --- Placeholder Data ---
$categories = $product['categories'] ?? ['Elektronik', 'Perabotan']; // Example

$store = $product['store'] ?? [
    'store_id' => 1, 
    'store_name' => 'Toko Wbd',
    'store_description' => 'Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id cursus mi pretium tellus duis convallis. Tempus leo eu aenean sed diam urna tempor.',
    'store_logo_path' => null 
];
// --- End Placeholder ---

?>
<!DOCTYPE html>
<html>
<head>
    <title><?php echo htmlspecialchars($product['product_name']); ?> - wbdpedia</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/QuantitySelector.css">
    <link rel="stylesheet" href="/public/css/productdetail.css">
</head>
<body style="margin: 0;">
    
    <?php loadNavbar(); ?>

    <div class="product-detail-page">

        <aside class="left-column">
            <div class="image-container">
                <?php 
                $imagePath = $product['main_image_path'] ?? null;
                if ($imagePath): 
                ?>
                    <img src="<?php echo htmlspecialchars($imagePath); ?>" alt="<?php echo htmlspecialchars($product['product_name']); ?>" class="product-image">
                <?php else: ?>
                    <div class="image-placeholder">
                        <img src="/public/assets/icons/image-off.svg" alt="Gambar tidak tersedia" class="placeholder-icon">
                    </div>
                <?php endif; ?>
            </div>
            </aside>

        <main class="middle-column">
            <section class="product-info">
                <h1><?php echo htmlspecialchars($product['product_name']); ?></h1>
                <p class="product-price">Rp <?php echo number_format($product['price']); ?></p>
                <p class="product-stock">Stok: <?php echo htmlspecialchars($product['stock']); ?></p>
            </section>

            <section class="product-categories">
                <h2>Category:</h2>
                <div class="category-tags">
                    <?php foreach ($categories as $category): ?>
                        <span class="category-tag"><?php echo htmlspecialchars($category); ?></span>
                    <?php endforeach; ?>
                </div>
            </section>

            <section class="product-description expandable-section" id="product-description-section">
                <h2>Deskripsi Produk</h2>
                <div class="description-content" id="product-description-content">
                    <?php echo nl2br(htmlspecialchars($product['description'])); ?>
                </div>
                <button class="expand-toggle" data-target="product-description-content">Lihat Selengkapnya</button>
            </section>

            <hr class="section-divider">

            <section class="store-info">
                 <a href="/store/<?php echo $store['store_id']; ?>" class="store-profile-link">
                    <div class="store-avatar">
                         <?php 
                         if (empty($store['store_logo_path'])) {
                             echo '<img src="/public/assets/icons/user-round.svg" alt="Default Avatar" class="store-avatar-icon">';
                         } else {
                             echo '<img src="' . htmlspecialchars($store['store_logo_path']) . '" alt="' . htmlspecialchars($store['store_name']) . ' Logo" class="store-avatar-image">';
                         } 
                         ?>
                    </div>
                    <span class="store-name"><?php echo htmlspecialchars($store['store_name']); ?></span>
                 </a>
            </section>
             
            <section class="store-description expandable-section" id="store-description-section">
                 <h2>Deskripsi Toko</h2>
                 <div class="description-content" id="store-description-content">
                     <?php echo nl2br(htmlspecialchars($store['description'])); ?>
                 </div>
                 <button class="expand-toggle" data-target="store-description-content">Lihat Selengkapnya</button>
            </section>

        </main>

        <aside class="right-column">
            <div class="action-box">
                <h3 class="action-box-title">Atur jumlah</h3>
                
                <div class="action-product-info">
                     <div class="action-product-image">
                         <?php 
                         if ($imagePath): ?>
                             <img src="<?php echo htmlspecialchars($imagePath); ?>" alt="">
                         <?php else: ?>
                            <img src="/public/assets/icons/image-off.svg" alt="" class="placeholder-icon-small">
                         <?php endif; ?>
                     </div>
                     <span class="action-product-name"><?php echo htmlspecialchars($product['product_name']); ?></span>
                </div>

                <hr class="action-box-divider">

                <div class="quantity-section">
                    <?php 
                    renderQuantitySelector(
                        1, 
                        $product['stock'], 
                        'detail-' . $product['product_id'], // unique id prefix
                        'quantity' // name for form submission
                    ); 
                    ?>
                    <div class="stock-info">
                        Stok: <span class="stock-remaining">Sisa <?php echo htmlspecialchars($product['stock']); ?></span>
                    </div>
                </div>

                <button type="submit" class="button button-solid add-to-cart-box">+ Keranjang</button>
            </div>
        </aside>

    </div> <script src="/public/assets/js/components/quantitySelector.js"></script>
    <script src="/public/assets/js/productdetail.js"></script> 
</body>
</html>