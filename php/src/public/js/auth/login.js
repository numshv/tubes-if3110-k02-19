document.addEventListener('DOMContentLoaded', function() {
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const toggleIcon = document.querySelector('.password img');
  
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
  
  toggleIcon.style.cursor = 'pointer';
  
  const loginForm = document.getElementById('login-form');
  const loginButton = document.getElementById('login-button');

  function updateButtonState() {
    if (loginButton) {
      loginButton.disabled = !emailInput.value.trim() || !passwordInput.value.trim();
    }
  }

  updateButtonState();

  emailInput.addEventListener('input', updateButtonState);
  passwordInput.addEventListener('input', updateButtonState);
  
  if (loginButton) {
    loginButton.addEventListener('click', function(e) {
      e.preventDefault();
          
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      
      if (!email || !password) {
        alert('Please fill in all fields');
        return;
      }
      
      if (loginForm) {
        loginForm.submit();
      }
    });
  }
});