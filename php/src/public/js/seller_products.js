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

  // State
  let allProducts = window.initialProducts || [];
  let filteredProducts = [];
  let currentProductId = null;

  // Global Auction Status
  let hasActiveAuction = window.hasActiveAuction || false;
  let auctionActiveProductId = window.auctionActiveProductId || null;

  // DOM Elements
  const searchInput = document.getElementById("search-input");
  const categoryFilter = document.getElementById("category-filter");
  const sortSelect = document.getElementById("sort-select");
  const tableBody = document.getElementById("products-table-body");
  const loadingState = document.getElementById("loading-state");
  const emptyState = document.getElementById("empty-state");
  const productsContainer = document.getElementById("products-container");
  const noResultsState = document.getElementById("no-results-state");

  const deleteModal = document.getElementById("delete-modal");
  const deleteModalOverlay = document.getElementById("delete-modal-overlay");
  const productNameConfirm = document.getElementById("product-name-confirm");
  const pendingOrdersWarning = document.getElementById(
    "pending-orders-warning"
  );
  const cancelDeleteBtn = document.getElementById("cancel-delete-btn");
  const confirmDeleteBtn = document.getElementById("confirm-delete-btn");
  const deleteLoading = document.getElementById("delete-loading");

  const auctionOverlay = document.getElementById('auction-modal-overlay');
  const auctionModal = document.getElementById('auction-modal');
  const auctionForm = document.getElementById('create-auction-form');
  const closeAuctionBtn = document.getElementById('close-auction-modal');
  const cancelAuctionBtn = document.getElementById('cancel-auction-btn');
  const auctionError = document.getElementById('auction-error');

  let pollingInterval = null;

  init();

  function init() {
    if (allProducts.length === 0) {
      showEmptyState();
    } else {
      filteredProducts = [...allProducts];
      renderProducts();
    }

    searchInput.addEventListener("input", debounce(handleSearch, 300));
    categoryFilter.addEventListener("change", handleFilter);
    sortSelect.addEventListener("change", handleSort);
    cancelDeleteBtn.addEventListener("click", closeDeleteModal);
    deleteModalOverlay.addEventListener("click", closeDeleteModal);
    confirmDeleteBtn.addEventListener("click", handleDelete);
    startAuctionStatusPolling();
  }

  function startAuctionStatusPolling() {
    checkAuctionStatus();
    pollingInterval = setInterval(() => {
        checkAuctionStatus();
    }, 5000); 
  }

  async function checkAuctionStatus() {
    try {
        const response = await fetch('/auction/status');
        const data = await response.json();
        
        if (data.status === 'success') {
            const previousHasActive = hasActiveAuction;
            const previousActiveProductId = auctionActiveProductId;
            
            // Update global state
            window.hasActiveAuction = data.has_active_auction;
            window.auctionActiveProductId = data.active_auction ? data.active_auction.product_id : null;
            window.activeAuctionId = data.active_auction ? data.active_auction.auction_id : null;
            
            // Jika status berubah (dari ada auction ke tidak ada, atau sebaliknya)
            if (previousHasActive !== hasActiveAuction || 
                previousActiveProductId !== auctionActiveProductId) {
                
                console.log('Auction status changed, re-rendering products...');
                
                // Rerender products untuk update tombol
                renderProducts();
                
                if (!hasActiveAuction && previousHasActive) {
                    showToast('Lelang telah berakhir. Anda dapat membuat lelang baru.', 'info');
                }
            }
        }
    } catch (error) {
        console.error('Error checking auction status:', error);
    }
  }

  window.addEventListener('beforeunload', () => {
      if (pollingInterval) {
          clearInterval(pollingInterval);
      }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        // Tab tidak aktif, stop polling
        if (pollingInterval) {
            clearInterval(pollingInterval);
            pollingInterval = null;
        }
    } else {
        // Tab aktif kembali, restart polling
        if (!pollingInterval) {
            startAuctionStatusPolling();
        }
    }
});

  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();

    filteredProducts = allProducts.filter((product) => {
      const matchesSearch = product.product_name
        .toLowerCase()
        .includes(searchTerm);
      const matchesCategory =
        !categoryFilter.value ||
        product.categories.some(
          (cat) => cat.category_id == categoryFilter.value
        );
      return matchesSearch && matchesCategory;
    });

    renderProducts();
  }

  function handleFilter() {
    const selectedCategory = categoryFilter.value;
    const searchTerm = searchInput.value.toLowerCase().trim();

    filteredProducts = allProducts.filter((product) => {
      const matchesSearch = product.product_name
        .toLowerCase()
        .includes(searchTerm);
      const matchesCategory =
        !selectedCategory ||
        product.categories.some((cat) => cat.category_id == selectedCategory);
      return matchesSearch && matchesCategory;
    });

    renderProducts();
  }

  function handleSort() {
    const sortValue = sortSelect.value;

    switch (sortValue) {
      case "name_asc":
        filteredProducts.sort((a, b) =>
          a.product_name.localeCompare(b.product_name)
        );
        break;
      case "name_desc":
        filteredProducts.sort((a, b) =>
          b.product_name.localeCompare(a.product_name)
        );
        break;
      case "price_asc":
        filteredProducts.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        filteredProducts.sort((a, b) => b.price - a.price);
        break;
      case "stock_asc":
        filteredProducts.sort((a, b) => a.stock - b.stock);
        break;
      case "stock_desc":
        filteredProducts.sort((a, b) => b.stock - a.stock);
        break;
    }

    renderProducts();
  }

  function renderProducts() {
    if (filteredProducts.length === 0) {
      showNoResults();
      return;
    }

    hideAllStates();
    productsContainer.style.display = "block";
    noResultsState.style.display = "none";

    tableBody.innerHTML = "";

    filteredProducts.forEach((product) => {
      const row = createProductRow(product);
      tableBody.appendChild(row);
    });
  }

  function createProductRow(product) {
    const tr = document.createElement("tr");

    const isThisProductAuctioned = auctionActiveProductId && (product.product_id == auctionActiveProductId);
    const canStartAuction = product.stock > 0 && !hasActiveAuction;

    const tdThumbnail = document.createElement("td");
    const img = document.createElement("img");
    img.src = product.main_image_path || "/public/assets/icons/image-off.svg";
    img.alt = product.product_name;
    img.className = "product-thumbnail";
    tdThumbnail.appendChild(img);

    const tdBadge = document.createElement("td");
    tdBadge.style.width = '50px';
    if (isThisProductAuctioned) {
        const statusBadge = document.createElement("span");
        statusBadge.className = "auction-badge-inline";
        statusBadge.textContent = "Dalam Lelang";
        tdBadge.appendChild(statusBadge);
    }
    
    const tdName = document.createElement("td");
    tdName.className = "product-name";
    tdName.textContent = product.product_name;
    tdName.title = product.product_name;

    const tdCategory = document.createElement("td");
    tdCategory.className = "category-list";
    if (product.categories && product.categories.length > 0) {
      product.categories.forEach((cat) => {
        const categoryBadge = document.createElement("span");
        categoryBadge.className = "category-badge";
        categoryBadge.textContent = cat.name;
        tdCategory.appendChild(categoryBadge);
      });
    } else {
      tdCategory.textContent = "-";
    }

    const tdPrice = document.createElement("td");
    tdPrice.className = "product-price";
    tdPrice.textContent = "Rp " + formatNumber(product.price);

    const tdStock = document.createElement("td");
    tdStock.className = "product-stock";
    tdStock.textContent = product.stock;

    if (product.stock === 0) {
      tdStock.classList.add("stock-low");
    } else if (product.stock < 10) {
      tdStock.classList.add("stock-medium");
    } else {
      tdStock.classList.add("stock-high");
    }

    const tdStatus = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = "status-badge";

    if (product.stock === 0) {
      statusBadge.classList.add("status-out-of-stock");
      statusBadge.textContent = "Stok Habis";
    } else if (product.stock < 10) {
      statusBadge.classList.add("status-low-stock");
      statusBadge.textContent = "Stok Menipis";
    } else {
      statusBadge.classList.add("status-available");
      statusBadge.textContent = "Tersedia";
    }
    tdStatus.appendChild(statusBadge);


    const tdActions = document.createElement("td");
    const actionButtons = document.createElement("div");
    actionButtons.className = "action-buttons";

    const reviewBtn = document.createElement("a");
    reviewBtn.href = `/products/reviews/${product.product_id}`;
    reviewBtn.className = "btn-icon btn-review";
    reviewBtn.innerHTML = `Review`;
    reviewBtn.title = "Lihat Review";

    const editBtn = document.createElement("a");
    editBtn.href = `/products/edit/${product.product_id}`;
    editBtn.className = "btn-icon btn-edit";
    editBtn.innerHTML = `Edit`;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-icon btn-delete";
    deleteBtn.textContent = "Hapus";
    deleteBtn.onclick = () => openDeleteModal(product);

    if (isThisProductAuctioned) {
        const viewBtn = document.createElement("a");
        const auctionId = window.activeAuctionId; 
        viewBtn.href = auctionId ? `/app/auction/${auctionId}` : `/app/auction`;
        viewBtn.className = "btn btn-sm btn-info btn-view-auction";
        viewBtn.textContent = "Lihat Lelang";
        viewBtn.target = "_blank"; 
        actionButtons.appendChild(viewBtn);

    } else if (canStartAuction) {
        // Tampilkan Tombol Jadikan Lelang
        const auctionBtn = document.createElement("button");
        auctionBtn.className = "btn btn-sm btn-outline-success btn-auction";
        auctionBtn.textContent = "Jadikan Lelang";
        auctionBtn.dataset.id = product.product_id;
        auctionBtn.dataset.name = product.product_name;
        auctionBtn.dataset.stock = product.stock;
        auctionBtn.dataset.price = product.price;
        actionButtons.appendChild(auctionBtn);
    } 

    if (isThisProductAuctioned) {
        const viewBtn = document.createElement("a");
        const auctionId = window.activeAuctionId; 
        viewBtn.href = auctionId ? `/app/auction/${auctionId}` : `/app/auction`;
        viewBtn.className = "btn btn-sm btn-info btn-view-auction";
        viewBtn.textContent = "Lihat Lelang";
        viewBtn.target = "_blank"; 
        actionButtons.appendChild(viewBtn);

    } else if (canStartAuction) {
        // Tampilkan Tombol Jadikan Lelang
        const auctionBtn = document.createElement("button");
        auctionBtn.className = "btn btn-sm btn-outline-success btn-auction";
        auctionBtn.textContent = "Jadikan Lelang";
        auctionBtn.dataset.id = product.product_id;
        auctionBtn.dataset.name = product.product_name;
        auctionBtn.dataset.stock = product.stock;
        auctionBtn.dataset.price = product.price;
        actionButtons.appendChild(auctionBtn);
    } 

    actionButtons.appendChild(reviewBtn);
    actionButtons.appendChild(editBtn);
    actionButtons.appendChild(deleteBtn);
    tdActions.appendChild(actionButtons);


    tr.appendChild(tdThumbnail);
    tr.appendChild(tdBadge); 
    tr.appendChild(tdName);
    tr.appendChild(tdCategory);
    tr.appendChild(tdPrice);
    tr.appendChild(tdStock);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);

    return tr;
  }

  function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function showEmptyState() {
    hideAllStates();
    emptyState.style.display = "flex";
  }

  function showNoResults() {
    productsContainer.style.display = "block";
    tableBody.innerHTML = "";
    noResultsState.style.display = "block";
  }

  function hideAllStates() {
      if (loadingState) loadingState.style.display = "none";
      if (emptyState) emptyState.style.display = "none";
      if (productsContainer) productsContainer.style.display = "none";
      if (noResultsState) noResultsState.style.display = "none";
  }
  function openDeleteModal(product) {
    currentProductId = product.product_id;
    productNameConfirm.textContent = product.product_name;

    pendingOrdersWarning.style.display = "none";
    confirmDeleteBtn.disabled = false;

    deleteModal.classList.add("show");
    deleteModalOverlay.classList.add("show");
  }

  function closeDeleteModal() {
    deleteModal.classList.remove("show");
    deleteModalOverlay.classList.remove("show");
    currentProductId = null;
    deleteLoading.style.display = "none";
  }
  function handleDelete() {
    if (!currentProductId) return;

    confirmDeleteBtn.disabled = true;
    cancelDeleteBtn.disabled = true;
    deleteLoading.style.display = "flex";

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/products/delete/${currentProductId}`, true);
    xhr.setRequestHeader("Content-Type", "application/json");

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);

          if (data.status === "success") {
            showToast("Produk berhasil dihapus!", "success");

            allProducts = allProducts.filter(
              (p) => p.product_id !== currentProductId
            );
            filteredProducts = filteredProducts.filter(
              (p) => p.product_id !== currentProductId
            );

            closeDeleteModal();

            if (allProducts.length === 0) {
              showEmptyState();
            } else {
              renderProducts();
            }
          } else {
            showToast(data.message || "Gagal menghapus produk.", "error");
            resetDeleteButton();
          }
        } catch (err) {
          console.error("Error parsing response:", err);
          showToast("Gagal memproses respons server.", "error");
          resetDeleteButton();
        }
      } else {
        try {
          const data = JSON.parse(xhr.responseText);
          showToast(data.message || "Terjadi kesalahan server.", "error");
        } catch (err) {
          showToast("Terjadi kesalahan server. Kode: " + xhr.status, "error");
        }
        resetDeleteButton();
      }
    };

    xhr.onerror = function () {
      console.error("Request failed");
      showToast("Gagal terhubung ke server.", "error");
      resetDeleteButton();
    };

    xhr.send();

    function resetDeleteButton() {
      confirmDeleteBtn.disabled = false;
      cancelDeleteBtn.disabled = false;
      deleteLoading.style.display = "none";
    }
  }

  function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }

  // Function to open modal
  function openAuctionModal(product) {
      document.getElementById('auction-product-id').value = product.product_id;
      document.getElementById('auction-product-name').textContent = product.product_name;
      document.getElementById('auction-product-stock').textContent = product.stock;
      
      // Reset form
      auctionForm.reset();
      
      // Set default values
      document.getElementById('auction-start-price').value = product.price;
      document.getElementById('auction-quantity').max = product.stock;
      document.getElementById('auction-quantity').value = 1;
      
      // Set default times
      const now = new Date();
      now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      const minTime = now.toISOString().slice(0, 16);

      const startTimeInput = document.getElementById('auction-start-time');
      startTimeInput.min = minTime;
      startTimeInput.value = minTime;
      
      // Show modal
      auctionOverlay.classList.add('show');
      auctionModal.classList.add('show');
      if (auctionError) auctionError.style.display = 'none';
      
      // Disable body scroll
      document.body.style.overflow = 'hidden';
  }

  // Function to close modal
  function closeAuctionModal() {
      auctionOverlay.classList.remove('show');
      auctionModal.classList.remove('show');
      if (auctionError) auctionError.style.display = 'none';
      
      // Enable body scroll
      document.body.style.overflow = '';
  }

  // Event Delegation untuk tombol "Jadikan Lelang"
  document.querySelector('.products-table').addEventListener('click', (e) => {
      const auctionBtn = e.target.closest('.btn-auction');
      
      if (auctionBtn) {
          const product = {
              product_id: auctionBtn.dataset.id,
              product_name: auctionBtn.dataset.name,
              stock: auctionBtn.dataset.stock,
              price: auctionBtn.dataset.price
          };
          
          openAuctionModal(product);
      }
  });

  // Close modal handlers
  closeAuctionBtn.addEventListener('click', closeAuctionModal);
  cancelAuctionBtn.addEventListener('click', closeAuctionModal);
  auctionOverlay.addEventListener('click', closeAuctionModal);

  // Prevent closing when clicking inside modal
  auctionModal.addEventListener('click', (e) => {
      e.stopPropagation();
  });

  // Handle Submit Form
  auctionForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (auctionError) auctionError.style.display = 'none';
      
      const submitBtn = document.getElementById('submit-auction-btn');
      const spinner = document.getElementById('auction-spinner');
      const btnText = document.getElementById('auction-submit-text');
      
      // Loading State
      if (submitBtn) submitBtn.disabled = true;
      if (spinner) spinner.style.display = 'inline-block';
      if (btnText) btnText.textContent = 'Memproses...';

      try {
          const formData = new FormData(auctionForm);
          
          const response = await fetch('/auction/create', {
              method: 'POST',
              body: formData
          });

          const result = await response.json();
          
          if (response.ok && result.status === 'success') {
              // Success! Close modal and show toast
              closeAuctionModal();
              showToast(result.message || 'Lelang berhasil dibuat!', 'success');
              
              // Optional: Refresh page or update product list
              setTimeout(() => {
                  window.location.reload();
              }, 1500);
          } else {
              throw new Error(result.message || 'Gagal membuat lelang');
          }

      } catch (error) {
          console.error('=== ERROR ===');
          console.error(error);
          
          // Show error in modal
          const errorText = document.getElementById('auction-error-text');
          if (errorText) {
              errorText.textContent = 'Gagal terhubung ke server atau terjadi kesalahan tak terduga.';
          }
          if (auctionError) auctionError.style.display = 'flex';
          
      } finally {
          if (submitBtn) submitBtn.disabled = false;
          if (spinner) spinner.style.display = 'none';
          if (btnText) btnText.textContent = 'Buat Lelang';
      }
  });
});