<?php
  require_once __DIR__ . '/../config.php';
  require_once __DIR__ . '/../includes/utils.php';
  
  if (isLoggedIn()) {
    syncSessionToDatabase();
  }
?>

<!DOCTYPE html>
<html lang="id">
  <head>
    <title>Profile Page</title>
    <link rel="stylesheet" href="../../public/css/profile.css">
    <link rel="stylesheet" href="../../public/css/components/Toast.css">
    <link rel="stylesheet" href="../../public/css/components/Modal.css">
    <link rel="stylesheet" href="../../public/css/components/TopupModal.css">
    <link rel="stylesheet" href="../public/css/components/NavbarGuest.css">
    <link rel="stylesheet" href="../public/css/components/NavbarBuyer.css">
    <link rel="stylesheet" href="../public/css/components/NavbarSeller.css">
  </head>

  <body>
    <?php loadNavbar(); ?>
    <?php renderTopUpModal(); ?>
    <?php renderToastContainer(); ?>

    <div class="profile-container">
      <div class="profile-card">
        <div class="profile-body">
          <div class="profile-tab">
            <button class="tab-button active" id="tab-button-profile" data-tab="update-profile">Ubah Profil</button>
            <button class="tab-button" id="tab-button-password" data-tab="change-password">Ubah Password</button>
            <button class="tab-button" id="tab-button-notifications" data-tab="notification-settings">Notifikasi</button>
          </div>
  
          <div class="tab-section">
            <div class="tab-content active" id="update-profile">
              <form id="update-profile-form" method="POST" action="/profile/update">
                <div>
                  <label for="name">Nama</label>
                  <input type="text" id="name" name="name" value="<?= htmlspecialchars($user['name'] ?? '') ?>" required>
                </div>
    
                <div>
                  <label for="email">Email</label>
                  <input type="email" id="email" name="email" value="<?= htmlspecialchars($user['email'] ?? '') ?>" readonly>
                </div>
    
                <div>
                  <label for="address">Alamat</label>
                  <textarea id="address" name="address" required><?= htmlspecialchars($user['address'] ?? '') ?></textarea>
                </div>
    
                <button class="button active" type="button" id="update-profile-btn">Perbarui Profil</button>
              </form>
            </div>
  
            <div class="tab-content" id="change-password">
              <form id="change-password-form" method="POST" action="/profile/change-password">
                <div>
                  <label for="old-password">Password Lama:</label>
                  <div class="input-password">
                    <input type="password" id="old-password" name="old_password" required>
                    <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                  </div>
                </div>
      
                <div> 
                  <label for="new-password">Password Baru:</label>
                  <div class="input-password">
                    <input type="password" id="new-password" name="new_password" required>
                    <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                  </div>
                </div>

                <div>
                  <label for="confirm-password">Konfirmasi Password Baru:</label>
                  <div class="input-password">
                    <input type="password" id="confirm-password" name="confirm_password" required>
                    <img src="../../public/assets/icons/eye.svg" alt="show password" title="Show/Hide Password">
                  </div>
                </div>
      
                <button class="button" type="button" id="change-password-btn">Ganti Password</button>
              </form>
            </div>            <div class="tab-content" id="notification-settings">
              <div class="notification-settings-container">
                <h3>Pengaturan Notifikasi</h3>
                <p class="notification-description">Kelola preferensi notifikasi push untuk berbagai aktivitas.</p>
                
                <div class="notification-option">
                  <div class="notification-option-info">
                    <label for="notif-chat">Notifikasi Chat</label>
                    <span class="notification-option-desc">Terima notifikasi pesan chat baru</span>
                  </div>
                  <label class="checkbox-container">
                    <input type="checkbox" id="notif-chat" name="chat_notifications" checked>
                    <span class="checkmark"></span>
                  </label>
                </div>
                
                <div class="notification-option">
                  <div class="notification-option-info">
                    <label for="notif-auction">Notifikasi Lelang</label>
                    <span class="notification-option-desc">Terima notifikasi update lelang (coming soon)</span>
                  </div>
                  <label class="checkbox-container">
                    <input type="checkbox" id="notif-auction" name="auction_notifications" checked>
                    <span class="checkmark"></span>
                  </label>
                </div>
                
                <div class="notification-option">
                  <div class="notification-option-info">
                    <label for="notif-order">Notifikasi Pesanan</label>
                    <span class="notification-option-desc">Terima notifikasi status pesanan</span>
                  </div>
                  <label class="checkbox-container">
                    <input type="checkbox" id="notif-order" name="order_notifications" checked>
                    <span class="checkmark"></span>
                  </label>
                </div>

                <button class="button" type="button" id="save-notification-btn">Simpan Preferensi</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>    <?php renderConfirmationModal('confirmation-modal', 'Apakah Anda yakin ingin menyimpan perubahan?', 'Konfirmasi'); ?>    <script src="../../public/js/global.js"></script>
    <script src="../../public/js/components/ConfirmationModal.js"></script>
    <script src="../../public/js/profile.js"></script>
    <script src="../../public/js/topup.js"></script>
    <script src="../../public/js/components/TopupModal.js"></script>
  </body>
</html>