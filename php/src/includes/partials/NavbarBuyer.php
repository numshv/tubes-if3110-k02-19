<?php

require_once __DIR__ . '/../../model/User.php';
require_once __DIR__ . '/../../controllers/ChatController.php';
$user = new User();
$currentUserId = $_SESSION['user_id'] ?? null;
$cartCount = 0;
$balance = 0;
$unreadChatCount = 0;
$userName = htmlspecialchars($_SESSION['user_name'] ?? 'User');
$userImage = "";
$checkoutFeature = checkFeatureAccess('checkout_enabled');
$isCheckoutEnabled = $checkoutFeature['enabled'];

if ($currentUserId){
    $cartCount = $user->getCartItemCount($currentUserId);
    $currentUserData = $user->findById($currentUserId);

    if($currentUserData){
        $balance = "Rp " . number_format($currentUserData['balance'] ?? 0);
    }
    
    try {
        $chatController = new ChatController();
        $unreadResult = $chatController->getUnreadCount($currentUserId);
        $unreadChatCount = $unreadResult['count'] ?? 0;
    } catch (Exception $e) {
        $unreadChatCount = 0;
    }
}

?>

<nav class="navbar">
    <div class="navbar-container">
        
        <a href="/" class="navbar-logo">wbdpedia</a>
        
        <div class="navbar-buyer-actions">

            <div class="auction-section">
                <a href="/auction" class="navbar-auction-link" id="navbar-auction-link">
                    <img src="/public/assets/icons/auction.svg" alt="Auction">
                </a>
            </div>

            <div class="chat-section">
                <a href="/chat" class="navbar-chat-link" id="navbar-chat-link">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="navbar-chat-icon">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    </svg>
                </a>
                
                <span class="navbar-chat-badge <?php echo $unreadChatCount > 0 ? '' : 'hidden'; ?>" id="navbar-chat-badge">
                    <?php 
                    if ($unreadChatCount > 99) {
                        echo '99+';
                    } elseif ($unreadChatCount > 0) {
                        echo $unreadChatCount;
                    } 
                    ?>
                </span>
            </div>

            <?php if ($isCheckoutEnabled): ?>
            <div class="cart-section">
                <a href="/cart" class="navbar-cart-link">
                    <img alt="keranjang" src="/public/assets/icons/cart.svg" alt="Keranjang" class="navbar-cart-icon">
                </a>
                
                <span class="navbar-cart-badge">
                    <?php 
                    if ($cartCount > 99) {
                        echo '99+';
                    } elseif ($cartCount > 0) {
                        echo $cartCount;
                    } 
                    ?>
                </span>
            </div>
            <?php endif; ?>

            
            <button type="button" class="button button-balance" id="top-up-button">
                <img src="/public/assets/icons/wallet.svg" alt="Dompet" class="button-balance-icon">
                
                <span class="button-balance-text" id="balance-display" ><?php echo htmlspecialchars($balance, ENT_QUOTES, 'UTF-8'); ?></span>
            </button>
            
            <div class="navbar-dropdown">
                <div class="dropdown-toggle" tabindex="0"> 
                    <div class="user-avatar">
                        <?php 
                        if (empty($userImage)): 
                        ?>
                            <img src="/public/assets/icons/user-round.svg" alt="avatar" ...>
                        <?php 
                        else: 
                        ?>
                            <img src="<?php echo htmlspecialchars($userImage); ?>" alt="avatar" ...>
                        <?php 
                        endif; 
                        ?>
                    </div>
                    
                    <span class="dropdown-username"><?php echo htmlspecialchars($userName, ENT_QUOTES, 'UTF-8'); ?></span>
                    
                    <span class="dropdown-arrow">
                        <img src="/public/assets/icons/chevron-down.svg" alt="dropdown-arrow" ...>
                    </span>
                </div>
                  <ul class="dropdown-menu">
                    <li><a href="/profile">Profile</a></li>
                    <li><a href="/order-history">Order History</a></li>
                    <li><a href="/logout">Logout</a></li>
                </ul>
            </div>
            
        </div>
    </div>
</nav>

<script src="/public/js/components/ChatNotification.js"></script>
<script src="/public/js/pushSubscription.js"></script>