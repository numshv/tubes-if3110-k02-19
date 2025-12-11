<?php
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../model/Cart.php';
require_once __DIR__ . '/../includes/utils.php';
require_once __DIR__ . '/../config.php';

class ProductController {
    private $db;
    private $productModel;
    private $cartModel;
    private $auctionModel;

    public function __construct() {
        $this->db = getDatabase(); 
        $this->productModel = new Product();
        $this->cartModel = new Cart();
        $this->auctionModel = new Auction();
    }

    public function index() {
        try {
            $products = $this->productModel->getAllProducts();
            
            require __DIR__ . '/../pages/home.php';

        } catch (Exception $e) {
            error_log('Error fetching products: ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    public function show($id) {
        if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
            redirectToError(403, 'Akses ditolak untuk penjual');
        }

        try {
            $productData = $this->productModel->getProductDetailById((int)$id);
            
            if ($productData) {
                $currentCartQuantity = 0;
                if(isLoggedIn() && ($_SESSION['user_role'] ??'') === 'BUYER'){
                    $userId = $_SESSION['user_id'];
                    $currentCartQuantity = $this->cartModel->getQuantityOfItemInCart($userId, (int)$id);
                }

                $productData['current_cart_quantity'] = $currentCartQuantity;

                require __DIR__ . '/../pages/productdetail.php';
            } else {
                $this->showNotFound();
            }
        } catch (Exception $e) {
            error_log('Error fetching product ' . $id . ': ' . $e->getMessage());
            $this->showErrorPage();
        }
    }    
    public function add() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            header('Location: /login');
            exit;
        }

