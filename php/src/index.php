<?php

session_start();

$request = $_SERVER['REQUEST_URI'];
$request = parse_url($request, PHP_URL_PATH);

$path = trim($request,'/');

switch($path) {
  case '':
    require __DIR__ . '/pages/home.php';
    break;
  case 'login':
    require __DIR__ . '/pages/auth/login.php';
    break;
  case 'register':
    require __DIR__ . '/pages/auth/register.php';
    break;
  // add routes here

  default:
    http_response_code(404);
    echo '<h1>404 Not Found</h1>';
    break;
}

?>