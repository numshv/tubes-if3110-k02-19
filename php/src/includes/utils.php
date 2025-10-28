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