        try {
            $categories = $this->getAllCategories();
            
            require __DIR__ . '/../pages/seller/add_product.php';
        } catch (Exception $e) {
            error_log('Error loading add product page: ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    public function manage() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            header('Location: /login');
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $products = $this->productModel->getProductsByStoreId($storeId);
            
            $categories = $this->getAllCategories();

            $auctionModel = new Auction(); 
            $activeAuction = $auctionModel->getActiveAuctionDetails($storeId);
            
            $auctionActiveProductId = $activeAuction ? (int)$activeAuction['product_id'] : null;
            
            $activeAuctionId = $activeAuction ? (int)$activeAuction['auction_id'] : null;

            $activeAuction = $this->auctionModel->getActiveAuctionDetails($storeId);
            $auctionActiveProductId = $activeAuction ? (int)$activeAuction['product_id'] : null;
            $hasActiveAuction = $auctionActiveProductId !== null;
            
            require __DIR__ . '/../pages/seller/products.php';
        } catch (Exception $e) {
            error_log('Error loading products page: ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    public function create() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }        try {
            $requiredFields = ['product_name', 'product_description', 'product_price', 'product_stock'];
            foreach ($requiredFields as $field) {
                if (!isset($_POST[$field]) || trim($_POST[$field]) === '') {
                    echo json_encode(['status' => 'error', 'message' => 'Semua field wajib diisi.']);
                    exit;
                }
            }

            if (!isset($_POST['product_category']) || !is_array($_POST['product_category']) || empty($_POST['product_category'])) {
                echo json_encode(['status' => 'error', 'message' => 'Minimal pilih satu kategori.']);
                exit;
            }

            $categories = array_filter($_POST['product_category'], function($cat) {
                return !empty($cat);
            });

            if (empty($categories)) {
                echo json_encode(['status' => 'error', 'message' => 'Minimal pilih satu kategori yang valid.']);
                exit;
            }
            
            if (count($categories) !== count(array_unique($categories))) {
                echo json_encode(['status' => 'error', 'message' => 'Kategori tidak boleh duplikat.']);
                exit;
            }

            if (strlen($_POST['product_name']) > 200) {
                echo json_encode(['status' => 'error', 'message' => 'Nama produk maksimal 200 karakter.']);
                exit;
            }

            $descText = strip_tags($_POST['product_description']);
            $descText = trim(preg_replace('/\s+/', ' ', $descText)); 
            if (strlen($descText) === 0) {
                echo json_encode(['status' => 'error', 'message' => 'Deskripsi produk wajib diisi.']);
                exit;
            }
            if (strlen($descText) > 1000) {
                echo json_encode(['status' => 'error', 'message' => 'Deskripsi produk maksimal 1000 karakter.']);
                exit;
            }

            // Validate price
            $price = intval($_POST['product_price']);
            if ($price < 1000) {
                echo json_encode(['status' => 'error', 'message' => 'Harga minimal Rp 1.000.']);
                exit;
            }

            // Validate stock
            $stock = intval($_POST['product_stock']);
            if ($stock < 0) {
                echo json_encode(['status' => 'error', 'message' => 'Stok minimal 0.']);
                exit;
            }

            // Validate image upload
            if (!isset($_FILES['product_image']) || $_FILES['product_image']['error'] !== UPLOAD_ERR_OK) {
                echo json_encode(['status' => 'error', 'message' => 'Foto produk wajib diupload.']);
                exit;
            }

            // Validate file type
            $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
            $fileType = $_FILES['product_image']['type'];
            if (!in_array($fileType, $allowedTypes)) {
                echo json_encode(['status' => 'error', 'message' => 'Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.']);
                exit;
            }

            // Validate file size (max 2MB)
            $maxSize = 2 * 1024 * 1024; // 2MB
            if ($_FILES['product_image']['size'] > $maxSize) {
                echo json_encode(['status' => 'error', 'message' => 'Ukuran file maksimal 2MB.']);
                exit;
            }

            $imagePath = $this->uploadProductImage($_FILES['product_image']);
            if (!$imagePath) {
                echo json_encode(['status' => 'error', 'message' => 'Gagal mengupload foto.']);
                exit;
            }

            $storeId = $this->getStoreIdByUserId($_SESSION['user_id']);
            if (!$storeId) {
                if (file_exists(__DIR__ . '/../' . $imagePath)) {
                    unlink(__DIR__ . '/../' . $imagePath);
                }
                echo json_encode(['status' => 'error', 'message' => 'Toko tidak ditemukan.']);
                exit;
            }

            $productData = [
                'store_id' => $storeId,
                'product_name' => trim($_POST['product_name']),
                'description' => $_POST['product_description'],
                'price' => $price,
                'stock' => $stock,
                'main_image_path' => $imagePath
            ];            
            $productId = $this->productModel->createProduct($productData);

            if ($productId) {
                foreach ($categories as $categoryId) {
                    $this->addProductCategory($productId, intval($categoryId));
                }

                echo json_encode(['status' => 'success', 'message' => 'Produk berhasil ditambahkan.', 'product_id' => $productId]);
            } else {
                if (file_exists(__DIR__ . '/../' . $imagePath)) {
                    unlink(__DIR__ . '/../' . $imagePath);
                }
                echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan produk.']);
            }

        } catch (Exception $e) {
            error_log('Error creating product: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    public function delete($productId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $product = $this->productModel->getProductById($productId);
            if (!$product || $product['store_id'] != $storeId) {
                echo json_encode(['status' => 'error', 'message' => 'Produk tidak ditemukan atau bukan milik toko Anda.']);
                exit;
            }

            $hasPendingOrders = $this->checkPendingOrders($productId);
            if ($hasPendingOrders) {
                echo json_encode(['status' => 'error', 'message' => 'Produk tidak dapat dihapus karena masih ada pesanan yang sedang diproses.']);
                exit;
            }

            $success = $this->productModel->softDeleteProduct($productId);

            if ($success) {
                echo json_encode(['status' => 'success', 'message' => 'Produk berhasil dihapus.']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Gagal menghapus produk.']);
            }

        } catch (Exception $e) {
            error_log('Error deleting product: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }


    public function edit($productId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            header('Location: /login');
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $product = $this->productModel->getProductById($productId);
              if (!$product || $product['store_id'] != $storeId || $product['deleted_at']) {
                header('Location: /products');
                exit;
            }

            $product['current_categories'] = $this->getProductCategories($productId);
            
            $categories = $this->getAllCategories();
            
            require __DIR__ . '/../pages/seller/edit_product.php';
        } catch (Exception $e) {
            error_log('Error loading edit product page: ' . $e->getMessage());
            $this->showErrorPage();
        }
    }

    public function update($productId) {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }

        header('Content-Type: application/json');

        if (!isset($_SESSION['user_id']) || !isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'SELLER') {
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $storeId = $_SESSION['store_id'];
            
            $product = $this->productModel->getProductById($productId);
            if (!$product || $product['store_id'] != $storeId) {
                echo json_encode(['status' => 'error', 'message' => 'Produk tidak ditemukan atau bukan milik toko Anda.']);
                exit;
            }            $requiredFields = ['product_name', 'product_description', 'product_price', 'product_stock'];
            foreach ($requiredFields as $field) {
                if (!isset($_POST[$field]) || trim($_POST[$field]) === '') {
                    echo json_encode(['status' => 'error', 'message' => 'Semua field wajib diisi.']);
                    exit;
                }
            }

            if (!isset($_POST['product_category']) || !is_array($_POST['product_category']) || empty($_POST['product_category'])) {
                echo json_encode(['status' => 'error', 'message' => 'Minimal pilih satu kategori.']);
                exit;
            }
            
            $categories = array_filter($_POST['product_category'], function($cat) {
                return !empty($cat);
            });
            
            if (empty($categories)) {
                echo json_encode(['status' => 'error', 'message' => 'Minimal pilih satu kategori yang valid.']);
                exit;
            }

            if (count($categories) !== count(array_unique($categories))) {
                echo json_encode(['status' => 'error', 'message' => 'Kategori tidak boleh duplikat.']);
                exit;
            }

            if (strlen($_POST['product_name']) > 200) {
                echo json_encode(['status' => 'error', 'message' => 'Nama produk maksimal 200 karakter.']);
                exit;
            }

            $descText = strip_tags($_POST['product_description']);
            $descText = trim(preg_replace('/\s+/', ' ', $descText)); // Normalize whitespace
            if (strlen($descText) === 0) {
                echo json_encode(['status' => 'error', 'message' => 'Deskripsi produk wajib diisi.']);
                exit;
            }
            if (strlen($descText) > 1000) {
                echo json_encode(['status' => 'error', 'message' => 'Deskripsi produk maksimal 1000 karakter.']);
                exit;
            }

            $price = intval($_POST['product_price']);
            if ($price < 1000) {
                echo json_encode(['status' => 'error', 'message' => 'Harga minimal Rp 1.000.']);
                exit;
            }

            $stock = intval($_POST['product_stock']);
            if ($stock < 0) {
                echo json_encode(['status' => 'error', 'message' => 'Stok minimal 0.']);
                exit;
            }

            $updateData = [
                'product_name' => trim($_POST['product_name']),
                'description' => $_POST['product_description'],
                'price' => $price,
                'stock' => $stock
            ];

            if (isset($_FILES['product_image']) && $_FILES['product_image']['error'] === UPLOAD_ERR_OK) {
                $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
                $fileType = $_FILES['product_image']['type'];
                if (!in_array($fileType, $allowedTypes)) {
                    echo json_encode(['status' => 'error', 'message' => 'Format file tidak didukung.']);
                    exit;
                }

                $maxSize = 2 * 1024 * 1024;
                if ($_FILES['product_image']['size'] > $maxSize) {
                    echo json_encode(['status' => 'error', 'message' => 'Ukuran file maksimal 2MB.']);
                    exit;
                }

                $newImagePath = $this->uploadProductImage($_FILES['product_image']);
                if ($newImagePath) {
                    $updateData['main_image_path'] = $newImagePath;
                    
                    $oldImagePath = $product['main_image_path'];
                    if ($oldImagePath && file_exists(__DIR__ . '/../' . $oldImagePath)) {
                        unlink(__DIR__ . '/../' . $oldImagePath);
                    }
                }
            }
            $success = $this->productModel->updateProduct($productId, $updateData);

            if ($success) {
                $this->deleteProductCategories($productId);
                foreach ($categories as $categoryId) {
                    $this->addProductCategory($productId, intval($categoryId));
                }

                echo json_encode(['status' => 'success', 'message' => 'Produk berhasil diperbarui.']);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Gagal memperbarui produk.']);
            }

        } catch (Exception $e) {
            error_log('Error updating product: ' . $e->getMessage());
            echo json_encode(['status' => 'error', 'message' => 'Terjadi kesalahan: ' . $e->getMessage()]);
        }
    }

    private function checkPendingOrders($productId) {
        try {
            $stmt = $this->db->prepare("
                SELECT COUNT(*) 
                FROM order_items oi
                JOIN orders o ON oi.order_id = o.order_id
                WHERE oi.product_id = ? 
                AND o.status IN ('waiting_approval', 'approved', 'on_delivery')
            ");
            $stmt->execute([$productId]);
            $count = $stmt->fetchColumn();
            return $count > 0;
        } catch (Exception $e) {
            error_log('Error checking pending orders: ' . $e->getMessage());
            return false;
        }
    }

    private function uploadProductImage($file) {
        try {
            $uploadDir = __DIR__ . '/../public/uploads/products/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }

            $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
            $filename = 'product_' . uniqid() . '_' . time() . '.' . $extension;
            $targetPath = $uploadDir . $filename;

            if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                return '/public/uploads/products/' . $filename;
            }

            return false;
        } catch (Exception $e) {
            error_log('Error uploading image: ' . $e->getMessage());
            return false;
        }
    }

    private function getAllCategories() {
        try {
            $stmt = $this->db->query("SELECT category_id, name FROM category ORDER BY name ASC");
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log('Error fetching categories: ' . $e->getMessage());
            return [];
        }
    }

    private function getStoreIdByUserId($userId) {
        try {
            $stmt = $this->db->prepare("SELECT store_id FROM store WHERE user_id = ?");
            $stmt->execute([$userId]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return $result ? $result['store_id'] : null;
        } catch (Exception $e) {
            error_log('Error fetching store_id: ' . $e->getMessage());
            return null;
        }
    }

    private function addProductCategory($productId, $categoryId) {
        try {
            $stmt = $this->db->prepare("INSERT INTO category_item (category_id, product_id) VALUES (?, ?)");
            return $stmt->execute([$categoryId, $productId]);
        } catch (Exception $e) {
            error_log('Error adding product category: ' . $e->getMessage());
            return false;
        }
    }

    private function getProductCategory($productId) {
        try {
            $stmt = $this->db->prepare("
                SELECT c.category_id, c.name 
                FROM category c
                JOIN category_item ci ON c.category_id = ci.category_id
                WHERE ci.product_id = ?
                LIMIT 1
            ");
            $stmt->execute([$productId]);
            return $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log('Error fetching product category: ' . $e->getMessage());
            return null;
        }
    }

    private function getProductCategories($productId) {
        try {
            $stmt = $this->db->prepare("
                SELECT c.category_id, c.name 
                FROM category c
                JOIN category_item ci ON c.category_id = ci.category_id
                WHERE ci.product_id = ?
            ");
            $stmt->execute([$productId]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log('Error fetching product categories: ' . $e->getMessage());
            return [];
        }
    }

    private function updateProductCategory($productId, $newCategoryId) {
        try {
            $stmt = $this->db->prepare("DELETE FROM category_item WHERE product_id = ?");
            $stmt->execute([$productId]);

            $stmt = $this->db->prepare("INSERT INTO category_item (category_id, product_id) VALUES (?, ?)");
            return $stmt->execute([$newCategoryId, $productId]);
        } catch (Exception $e) {
            error_log('Error updating product category: ' . $e->getMessage());
            return false;
        }
    }

    private function deleteProductCategories($productId) {
        try {
            $stmt = $this->db->prepare("DELETE FROM category_item WHERE product_id = ?");
            return $stmt->execute([$productId]);
        } catch (Exception $e) {
            error_log('Error deleting product categories: ' . $e->getMessage());
            return false;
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