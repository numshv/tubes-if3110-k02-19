<?php

require_once __DIR__ . '/../model/Store.php';
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/utils.php';

class SellerController {
    private $storeModel;

    public function __construct() {
        $isAjax = !empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) == 'xmlhttprequest';
        
        if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
            if ($isAjax) {
                http_response_code(403);
                echo json_encode(['status' => 'error', 'message' => 'Akses ditolak.']);
                exit;
            } else {
                http_response_code(403);
                header('Location: /login');
                exit;
            }
        }
        $this->storeModel = new Store();
    }    public function showDashboard() {
        try {
            $storeId = $_SESSION['store_id'];
            
            $storeInfo = $this->storeModel->findById($storeId);
            
            require __DIR__ . '/../pages/seller/dashboard.php';

        } catch (Exception $e) {
            error_log('Error di Seller Dashboard: ' . $e->getMessage());
            echo "Terjadi kesalahan saat memuat dashboard.";
        }
    }

    public function getDashboardStats() {
        header('Content-Type: application/json');
        try {
            $storeId = $_SESSION['store_id'];
            $stats = $this->storeModel->getQuickStats($storeId);
            
            $stats['total_revenue_formatted'] = "Rp " . number_format($stats['total_revenue'] ?? 0);
            
            echo json_encode(['status' => 'success', 'data' => $stats]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        exit;
    }

    // Ekspor CSV
    public function exportPerformance() {
        try {
            $storeId = $_SESSION['store_id'];
            $data = $this->storeModel->getPerformanceData($storeId);

            $filename = "performance_report_" . $storeId . "_" . date('Y-m-d') . ".csv";

            header('Content-Type: text/csv');
            header('Content-Disposition: attachment; filename="' . $filename . '"');

            $output = fopen('php://output', 'w');

            // Header CSV
            fputcsv($output, [
                'Order ID', 
                'Tanggal Order', 
                'Tanggal Diterima', 
                'Nama Pembeli', 
                'Nama Produk', 
                'Jumlah', 
                'Harga Satuan', 
                'Subtotal'
            ]);

            // Data
            foreach ($data as $row) {
                fputcsv($output, [
                    $row['order_id'],
                    $row['created_at'],
                    $row['received_at'],
                    $row['buyer_name'],
                    $row['product_name'],
                    $row['quantity'],
                    $row['price_at_order'],
                    $row['subtotal']
                ]);
            }

            fclose($output);
            exit;

        } catch (Exception $e) {
            error_log('Error ekspor CSV: ' . $e->getMessage());
            echo "Gagal mengekspor data.";
        }
    }

    public function updateStoreInfo() {
        header('Content-Type: application/json');
        
        try {
            if (!isLoggedIn() || $_SESSION['user_role'] !== 'SELLER') {
                http_response_code(403);
                echo json_encode(['status' => 'error', 'message' => 'Akses ditolak.']);
                exit;
            }

            $storeId = $_SESSION['store_id'];
            $data = [
                'store_name' => trim($_POST['store_name'] ?? ''),
                'store_description' => trim($_POST['store_description'] ?? ''), // Ambil dari input tersembunyi
            ];
            $file = $_FILES['store_logo'] ?? null;
            $newLogoPath = null;

            if (empty($data['store_name'])) {
                throw new Exception('Nama toko tidak boleh kosong.');
            }

            if ($file && $file['error'] === UPLOAD_ERR_OK) {
                $oldStoreData = $this->storeModel->findById($storeId);
                $oldLogoPath = $oldStoreData['store_logo_path'] ?? null;
                
                $newLogoPath = $this->handleLogoUpload($file);
                if (!$newLogoPath) {
                    throw new Exception('Gagal mengunggah logo baru.');
                }
                $data['store_logo_path'] = $newLogoPath;
                
                if ($oldLogoPath && file_exists($_SERVER['DOCUMENT_ROOT'] . $oldLogoPath)) {
                    unlink($_SERVER['DOCUMENT_ROOT'] . $oldLogoPath);
                }
            }

            $success = $this->storeModel->updateStore($storeId, $data);
            if (!$success) {
                throw new Exception('Gagal menyimpan data ke database.');
            }

            $_SESSION['store_name'] = $data['store_name'];
            if ($newLogoPath) {
                $_SESSION['store_logo_path'] = $newLogoPath;
            }

            echo json_encode([
                'status' => 'success',
                'message' => 'Info toko berhasil diperbarui.',
                'newData' => [
                    'store_name' => $data['store_name'],
                    'store_description' => $data['store_description'],
                    'store_logo_path' => $newLogoPath ?? $_SESSION['store_logo_path'] // Kirim path baru atau yang lama
                ]
            ]);

        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
        }
        exit;
    }

    private function handleLogoUpload($file) {
        if (!$file || $file['error'] !== UPLOAD_ERR_OK) {
            return false;
        }
        
        $uploadDir = UPLOAD_PATH . 'store-logo/'; 
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = 'store_' . uniqid() . '_' . time() . '.' . $extension;
        $uploadPath = $uploadDir . $filename;
        
        if (move_uploaded_file($file['tmp_name'], $uploadPath)) {
            return '/public/uploads/store-logo/' . $filename; 
        }
        
        return false;
    }
}
?>