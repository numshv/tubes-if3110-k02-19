<?php

function sanitizeRichText($html) {
    if (empty($html)) {
        return '';
    }
    
    $allowedTags = '<p><br><strong><b><em><i><u><ul><ol><li><h1><h2><h3><h4><h5><h6>';
    
    $sanitized = strip_tags($html, $allowedTags);
    
    $sanitized = preg_replace('/on\w+="[^"]*"/i', '', $sanitized);
    $sanitized = preg_replace('/javascript:/i', '', $sanitized);
    
    return $sanitized;
}

function getFormErrors($formType = 'general') {
  $sessionKey = $formType . '_errors';
  if (isset($_SESSION[$sessionKey])) {
    $errors = $_SESSION[$sessionKey];
    unset($_SESSION[$sessionKey]);
    return $errors;
  }
  return [];
}

function getFormData($formType = 'general') {
  $sessionKey = $formType . '_form_data';
  if (isset($_SESSION[$sessionKey])) {
    $data = $_SESSION[$sessionKey];
    unset($_SESSION[$sessionKey]);
    return $data;
  }
  return [];
}

function getFieldValue($field, $formData, $default = '') {
  return isset($formData[$field]) ? htmlspecialchars($formData[$field]) : $default;
}


function redirectToError($code = 404, $message = null) {
    $_SESSION['error_code'] = $code;
    if ($message) {
        $_SESSION['error_message'] = $message;
    }
    
    header('Location: /error');
    exit;
}

function isLoggedIn() {
  return isset($_SESSION['user_id']);
}

function checkFeatureAccess($featureName) {
  $db = getDatabase();
  $userId = $_SESSION['user_id'] ?? null;

  $stmt = $db->prepare(
    "SELECT is_enabled, reason FROM user_feature_access 
     WHERE user_id IS NULL AND feature_name = ?"
  );
  $stmt->execute([$featureName]);
  $globalFlag = $stmt->fetch(PDO::FETCH_ASSOC);
  
  if ($globalFlag) {
    return [
      'enabled' => $globalFlag['is_enabled'],
      'reason' => $globalFlag['reason'],
      'is_global' => true
    ];
  }
  
  if ($userId) {
    $stmt = $db->prepare(
      "SELECT is_enabled, reason FROM user_feature_access 
       WHERE user_id = ? AND feature_name = ?"
    );
    $stmt->execute([$userId, $featureName]);
    $userFlag = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($userFlag) {
      return [
        'enabled' => $userFlag['is_enabled'],
        'reason' => $userFlag['reason'],
        'is_global' => false
      ];
    }
  }
  
  return ['enabled' => true, 'reason' => null, 'is_global' => false];
}

function syncSessionToDatabase() {
    if (!isLoggedIn()) {
        return false;
    }
    
    try {
        $pdo = getDatabase();
        $sessionId = session_id();
        $userId = $_SESSION['user_id'];
        $expiresAt = date('Y-m-d H:i:s', time() + (24 * 60 * 60)); // 24 hours
        
        $stmt = $pdo->prepare(
            "SELECT u.user_id, u.email, u.name, u.role, s.store_id 
             FROM users u 
             LEFT JOIN store s ON u.user_id = s.user_id 
             WHERE u.user_id = ?"
        );
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        if (!$user) {
            return false;
        }
        
        $stmt = $pdo->prepare(
            "INSERT INTO sessions (session_id, user_id, user_role, user_name, user_email, store_id, created_at, expires_at)
             VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
             ON CONFLICT (session_id) 
             DO UPDATE SET 
                user_id = EXCLUDED.user_id,
                user_role = EXCLUDED.user_role,
                user_name = EXCLUDED.user_name,
                user_email = EXCLUDED.user_email,
                store_id = EXCLUDED.store_id,
                expires_at = EXCLUDED.expires_at"
        );
        $stmt->execute([
            $sessionId,
            $user['user_id'],
            $user['role'],
            $user['name'],
            $user['email'],
            $user['store_id'],
            $expiresAt
        ]);
        
        return true;
    } catch (Exception $e) {
        error_log("Session sync error: " . $e->getMessage());
        return false;
    }
}

function loadNavbar() {
    $baseDir = __DIR__ . '/partials/';

    if (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'SELLER') {
        require_once $baseDir . 'NavbarSeller.php';
    } elseif (isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'BUYER') {
        require_once $baseDir . 'NavbarBuyer.php';
    } else {
        require_once $baseDir . 'NavbarGuest.php';
    }
}

