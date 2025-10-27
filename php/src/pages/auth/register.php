<?php
require_once __DIR__ . '/../../includes/utils.php';

// Get flash messages and form data
$flashMessage = getFlashMessage();
$buyerErrors = getFormErrors('buyer');
$sellerErrors = getFormErrors('seller');
$buyerFormData = getFormData('buyer');
$sellerFormData = getFormData('seller');
?>

<!DOCTYPE html>
<html>
  <head>
    <title>Register Page</title>
    <link rel="stylesheet" href="../../public/css/auth/register.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,opsz,wght@0,6..12,200..1000;1,6..12,200..1000&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.snow.css" rel="stylesheet" />
  </head>

  <body style="margin: 0;">
    <div class="register-container">
      <div class="register-title">
        <h1>
          wbdpedia
        </h1>
      </div>

      <div class="register-body">
        <?php if ($flashMessage): ?>
          <div class="flash-message <?php echo $flashMessage['type']; ?>">
            <?php echo htmlspecialchars($flashMessage['message']); ?>
          </div>
        <?php endif; ?>

        <div class="register-header">
          <div class="header-text">
            <h2>
              Daftar Sekarang
            </h2>
            <h3>
              Sudah punya akun wbdpedia? <a href="login">Masuk</a>
            </h3>             
          </div>

          <div class="register-toggle-container buyer-active" id="register-toggle">
            <div class="toggle-background"></div>
            <div class="toggle-option active" id="buyer-button">Buyer</div>
            <div class="toggle-option inactive" id="seller-button">Seller</div>
          </div>
        </div>
    
        <div class="input">
          <form class="form-buyer" id="register-buyer-form" method="POST" action="/auth/register/buyer">
            <div class="register-buyer">
              <div class="buyer-input buyer-nama">
                <p>Nama <span>*</span></p>
                <input type="text" name="name" id="register-buyer-nama" placeholder="Masukkan nama..." 
                    value="<?php echo getFieldValue('name', $buyerFormData); ?>" required>
                <?php if (isset($buyerErrors['name'])): ?>
                  <div class="error-text"><?php echo htmlspecialchars($buyerErrors['name']); ?></div>
                <?php endif; ?>
              </div>

              <div class="buyer-input buyer-alamat">
                <p>Alamat <span>*</span></p>
                <textarea name="address" id="register-buyer-alamat" placeholder="Masukkan alamat..." required><?php echo getFieldValue('address', $buyerFormData); ?></textarea>
                <?php if (isset($buyerErrors['address'])): ?>
                  <div class="error-text"><?php echo htmlspecialchars($buyerErrors['address']); ?></div>
                <?php endif; ?>
              </div>
        
              <div class="buyer-input buyer-email">
                <p>Email <span>*</span></p>
                <input type="email" name="email" id="register-buyer-email" placeholder="Masukkan email..." 
                    value="<?php echo getFieldValue('email', $buyerFormData); ?>" required>
                <?php if (isset($buyerErrors['email'])): ?>
                  <div class="error-text"><?php echo htmlspecialchars($buyerErrors['email']); ?></div>
                <?php endif; ?>
              </div>
        
              <div class="buyer-input buyer-password">
                <p>Password <span>*</span></p>
                <div class="password">
                  <input type="password" name="password" id="register-buyer-password" placeholder="Masukkan password..." required>
                  <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                </div>
                <?php if (isset($buyerErrors['password'])): ?>
                  <div class="error-text"><?php echo htmlspecialchars($buyerErrors['password']); ?></div>
                <?php endif; ?>
              </div>

              <div class="buyer-input buyer-confirm-password">
                <p>Konfirmasi password <span>*</span></p>
                <div class="password">
                  <input type="password" name="confirm_password" id="register-buyer-confirm-password" placeholder="Konfirmasi password..." required>
                  <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                </div>
                <?php if (isset($buyerErrors['confirm_password'])): ?>
                  <div class="error-text"><?php echo htmlspecialchars($buyerErrors['confirm_password']); ?></div>
                <?php endif; ?>
              </div>
              
            </div>
            <button type="submit" id="register-buyer-button">Daftar</button>
          </form>
              
          <form class="form-seller" id="register-seller-form" method="POST" action="/auth/register/seller" enctype="multipart/form-data">
            <div class="register-seller">
              <div class="seller-col-1">
                <div class="seller-nama">
                  <p>Nama <span>*</span></p>
                  <input type="text" name="name" id="register-seller-nama" placeholder="Masukkan nama..." 
                         value="<?php echo getFieldValue('name', $sellerFormData); ?>" required>
                  <?php if (isset($sellerErrors['name'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['name']); ?></div>
                  <?php endif; ?>
                </div>
      
                <div class="seller-email">
                  <p>Email <span>*</span></p>
                  <input type="email" name="email" id="register-seller-email" placeholder="Masukkan email..." 
                         value="<?php echo getFieldValue('email', $sellerFormData); ?>" required>
                  <?php if (isset($sellerErrors['email'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['email']); ?></div>
                  <?php endif; ?>
                </div>

                <div class="seller-address">
                  <p>Alamat <span>*</span></p>
                  <input type="text" name="address" id="register-seller-address" placeholder="Masukkan alamat..." 
                         value="<?php echo getFieldValue('address', $sellerFormData); ?>" required>
                  <?php if (isset($sellerErrors['address'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['address']); ?></div>
                  <?php endif; ?>
                </div>
      
                <div class="seller-password">
                  <p>Password <span>*</span></p>
                  <div class="password">
                    <input type="password" name="password" id="register-seller-password" placeholder="Masukkan password..." required>
                    <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                  </div>
                  <?php if (isset($sellerErrors['password'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['password']); ?></div>
                  <?php endif; ?>
                </div>
      
                <div class="seller-confirm-password">
                  <p>Konfirmasi password <span>*</span></p>
                  <div class="password">
                    <input type="password" name="confirm_password" id="register-seller-confirm-password" placeholder="Konfirmasi password..." required>
                    <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                  </div>
                  <?php if (isset($sellerErrors['confirm_password'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['confirm_password']); ?></div>
                  <?php endif; ?>
                </div>
              </div>
      
              <div class="seller-col-2">
                <div class="seller-nama-toko">
                  <p>Nama toko <span>*</span></p>
                  <input type="text" name="store_name" id="register-seller-nama-toko" placeholder="Masukkan nama toko..." 
                         value="<?php echo getFieldValue('store_name', $sellerFormData); ?>" required>
                  <?php if (isset($sellerErrors['store_name'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['store_name']); ?></div>
                  <?php endif; ?>
                </div>
      
                <div class="seller-deskripsi-toko">
                  <p>Deskripsi toko <span>*</span></p>
                  <div id="register-seller-deskripsi-toko"></div>
                  <textarea name="store_description" id="hidden-deskripsi-toko"><?php echo getFieldValue('store_description', $sellerFormData); ?></textarea>
                  <?php if (isset($sellerErrors['store_description'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['store_description']); ?></div>
                  <?php endif; ?>
                </div>
      
                <div class="gambar-toko">
                  <p>Gambar toko <span>*</span></p>
                  <input type="file" name="store_logo" id="register-seller-gambar-toko" accept="image/*" required>
                  <?php if (isset($sellerErrors['store_logo'])): ?>
                    <div class="error-text"><?php echo htmlspecialchars($sellerErrors['store_logo']); ?></div>
                  <?php endif; ?>
                </div>
              </div>
      
            </div>
            <button type="submit" id="register-seller-button">Daftar</button>
          </form>
        </div>
      </div>
    </div>
    <script src="https://cdn.jsdelivr.net/npm/quill@2.0.3/dist/quill.js"></script>
    <script src="../../public/js/auth/register.js"></script>
  </body>
</html>