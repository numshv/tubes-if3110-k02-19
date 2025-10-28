<?php

function getFlashMessage() {
  if (isset($_SESSION['flash_message'])) {
    $message = $_SESSION['flash_message'];
    unset($_SESSION['flash_message']);
    return $message;
  }
  return null;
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

function isLoggedIn() {
  return isset($_SESSION['user_id']);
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
    $idPrefix = 'qty',
    $inputName = null 
) {
    $currentValue = max(1, min($initialValue, $maxValue));
    
    $minusDisabled = ($currentValue <= 1) ? 'disabled' : '';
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

?>