function renderQuantitySelector(
    $initialValue = 1, 
    $maxValue = 100, 
    $minValue = 0, 
    $idPrefix = 'qty',
    $inputName = null 
) {
    $currentValue = max(1, min($initialValue, $maxValue));
    
    $minusDisabled = ($currentValue <= 1 || $currentValue <= $minValue) ? 'disabled' : '';
    $plusDisabled = ($currentValue >= $maxValue) ? 'disabled' : '';
    
    $containerId = htmlspecialchars($idPrefix) . '-selector';
    $minusId = htmlspecialchars($idPrefix) . '-minus';
    $plusId = htmlspecialchars($idPrefix) . '-plus';
    $valueId = htmlspecialchars($idPrefix) . '-value';
    $inputId = htmlspecialchars($idPrefix) . '-input';
?>
    <div class="quantity-selector" 
         id="<?php echo $containerId; ?>" 
         data-max="<?php echo $maxValue; ?>" 
         data-min="<?php echo $minValue; ?>" 
         data-value-id="<?php echo $valueId; ?>"
         data-minus-id="<?php echo $minusId; ?>"
         data-plus-id="<?php echo $plusId; ?>"
         data-input-id="<?php echo $inputId; ?>"> 
        
        <button type="button" 
                class="quantity-button quantity-button--minus" 
                id="<?php echo $minusId; ?>" 
                <?php echo $minusDisabled; ?>>-</button>
        
        <span class="quantity-value" id="<?php echo $valueId; ?>">
            <?php echo $currentValue; ?>
        </span>
        
        <button type="button" 
                class="quantity-button quantity-button--plus" 
                id="<?php echo $plusId; ?>" 
                <?php echo $plusDisabled; ?>>+</button>

        <?php if ($inputName): ?>
            <input type="hidden" 
                   name="<?php echo htmlspecialchars($inputName); ?>" 
                   id="<?php echo $inputId; ?>"
                   value="<?php echo $currentValue; ?>">
        <?php endif; ?>
    </div>
<?php
}

function renderLoadingOverlay($id = 'global-loading', $text = 'Processing...') {
?>
    <div class="loading-overlay" id="<?php echo htmlspecialchars($id); ?>">
        <div class="spinner"></div>
        <span><?php echo htmlspecialchars($text); ?></span>
    </div>
<?php
}


function renderLoginRequiredModal($modalId = 'login-required-modal') {
?>
    <div class="modal-overlay" id="<?php echo htmlspecialchars($modalId); ?>-overlay"></div>
    
    <div class="modal" id="<?php echo htmlspecialchars($modalId); ?>">
        <div class="modal-content login-required-modal">
            
            <button class="modal-close-btn" aria-label="Close modal">&times;</button>
            
            <img src="/public/assets/icons/dinkie.svg" alt="Dinkie" class="placeholder-icon">
            
            <div class="modal-text">
                <h2>Walah, belum login</h2>
                <p>Login untuk menambahkan ke keranjang</p>
            </div>
            
            <a href="/login" class="button button-solid modal-action-btn">Masuk</a>
            
        </div>
    </div>
<?php
} 


function renderTopUpModal($modalId = 'topup-modal') {
    $presetAmounts = [10000, 50000, 100000, 200000, 500000];
    $amountDisplayId = htmlspecialchars($modalId) . '-amount-display';
    $amountInputId = htmlspecialchars($modalId) . '-amount-input';
    $clearBtnId = htmlspecialchars($modalId) . '-clear-btn';
    $submitBtnId = htmlspecialchars($modalId) . '-submit-btn';
?>    <div class="modal-overlay" id="<?php echo htmlspecialchars($modalId); ?>-overlay"></div>

    <div class="modal topup-modal" id="<?php echo htmlspecialchars($modalId); ?>">
        <form id="<?php echo htmlspecialchars($modalId); ?>-form">
            <div class="modal-content">
                <!-- <div class="modal-loading-overlay" id="<?php echo htmlspecialchars($modalId); ?>-loading">
                     <div class="spinner"></div>
                     <span>Processing...</span>
                 </div> -->
                 
                <button type="button" class="modal-close-btn" aria-label="Close modal">&times;</button>

                <h2 class="modal-title">Balance Top-Up</h2>
                <hr class="modal-separator">

                <div class="topup-amount-section">
                    <label class="topup-label" for="<?php echo $amountDisplayId; ?>">Top-Up Amount</label>
                    <div class="amount-display">
                        <span class="currency">Rp</span>

                        <input
                            type="text"
                            class="amount-input-display"
                            id="<?php echo $amountDisplayId; ?>"
                            placeholder="0"
                            data-min="1000"
                            value=""
                            inputmode="numeric"
                        >
                        <button type="button" class="amount-clear-btn" id="<?php echo $clearBtnId; ?>">&times;</button>
                    </div>
                    <input type="hidden" name="amount" id="<?php echo $amountInputId; ?>" value="0">
                </div>

                <div class="preset-buttons-container">
                    <?php foreach ($presetAmounts as $amount): ?>
                        <button
                            type="button"
                            class="preset-amount-btn"
                            data-amount="<?php echo $amount; ?>">
                            Rp <?php echo number_format($amount); ?>
                        </button>
                    <?php endforeach; ?>
                </div>

                <button
                    type="submit"
                    class="button button-solid topup-submit-btn"
                    id="<?php echo $submitBtnId; ?>"
                    disabled>
                    Top Up
                </button>

            </div>
        </form>
    </div>
<?php
}


