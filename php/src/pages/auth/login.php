<?php
require_once __DIR__ . '/../../includes/utils.php';

$errors = getFormErrors('login');
?>

<!DOCTYPE html>
<html lang="id">
  <head>
    <title>Login Page</title>
    <link rel="stylesheet" href="../../public/css/auth/login.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,200..1000;1,6..12,200..1000&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../public/css/components/Toast.css">
  </head>

  <body>
    <div class="image-container">
      <img src="../../public/assets/ecommerce.jpeg" alt="ecommerce" title="ecommerce">
    </div>

    <div class="login-container">
      <div class="login-card">
        <div class="login-title">
          <h1>
            wbdpedia
          </h1>
        </div>
        
        <div class="login-header">
          <h2>
            Masuk ke wbdpedia
          </h2>
          <h3>
            Belum punya akun? <a href="register">Daftar</a>
          </h3>
        </div>
        
        <div class="login-input">
          <form id="login-form" method="POST" action="/auth/login">
            <div class="login-input">
              <div class="input-email">
                <p>
                  Email <span>*</span>
                </p>
                <input type="email" name="email" id="login-email" placeholder="Masukkan email..." required>
                <div class="error-text">
                </div>
              </div>
      
              <div class="input-password">
                <p>
                  Password <span>*</span>
                </p>
                <div class="password">
                  <input type="password" name="password" id="login-password" placeholder="Masukkan password..." required>
                  <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                </div>
                <div class="error-text"></div>
              </div>
            </div>
            
            <button type="submit" id="login-button">Masuk</button>
          </form>
        </div>
        
        <!-- Admin Login Link -->
        <div style="text-align: center;">
          <a href="admin/login" style="font-family: 'Nunito Sans', sans-serif; font-weight: 600; font-size: 14px; color: #606770; text-decoration: none;">
            Masuk sebagai <span style="color: #00AA5B; text-decoration: underline">Admin</span>
          </a>
        </div>
      </div>
    </div>
    
    <?php renderToastContainer(); ?>
    <script src="/public/js/global.js"></script>
    <script src="../../public/js/auth/login.js"></script>
  </body>
</html>