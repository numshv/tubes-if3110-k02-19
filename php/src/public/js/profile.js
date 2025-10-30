document.addEventListener('DOMContentLoaded', () => {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');

  const inputName = document.getElementById('name');
  const inputAddress = document.getElementById('address');

  const inputOldPassword = document.getElementById('old-password');
  const inputNewPassword = document.getElementById('new-password');
  const inputConfirmPassword = document.getElementById('confirm-password');

  const submitUpdateProfileBtn = document.getElementById('update-profile-btn');
  const submitChangePasswordBtn = document.getElementById('change-password-btn');

  const initialValues = {
    name: inputName ? inputName.value : '',
    address: inputAddress ? inputAddress.value : ''
  };

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');

      tabButtons.forEach(btn => btn.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));

      button.classList.add('active');

      const targetElement = document.getElementById(targetTab);
      if (targetElement) {
        targetElement.classList.add('active');
      } else {
        console.error('Tab element not found with ID:', targetTab);
      }
    });
  });

  if (submitUpdateProfileBtn) {
    submitUpdateProfileBtn.addEventListener('click', (e) => {
      e.preventDefault();
      
      if (submitUpdateProfileBtn.disabled) {
        return;
      }
      
      const originalText = submitUpdateProfileBtn.textContent;
      submitUpdateProfileBtn.disabled = true;
      submitUpdateProfileBtn.innerHTML = '<span class="loading-spinner"></span> Memproses...';
      submitUpdateProfileBtn.style.opacity = '0.7';
      
      submitUpdateProfileBtn.classList.add('active');
      submitChangePasswordBtn.classList.remove('active');
      
      const modalTitle = document.querySelector('.confirmation-modal h2');
      if (modalTitle) {
        modalTitle.textContent = 'Apakah Anda yakin ingin memperbarui profil?';
      }
      
      if (window.showConfirmationModal) {
        window.showConfirmationModal();
      }
      
      setTimeout(() => {
        if (submitUpdateProfileBtn.disabled) {
          submitUpdateProfileBtn.disabled = false;
          submitUpdateProfileBtn.innerHTML = originalText;
          submitUpdateProfileBtn.style.opacity = '1';
        }
      }, 100);
    });
  }

  if (submitChangePasswordBtn) {
    submitChangePasswordBtn.addEventListener('click', (e) => {
      e.preventDefault();
      
      if (submitChangePasswordBtn.disabled) {
        return;
      }
      
      const originalText = submitChangePasswordBtn.textContent;
      submitChangePasswordBtn.disabled = true;
      submitChangePasswordBtn.innerHTML = '<span class="loading-spinner"></span> Memproses...';
      submitChangePasswordBtn.style.opacity = '0.7';
      
      submitChangePasswordBtn.classList.add('active');
      submitUpdateProfileBtn.classList.remove('active');
      
      const modalTitle = document.querySelector('.confirmation-modal h2');
      if (modalTitle) {
        modalTitle.textContent = 'Apakah Anda yakin ingin mengubah password?';
      }
      
      if (window.showConfirmationModal) {
        window.showConfirmationModal();
      }
      
      setTimeout(() => {
        if (submitChangePasswordBtn.disabled) {
          submitChangePasswordBtn.disabled = false;
          submitChangePasswordBtn.innerHTML = originalText;
          submitChangePasswordBtn.style.opacity = '1';
        }
      }, 100);
    });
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
        };
      });
    };
  };

  setupPasswordToggle('old-password', '#old-password + img');
  setupPasswordToggle('new-password', '#new-password + img');
  setupPasswordToggle('confirm-password', '#confirm-password + img');


  const validators = {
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
    address: (address) => {
      return address.trim().length >= 10;
    }
  };

  function showError(inputElement, message) {
    const container = inputElement.closest('.input-password') || inputElement.parentElement;
    clearError(inputElement);

    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.style.color = 'red';
    errorElement.style.fontSize = '12px';
    errorElement.textContent = message;

    container.appendChild(errorElement);
    inputElement.classList.add('error');
  }

  function clearError(inputElement) {
    const container = inputElement.closest('.input-password') || inputElement.parentElement;
    const errorElement = container.querySelector('.error-message');

    if (errorElement) {
      container.removeChild(errorElement);
    }

    inputElement.classList.remove('error');
  }

  function clearAllErrors() {
    [inputName, inputAddress, inputOldPassword, inputNewPassword, inputConfirmPassword].forEach(input => {
      if (input) clearError(input);
    });
  }

  function checkProfileFormValidity() {
    if (!inputName || !inputAddress) return false;
    
    const nameValid = validators.name(inputName.value);
    const addressValid = validators.address(inputAddress.value);
    const hasChanges = inputName.value !== initialValues.name || inputAddress.value !== initialValues.address;
    const hasErrors = document.querySelectorAll('#update-profile .error-message').length > 0;
    
    return nameValid && addressValid && hasChanges && !hasErrors;
  }

  function checkPasswordFormValidity() {
    if (!inputOldPassword || !inputNewPassword || !inputConfirmPassword) return false;
    
    const oldPasswordFilled = inputOldPassword.value.trim().length > 0;
    const newPasswordValid = validators.password(inputNewPassword.value);
    const passwordsMatch = inputNewPassword.value === inputConfirmPassword.value;
    const hasErrors = document.querySelectorAll('#change-password .error-message').length > 0;
    
    return oldPasswordFilled && newPasswordValid && passwordsMatch && !hasErrors;
  }

  function updateButtonStates() {
    if (submitUpdateProfileBtn) {
      const isValid = checkProfileFormValidity();
      
      if (!submitUpdateProfileBtn.innerHTML.includes('loading-spinner')) {
        submitUpdateProfileBtn.disabled = !isValid;
        submitUpdateProfileBtn.style.opacity = isValid ? '1' : '0.5';
        submitUpdateProfileBtn.style.cursor = isValid ? 'pointer' : 'not-allowed';
      }
    }
    
    if (submitChangePasswordBtn) {
      const isValid = checkPasswordFormValidity();
      
      if (!submitChangePasswordBtn.innerHTML.includes('loading-spinner')) {
        submitChangePasswordBtn.disabled = !isValid;
        submitChangePasswordBtn.style.opacity = isValid ? '1' : '0.5';
        submitChangePasswordBtn.style.cursor = isValid ? 'pointer' : 'not-allowed';
      }
    }
  }

  function validationRealTime(inputElement, validatorKey, errorMessage) {
    inputElement.addEventListener('input', () => {
      const value = inputElement.value;
      if (!validators[validatorKey](value)) {
        showError(inputElement, errorMessage);
      } else {
        clearError(inputElement);
      }
      updateButtonStates();
    })
  }

  clearAllErrors();

  updateButtonStates();

  validationRealTime(inputName, 'name', 'Nama harus terdiri dari minimal 2 karakter.');
  validationRealTime(inputAddress, 'address', 'Alamat harus terdiri dari minimal 10 karakter.');
  validationRealTime(inputNewPassword, 'password', 'Password harus terdiri dari minimal 8 karakter, termasuk huruf besar, huruf kecil, angka, dan simbol.');

  if (inputName) {
    inputName.addEventListener('input', updateButtonStates);
  }
  if (inputAddress) {
    inputAddress.addEventListener('input', updateButtonStates);
  }

  if (inputOldPassword) {
    inputOldPassword.addEventListener('input', updateButtonStates);
  }
  if (inputNewPassword) {
    inputNewPassword.addEventListener('input', updateButtonStates);
  }
  if (inputConfirmPassword) {
    inputConfirmPassword.addEventListener('input', updateButtonStates);
  }

  if (inputConfirmPassword) {
    inputConfirmPassword.addEventListener('input', () => {
      const newPassword = inputNewPassword.value;
      const confirmPassword = inputConfirmPassword.value;
      
      if (confirmPassword && newPassword !== confirmPassword) {
        showError(inputConfirmPassword, 'Konfirmasi password tidak cocok.');
      } else {
        clearError(inputConfirmPassword);
      }
      updateButtonStates();
    });
  }
});