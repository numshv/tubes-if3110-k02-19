document.addEventListener("DOMContentLoaded", function () {
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const toggleIcon = document.querySelector(".password img");
  const loginForm = document.getElementById("login-form");
  const loginButton = document.getElementById("login-button");

  function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function isValidPassword(password) {
    return (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[@$!%*?&-_\.,#]/.test(password)
    );
  }

  function showError(element, message) {
    clearError(element);

    let errorDiv;
    if (element.id === "login-email") {
      errorDiv = document.querySelector(".input-email .error-text");
    } else if (element.id === "login-password") {
      errorDiv = document.querySelector(".input-password .error-text");
    }

    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.visibility = "visible";
      errorDiv.style.display = "block";
    }

    element.classList.add("error");
  }

  function clearError(element) {
    let errorDiv;
    if (element.id === "login-email") {
      errorDiv = document.querySelector(".input-email .error-text");
    } else if (element.id === "login-password") {
      errorDiv = document.querySelector(".input-password .error-text");
    }

    if (errorDiv) {
      errorDiv.textContent = "";
      errorDiv.style.visibility = "hidden";
      errorDiv.style.display = "none";
    }
    element.classList.remove("error");
  }

  function clearAllErrors() {
    document.querySelectorAll(".error-text").forEach((error) => {
      error.textContent = "";
      error.style.visibility = "hidden";
      error.style.display = "none";
    });
    document
      .querySelectorAll(".error")
      .forEach((element) => element.classList.remove("error"));
  }

  function validateEmail() {
    const email = emailInput.value.trim();
    if (!email) {
      showError(emailInput, "Email harus diisi");
      return false;
    }
    if (!isValidEmail(email)) {
      showError(emailInput, "Format email tidak valid");
      return false;
    }
    clearError(emailInput);
    return true;
  }

  function validatePassword() {
    const password = passwordInput.value;
    if (!password) {
      showError(passwordInput, "Password harus diisi");
      return false;
    }
    if (password.length < 8) {
      showError(passwordInput, "Password minimal 8 karakter");
      return false;
    }
    if (!isValidPassword(password)) {
      showError(passwordInput, "Format password tidak valid");
      return false;
    }
    clearError(passwordInput);
    return true;
  }

  if (toggleIcon) {
    toggleIcon.addEventListener("click", function () {
      if (passwordInput.type === "password") {
        passwordInput.type = "text";
        toggleIcon.src = "../../public/assets/icons/eye-closed.svg";
        toggleIcon.alt = "hide password";
      } else {
        passwordInput.type = "password";
        toggleIcon.src = "../../public/assets/icons/eye.svg";
        toggleIcon.alt = "show password";
      }
    });
    toggleIcon.style.cursor = "pointer";
  }

  emailInput.addEventListener("blur", validateEmail);
  passwordInput.addEventListener("blur", validatePassword);

  emailInput.addEventListener("input", function () {
    if (this.classList.contains("error")) {
      clearError(this);
    }
    updateButtonState();
  });

  passwordInput.addEventListener("input", function () {
    if (this.classList.contains("error")) {
      clearError(this);
    }
    updateButtonState();
  });

  function updateButtonState() {
    if (loginButton) {
      const isEmailValid =
        emailInput.value.trim() && isValidEmail(emailInput.value.trim());
      const isPasswordValid = passwordInput.value.length >= 8;
      loginButton.disabled = !(isEmailValid && isPasswordValid);
    }
  }

  clearAllErrors();
  updateButtonState();

  if (loginButton && loginForm) {
    loginButton.addEventListener("click", function (e) {
      e.preventDefault();

      clearAllErrors();

      const isEmailValid = validateEmail();
      const isPasswordValid = validatePassword();

      if (!isEmailValid || !isPasswordValid) {
        return;
      }

      const originalText = loginButton.textContent;
      loginButton.disabled = true;
      loginButton.innerHTML = '<span class="loading-spinner"></span> Masuk...';

      const formData = new FormData(loginForm);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/auth/login", true);

      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          loginButton.disabled = false;
          loginButton.innerHTML = originalText;
          if (xhr.status === 200) {
            try {
              const response = JSON.parse(xhr.responseText);
              if (response.status === "success") {
                // Auto-subscribe to push notifications if user has preferences enabled
                if (
                  response.shouldSubscribePush &&
                  "serviceWorker" in navigator &&
                  "PushManager" in window
                ) {
                  subscribeToPushNotifications().catch((error) => {
                    console.error(
                      "Failed to auto-subscribe to push notifications:",
                      error
                    );
                  });
                }

                window.location.href = response.redirect;
              } else {
                showError(emailInput, response.message || "Login gagal");
                showToast(response.message || "Login gagal", "error");
              }
            } catch (error) {
              showError(emailInput, "Terjadi kesalahan saat memproses respon");
              showToast("Terjadi kesalahan saat memproses respon", "error");
            }
          } else {
            showError(emailInput, "Terjadi kesalahan saat login");
            showToast("Terjadi kesalahan saat login", "error");
          }
        }
      };

      xhr.onerror = function () {
        loginButton.disabled = false;
        loginButton.innerHTML = originalText;
        showError(emailInput, "Terjadi kesalahan jaringan");
      };

      xhr.send(formData);
    });
  }
});
