<?php
// Ini juga masih dummy
$storeName = htmlspecialchars($_SESSION['store_name'] ?? 'Toko Wbd');
$storeBalance = "Rp 1.125.000";
$storeImage = ""; 
?>

<aside class="sidebar" id="seller-sidebar">
    <div class="sidebar-content">
        
        <div class="sidebar-top">
            
            <a href="/dashboard" class="sidebar-logo">wbdpedia</a>

            <div class="store-info">
                <div class="store-profile">
                    <div class="store-avatar">
                        <?php 
                        if (empty($storeImage)) {
                            echo '<img src="/public/assets/icons/user-round.svg" alt="Default Avatar" class="store-avatar-icon">';
                        } else {
                            echo '<img src="' . htmlspecialchars($storeImage) . '" alt="' . $storeName . ' Avatar" class="store-avatar-image">';
                        } 
                        ?>
                    </div>
                    <span class="store-name"><?php echo $storeName; ?></span>
                </div>
                <div class="store-balance">
                    <span class="balance-label">Saldo</span>
                    <span class="balance-amount"><?php echo $storeBalance; ?></span>
                </div>
            </div>

            <hr class="sidebar-divider">

            <nav class="sidebar-nav">
                <ul>
                    <li class="nav-item">
                        <a href="/dashboard" class="nav-link">
                            <img src="/public/assets/icons/store.svg" alt="" class="nav-icon">
                            <span class="nav-text">Dashboard</span>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="/orders" class="nav-link">
                            <img src="/public/assets/icons/group.svg" alt="" class="nav-icon">
                            <span class="nav-text">Orders</span>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="/products" class="nav-link">
                            <img src="/public/assets/icons/package.svg" alt="" class="nav-icon">
                            <span class="nav-text">Products</span>
                        </a>
                    </li>
                </ul>
            </nav>
        </div>
        
        <div class="sidebar-bottom">
            <button class="sidebar-toggle" id="sidebar-toggle-btn"></button>
            <a href="/logout" class="sidebar-logout-button">
                <span class="nav-text">Logout</span>
            </a>
        </div>
        
    </div>
</aside>