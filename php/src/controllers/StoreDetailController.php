<?php
require_once __DIR__ . '/../model/Store.php';
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php'; 

class StoreDetailController {
    private $db;
    private $storeModel;
    private $productModel;

    public function __construct() {
        $this->db = getDatabase();
        $this->storeModel = new Store();
        $this->productModel = new Product();
    }

    /**
     * Menampilkan halaman detail toko.
     */
    public function show($id) {
        if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
            redirectToError(403, 'Akses ditolak untuk penjual');
        }

        try {
            $storeData = $this->storeModel->findById((int)$id); 

            if ($storeData) {
                $filters = $this->getFiltersFromQuery();
                $filters['store_id'] = (int)$id; // WAJIB: filter untuk toko ini
                
                $page = max(1, (int)($_GET['page'] ?? 1));
                $limit = 12; // Tetapkan default
                $offset = ($page - 1) * $limit;

                $products = $this->productModel->getFilteredProducts($filters, $limit, $offset);
                $totalProducts = $this->productModel->getTotalProductCount($filters);
                $totalPages = ceil($totalProducts / $limit);
                
                // Ambil kategori HANYA untuk toko ini
                $categories = $this->productModel->getCategories((int)$id);
                
                $paginationData = [
                    'current_page' => $page,
                    'total_pages' => $totalPages,
                    'total_products' => $totalProducts,
                    'limit' => $limit,
                    'has_previous' => $page > 1,
                    'has_next' => $page < $totalPages
                ];

                // Kirim semua data ke view
                require __DIR__ . '/../pages/storedetail.php'; 
            } else {
                $this->showNotFound();
            }
        } catch (Exception $e) {
            error_log('Error fetching store ' . $id . ': ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    private function getFiltersFromQuery() {
        $filters = [];
        if (!empty($_GET['categories']) && is_array($_GET['categories'])) {
            $filters['categories'] = array_map('intval', $_GET['categories']);
        }
        if (!empty($_GET['min_price']) && is_numeric($_GET['min_price'])) {
            $filters['min_price'] = (float)$_GET['min_price'];
        }
        if (!empty($_GET['max_price']) && is_numeric($_GET['max_price'])) {
            $filters['max_price'] = (float)$_GET['max_price'];
        }
        if (!empty($_GET['keyword'])) {
            $filters['keyword'] = trim($_GET['keyword']);
        }
        return $filters;
    }

    public function getFilteredProducts($storeId) {
        if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
            redirectToError(403, 'Akses ditolak untuk penjual');
        }

        try {
            header('Content-Type: application/json');

            $filters = $this->getFiltersFromQuery();
            $filters['store_id'] = (int)$storeId; // WAJIB
            
            $page = max(1, (int)($_GET['page'] ?? 1));
            $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
            $offset = ($page - 1) * $limit;

            $products = $this->productModel->getFilteredProducts($filters, $limit, $offset);
            $totalProducts = $this->productModel->getTotalProductCount($filters);
            $totalPages = ceil($totalProducts / $limit);

            $response = [
                'success' => true,
                'data' => [
                    'products' => $products,
                    'pagination' => [
                        'current_page' => $page,
                        'total_pages' => $totalPages,
                        'total_products' => $totalProducts,
                        'limit' => $limit,
                        'has_previous' => $page > 1,
                        'has_next' => $page < $totalPages
                    ]
                ]
            ];
            echo json_encode($response);

        } catch (Exception $e) {
            $this->jsonError('Error in getFilteredProducts: ' . $e->getMessage());
        }
    }

    public function getCategoriesForStore($storeId) {
        if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
            redirectToError(403, 'Akses ditolak untuk penjual');
        }

        try {
            header('Content-Type: application/json');
            // Ambil kategori HANYA untuk toko ini
            $categories = $this->productModel->getCategories((int)$storeId);
            echo json_encode([
                'success' => true,
                'data' => [
                    'categories' => $categories
                ]
            ]);
        } catch (Exception $e) {
            $this->jsonError('Error in getCategoriesForStore: ' . $e->getMessage());
        }
    }

    private function jsonError($message, $code = 500) {
        error_log($message);
        header('Content-Type: application/json', true, $code);
        echo json_encode([
            'success' => false,
            'message' => 'Terjadi kesalahan server'
        ]);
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