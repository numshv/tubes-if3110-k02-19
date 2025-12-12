<?php
require_once __DIR__ . '/../model/Review.php';
require_once __DIR__ . '/../model/Product.php';
require_once __DIR__ . '/../includes/utils.php';

class ReviewController {
    private $reviewModel;
    private $productModel;

    public function __construct() {
        $this->reviewModel = new Review();
        $this->productModel = new Product();
    }

    public function getReviews() {
        header('Content-Type: application/json');
        try {
            $productId = $_GET['product_id'] ?? null;
            $page = max(1, intval($_GET['page'] ?? 1));
            $limit = 5;
            $offset = ($page - 1) * $limit;

            if (!$productId) {
                echo json_encode(['status' => 'error', 'message' => 'Product ID required']);
                exit;
            }

            $reviews = $this->reviewModel->getByProductId($productId, $limit, $offset);
            $stats = $this->reviewModel->getStats($productId);

            foreach ($reviews as &$review) {
                $review['images'] = json_decode($review['images'] ?? '[]');
                $review['created_at_formatted'] = date('d M Y', strtotime($review['created_at']));
            }

            echo json_encode([
                'status' => 'success',
                'data' => [
                    'reviews' => $reviews,
                    'stats' => $stats,
                    'has_more' => count($reviews) === $limit
                ]
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    public function submit() {
        header('Content-Type: application/json');

        if (!isLoggedIn() || $_SESSION['user_role'] !== 'BUYER') {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $userId = $_SESSION['user_id'];
            $productId = $_POST['product_id'] ?? null;
            $orderId = $_POST['order_id'] ?? null;
            $rating = intval($_POST['rating'] ?? 0);
            $text = trim($_POST['review_text'] ?? '');

            if (!$productId || !$orderId) {
                throw new Exception('Data produk/order tidak valid.');
            }
            if ($rating < 1 || $rating > 5) {
                throw new Exception('Rating harus antara 1 sampai 5 bintang.');
            }
            if (strlen($text) > 500) {
                throw new Exception('Review maksimal 500 karakter.');
            }

            $check = $this->reviewModel->canUserReview($userId, $productId, $orderId);
            if (!$check['allowed']) {
                throw new Exception($check['message']);
            }

            $imagePaths = [];
            if (!empty($_FILES['review_images']['name'][0])) {
                $files = $_FILES['review_images'];
                $count = count($files['name']);
                
                if ($count > 3) {
                    throw new Exception('Maksimal 3 foto.');
                }

                $uploadDir = UPLOAD_PATH . 'reviews/';
                if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);

                for ($i = 0; $i < $count; $i++) {
                    if ($files['error'][$i] === UPLOAD_ERR_OK) {
                        $ext = pathinfo($files['name'][$i], PATHINFO_EXTENSION);
                        if (!in_array(strtolower($ext), ['jpg', 'jpeg', 'png', 'webp'])) continue;
                        
                        $filename = 'review_' . uniqid() . '.' . $ext;
                        if (move_uploaded_file($files['tmp_name'][$i], $uploadDir . $filename)) {
                            $imagePaths[] = '/public/uploads/reviews/' . $filename;
                        }
                    }
                }
            }

            $reviewId = $this->reviewModel->create([
                'user_id' => $userId,
                'product_id' => $productId,
                'order_id' => $orderId,
                'rating' => $rating,
                'review_text' => htmlspecialchars($text),
                'images' => json_encode($imagePaths)
            ]);

            if ($reviewId) {
                echo json_encode(['status' => 'success', 'message' => 'Review berhasil dikirim!']);
            } else {
                throw new Exception('Gagal menyimpan review.');
            }

        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    // seller methods
    public function getProductReviews() {
        header('Content-Type: application/json');
        
        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $productId = $_GET['product_id'] ?? null;
            $page = max(1, intval($_GET['page'] ?? 1));
            $limit = 10;

            if (!$productId) {
                throw new Exception('Product ID required');
            }

            $product = $this->productModel->getProductById($productId);
            if (!$product || $product['store_id'] != $_SESSION['store_id']) {
                throw new Exception('Produk tidak ditemukan atau bukan milik Anda');
            }

            $reviews = $this->reviewModel->getByProductIdForSeller($productId, $page, $limit);
            $totalReviews = $this->reviewModel->countByProductId($productId);
            $totalPages = ceil($totalReviews / $limit);

            foreach ($reviews as &$review) {
                $review['images'] = json_decode($review['images'] ?? '[]');
                $review['created_at_formatted'] = date('d M Y, H:i', strtotime($review['created_at']));
                if ($review['seller_reply_at']) {
                    $review['seller_reply_at_formatted'] = date('d M Y, H:i', strtotime($review['seller_reply_at']));
                }
                if ($review['admin_reply_at']) {
                    $review['admin_reply_at_formatted'] = date('d M Y, H:i', strtotime($review['admin_reply_at']));
                }
            }

            echo json_encode([
                'status' => 'success',
                'data' => [
                    'reviews' => $reviews,
                    'pagination' => [
                        'current_page' => $page,
                        'total_pages' => $totalPages,
                        'total_reviews' => $totalReviews
                    ]
                ]
            ]);
        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }

    public function replyToReview() {
        header('Content-Type: application/json');

        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit;
        }

        try {
            $reviewId = $_POST['review_id'] ?? null;
            $replyText = trim($_POST['reply_text'] ?? '');

            if (!$reviewId) {
                throw new Exception('Review ID required');
            }

            if (strlen($replyText) < 10) {
                throw new Exception('Balasan harus minimal 10 karakter');
            }

            if (strlen($replyText) > 500) {
                throw new Exception('Balasan maksimal 500 karakter');
            }

            $result = $this->reviewModel->addSellerReply($reviewId, $replyText, $_SESSION['store_id']);
            
            if ($result['success']) {
                echo json_encode(['status' => 'success', 'message' => $result['message']]);
            } else {
                throw new Exception($result['message']);
            }
        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
    }
}