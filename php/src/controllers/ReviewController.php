<?php
require_once __DIR__ . '/../model/Review.php';
require_once __DIR__ . '/../includes/utils.php';

class ReviewController {
    private $reviewModel;

    public function __construct() {
        $this->reviewModel = new Review();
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
}