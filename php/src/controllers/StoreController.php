<?php
require_once __DIR__ . '/../model/Store.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php'; 

class StoreController {
    private $db;
    private $storeModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->storeModel = new Store();
    }

    /**
     * Menampilkan halaman detail toko.
     */
    public function show($id) {
        try {
            $storeData = $this->storeModel->findById((int)$id); 

            if ($storeData) {
                require __DIR__ . '/../pages/storedetail.php'; 
            } else {
                $this->showNotFound();
            }
        } catch (Exception $e) {
            error_log('Error fetching store ' . $id . ': ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    private function showNotFound() {
        http_response_code(404);
        echo "<h1>404 Not Found</h1><p>Produk tidak ditemukan.</p>";
    }

    private function showErrorPage() {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>Terjadi kesalahan.</p>";
    }
}
?>