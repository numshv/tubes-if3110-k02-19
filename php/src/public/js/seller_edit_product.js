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
  const quill = new Quill("#product-description", {
    theme: "snow",
    modules: {
      toolbar: [
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ header: [1, 2, 3, false] }],
        ["clean"],
      ],
    },
    placeholder: "Tulis deskripsi produk Anda di sini...",
  });

  if (window.originalProduct && window.originalProduct.description) {
    quill.root.innerHTML = window.originalProduct.description;
  }

  // DOM Elements
  const form = document.getElementById("edit-product-form");
  const imageInput = document.getElementById("product-image");
  const imagePreview = document.getElementById("image-preview");
  const imagePreviewWrapper = document.getElementById("image-preview-wrapper");
  const changeImageBtn = document.getElementById("change-image-btn");
  const submitBtn = document.getElementById("submit-btn");
  const submitText = document.getElementById("submit-text");
  const submitSpinner = document.getElementById("submit-spinner");
  const cancelBtn = document.getElementById("cancel-btn");

  const confirmModal = document.getElementById("confirm-modal");
  const confirmModalOverlay = document.getElementById("confirm-modal-overlay");
  const changesSummary = document.getElementById("changes-summary");
  const cancelConfirmBtn = document.getElementById("cancel-confirm-btn");
  const proceedConfirmBtn = document.getElementById("proceed-confirm-btn");
  const confirmLoading = document.getElementById("confirm-loading");

  // Form inputs
  const nameInput = document.getElementById("product-name");
  const priceInput = document.getElementById("product-price");
  const stockInput = document.getElementById("product-stock");
  // const categorySelect = document.getElementById("product-category");
  const descriptionHidden = document.getElementById(
    "product-description-hidden"
  );

  const nameCounter = document.getElementById("name-counter");
  const descCounter = document.getElementById("desc-counter");

  const imageError = document.getElementById("image-error");
  const nameError = document.getElementById("name-error");
  const descriptionError = document.getElementById("description-error");
  const categoryError = document.getElementById("category-error");
  const priceError = document.getElementById("price-error");
  const stockError = document.getElementById("stock-error");
  const cancelModal = document.getElementById("cancel-modal");
  const cancelModalOverlay = document.getElementById("cancel-modal-overlay");
  const cancelModalCloseBtn = document.getElementById("cancel-modal-close-btn");
  const cancelModalConfirmBtn = document.getElementById(
    "cancel-modal-confirm-btn"
  );
  const categoriesContainer = document.getElementById("categories-container");
  const addCategoryBtn = document.getElementById("add-category-btn");
  let categoryOptionsHtml = '<option value="">Pilih Kategori</option>';
  if (window.availableCategories) {
    window.availableCategories.forEach((cat) => {
      categoryOptionsHtml += `<option value="${cat.category_id}">${escapeHtml(
        cat.name
      )}</option>`;
    });
  }

  function initializeCategories() {
    if (!categoriesContainer) return;

    const currentCategories = window.originalProduct?.current_categories || [];

    categoriesContainer.innerHTML = "";

    if (currentCategories.length === 0) {
      addCategoryField();
    } else {
      currentCategories.forEach((categoryId, index) => {
        addCategoryField(categoryId);
      });
    }

    updateRemoveButtons();
  }

  // State
  let isSubmitting = false;
  let selectedImage = null;
  let formData = null;

  nameCounter.textContent = nameInput.value.length;
  const descText = quill.getText().trim();
  descCounter.textContent = descText.length;

  imagePreviewWrapper.addEventListener("click", () => {
    imageInput.click();
  });

  changeImageBtn.addEventListener("click", () => {
    imageInput.click();
  });

  imageInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!validTypes.includes(file.type)) {
        showError(
          imageError,
          "Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP."
        );
        imageInput.value = "";
        return;
      }

      // Validate file size (max 2MB)
      const maxSize = 2 * 1024 * 1024;
      if (file.size > maxSize) {
        showError(imageError, "Ukuran file terlalu besar. Maksimal 2MB.");
        imageInput.value = "";
        return;
      }

      hideError(imageError);
      selectedImage = file;

      const reader = new FileReader();
      reader.onload = (event) => {
        imagePreview.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
  });

  nameInput.addEventListener("input", () => {
    const length = nameInput.value.length;
    nameCounter.textContent = length;

    if (length > 180) {
      nameCounter.parentElement.classList.add("warning");
    } else {
      nameCounter.parentElement.classList.remove("warning");
    }

    if (length > 200) {
      nameCounter.parentElement.classList.add("error");
    } else {
      nameCounter.parentElement.classList.remove("error");
    }

    if (nameInput.value.trim()) {
      hideError(nameError);
      nameInput.classList.remove("error");
    }
  });

  quill.on("text-change", () => {
    const text = quill.getText().trim();
    const length = text.length;
    descCounter.textContent = length;

    if (length > 900) {
      descCounter.parentElement.classList.add("warning");
    } else {
      descCounter.parentElement.classList.remove("warning");
    }

    if (length > 1000) {
      descCounter.parentElement.classList.add("error");
    } else {
      descCounter.parentElement.classList.remove("error");
    }

    if (length > 0) {
      hideError(descriptionError);
    }
  });

  // Price Formatter
  priceInput.addEventListener("input", (e) => {
    let value = e.target.value.replace(/[^0-9]/g, "");
    if (value) {
      e.target.value = formatNumber(value);
      hideError(priceError);
      priceInput.classList.remove("error");
    }
  });

  // Stock Validation
  stockInput.addEventListener("input", () => {
    if (stockInput.value !== "") {
      hideError(stockError);
      stockInput.classList.remove("error");
    }
  });

  function updateRemoveButtons() {
    if (!categoriesContainer) return;

    const categoryItems =
      categoriesContainer.querySelectorAll(".category-item");
    categoryItems.forEach((item, index) => {
      const removeBtn = item.querySelector(".btn-remove-category");
      if (removeBtn) {
        removeBtn.style.display = categoryItems.length > 1 ? "flex" : "none";
      }
    });
  }

  function addCategoryField(selectedCategoryId = null) {
    if (!categoriesContainer) return;

    const categoryItem = document.createElement("div");
    categoryItem.className = "category-item";
    categoryItem.innerHTML = `
      <select class="product-category" name="product_category[]" required>
        ${categoryOptionsHtml}
      </select>
      <button type="button" class="btn-remove-category" title="Hapus kategori">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    `;
    categoriesContainer.appendChild(categoryItem);

    if (selectedCategoryId) {
      const select = categoryItem.querySelector(".product-category");
      select.value = selectedCategoryId;
    }

    updateRemoveButtons();

    categoryItem
      .querySelector(".btn-remove-category")
      .addEventListener("click", function () {
        this.closest(".category-item").remove();
        updateRemoveButtons();
      });

    categoryItem
      .querySelector(".product-category")
      .addEventListener("change", () => {
        hideError(categoryError);
      });
  }

  if (addCategoryBtn) {
    addCategoryBtn.addEventListener("click", () => addCategoryField());
  }

  initializeCategories();

  if (categoriesContainer) {
    categoriesContainer
      .querySelectorAll(".btn-remove-category")
      .forEach((btn) => {
        btn.addEventListener("click", function () {
          this.closest(".category-item").remove();
          updateRemoveButtons();
        });
      });

    categoriesContainer
      .querySelectorAll(".product-category")
      .forEach((select) => {
        select.addEventListener("change", () => {
          hideError(categoryError);
        });
      });
  }
  function formatNumber(value) {
    return value.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function parseFormattedNumber(value) {
    return parseInt(value.replace(/\./g, ""), 10);
  }

  function showError(element, message) {
    element.textContent = message;
    element.classList.add("show");
  }

  function hideError(element) {
    element.textContent = "";
    element.classList.remove("show");
  }

  function validateForm() {
    let isValid = true;

    // Validate Name
    if (!nameInput.value.trim()) {
      showError(nameError, "Nama produk wajib diisi.");
      nameInput.classList.add("error");
      isValid = false;
    } else if (nameInput.value.trim().length > 200) {
      showError(nameError, "Nama produk maksimal 200 karakter.");
      nameInput.classList.add("error");
      isValid = false;
    } else {
      hideError(nameError);
      nameInput.classList.remove("error");
    }

    // Validate Description
    const descText = quill.getText().trim();
    if (!descText || descText.length === 0) {
      showError(descriptionError, "Deskripsi produk wajib diisi.");
      isValid = false;
    } else if (descText.length > 1000) {
      showError(descriptionError, "Deskripsi produk maksimal 1000 karakter.");
      isValid = false;
    } else {
      hideError(descriptionError);
    }

    // Validate Category
    const categorySelects =
      categoriesContainer.querySelectorAll(".product-category");
    let hasValidCategory = false;
    const selectedCategories = new Set();
    let isCategoryValid = true; // Gunakan flag terpisah

    categorySelects.forEach((select) => {
      const value = select.value;
      if (!value) {
        select.classList.add("error");
        isCategoryValid = false;
      } else if (selectedCategories.has(value)) {
        select.classList.add("error");
        isCategoryValid = false;
      } else {
        selectedCategories.add(value);
        select.classList.remove("error");
        hasValidCategory = true;
      }
    });

    if (!hasValidCategory) isCategoryValid = false;

    if (!isCategoryValid) {
      isValid = false;
      if (!hasValidCategory) {
        showError(categoryError, "Minimal pilih satu kategori.");
      } else {
        showError(categoryError, "Kategori tidak boleh duplikat atau kosong.");
      }
    } else {
      hideError(categoryError);
    }

    // Validate Price
    const price = parseFormattedNumber(priceInput.value);
    if (!priceInput.value.trim()) {
      showError(priceError, "Harga produk wajib diisi.");
      priceInput.classList.add("error");
      isValid = false;
    } else if (isNaN(price) || price < 1000) {
      showError(priceError, "Harga produk minimal Rp 1.000.");
      priceInput.classList.add("error");
      isValid = false;
    } else {
      hideError(priceError);
      priceInput.classList.remove("error");
    }

    // Validate Stock
    const stock = parseInt(stockInput.value, 10);
    if (stockInput.value === "") {
      showError(stockError, "Stok produk wajib diisi.");
      stockInput.classList.add("error");
      isValid = false;
    } else if (isNaN(stock) || stock < 0) {
      showError(stockError, "Stok produk minimal 0.");
      stockInput.classList.add("error");
      isValid = false;
    } else {
      hideError(stockError);
      stockInput.classList.remove("error");
    }

    return isValid;
  }
  function detectChanges() {
    const changes = [];

    const currentCategoryIds = Array.from(
      categoriesContainer.querySelectorAll(".product-category")
    )
      .map((select) => select.value)
      .filter(Boolean)
      .sort();

    const originalCategoryIds = [
      ...window.originalProduct.current_categories,
    ].sort();

    if (
      JSON.stringify(currentCategoryIds) !== JSON.stringify(originalCategoryIds)
    ) {
      changes.push("Kategori diperbarui");
    }

    const currentData = {
      product_name: nameInput.value.trim(),
      description: quill.root.innerHTML,
      price: parseFormattedNumber(priceInput.value),
      stock: parseInt(stockInput.value),
    };
    if (currentData.product_name !== window.originalProduct.product_name) {
      changes.push(
        `Nama: "${window.originalProduct.product_name}" → "${currentData.product_name}"`
      );
    }
    if (currentData.description !== window.originalProduct.description) {
      changes.push("Deskripsi produk diperbarui");
    }
    if (currentData.price !== window.originalProduct.price) {
      changes.push(
        `Harga: Rp ${formatNumber(
          String(window.originalProduct.price)
        )} → Rp ${formatNumber(String(currentData.price))}`
      );
    }
    if (currentData.stock !== window.originalProduct.stock) {
      changes.push(
        `Stok: ${window.originalProduct.stock} → ${currentData.stock}`
      );
    }
    if (selectedImage) {
      changes.push("Foto produk akan diganti");
    }

    return changes;
  }

  function showConfirmationModal(changes) {
    if (changes.length === 0) {
      showToast("Tidak ada perubahan yang terdeteksi.", "error");
      return false;
    }
    changesSummary.innerHTML = `
      <h3>Perubahan yang akan disimpan:</h3>
      <ul>
        ${changes.map((change) => `<li>${change}</li>`).join("")}
      </ul>
    `;

    confirmModal.classList.add("show");
    confirmModalOverlay.classList.add("show");
    return true;
  }

  function closeConfirmationModal() {
    confirmModal.classList.remove("show");
    confirmModalOverlay.classList.remove("show");
    confirmLoading.style.display = "none";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showToast("Mohon lengkapi semua field yang diperlukan.", "error");
      return;
    }

    const changes = detectChanges();

    if (!showConfirmationModal(changes)) {
      return;
    }
    descriptionHidden.value = quill.root.innerHTML;
    formData = new FormData(form);

    const plainPrice = parseFormattedNumber(priceInput.value);
    formData.set("product_price", plainPrice);

    if (selectedImage) {
      formData.set("product_image", selectedImage);
    }
  });

  cancelConfirmBtn.addEventListener("click", closeConfirmationModal);
  confirmModalOverlay.addEventListener("click", closeConfirmationModal);
  proceedConfirmBtn.addEventListener("click", function () {
    if (isSubmitting || !formData) return;

    isSubmitting = true;
    proceedConfirmBtn.disabled = true;
    cancelConfirmBtn.disabled = true;
    confirmLoading.style.display = "flex";

    const productId = formData.get("product_id");

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/products/update/${productId}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);

          if (data.status === "success") {
            showToast("Produk berhasil diperbarui!", "success");
            closeConfirmationModal();

            setTimeout(() => {
              window.location.href = "/products";
            }, 1000);
          } else {
            showToast(
              data.message || "Terjadi kesalahan saat menyimpan produk.",
              "error"
            );
            resetConfirmButton();
          }
        } catch (err) {
          console.error("Error parsing response:", err);
          showToast("Gagal memproses respons server.", "error");
          resetConfirmButton();
        }
      } else {
        try {
          const data = JSON.parse(xhr.responseText);
          showToast(data.message || "Terjadi kesalahan server.", "error");
        } catch (err) {
          showToast("Terjadi kesalahan server. Kode: " + xhr.status, "error");
        }
        resetConfirmButton();
      }
    };

    xhr.onerror = function () {
      console.error("Request failed");
      showToast("Gagal terhubung ke server.", "error");
      resetConfirmButton();
    };

    xhr.send(formData);

    function resetConfirmButton() {
      proceedConfirmBtn.disabled = false;
      cancelConfirmBtn.disabled = false;
      confirmLoading.style.display = "none";
      isSubmitting = false;
    }
  });

  function openCancelModal() {
    if (cancelModal) cancelModal.classList.add("show");
    if (cancelModalOverlay) cancelModalOverlay.classList.add("show");
  }

  function closeCancelModal() {
    if (cancelModal) cancelModal.classList.remove("show");
    if (cancelModalOverlay) cancelModalOverlay.classList.remove("show");
  }

  cancelBtn.addEventListener("click", () => {
    openCancelModal();
  });

  if (cancelModalCloseBtn)
    cancelModalCloseBtn.addEventListener("click", closeCancelModal);
  if (cancelModalOverlay)
    cancelModalOverlay.addEventListener("click", closeCancelModal);
  if (cancelModalConfirmBtn)
    cancelModalConfirmBtn.addEventListener("click", () => {
      window.location.href = "/products";
    });

  function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault();
    }
  });

  function escapeHtml(text) {
    if (text === null || text === undefined) return "";
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});
