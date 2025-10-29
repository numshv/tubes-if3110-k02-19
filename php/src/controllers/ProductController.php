<?php
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../config.php';

class ProductController {
    private $db;
    private $productModel;

    public function __construct() {
        $this->db = getDatabase(); 
        $this->productModel = new Product();
    }

    public function index() {
        try {
            $products = $this->productModel->getAllProducts();
            
            require __DIR__ . '/../pages/home.php';

        } catch (Exception $e) {
            error_log('Error fetching products: ' . $e->getMessage());
            $this->showErrorPage(); // Tampilkan halaman error umum
        }
    }

    /**
     * Menampilkan halaman detail untuk satu produk.
     * Ini adalah aksi untuk rute GET '/product/{id}'.
     */
    public function show($id) {
        try {
            $productData = $this->productModel->getProductDetailById((int)$id);
            
            if ($productData) {
                require __DIR__ . '/../pages/productdetail.php';
            } else {
                $this->showNotFound();
            }
        } catch (Exception $e) {
            error_log('Error fetching product ' . $id . ': ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    private function showNotFound() {
        http_response_code(404);
        // Nanti kamu bisa ganti ini untuk memuat file /pages/404.php
        echo "<h1>404 Not Found</h1><p>Produk tidak ditemukan.</p>";
    }

    private function showErrorPage() {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>Terjadi kesalahan.</p>";
    }
}
?>