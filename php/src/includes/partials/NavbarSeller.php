<?php
require_once __DIR__ . '/../../controllers/ChatController.php';
$storeName = htmlspecialchars($_SESSION['store_name'] ?? 'Toko Saya');
$storeBalance = "Rp " . number_format($_SESSION['store_balance'] ?? 0);
$storeImage = htmlspecialchars($_SESSION['store_logo_path'] ?? '');
$currentPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$unreadChatCountSeller = 0;
$currentStoreId = $_SESSION['store_id'] ?? null;
if ($currentStoreId) {
    try {
        $chatController = new ChatController();
        $unreadResult = $chatController->getUnreadCount(null, $currentStoreId);
        $unreadChatCountSeller = $unreadResult['count'] ?? 0;
    } catch (Exception $e) {
        $unreadChatCountSeller = 0;
    }
}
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
                    </li>                    <li class="nav-item">
                        <a href="/chat" class="nav-link <?php echo ($currentPath == '/chat') ? 'active' : ''; ?>">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="nav-icon">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            </svg>
                            <span class="nav-text">Chat</span>
                            <span class="nav-badge <?php echo $unreadChatCountSeller > 0 ? '' : 'hidden'; ?>" id="navbar-chat-badge">
                                <?php echo $unreadChatCountSeller > 99 ? '99+' : $unreadChatCountSeller; ?>
                            </span>
                        </a>
                    </li>
                    <li class="nav-item">
                        <a href="/profile" class="nav-link <?php echo ($currentPath == '/profile') ? 'active' : ''; ?>">
                            <img src="/public/assets/icons/user-round.svg" alt="" class="nav-icon">
                            <span class="nav-text">Profile</span>
                        </a>
                    </li>
                </ul>
            </nav>
        </div>
        
        <div class="sidebar-bottom">
            <button class="sidebar-toggle" id="sidebar-toggle-btn" aria-label="sidebartoggle"></button>            <a href="/logout" class="sidebar-logout-button">
                <span class="nav-text">Logout</span>
            </a>
        </div>
        
    </div>
</aside>

<script src="/public/js/components/ChatNotification.js"></script>
<script src="/public/js/pushSubscription.js"></script>