function renderToastContainer($containerId = 'toast-container') {
?>
    <div id="<?php echo htmlspecialchars($containerId); ?>" class="toast-container">
        </div>
<?php
}

function renderConfirmationModal(
    $modalId = 'confirmation-modal',
    $title = 'Apakah Anda yakin ingin mengubah data diri?',
    $confirmButtonText = 'Ubah Data',
) {
    ?>
    <div class="modal-overlay" id="<?php echo htmlspecialchars($modalId); ?>-overlay">
        <div class="modal-content confirmation-modal">
            <button class="modal-close-btn" aria-label="Close modal">&times;</button>
                        
            <div class="modal-text">
                <h2><?php echo htmlspecialchars($title) ?></h2>
            </div>

            <button type="submit" id="confirm-btn" class="button modal-action-btn"><?php echo htmlspecialchars($confirmButtonText) ?></button>            
        </div>
    </div>

    <?php
}

function renderConfirmModal($modalId = 'confirm-modal', $confirmBtnClass = 'button-solid-red') {
    $overlayId = htmlspecialchars($modalId) . '-overlay';
    $modalContentId = htmlspecialchars($modalId) . '-content';
    $titleId = htmlspecialchars($modalId) . '-title';
    $messageId = htmlspecialchars($modalId) . '-message';
    $cancelBtnId = htmlspecialchars($modalId) . '-cancel';
    $confirmBtnId = htmlspecialchars($modalId) . '-confirm';
?>
    <div class="modal-overlay confirm-modal-overlay" id="<?php echo $overlayId; ?>"></div>

    <div class="modal confirm-modal" id="<?php echo htmlspecialchars($modalId); ?>">
        <div class="modal-content confirm-modal-content" id="<?php echo $modalContentId; ?>">
            <h2 class="confirm-modal-title" id="<?php echo $titleId; ?>"></h2>
            <hr class="confirm-modal-separator">
            <p class="confirm-modal-message" id="<?php echo $messageId; ?>"></p>
            <div class="confirm-modal-actions">
                <button type="button" class="button button-outline-grey" id="<?php echo $cancelBtnId; ?>">Batal</button>
                <button type="button" class="button <?php echo htmlspecialchars($confirmBtnClass); ?>" id="<?php echo $confirmBtnId; ?>">Konfirmasi</button>
            </div>
        </div>
    </div>
<?php
}

function renderAddressModal($currentAddress = '', $modalId = 'address-modal') {
    $textareaId = htmlspecialchars($modalId) . '-textarea';
    $submitBtnId = htmlspecialchars($modalId) . '-submit-btn';
    $errorTextId = htmlspecialchars($textareaId) . '-error';
?>
    <div class="modal-overlay" id="<?php echo htmlspecialchars($modalId); ?>-overlay"></div>

    <div class="modal" id="<?php echo htmlspecialchars($modalId); ?>">
        <div class="modal-content address-modal-content">
                
            <button type="button" class="modal-close-btn" aria-label="Close modal">&times;</button>
            <h2 class="modal-title">Ganti Alamat Pengiriman</h2>
            <hr class="modal-separator">

            <div class="address-form-group">
                <label for="<?php echo $textareaId; ?>">Alamat Baru</label>
                <textarea 
                    id="<?php echo $textareaId; ?>" 
                    name="new_address" 
                    rows="4"
                    placeholder="Masukkan alamat baru (minimal 10 karakter)..."
                ><?php echo htmlspecialchars($currentAddress); ?></textarea>
                <small id="<?php echo $errorTextId; ?>" class="error-text"></small>
            </div>

            <button
                type="button" class="button button-solid address-submit-btn"
                id="<?php echo $submitBtnId; ?>">
                Simpan
            </button>

        </div>
    </div>
<?php
}

function sendPushToNode($endpoint, $data) {
    $url = 'http://node:3000/api/push/' . $endpoint;
    
    $options = [
        'http' => [
            'header'  => "Content-type: application/json\r\n",
            'method'  => 'POST',
            'content' => json_encode($data),
            'ignore_errors' => true
        ]
    ];
    
    $context  = stream_context_create($options);
    @file_get_contents($url, false, $context);
}

?>