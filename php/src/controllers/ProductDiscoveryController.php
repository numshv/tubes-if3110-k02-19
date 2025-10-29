<?php

require_once __DIR__ . '/../model/Product.php';

class ProductDiscoveryController {
  private $productModel;

  public function __construct() {
    $this->productModel = new Product();
  }

  public function getAllProducts() {
    try {
      header('Content-Type: application/json');

      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
      $offset = ($page - 1) * $limit;

      $products = $this->productModel->getAllProducts($limit, $offset);
      
      $totalProducts = $this->productModel->getTotalProductCount([]);
      $totalPages = ceil($totalProducts / $limit);

      $categories = $this->productModel->getCategories();

      $response = [
        'success' => true,
        'products' => $products,
        'categories' => $categories,
        'pagination' => [
          'current_page' => $page,
          'total_pages' => $totalPages,
          'total_products' => $totalProducts,
          'limit' => $limit,
          'has_previous' => $page > 1,
          'has_next' => $page < $totalPages
        ],
      ];

      echo json_encode($response);
    } catch (Exception $e) {
      error_log('Error in HomeController::index: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat memuat produk'
      ]);
    }
  }

  public function searchProducts() {
    try {
      header('Content-Type: application/json');

      $keyword = $_GET['keyword'] ?? '';
      $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
      
      if (empty($keyword)) {
        echo json_encode([
          'success' => false,
          'message' => 'Kata kunci pencarian tidak boleh kosong'
        ]);
        return;
      }

      $page = max(1, (int)($_GET['page'] ?? 1));
      $offset = ($page - 1) * $limit;

      $products = $this->productModel->getProductByKeyword($keyword, $limit, $offset);
      $categories = $this->productModel->getCategories();

      $totalProducts = $this->productModel->getTotalProductCount(['keyword' => $keyword]);
      $totalPages = ceil($totalProducts / $limit);

      $response = [
        'success'=> true,
        'products' => $products,
        'categories' => $categories,
        'search_keyword' => $keyword,
        'search_results_count' => count($products),
        'pagination' => [
          'current_page' => $page,
          'total_products' => $totalProducts,
          'total_pages' => $totalPages,
          'limit' => $limit,
          'offset'=> $offset,
          'has_previous' => $page > 1,
          'has_next' => $page < $totalPages 
          ]
      ];

      echo json_encode($response);

    } catch (Exception $e) {
      error_log('Error in HomeController::search: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat mencari produk'
      ]);
    }
  }

  public function filterByCategory() {
    try {
      header('Content-Type: application/json');

      $categories_arr = $_GET['categories'] ?? null;

      if (!$categories_arr || !is_array($categories_arr)) {
        echo json_encode([
          'success' => false,
          'message' => 'Kategori tidak valid'
        ]);
        return;
      }

      $categories = $this->getCategoryIds($categories_arr);
      if (!$categories) {
        echo json_encode([
          'success' => false,
          'message' => 'Kategori tidak ditemukan'
        ]);
        return;
      }

      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
      $offset = ($page - 1) * $limit;

      $filters = ['categories' => $categories];
      $products = $this->productModel->getFilteredProducts($filters, $limit, $offset);
      $totalProducts = $this->productModel->getTotalProductCount($filters);
      $totalPages = ceil($totalProducts / $limit);
      
      $categories = $this->productModel->getCategories();

      $response = [
        'success' => true,
        'products' => $products,
        'categories_ids' => $categories,
        'categories_names' => $categories_arr,
        'pagination' => [
          'current_page' => $page,
          'total_pages' => $totalPages,
          'total_products' => $totalProducts,
          'limit' => $limit,
          'has_previous' => $page > 1,
          'has_next' => $page < $totalPages
        ]
      ];

      echo json_encode($response);
    } catch (Exception $e) {
      error_log('Error in HomeController::filterByCategory: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat memfilter produk'
      ]);
    }
  }

  private function getCategoryIds($categories_names) {
    $categories = $this->productModel->getCategories();
    $categoryIds = [];
    foreach ($categories_names as $category_name) {
      foreach ($categories as $category) {
        if (strcasecmp($category['name'], $category_name) === 0) {
          $categoryIds[] = $category['category_id'];
          break;
        }
      }
    }
    return $categoryIds;
  }

  private function getFilters() {
    $filters = [];

    if (!empty($_GET['categories']) && is_array($_GET['categories'])) {
      $filters['categories'] = $this->getCategoryIds($_GET['categories']);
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

  private function loadView($viewName, $data = []) {
    // Extract data to variables
    extract($data);
    
    // Include the view file
    $viewPath = __DIR__ . "/../view/{$viewName}.php";
    if (file_exists($viewPath)) {
      include $viewPath;
    } else {
      // Fallback error view
      echo "<h1>View not found: {$viewName}</h1>";
      if (isset($data['message'])) {
        echo "<p>" . htmlspecialchars($data['message']) . "</p>";
      }
    }
  }

  private function redirect($url) {
    header("Location: {$url}");
    exit;
  }

  public function getFilteredProducts() {
    try {
      header('Content-Type: application/json');

      $filters = $this->getFilters();
      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
      $offset = ($page - 1) * $limit;
      $sortBy = $_GET['sort_by'] ?? 'created_at';
      $sortOrder = $_GET['sort_order'] ?? 'DESC';

      $products = $this->productModel->getFilteredProducts($filters, $limit, $offset);
      $totalProducts = $this->productModel->getTotalProductCount($filters);
      $totalPages = ceil($totalProducts / $limit);

      $response = [
        'success' => true,
        'products' => $products,
        'pagination' => [
          'current_page' => $page,
          'total_pages' => $totalPages,
          'total_products' => $totalProducts,
          'limit' => $limit,
          'has_previous' => $page > 1,
          'has_next' => $page < $totalPages
        ]
      ];

      echo json_encode($response);

    } catch (Exception $e) {
      error_log('Error in HomeController::getFilteredProductsAjax: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat memuat produk'
      ]);
    }
  }
}