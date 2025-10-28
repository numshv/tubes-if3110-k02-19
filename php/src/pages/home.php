<?php
session_start();

// Test sessionn
if (!isset($_SESSION['test'])) {
  $_SESSION['test'] = 'Session is working!';
  echo '<p>Session created</p>';
} else {
  echo '<p>' . $_SESSION['test'] . '</p>';
}

echo '<p>Session ID: ' . session_id() . '</p>';

?>

<!DOCTYPE html>
<html>
  <head>
    <title>Home</title>
    <link rel="stylesheet" href="../public/css/home.css">
  </head>

  <body>
    <h1>Welcome to wbdpedia</h1>
    <p>This is the home page.</p>
  </body>
</html>