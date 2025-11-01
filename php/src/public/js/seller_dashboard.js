document.addEventListener("DOMContentLoaded", () => {
  const toggleBtn = document.getElementById("sidebar-toggle-btn");
  const sidebar = document.getElementById("seller-sidebar");

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
    });

    if (window.innerWidth <= 992) {
      sidebar.classList.add("collapsed");
    }
  }

  let quill = null;

  const editBtn = document.getElementById("edit-store-info-btn");
  const modal = document.getElementById("edit-store-modal");
  const overlay = document.getElementById("edit-store-overlay");
  const cancelBtn = document.getElementById("modal-cancel-btn");
  const form = document.getElementById("edit-store-form");
  const loadingOverlay = modal.querySelector(".modal-loading-overlay");
  const errorMessage = modal.querySelector(".modal-error-message");

  const storeNameDisplay = document.getElementById("store-name-display");
  const storeDescDisplay = document.getElementById("store-description-display");
  const storeLogoDisplay = document.getElementById("store-logo-display");
  const navbarLogoDisplay = document.querySelector(".store-avatar-image");

  const modalLogoPreview = document.getElementById("modal-logo-preview");
  const modalLogoContainer = document.querySelector(
    ".modal-logo-preview-container"
  );
  const modalLogoInput = document.getElementById("modal-store-logo");

  if (modalLogoContainer && modalLogoInput) {
    modalLogoContainer.addEventListener("click", () => {
      modalLogoInput.click();
    });

    modalLogoInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          modalLogoPreview.src = event.target.result;
        };
        reader.readAsDataURL(file);
      }
    });
  }

  function openModal() {
    form.store_name.value = storeNameDisplay.textContent.trim();

    const currentLogoSrc = storeLogoDisplay.src;
    if (modalLogoPreview) {
      modalLogoPreview.src = currentLogoSrc;
    }
    modalLogoInput.value = "";
    errorMessage.style.display = "none";

    if (!quill) {
      quill = new Quill("#modal-store-description", {
        theme: "snow",
        modules: {
          toolbar: [
            ["bold", "italic", "underline"],
            [{ list: "ordered" }, { list: "bullet" }],
          ],
        },
        placeholder: "Tulis deskripsi toko Anda di sini...",
      });
    }

    if (
      window.originalStoreInfo &&
      window.originalStoreInfo.store_description
    ) {
      quill.root.innerHTML = window.originalStoreInfo.store_description;
    }

    modal.style.display = "block";
    overlay.style.display = "block";
  }

  function closeModal() {
    modal.style.display = "none";
    overlay.style.display = "none";
    loadingOverlay.style.display = "none";
  }

  if (editBtn) editBtn.addEventListener("click", openModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  if (overlay) overlay.addEventListener("click", closeModal);

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      loadingOverlay.style.display = "flex";
      errorMessage.style.display = "none";

      const descriptionData = quill.root.innerHTML;
      form.querySelector('input[name="store_description"]').value =
        descriptionData;

      const formData = new FormData(form);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/store/update", true);

      xhr.onload = function () {
        loadingOverlay.style.display = "none";
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.status === "success") {
              window.location.reload();
            } else {
              errorMessage.textContent = data.message || "Terjadi kesalahan.";
              errorMessage.style.display = "block";
            }
          } catch (err) {
            errorMessage.textContent = "Gagal memproses respons server.";
            errorMessage.style.display = "block";
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            errorMessage.textContent =
              data.message || "Terjadi kesalahan server.";
          } catch (err) {
            errorMessage.textContent =
              "Terjadi kesalahan server. Kode: " + xhr.status;
          }
          errorMessage.style.display = "block";
        }
      };

      xhr.onerror = function () {
        loadingOverlay.style.display = "none";
        errorMessage.textContent = "Gagal terhubung ke server.";
        errorMessage.style.display = "block";
      };

      xhr.send(formData);
    });
  }

  const statRevenueEl = document.getElementById("stat-revenue");
  const statProductsEl = document.getElementById("stat-products");
  const statPendingOrdersEl = document.getElementById("stat-pending-orders");
  const statLowStockEl = document.getElementById("stat-low-stock");

  function fetchStats() {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/dashboard/stats", true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const result = JSON.parse(xhr.responseText);
          if (result.status === "success") {
            updateStatsUI(result.data);
          }
        } catch (e) {
          console.error("Gagal mem-parse stats JSON:", e);
        }
      }
    };

    xhr.onerror = function () {
      console.error("Gagal mengambil dashboard stats: Koneksi error.");
    };

    xhr.send();
  }

  function updateStatsUI(data) {
    if (statRevenueEl) statRevenueEl.textContent = data.total_revenue_formatted;
    if (statProductsEl) statProductsEl.textContent = data.total_products;
    if (statPendingOrdersEl)
      statPendingOrdersEl.textContent = data.pending_orders;
    if (statLowStockEl) statLowStockEl.textContent = data.low_stock_products;
  }

  fetchStats();

  setInterval(fetchStats, 10000);
});
