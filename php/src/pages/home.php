<?php
session_start();

if (isset($_SESSION['user_id']) && isset($_SESSION['role'])) {
  $userRole = $_SESSION['role'];
  $welcomeMessage = "Welcome, " . htmlspecialchars($_SESSION['username'] ?? 'User') . " (" . htmlspecialchars($userRole) . ")";
} else {
  $welcomeMessage = "Welcome to wbdpedia";
}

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
    <h2><?php echo $welcomeMessage; ?></h2>
  </body>
</html>