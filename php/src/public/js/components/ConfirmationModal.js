document.addEventListener('DOMContentLoaded', () => {
  const modalId = 'confirmation-modal';
  const overlay = document.getElementById(modalId + '-overlay');
  const modal = overlay ? overlay.querySelector('.modal-content') : null;
  const closeBtn = modal ? modal.querySelector('.modal-close-btn') : null;
  const confirmBtn = document.getElementById('confirm-btn');

  const updateProfileBtn = document.getElementById('update-profile-btn');
  const changePasswordBtn = document.getElementById('change-password-btn');

  if (!overlay || !modal || !closeBtn || !confirmBtn) {
      console.error('Modal elements not found');
      return;
  }

  const showModal = () => {
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
  }

  const hideModal = () => {
    overlay.style.display = 'none';
  }

  closeBtn.addEventListener('click', hideModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      hideModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay.style.display === 'flex') {
      hideModal();
    }
  });

  confirmBtn.addEventListener('click', () => {
    hideModal();
    
    if (updateProfileBtn && updateProfileBtn.classList.contains('active')) {
      submitProfileForm();
    } else if (changePasswordBtn && changePasswordBtn.classList.contains('active')) {
      submitPasswordForm();
    }
  });

  function submitProfileForm() {
    const form = document.getElementById('update-profile-form');
    const formData = new FormData(form);
    
    // Basic validation
    const name = formData.get('name');
    const address = formData.get('address');
    
    if (!name || name.trim().length < 2) {
      showToast('Nama harus terdiri dari minimal 2 karakter', 'error');
      return;
    }
    
    if (!address || address.trim().length < 10) {
      showToast('Alamat harus terdiri dari minimal 10 karakter', 'error');
      return;
    }
    
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/profile/update', true);
    
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === 'success') {
              showToast(response.message || 'Profil berhasil diperbarui', 'success');
            } else {
              showToast(response.message || 'Gagal memperbarui profil', 'error');
            }
          } catch (error) {
            // console.error('Error parsing response:', error);
            showToast('Terjadi kesalahan saat memproses respon', 'error');
          }
        } else {
          // console.error('HTTP Error:', xhr.status, xhr.statusText);
          showToast('Terjadi kesalahan saat mengirim data', 'error');
        }
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error');
      showToast('Terjadi kesalahan jaringan', 'error');
    };
    
    xhr.send(formData);
  }

  function submitPasswordForm() {
    const form = document.getElementById('change-password-form');
    const formData = new FormData(form);
    
    // Basic validation
    const oldPassword = formData.get('old_password');
    const newPassword = formData.get('new_password');
    const confirmPassword = formData.get('confirm_password');
    
    if (!oldPassword || !newPassword || !confirmPassword) {
      showToast('Semua field password harus diisi', 'error');
      return;
    }
    
    if (newPassword.length < 8) {
      showToast('Password baru harus terdiri dari minimal 8 karakter', 'error');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi password tidak cocok', 'error');
      return;
    }
    
    // Check password complexity
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumbers = /\d/.test(newPassword);
    const hasSpecialChar = /[@$!%*?&-_\.,#]/.test(newPassword);
    
    if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
      showToast('Password harus mengandung huruf besar, huruf kecil, angka, dan simbol', 'error');
      return;
    }
    
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/profile/change-password', true);
    
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === 'success') {
              showToast(response.message || 'Password berhasil diubah', 'success');
              // Clear the password form
              form.reset();
            } else {
              showToast(response.message || 'Gagal mengubah password', 'error');
            }
          } catch (error) {
            console.error('Error parsing response:', error);
            showToast('Terjadi kesalahan saat memproses respon', 'error');
          }
        } else {
          console.error('HTTP Error:', xhr.status, xhr.statusText);
          showToast('Terjadi kesalahan saat mengirim data', 'error');
        }
      }
    };
    
    xhr.onerror = function() {
      console.error('Network error');
      showToast('Terjadi kesalahan jaringan', 'error');
    };
    
    xhr.send(formData);
  }

  window.showConfirmationModal = showModal;
});