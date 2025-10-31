<?php
require_once __DIR__ . '/../includes/utils.php'; 
$isLoggedIn = true; 

$staticAddress = "Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat. In id lorem cursus mi pretium diligent.";
$staticOrders = [
    [
        'store_name' => 'Nama toko 1',
        'items' => [
            [
                'image_path' => '/public/assets/icons/image-off.svg', // Ganti dengan path gambar
                'product_name' => 'Nama barang panjang banget bro omg wtf is this',
                'quantity' => 3,
                'unit_price' => 31000,
                'total_price' => 153000
            ],
            [
                'image_path' => '/public/assets/icons/image-off.svg',
                'product_name' => 'Nama barang panjang banget bro omg wtf is this',
                'quantity' => 1,
                'unit_price' => 31000,
                'total_price' => 31000
            ]
        ],
        'store_total' => 184000
    ],
    [
        'store_name' => 'Nama toko 2',
        'items' => [
            [
                'image_path' => '/public/assets/icons/image-off.svg',
                'product_name' => 'Nama barang panjang banget bro omg wtf is this',
                'quantity' => 1,
                'unit_price' => 31000,
                'total_price' => 31000
            ]
        ],
        'store_total' => 31000
    ]
];
$staticSummary = [
    'total_item' => 4,
    'total_price' => 184000, 
    'user_balance' => 200000
];
?>

<!DOCTYPE html>
<html>
<head>
    <title>
        Checkout - wbdpedia
    </title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="/public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="/public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="/public/css/components/Modal.css">
    <link rel="stylesheet" href="/public/css/components/Toast.css">
    <link rel="stylesheet" href="/public/css/components/TopupModal.css">
    <link rel="stylesheet" href="/public/css/components/Loading.css">
    <link rel="stylesheet" href="/public/css/cart.css">
    <link rel="stylesheet" href="/public/css/checkout.css">
</head>
<body style="margin: 0;">
    <?php // loadNavbar(); // Anda bisa uncomment ini jika filenya ada ?>
    <?php // renderTopUpModal();  ?>
    <?php // renderLoadingOverlay();?>
    <?php // renderToastContainer();?>

    <nav style="height: 64px; background: white; border-bottom: 1px solid #eee; display: flex; align-items: center; padding: 0 138px; font-size: 20px; font-weight: bold; box-sizing: border-box;">wbdpedia</nav>

    <main class="cart-page-container">
        <h1 class="cart-page-title">Checkout</h1>
        
        <div class="cart-layout">
            
            <div class="cart-main-content checkout-main-content">
                
                <div class="checkout-card address-card">
                    <h3>ALAMAT PENGIRIMAN</h3>
                    <p class="address-details">
                        <?php echo htmlspecialchars($staticAddress); ?>
                    </p>
                    <button class="button button-outline button-ganti">Ganti</button>
                </div>

                <?php $orderIndex = 1; ?>
                <?php foreach ($staticOrders as $order): ?>
                <div class="checkout-card store-order-card">
                    <div class="store-header">
                        <img src="/public/assets/icons/store.svg" alt="Toko" class="store-icon">
                        <span class="store-name"><?php echo htmlspecialchars('PESANAN ' . $orderIndex++ . ' - ' . $order['store_name']); ?></span>
                    </div>
                    
                    <div class="order-item-list">
                        <?php foreach ($order['items'] as $item): ?>
                        <div class="order-item">
                            <img src="<?php echo htmlspecialchars($item['image_path']); ?>" alt="<?php echo htmlspecialchars($item['product_name']); ?>" class="order-item-image">
                            
                            <div class="order-item-details">
                                <span class="item-name"><?php echo htmlspecialchars($item['product_name']); ?></span>
                                <span class="item-qty">Qty: <?php echo $item['quantity']; ?></span>
                                <span class="item-price-unit">Harga satuan: Rp <?php echo number_format($item['unit_price']); ?></span>
                            </div>
                            
                            <span class="item-price-total">Rp <?php echo number_format($item['total_price']); ?></span>
                        </div>
                        <?php endforeach; ?>
                    </div>

                    <div class="store-total">
                        <span>Total:</span>
                        <span>Rp <?php echo number_format($order['store_total']); ?></span>
                    </div>
                </div>
                <?php endforeach; ?>

            </div>
            
            <aside class="cart-summary">
                <div class="cart-summary-box">
                    <h3>Ringkasan order</h3>
                    <div class="summary-details">
                        <div class="summary-itemization">
                            <div class="summary-row">
                                <span>Total item</span>
                                <span><?php echo $staticSummary['total_item']; ?></span>
                            </div>
                            <div class="summary-row">
                                <span>Total harga</span>
                                <span>Rp <?php echo number_format($staticSummary['total_price']); ?></span>
                            </div>
                            <div class="summary-row balance-row">
                                <span>Balance anda</span>
                                <span class="user-balance">Rp <?php echo number_format($staticSummary['user_balance']); ?></span>
                            </div>
                        </div>
                        <hr class="summary-divider">
                        <button type="button" class="button summary-checkout-btn">
                            Beli
                        </button>
                    </div>
                </div>
            </aside>
            
        </div>
    </main>
    
    <script src="/public/js/global.js"></script>
    <script src="/public/js/components/modalTrigger.js"></script>
    <script src="/public/js/components/topUpModal.js"></script>
    </body>
</html>