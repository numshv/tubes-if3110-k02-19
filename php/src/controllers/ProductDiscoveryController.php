<?php

require_once __DIR__ . '/../model/Product.php';

class ProductDiscoveryController {
  private $productModel;

  public function __construct() {
    $this->productModel = new Product();
  }

  public function getAllProducts() {
    if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
        redirectToError(403, 'Akses ditolak untuk penjual');
    }

    try {
      header('Content-Type: application/json');

      $page = max(1, (int)($_GET['page'] ?? 1));
      $limit = max(1, min(20, (int)($_GET['limit'] ?? 12)));
      $offset = ($page - 1) * $limit;

      $products = $this->productModel->getAllProductsDetails($limit, $offset);
      
      $totalProducts = $this->productModel->getTotalProductCount([]);
      $totalPages = ceil($totalProducts / $limit);

      $categories = $this->productModel->getCategories();

      $response = [
        'success' => true,
        'data' => [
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
        ]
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

  public function getCategories() {
    if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
        redirectToError(403, 'Akses ditolak untuk penjual');
    }

    try {
      header('Content-Type: application/json');

      $categories = $this->productModel->getCategories();

      echo json_encode([
        'success' => true,
        'data' => [
          'categories' => $categories
        ]
      ]);
    } catch (Exception $e) {
      error_log('Error in HomeController::getCategories: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat memuat kategori'
      ]);
    }
  }

  private function getFilters() {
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

  public function getFilteredProducts() {
    if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
        redirectToError(403, 'Akses ditolak untuk penjual');
    }

    try {
      header('Content-Type: application/json');

      $filters = $this->getFilters();
      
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
      error_log('Error in HomeController::getFilteredProductsAjax: ' . $e->getMessage());
      header('Content-Type: application/json');
      echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan saat memuat produk'
      ]);
    }
  }
}