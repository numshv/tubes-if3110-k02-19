<?php

define('DB_HOST', 'db');
define('DB_PORT', '5432');
define('DB_NAME', 'wbdpedia');
define('DB_USER', 'admin');
define('DB_PASSWORD', 'password');

define('BASE_URL', 'http://localhost:8000');
define('UPLOAD_PATH', __DIR__ . '/public/uploads/');
define('MAX_FILE_SIZE', 100 * 1024 * 1024); 

define('NODE_API_URL', 'http://node:3000');

function getDatabase() {
  static $pdo = null;
  
  if ($pdo === null) {
    try {
      $dsn = "pgsql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME;
      $pdo = new PDO($dsn, DB_USER, DB_PASSWORD, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false
      ]);
    } catch (PDOException $e) {
      error_log('Database connection failed: ' . $e->getMessage());
      die('Database connection failed. Please try again later.');
    }
  }
  
  return $pdo;
}

try {
  $pdo = getDatabase();
} catch (Exception $e) {
  die('Database connection failed.');
}

?>