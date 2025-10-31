<?php
require_once __DIR__ . '/../model/Cart.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class CheckoutController {
    private $db;
    private $cartModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->cartModel = new Cart();
    }

    public function index() {
        if (!isLoggedIn() || ($_SESSION['user_role'] ?? '') !== 'BUYER') {
             return;
        }
        
        $userId = $_SESSION['user_id'];
        
        require __DIR__ . '/../pages/checkout.php';
    }
}
?>