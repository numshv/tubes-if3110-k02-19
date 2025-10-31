document.addEventListener('DOMContentLoaded', function() {
  const toggleRole = document.getElementById('register-toggle');
  const buyerButton = document.getElementById('buyer-button');
  const sellerButton = document.getElementById('seller-button');

  const buyerInputForm = document.getElementById('register-buyer-form');
  const sellerInputForm = document.getElementById('register-seller-form');

  sellerInputForm.style.display = 'none';

  // Form state management
  let currentForm = 'buyer';
  let quill = null;

  const validators = {
    email: (email) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    },
    password: (password) => {
      return password.length >= 8 && 
        /[A-Z]/.test(password) && 
        /[a-z]/.test(password) && 
        /[0-9]/.test(password) &&
        /[@$!%*?&-_\.,#]/.test(password);
    },
    name: (name) => {
      return name.trim().length >= 2;
    },
    storeName: (storeName) => {
      return storeName.trim().length >= 2 && storeName.trim().length <= 100;
    },
    address: (address) => {
      return address.trim().length >= 10;
    }
  };

  // Error handling functions
  function showError(element, message) {
    clearError(element);
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-text';
    errorDiv.textContent = message;
    
    // Insert after the input element's parent container
    const container = element.closest('.buyer-input, .seller-nama, .seller-email, .seller-password, .seller-confirm-password, .seller-nama-toko, .seller-deskripsi-toko, .gambar-toko');
    if (container) {
      container.appendChild(errorDiv);
    } else {
      element.parentNode.appendChild(errorDiv);
    }
    element.classList.add('error');
  }

  function clearError(element) {
    const container = element.closest('.buyer-input, .seller-nama, .seller-email, .seller-password, .seller-confirm-password, .seller-nama-toko, .seller-deskripsi-toko, .gambar-toko');
    if (container) {
      const errorText = container.querySelector('.error-text');
      if (errorText) errorText.remove();
    } else {
      const errorText = element.parentNode.querySelector('.error-text');
      if (errorText) errorText.remove();
    }
    element.classList.remove('error');
  }

  function clearAllErrors() {
    document.querySelectorAll('.error-text').forEach(error => error.remove());
    document.querySelectorAll('.error').forEach(element => element.classList.remove('error'));
  }

  buyerButton.addEventListener('click', function() {
    if (this.classList.contains('inactive')) {
      switchForm('buyer');
    }
  });

  sellerButton.addEventListener('click', function() {
    if (this.classList.contains('inactive')) {
      switchForm('seller');
    }
  });

  function switchForm(formType) {
    currentForm = formType;
    
    if (formType === 'buyer') {
      toggleRole.classList.remove('seller-active');
      toggleRole.classList.add('buyer-active');
      buyerButton.classList.remove('inactive');
      buyerButton.classList.add('active');
      sellerButton.classList.remove('active');
      sellerButton.classList.add('inactive');
      buyerInputForm.style.display = 'flex';
      sellerInputForm.style.display = 'none';
    } else {
      toggleRole.classList.remove('buyer-active');
      toggleRole.classList.add('seller-active');
      sellerButton.classList.remove('inactive');
      sellerButton.classList.add('active');
      buyerButton.classList.remove('active');
      buyerButton.classList.add('inactive');
      buyerInputForm.style.display = 'none';
      sellerInputForm.style.display = 'flex';
      
      setTimeout(initializeQuill, 100);
    }
    
    clearAllErrors();
    updateSubmitButtonState();
  }

  function setupPasswordToggle(passwordInputId, toggleIconSelector) {
    const passwordInput = document.getElementById(passwordInputId);
    const toggleIcon = document.querySelector(toggleIconSelector);
    
    if (passwordInput && toggleIcon) {
      toggleIcon.style.cursor = 'pointer';
      
      toggleIcon.addEventListener('click', function() {
        if (passwordInput.type === 'password') {
          passwordInput.type = 'text';
          toggleIcon.src = '../../public/assets/icons/eye-closed.svg';
          toggleIcon.alt = 'hide password';
        } else {
          passwordInput.type = 'password';
          toggleIcon.src = '../../public/assets/icons/eye.svg';
          toggleIcon.alt = 'show password';
        }
      });
    }
  }

  setupPasswordToggle('register-buyer-password', '.buyer-password .password img');
  setupPasswordToggle('register-buyer-confirm-password', '.buyer-confirm-password .password img');
  setupPasswordToggle('register-seller-password', '.seller-password .password img');
  setupPasswordToggle('register-seller-confirm-password', '.seller-confirm-password .password img');

  function initializeQuill() {
    if (!quill) {
      const quillOptions = {
        placeholder: 'Masukkan deskripsi toko...',
        theme: 'snow',
        modules: {
          toolbar: [
            ['bold', 'italic', 'underline'],
            ['link'],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            ['clean']
          ]
        }
      };

      quill = new Quill('#register-seller-deskripsi-toko', quillOptions);
      
      const hiddenDeskripsiToko = document.getElementById('hidden-deskripsi-toko');
      
      quill.on('text-change', function() {
        hiddenDeskripsiToko.value = quill.root.innerHTML;
        
        const textLength = quill.getText().trim().length;
        if (textLength > 0 && textLength < 10) {
          showError(hiddenDeskripsiToko, 'Deskripsi toko minimal 10 karakter');
        } else if (textLength >= 10) {
          clearError(hiddenDeskripsiToko);
        }
        
        updateSubmitButtonState();
      });

      if (hiddenDeskripsiToko.value) {
        quill.root.innerHTML = hiddenDeskripsiToko.value;
      }
    }
  }

  // validasi buyer
  function validateBuyerForm() {
    const nama = document.getElementById('register-buyer-nama');
    const email = document.getElementById('register-buyer-email');
    const alamat = document.getElementById('register-buyer-alamat');
    const password = document.getElementById('register-buyer-password');
    const confirmPassword = document.getElementById('register-buyer-confirm-password');

    let isValid = true;

    if (!validators.name(nama.value)) {
      showError(nama, 'Nama harus minimal 2 karakter');
      isValid = false;
    }

    if (!validators.email(email.value.trim())) {
      showError(email, 'Format email tidak valid');
      isValid = false;
    }

    if (!validators.address(alamat.value)) {
      showError(alamat, 'Alamat harus minimal 10 karakter');
      isValid = false;
    }

    if (!validators.password(password.value)) {
      showError(password, 'Password minimal 8 karakter, mengandung huruf besar, kecil, angka, dan simbol (@$!%*?&)');
      isValid = false;
    }

    if (password.value !== confirmPassword.value) {
      showError(confirmPassword, 'Konfirmasi password tidak sesuai');
      isValid = false;
    }

    return isValid;
  }

  // validasi seller
  function validateSellerForm() {
    const nama = document.getElementById('register-seller-nama');
    const email = document.getElementById('register-seller-email');
    const alamat = document.getElementById('register-seller-address');
    const password = document.getElementById('register-seller-password');
    const confirmPassword = document.getElementById('register-seller-confirm-password');
    const namaToko = document.getElementById('register-seller-nama-toko');
    const hiddenDeskripsiToko = document.getElementById('hidden-deskripsi-toko');
    const gambarToko = document.getElementById('register-seller-gambar-toko');

    let isValid = true;

    if (!validators.name(nama.value)) {
      showError(nama, 'Nama harus minimal 2 karakter');
      isValid = false;
    }

    if (!validators.email(email.value.trim())) {
      showError(email, 'Format email tidak valid');
      isValid = false;
    }

    if (!validators.address(alamat.value)) {
      showError(alamat, 'Alamat harus minimal 10 karakter');
      isValid = false;
    }

    if (!validators.password(password.value)) {
      showError(password, 'Password minimal 8 karakter, mengandung huruf besar, kecil, angka, dan simbol (@$!%*?&)');
      isValid = false;
    }

    if (password.value !== confirmPassword.value) {
      showError(confirmPassword, 'Konfirmasi password tidak sesuai');
      isValid = false;
    }

    if (!validators.storeName(namaToko.value)) {
      showError(namaToko, 'Nama toko harus 2-100 karakter');
      isValid = false;
    }

    if (quill) {
      hiddenDeskripsiToko.value = quill.root.innerHTML;
      const textLength = quill.getText().trim().length;
      if (!textLength || textLength < 10) {
        showError(hiddenDeskripsiToko, 'Deskripsi toko minimal 10 karakter');
        isValid = false;
      }
    } else {
      const content = hiddenDeskripsiToko.value.trim();
      if (!content || content === '<p><br></p>' || content === '') {
        showError(hiddenDeskripsiToko, 'Deskripsi toko tidak boleh kosong');
        isValid = false;
      }
    }

    if (!gambarToko.files[0]) {
      showError(gambarToko, 'Gambar toko harus dipilih');
      isValid = false;
    } else {
      const file = gambarToko.files[0];
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      const maxSize = 100 * 1024 * 1024; 

      if (!allowedTypes.includes(file.type)) {
        showError(gambarToko, 'Format gambar harus JPEG, PNG, GIF, atau WebP');
        isValid = false;
      } else if (file.size > maxSize) {
        showError(gambarToko, 'Ukuran gambar maksimal 100MB');
        isValid = false;
      }
    }

    return isValid;
  }

  function updateSubmitButtonState() {
    if (currentForm === 'buyer') {
      const buyerSubmitBtn = document.getElementById('register-buyer-button');
      const nama = document.getElementById('register-buyer-nama');
      const email = document.getElementById('register-buyer-email');
      const alamat = document.getElementById('register-buyer-alamat');
      const password = document.getElementById('register-buyer-password');
      const confirmPassword = document.getElementById('register-buyer-confirm-password');

      const isFormValid = nama.value.trim() && 
                         email.value.trim() && 
                         alamat.value.trim() && 
                         password.value.trim() && 
                         confirmPassword.value.trim() === password.value.trim();

      if (buyerSubmitBtn) {
        buyerSubmitBtn.disabled = !isFormValid;
      }
    } else if (currentForm === 'seller') {
      const sellerSubmitBtn = document.getElementById('register-seller-button');
      const nama = document.getElementById('register-seller-nama');
      const email = document.getElementById('register-seller-email');
      const alamat = document.getElementById('register-seller-address');
      const password = document.getElementById('register-seller-password');
      const confirmPassword = document.getElementById('register-seller-confirm-password');
      const namaToko = document.getElementById('register-seller-nama-toko');
      const gambarToko = document.getElementById('register-seller-gambar-toko');

      const isBasicFormValid = nama.value.trim() && 
                              email.value.trim() && 
                              password.value.trim() && 
                              confirmPassword.value.trim() === password.value.trim() && 
                              alamat.value.trim() &&
                              namaToko.value.trim() && 
                              gambarToko.files.length > 0;

      const isQuillValid = quill ? quill.getText().trim().length >= 10 : false;

      if (sellerSubmitBtn) {
        sellerSubmitBtn.disabled = !(isBasicFormValid && isQuillValid);
      }
    }
  }

  function setupRealTimeValidation() {
    const buyerInputs = {
      'register-buyer-nama': (value) => validators.name(value) ? null : 'Nama harus minimal 2 karakter',
      'register-buyer-email': (value) => validators.email(value.trim()) ? null : 'Format email tidak valid',
      'register-buyer-alamat': (value) => validators.address(value) ? null : 'Alamat harus minimal 10 karakter',
      'register-buyer-password': (value) => validators.password(value) ? null : 'Password minimal 8 karakter, mengandung huruf besar, kecil, angka, dan simbol (@$!%*?&)'
    };

    const sellerInputs = {
      'register-seller-nama': (value) => validators.name(value) ? null : 'Nama harus minimal 2 karakter',
      'register-seller-email': (value) => validators.email(value.trim()) ? null : 'Format email tidak valid',
      'register-seller-address': (value) => validators.address(value) ? null : 'Alamat harus minimal 10 karakter',
      'register-seller-password': (value) => validators.password(value) ? null : 'Password minimal 8 karakter, mengandung huruf besar, kecil, angka, dan simbol (@$!%*?&)',
      'register-seller-nama-toko': (value) => validators.storeName(value) ? null : 'Nama toko harus 2-100 karakter'
    };

    Object.keys(buyerInputs).forEach(inputId => {
      const input = document.getElementById(inputId);
      if (input) {
        input.addEventListener('blur', function() {
          const error = buyerInputs[inputId](this.value);
          if (error) {
            showError(this, error);
          } else {
            clearError(this);
          }
          updateSubmitButtonState();
        });

        input.addEventListener('input', function() {
          if (this.classList.contains('error')) {
            clearError(this);
          }
          updateSubmitButtonState();
        });
      }
    });

    Object.keys(sellerInputs).forEach(inputId => {
      const input = document.getElementById(inputId);
      if (input) {
        input.addEventListener('blur', function() {
          const error = sellerInputs[inputId](this.value);
          if (error) {
            showError(this, error);
          } else {
            clearError(this);
          }
          updateSubmitButtonState();
        });

        input.addEventListener('input', function() {
          if (this.classList.contains('error')) {
            clearError(this);
          }
          updateSubmitButtonState();
        });
      }
    });

    ['register-buyer-confirm-password', 'register-seller-confirm-password'].forEach(confirmId => {
      const confirmInput = document.getElementById(confirmId);
      const passwordId = confirmId.replace('-confirm', '');
      const passwordInput = document.getElementById(passwordId);
      
      if (confirmInput && passwordInput) {
        confirmInput.addEventListener('blur', function() {
          if (this.value !== passwordInput.value) {
            showError(this, 'Konfirmasi password tidak sesuai');
          } else {
            clearError(this);
          }
          updateSubmitButtonState();
        });

        confirmInput.addEventListener('input', function() {
          if (this.classList.contains('error')) {
            clearError(this);
          }
          updateSubmitButtonState();
        });
      }
    });

    const gambarToko = document.getElementById('register-seller-gambar-toko');
    if (gambarToko) {
      gambarToko.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
          const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
          const maxSize = 100 * 1024 * 1024; 

          if (!allowedTypes.includes(file.type)) {
            showError(this, 'Format gambar harus JPEG, PNG, GIF, atau WebP');
          } else if (file.size > maxSize) {
            showError(this, 'Ukuran gambar maksimal 100MB');
          } else {
            clearError(this);
          }
        }
        updateSubmitButtonState();
      });
    }
  }

  const buyerForm = document.getElementById('register-buyer-form');
  const buyerSubmitBtn = document.getElementById('register-buyer-button');
  
  if (buyerSubmitBtn && buyerForm) {
    buyerSubmitBtn.addEventListener('click', function(e) {
      e.preventDefault();
      clearAllErrors();
      
      if (validateBuyerForm()) {
        const originalText = buyerSubmitBtn.textContent;
        buyerSubmitBtn.disabled = true;
        buyerSubmitBtn.innerHTML = '<span class="loading-spinner"></span> Mendaftar...';
        
        const formData = new FormData(buyerForm);
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/auth/register/buyer', true);
        
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            buyerSubmitBtn.disabled = false;
            buyerSubmitBtn.innerHTML = originalText;
            
            if (xhr.status === 200) {
              try {
                const response = JSON.parse(xhr.responseText);
                if (response.status === 'success') {
                  window.location.href = response.redirect || '/';
                  showToast('Pendaftaran berhasil! Mengalihkan...', 'success');
                } else {
                  response.errors.forEach(err => {
                    showToast(err, 'error');
                  })
                }
              } catch (error) {
                showToast('Terjadi kesalahan saat memroses respon', 'error');
              }
            } else {
              showToast('Terjadi kesalahan saat mendaftar', 'error');
            }
          }
        };
        
        xhr.onerror = function() {
          buyerSubmitBtn.disabled = false;
          buyerSubmitBtn.innerHTML = originalText;
          console.error('Network error');
        };
        
        xhr.send(formData);
      }
    });
  }

  const sellerForm = document.getElementById('register-seller-form');
  const sellerSubmitBtn = document.getElementById('register-seller-button');
  
  if (sellerSubmitBtn && sellerForm) {
    sellerSubmitBtn.addEventListener('click', function(e) {
      e.preventDefault();
      clearAllErrors();
      
      if (quill) {
        const hiddenDeskripsiToko = document.getElementById('hidden-deskripsi-toko');
        hiddenDeskripsiToko.value = quill.root.innerHTML;
        console.log('Quill content set:', hiddenDeskripsiToko.value);
        console.log('Quill text length:', quill.getText().trim().length);
      }
            
      if (validateSellerForm()) {
        const originalText = sellerSubmitBtn.textContent;
        sellerSubmitBtn.disabled = true;
        sellerSubmitBtn.innerHTML = '<span class="loading-spinner"></span> Mendaftar...';
        
        const formData = new FormData(sellerForm);
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/auth/register/seller', true);
        
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            sellerSubmitBtn.disabled = false;
            sellerSubmitBtn.innerHTML = originalText;
            
            if (xhr.status === 200) {
              try {
                const response = JSON.parse(xhr.responseText);
                if (response.status === 'success') {
                  window.location.href = response.redirect || '/';
                  showToast('Pendaftaran berhasil! Mengalihkan...', 'success');
                } else {
                  response.errors.forEach(err => {
                    showToast(err, 'error');
                  });
                }
              } catch (error) {
                showToast('Terjadi kesalahan saat memroses respon', 'error');
              }
            } else {
              showToast('Terjadi kesalahan saat mendaftar', 'error');
            }
          }
        };
        
        xhr.onerror = function() {
          sellerSubmitBtn.disabled = false;
          sellerSubmitBtn.innerHTML = originalText;
          console.error('Network error');
        };
        
        xhr.send(formData);
      }
    });
  }

  setupRealTimeValidation();

  updateSubmitButtonState();

  // window.addEventListener('load', function() {
  //   const flashMessages = document.querySelectorAll('.flash-message');
  //   if (flashMessages.length > 0) {
  //     setTimeout(() => {
  //       flashMessages.forEach(message => {
  //         message.style.opacity = '0';
  //         setTimeout(() => message.remove(), 300);
  //       });
  //     }, 6000);
  //   }
  // });

  if (window.location.search.includes('form=seller')) {
    switchForm('seller');
  }
});