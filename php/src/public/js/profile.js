document.addEventListener("DOMContentLoaded", () => {
  console.log("profile.js loaded");
  console.log(
    "window.showConfirmationModal available:",
    typeof window.showConfirmationModal
  );

  const tabButtons = document.querySelectorAll(".tab-button");
  const tabContents = document.querySelectorAll(".tab-content");

  const inputName = document.getElementById("name");
  const inputAddress = document.getElementById("address");

  const inputOldPassword = document.getElementById("old-password");
  const inputNewPassword = document.getElementById("new-password");
  const inputConfirmPassword = document.getElementById("confirm-password");

  const submitUpdateProfileBtn = document.getElementById("update-profile-btn");
  const submitChangePasswordBtn = document.getElementById(
    "change-password-btn"
  );

  const initialValues = {
    name: inputName ? inputName.value : "",
    address: inputAddress ? inputAddress.value : "",
  };

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetTab = button.getAttribute("data-tab");

      tabButtons.forEach((btn) => btn.classList.remove("active"));
      tabContents.forEach((content) => content.classList.remove("active"));

      button.classList.add("active");

      const targetElement = document.getElementById(targetTab);
      if (targetElement) {
        targetElement.classList.add("active");
      } else {
        console.error("Tab element not found with ID:", targetTab);
      }
    });
  });
  if (submitUpdateProfileBtn) {
    submitUpdateProfileBtn.addEventListener("click", (e) => {
      e.preventDefault();

      if (submitUpdateProfileBtn.disabled) {
        return;
      }

      submitUpdateProfileBtn.classList.add("active");
      if (submitChangePasswordBtn) {
        submitChangePasswordBtn.classList.remove("active");
      }

      const modalTitle = document.querySelector(".confirmation-modal h2");
      if (modalTitle) {
        modalTitle.textContent = "Apakah Anda yakin ingin memperbarui profil?";
      }

      if (window.showConfirmationModal) {
        window.showConfirmationModal();
      } else {
        console.error("showConfirmationModal not found");
      }
    });
  }

  if (submitChangePasswordBtn) {
    submitChangePasswordBtn.addEventListener("click", (e) => {
      e.preventDefault();

      if (submitChangePasswordBtn.disabled) {
        return;
      }

      submitChangePasswordBtn.classList.add("active");
      if (submitUpdateProfileBtn) {
        submitUpdateProfileBtn.classList.remove("active");
      }

      const modalTitle = document.querySelector(".confirmation-modal h2");
      if (modalTitle) {
        modalTitle.textContent = "Apakah Anda yakin ingin mengubah password?";
      }

      if (window.showConfirmationModal) {
        window.showConfirmationModal();
      } else {
        console.error("showConfirmationModal not found");
      }
    });
  }

  function setupPasswordToggle(passwordInputId, toggleIconSelector) {
    const passwordInput = document.getElementById(passwordInputId);
    const toggleIcon = document.querySelector(toggleIconSelector);

    if (passwordInput && toggleIcon) {
      toggleIcon.style.cursor = "pointer";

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
    }
  }

  setupPasswordToggle("old-password", "#old-password + img");
  setupPasswordToggle("new-password", "#new-password + img");
  setupPasswordToggle("confirm-password", "#confirm-password + img");

  const validators = {
    password: (password) => {
      return (
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[@$!%*?&-_\.,#]/.test(password)
      );
    },
    name: (name) => {
      return name.trim().length >= 2;
    },
    address: (address) => {
      return address.trim().length >= 10;
    },
  };

  function showError(inputElement, message) {
    const container =
      inputElement.closest(".input-password") || inputElement.parentElement;
    clearError(inputElement);

    const errorElement = document.createElement("div");
    errorElement.className = "error-message";
    errorElement.style.color = "red";
    errorElement.style.fontSize = "12px";
    errorElement.textContent = message;

    container.appendChild(errorElement);
    inputElement.classList.add("error");
  }

  function clearError(inputElement) {
    const container =
      inputElement.closest(".input-password") || inputElement.parentElement;
    const errorElement = container.querySelector(".error-message");

    if (errorElement) {
      container.removeChild(errorElement);
    }

    inputElement.classList.remove("error");
  }

  function clearAllErrors() {
    [
      inputName,
      inputAddress,
      inputOldPassword,
      inputNewPassword,
      inputConfirmPassword,
    ].forEach((input) => {
      if (input) clearError(input);
    });
  }

  function checkProfileFormValidity() {
    if (!inputName || !inputAddress) return false;

    const nameValid = validators.name(inputName.value);
    const addressValid = validators.address(inputAddress.value);
    const hasChanges =
      inputName.value !== initialValues.name ||
      inputAddress.value !== initialValues.address;
    const hasErrors =
      document.querySelectorAll("#update-profile .error-message").length > 0;

    return nameValid && addressValid && hasChanges && !hasErrors;
  }

  function checkPasswordFormValidity() {
    if (!inputOldPassword || !inputNewPassword || !inputConfirmPassword)
      return false;

    const oldPasswordFilled = inputOldPassword.value.trim().length > 0;
    const newPasswordValid = validators.password(inputNewPassword.value);
    const passwordsMatch =
      inputNewPassword.value === inputConfirmPassword.value;
    const hasErrors =
      document.querySelectorAll("#change-password .error-message").length > 0;

    return (
      oldPasswordFilled && newPasswordValid && passwordsMatch && !hasErrors
    );
  }

  function updateButtonStates() {
    if (submitUpdateProfileBtn) {
      const isValid = checkProfileFormValidity();

      if (!submitUpdateProfileBtn.innerHTML.includes("loading-spinner")) {
        submitUpdateProfileBtn.disabled = !isValid;
        submitUpdateProfileBtn.style.opacity = isValid ? "1" : "0.5";
        submitUpdateProfileBtn.style.cursor = isValid
          ? "pointer"
          : "not-allowed";
      }
    }

    if (submitChangePasswordBtn) {
      const isValid = checkPasswordFormValidity();

      if (!submitChangePasswordBtn.innerHTML.includes("loading-spinner")) {
        submitChangePasswordBtn.disabled = !isValid;
        submitChangePasswordBtn.style.opacity = isValid ? "1" : "0.5";
        submitChangePasswordBtn.style.cursor = isValid
          ? "pointer"
          : "not-allowed";
      }
    }
  }

  function validationRealTime(inputElement, validatorKey, errorMessage) {
    inputElement.addEventListener("input", () => {
      const value = inputElement.value;
      if (!validators[validatorKey](value)) {
        showError(inputElement, errorMessage);
      } else {
        clearError(inputElement);
      }
      updateButtonStates();
    });
  }

  clearAllErrors();

  updateButtonStates();

  validationRealTime(
    inputName,
    "name",
    "Nama harus terdiri dari minimal 2 karakter."
  );
  validationRealTime(
    inputAddress,
    "address",
    "Alamat harus terdiri dari minimal 10 karakter."
  );
  validationRealTime(
    inputNewPassword,
    "password",
    "Password harus terdiri dari minimal 8 karakter, termasuk huruf besar, huruf kecil, angka, dan simbol."
  );

  if (inputName) {
    inputName.addEventListener("input", updateButtonStates);
  }
  if (inputAddress) {
    inputAddress.addEventListener("input", updateButtonStates);
  }

  if (inputOldPassword) {
    inputOldPassword.addEventListener("input", updateButtonStates);
  }
  if (inputNewPassword) {
    inputNewPassword.addEventListener("input", updateButtonStates);
  }
  if (inputConfirmPassword) {
    inputConfirmPassword.addEventListener("input", updateButtonStates);
  }

  if (inputConfirmPassword) {
    inputConfirmPassword.addEventListener("input", () => {
      const newPassword = inputNewPassword.value;
      const confirmPassword = inputConfirmPassword.value;

      if (confirmPassword && newPassword !== confirmPassword) {
        showError(inputConfirmPassword, "Konfirmasi password tidak cocok.");
      } else {
        clearError(inputConfirmPassword);
      }
      updateButtonStates();
    });
  }

  // ============ Notification Settings ============
  const notifChat = document.getElementById("notif-chat");
  const notifAuction = document.getElementById("notif-auction");
  const notifOrder = document.getElementById("notif-order");
  const saveNotificationBtn = document.getElementById("save-notification-btn");
  // Load current notification preferences
  async function loadNotificationPreferences() {
    console.log("Loading notification preferences...");
    try {
      const response = await fetch("/api/push/preferences", {
        method: "GET",
        credentials: "include",
      });

      console.log("Load preferences response status:", response.status);

      if (response.ok) {
        const data = await response.json();
        console.log("Loaded preferences:", data);
        if (notifChat) {
          notifChat.checked = data.chatEnabled ?? true;
        }
        if (notifAuction) {
          notifAuction.checked = data.auctionEnabled ?? true;
        }
        if (notifOrder) {
          notifOrder.checked = data.orderEnabled ?? true;
        }
      } else {
        console.error("Failed to load preferences, status:", response.status);
      }
    } catch (error) {
      console.error("Error loading notification preferences:", error);
    }
  }

  // Request push notification permission
  async function requestPushPermission() {
    if (!("Notification" in window)) {
      showToast("Browser tidak mendukung notifikasi push", "error");
      return false;
    }

    if (Notification.permission === "granted") {
      return true;
    }

    if (Notification.permission === "denied") {
      showToast(
        "Notifikasi diblokir. Silakan aktifkan di pengaturan browser.",
        "warning"
      );
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  // Subscribe to push notifications
  async function subscribeToPush() {
    try {
      // Check if service worker is supported
      if (!("serviceWorker" in navigator)) {
        console.log("Service Worker not supported");
        return false;
      }

      const registration = await navigator.serviceWorker.ready;

      // Get VAPID public key from server
      const keyResponse = await fetch("/api/push/vapid-public-key");
      if (!keyResponse.ok) {
        console.log("Failed to get VAPID key");
        return false;
      }

      const { publicKey } = await keyResponse.json();
      if (!publicKey) {
        console.log("No VAPID public key available");
        return false;
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      // Send subscription to server
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(subscription),
      });

      return true;
    } catch (error) {
      console.error("Error subscribing to push:", error);
      return false;
    }
  }

  // Helper function to convert VAPID key
  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
  // Save notification preferences
  if (saveNotificationBtn) {
    saveNotificationBtn.addEventListener("click", async () => {
      console.log("Save notification button clicked");
      const originalText = saveNotificationBtn.textContent;
      saveNotificationBtn.disabled = true;
      saveNotificationBtn.innerHTML =
        '<span class="loading-spinner"></span> Menyimpan...';

      try {
        const chatEnabled = notifChat?.checked ?? true;
        const auctionEnabled = notifAuction?.checked ?? true;
        const orderEnabled = notifOrder?.checked ?? true;

        console.log("Preferences to save:", {
          chatEnabled,
          auctionEnabled,
          orderEnabled,
        });

        // If any notification is enabled, try to request permission and subscribe
        if (chatEnabled || auctionEnabled || orderEnabled) {
          const hasPermission = await requestPushPermission();
          console.log("Push permission result:", hasPermission);
          if (hasPermission) {
            await subscribeToPush();
          }
        }

        // Save preferences to server
        console.log("Sending preferences to server...");
        const response = await fetch("/api/push/preferences", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            chatEnabled: chatEnabled,
            auctionEnabled: auctionEnabled,
            orderEnabled: orderEnabled,
          }),
        });

        console.log("Response status:", response.status);
        const responseData = await response.json();
        console.log("Response data:", responseData);

        if (response.ok) {
          showToast("Preferensi notifikasi berhasil disimpan", "success");
        } else {
          throw new Error(responseData.error || "Failed to save preferences");
        }
      } catch (error) {
        console.error("Error saving notification preferences:", error);
        showToast("Gagal menyimpan preferensi notifikasi", "error");
      } finally {
        saveNotificationBtn.disabled = false;
        saveNotificationBtn.innerHTML = originalText;
      }
    });
  }

  // Load preferences on page load
  if (notifChat || notifAuction || notifOrder) {
    loadNotificationPreferences();
  }
});
