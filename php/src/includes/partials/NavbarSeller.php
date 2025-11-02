<?php
$storeName = htmlspecialchars($_SESSION['store_name'] ?? 'Toko Saya');
$storeBalance = "Rp " . number_format($_SESSION['store_balance'] ?? 0);
$storeImage = htmlspecialchars($_SESSION['store_logo_path'] ?? '');
$currentPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH)
?>

<aside class="sidebar" id="seller-sidebar">
    <div class="sidebar-content">
        
        <div class="sidebar-top">
            
            <a href="/dashboard" class="sidebar-logo">wbdpedia</a>

            <div class="store-info">
                <div class="store-profile">
                    <div class="store-avatar">
                        <?php 
                        if (empty($storeImage) || !file_exists(__DIR__ . '/../../' . $storeImage)) {
                            echo '<img src="/public/assets/icons/user-round.svg" alt="Default Avatar" class="store-avatar-icon">';
                        } else {
                            echo '<img src="' . htmlspecialchars($storeImage, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($storeName, ENT_QUOTES, 'UTF-8') . ' Avatar" class="store-avatar-image">';
                        } 
                        ?>
                    </div>
                    <span class="store-name"><?php echo htmlspecialchars($storeName, ENT_QUOTES, 'UTF-8'); ?></span>
                </div>
                <div class="store-balance">
                    <span class="balance-label">Saldo</span>
                    <span class="balance-amount"><?php echo htmlspecialchars($storeBalance, ENT_QUOTES, 'UTF-8'); ?></span>
                </div>
            </div>

            <hr class="sidebar-divider">

            <nav class="sidebar-nav">
                <ul>
                    <li class="nav-item">
                        <a href="/dashboard" class="nav-link <?php echo ($currentPath == '/dashboard') ? 'active' : ''; ?>" >
                            <img src="/public/assets/icons/store.svg" alt="" class="nav-icon">
                            <span class="nav-text">Dashboard </span>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="/orders" class="nav-link <?php echo ($currentPath == '/orders') ? 'active' : ''; ?>">
                            <img src="/public/assets/icons/group.svg" alt="" class="nav-icon">
                            <span class="nav-text">Orders</span>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="/products" class="nav-link <?php echo ($currentPath == '/products') ? 'active' : ''; ?>">
                            <img src="/public/assets/icons/package.svg" alt="" class="nav-icon">
                            <span class="nav-text">Products</span>
                        </a>
                    </li>
                </ul>
            </nav>
        </div>
        
        <div class="sidebar-bottom">
            <button class="sidebar-toggle" id="sidebar-toggle-btn" aria-label="sidebartoggle"></button>
            <a href="/logout" class="sidebar-logout-button">
                <span class="nav-text">Logout</span>
            </a>
        </div>
        
    </div>
</aside>