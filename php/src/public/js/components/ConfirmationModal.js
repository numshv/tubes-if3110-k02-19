document.addEventListener("DOMContentLoaded", () => {
  console.log("ConfirmationModal.js loaded");
  const modalId = "confirmation-modal";
  const overlay = document.getElementById(modalId + "-overlay");
  const modal = overlay ? overlay.querySelector(".modal-content") : null;
  const closeBtn = modal ? modal.querySelector(".modal-close-btn") : null;
  const confirmBtn = document.getElementById("confirm-btn");

  const updateProfileBtn = document.getElementById("update-profile-btn");
  const changePasswordBtn = document.getElementById("change-password-btn");

  console.log("Modal elements:", {
    overlay: !!overlay,
    modal: !!modal,
    closeBtn: !!closeBtn,
    confirmBtn: !!confirmBtn,
  });

  if (!overlay || !modal || !closeBtn || !confirmBtn) {
    console.error("Modal elements not found");
    return;
  }

  const showModal = () => {
    console.log("showModal called");
    overlay.classList.add("show");
  };

  const hideModal = () => {
    console.log("hideModal called");
    overlay.classList.remove("show");
    if (confirmBtn.disabled) {
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = "Konfirmasi";
      confirmBtn.style.opacity = "1";
    }
  };

  // Assign to window immediately
  window.showConfirmationModal = showModal;
  window.hideConfirmationModal = hideModal;
  console.log(
    "window.showConfirmationModal assigned:",
    typeof window.showConfirmationModal
  );

  closeBtn.addEventListener("click", () => {
    if (!confirmBtn.disabled) {
      hideModal();
    }
  });

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay && !confirmBtn.disabled) {
      hideModal();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      overlay.classList.contains("show") &&
      !confirmBtn.disabled
    ) {
      hideModal();
    }
  });

  confirmBtn.addEventListener("click", () => {
    const originalText = confirmBtn.textContent;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="loading-spinner"></span> Memroses...';
    confirmBtn.style.opacity = "0.7";

    if (updateProfileBtn && updateProfileBtn.classList.contains("active")) {
      submitProfileForm(originalText);
    } else if (
      changePasswordBtn &&
      changePasswordBtn.classList.contains("active")
    ) {
      submitPasswordForm(originalText);
    }
  });

  function submitProfileForm(originalConfirmText) {
    const form = document.getElementById("update-profile-form");
    const formData = new FormData(form);

    const name = formData.get("name");
    const address = formData.get("address");

    if (!name || name.trim().length < 2) {
      showToast("Nama harus terdiri dari minimal 2 karakter", "error");
      resetConfirmButton(originalConfirmText);
      return;
    }

    if (!address || address.trim().length < 10) {
      showToast("Alamat harus terdiri dari minimal 10 karakter", "error");
      resetConfirmButton(originalConfirmText);
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/profile/update", true);

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === "success") {
              hideModal();
              showToast(
                response.message || "Profil berhasil diperbarui",
                "success"
              );
              setTimeout(() => {
                window.location.reload();
              }, 1500);
            } else {
              showToast(
                response.message || "Gagal memperbarui profil",
                "error"
              );
              resetConfirmButton(originalConfirmText);
            }
          } catch (error) {
            console.error("Error parsing response:", error);
            showToast("Terjadi kesalahan saat memproses respon", "error");
            resetConfirmButton(originalConfirmText);
          }
        } else {
          console.error("HTTP Error:", xhr.status, xhr.statusText);
          showToast("Terjadi kesalahan saat mengirim data", "error");
          resetConfirmButton(originalConfirmText);
        }
      }
    };

    xhr.onerror = function () {
      console.error("Network error");
      showToast("Terjadi kesalahan jaringan", "error");
      resetConfirmButton(originalConfirmText);
    };

    xhr.send(formData);
  }

  function submitPasswordForm(originalConfirmText) {
    const form = document.getElementById("change-password-form");
    const formData = new FormData(form);

    // Basic validation
    const oldPassword = formData.get("old_password");
    const newPassword = formData.get("new_password");
    const confirmPassword = formData.get("confirm_password");

    if (!oldPassword || !newPassword || !confirmPassword) {
      showToast("Semua field password harus diisi", "error");
      resetConfirmButton(originalConfirmText);
      return;
    }

    if (newPassword.length < 8) {
      showToast("Password baru harus terdiri dari minimal 8 karakter", "error");
      resetConfirmButton(originalConfirmText);
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast("Konfirmasi password tidak cocok", "error");
      resetConfirmButton(originalConfirmText);
      return;
    }

    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumbers = /\d/.test(newPassword);
    const hasSpecialChar = /[@$!%*?&-_\.,#]/.test(newPassword);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
      showToast(
        "Password harus mengandung huruf besar, huruf kecil, angka, dan simbol",
        "error"
      );
      resetConfirmButton(originalConfirmText);
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/profile/change-password", true);

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === "success") {
              hideModal();
              showToast(
                response.message || "Password berhasil diubah",
                "success"
              );
              setTimeout(() => {
                window.location.reload();
              }, 1500);
            } else {
              showToast(response.message || "Gagal mengubah password", "error");
              resetConfirmButton(originalConfirmText);
            }
          } catch (error) {
            console.error("Error parsing response:", error);
            showToast("Terjadi kesalahan saat memproses respon", "error");
            resetConfirmButton(originalConfirmText);
          }
        } else {
          console.error("HTTP Error:", xhr.status, xhr.statusText);
          showToast("Terjadi kesalahan saat mengirim data", "error");
          resetConfirmButton(originalConfirmText);
        }
      }
    };

    xhr.onerror = function () {
      console.error("Network error");
      showToast("Terjadi kesalahan jaringan", "error");
      resetConfirmButton(originalConfirmText);
    };

    xhr.send(formData);
  }
  function resetConfirmButton(originalText) {
    confirmBtn.disabled = false;
    confirmBtn.innerHTML = originalText;
    confirmBtn.style.opacity = "1";
  }
});
