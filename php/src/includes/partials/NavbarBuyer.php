<?php
// janlup nanti ambil $cartCount dan $balance akan diambil dari db/session pas login idk
// for now masih statis/dummy dulu

require_once __DIR__ . '/../../model/User.php';
$user = new User();
$currentUserId = $_SESSION['user_id'] ?? null;
$cartCount = 0;
$balance = 0;
$userName = htmlspecialchars($_SESSION['user_name'] ?? 'User');
$userImage = "";

if ($currentUserId){
    $cartCount = $user->getCartItemCount($currentUserId);
    $currentUserData = $user->findById($currentUserId);

    if($currentUserData){
        $balance = "Rp " . number_format($currentUserData['balance'] ?? 0);
    }
}

?>

<nav class="navbar">
    <div class="navbar-container">
        
        <a href="/" class="navbar-logo">nimonspedia</a>
        
        <div class="navbar-buyer-actions">

            <div class="cart-section">
                <a href="/cart" class="navbar-cart-link">
                    <img src="/public/assets/icons/cart.svg" alt="Keranjang" class="navbar-cart-icon">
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

            
            <button type="button" class="button button-balance" id="top-up-button">
                <img src="/public/assets/icons/wallet.svg" alt="Dompet" class="button-balance-icon">
                
                <span class="button-balance-text" id="balance-display" ><?php echo $balance; ?></span>
            </button>
            
            <div class="navbar-dropdown">
                <div class="dropdown-toggle" tabindex="0"> 
                    <div class="user-avatar">
                        <?php 
                        if (empty($userImage)): 
                        ?>
                            <img src="/public/assets/icons/user-round.svg" ...>
                        <?php 
                        else: 
                        ?>
                            <img src="<?php echo htmlspecialchars($userImage); ?>" ...>
                        <?php 
                        endif; 
                        ?>
                    </div>
                    
                    <span class="dropdown-username"><?php echo $userName; ?></span>
                    
                    <span class="dropdown-arrow">
                        <img src="/public/assets/icons/chevron-down.svg" ...>
                    </span>
                </div>
                
                <ul class="dropdown-menu">
                    <li><a href="/profile">Profile</a></li>
                    <li><a href="/orders">Order History</a></li>
                    <li><a href="/logout">Logout</a></li>
                </ul>
            </div>
            
        </div>
    </div>
</nav>