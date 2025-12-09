document.addEventListener("DOMContentLoaded", () => {
  const endpoint = "order-history";

  let currentStatus = "all";
  let isLoading = false;

  init();

  function init() {
    loadOrders();
    setupEventListeners();
    setupModalEventListeners();
  }

  function setupEventListeners() {
    const statusButtons = document.querySelectorAll(".status-badge-button");
    statusButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const status = button.getAttribute("data-status");
        selectStatusFilter(status);
        currentStatus = status;
        loadOrders();
      });
    });

    const searchInput = document.getElementById("order-search-input");
    let searchTimeout;
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        loadOrders();
      }, 500);
    });

    const resetButton = document.getElementById("reset-filter");
    if (resetButton) {
      resetButton.addEventListener("click", () => {
        resetFilters();
      });
    }
  }

  function setupModalEventListeners() {
    const modal = document.getElementById("order-detail-modal");
    const overlay = document.getElementById("order-detail-modal-overlay");
    const closeBtn = modal.querySelector(".modal-close-btn");

    closeBtn.addEventListener("click", closeOrderDetailModal);

    overlay.addEventListener("click", closeOrderDetailModal);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("show")) {
        closeOrderDetailModal();
      }
    });
  }

  function selectStatusFilter(status) {
    document.querySelectorAll(".status-badge-button").forEach((btn) => {
      btn.classList.remove("active");
    });

    document.querySelector(`[data-status="${status}"]`).classList.add("active");
  }

  function resetFilters() {
    selectStatusFilter("all");
    document.getElementById("order-search-input").value = "";
    currentStatus = "all";
    loadOrders();
  }

  function loadOrders() {
    if (isLoading) return;

    isLoading = true;
    showLoadingState();

    const xhr = new XMLHttpRequest();
    const url = `/${endpoint}/filter?status=${currentStatus}`;

    xhr.open("GET", url, true);
    xhr.setRequestHeader("Content-Type", "application/json");

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        isLoading = false;

        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === "success") {
              displayOrders(response.data.orders);
            } else {
              showToast(
                "Ada kesalahan memuat pesanan: " + response.message,
                "error"
              );
              showErrorState();
            }
          } catch (e) {
            showErrorState();
          }
        } else {
          showErrorState();
        }
      }
    };

    xhr.send();
  }

  function showLoadingState() {
    const content = document.querySelector(".order-history-content");
    content.innerHTML = '<div class="loading-state">Memuat pesanan...</div>';
  }

  function showErrorState() {
    const content = document.querySelector(".order-history-content");
    content.innerHTML = `
      <div class="order-none" style="display: flex;">
        <img src="../../public/assets/icons/no-order.svg" alt="pesanan-kosong">
        <div class="order-none-text">
          <h2>Terjadi kesalahan</h2>
          <p>Gagal memuat data pesanan. Silakan coba lagi.</p>
        </div>
        <button onclick="location.reload()">Muat Ulang</button>
      </div>
    `;
  }

  function displayOrders(orders) {
    const content = document.querySelector(".order-history-content");

    if (!orders || orders.length === 0) {
      showEmptyState();
      return;
    }

    let html = "";
    orders.forEach((order) => {
      html += createOrderCard(order);
    });

    content.innerHTML = html;
  }

  function showEmptyState() {
    const content = document.querySelector(".order-history-content");
    content.innerHTML = `
      <div class="order-none" style="display: flex;">
        <img src="../../public/assets/icons/no-order.svg" alt="transaksi-kosong">
        <div class="order-none-text">
          <h2>Oops! Transaksi tidak ditemukan</h2>
          <p>Coba reset atau ubah filter kamu, ya!</p>
        </div>
        <button class="reset-filter-button" onclick="window.orderHistory.resetFilters()">Reset Filter</button>
      </div>
    `;
  }

  function createOrderCard(order) {
    const statusClass = getStatusClass(order.status);
    const statusText = getStatusText(order.status);
    const formattedDate = formatDate(order.created_at);
    const formattedPrice = formatPrice(order.total_price);

    let actionButtons = `<button class="order-detail-button" onclick="showOrderDetail(${order.order_id})">Lihat Detail</button>`;

    if (order.status === "on_delivery" && order.can_mark_received) {
      actionButtons = `
        <button class="mark-received-button" onclick="markOrderReceived(${order.order_id})">Tandai Diterima</button>
        <button class="order-detail-button" onclick="showOrderDetail(${order.order_id})">Lihat Detail Transaksi</button>
      `;
    }

    const totalText =
      order.status === "rejected" ? "Dana Dikembalikan" : "Total Belanja";

    return `
      <div class="order-card">
        <div class="card-header">
          <span class="order-date">${formattedDate}</span>
          <span class="status-badge ${statusClass}">${statusText}</span>
          <span class="order-id">ID: ${order.order_id}</span>
        </div>

        <div class="store-name">
          <img src="../../public/assets/icons/store-green.svg" alt="store icon">
          <p>${order.store_name || "Nama Toko"}</p>
        </div>

        <div class="card-body">
          <div class="product-section">
            ${createProductItems(order.items, order.status, order.order_id)}
          </div>
          <div class="order-summary">
            <div class="total-section">
              <div class="total-label">${totalText}</div>
              <div class="total-amount">${formattedPrice}</div>
            </div>
            <div class="action-buttons">
              ${actionButtons}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function createProductItems(items, status, orderId) {
    if (!items || items.length === 0) {
      return `
        <div class="product-item">
          <div class="product-image" style="background-color: #f0f0f0;"></div>
          <div class="product-details">
            <div class="product-name">Tidak ada produk</div>
            <div class="product-quantity">Qty: 0</div>
          </div>
        </div>
      `;
    }

    let html = "";
    const processedProductIds = new Set();

    items.forEach((item) => {
      if (processedProductIds.has(item.product_id)) return;
      processedProductIds.add(item.product_id);

      const imageSrc = item.main_image_path;

      let reviewBtn = "";
      if (status === "received") {
        reviewBtn = `<button class="btn-review-small" onclick="openReviewModal(${orderId}, ${item.product_id})" style="margin-top:5px; padding:4px 8px; font-size:12px; background:#fff; border:1px solid #00AA5B; color:#00AA5B; border-radius:4px; cursor:pointer;">Beri Ulasan</button>`;
      }

      html += `
        <div class="product-item">
          <img class="product-image" src="${imageSrc}" alt="${item.product_name}" onerror="this.src='public/assets/no-image.png'">
          <div class="product-details">
            <div class="product-name">${item.product_name}</div>
            <div class="product-quantity">Qty: ${item.quantity}</div>
            ${reviewBtn}
          </div>
        </div>
      `;
    });

    return html;
  }

  window.openReviewModal = function (orderId, productId) {
    document.getElementById("review-order-id").value = orderId;
    document.getElementById("review-product-id").value = productId;

    const form = document.getElementById("review-form");
    if (form) form.reset();

    const submitBtn = document.getElementById("submit-review-btn");
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Kirim Ulasan";
    }

    const modal = document.getElementById("review-modal");
    if (modal) modal.classList.add("show");
  };

  document
    .getElementById("close-review-modal")
    .addEventListener("click", function () {
      document.getElementById("review-modal").classList.remove("show");
    });

  const reviewForm = document.getElementById("review-form");
  if (reviewForm) {
    reviewForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const submitBtn = document.getElementById("submit-review-btn");
      const originalText = submitBtn.textContent;

      submitBtn.disabled = true;
      submitBtn.textContent = "Mengirim...";

      const formData = new FormData(this);

      fetch("/api/reviews/submit", {
        method: "POST",
        body: formData,
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.status === "success") {
            showToast(data.message || "Ulasan berhasil dikirim!", "success");
            document.getElementById("review-modal").classList.remove("show");
            reviewForm.reset();
            setTimeout(() => window.location.reload(), 1500);
          } else {
            showToast(data.message || "Gagal mengirim ulasan.", "error");
          }
        })
        .catch((error) => {
          console.error("Error:", error);
          showToast("Terjadi kesalahan jaringan.", "error");
        })
        .finally(() => {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        });
    });
  }

  function getStatusClass(status) {
    const statusMap = {
      waiting_approval: "waiting",
      approved: "approved",
      on_delivery: "delivery",
      received: "received",
      rejected: "rejected",
    };
    return statusMap[status] || "waiting";
  }

  function getStatusText(status) {
    const statusMap = {
      waiting_approval: "Waiting Approval",
      approved: "Approved",
      on_delivery: "On Delivery",
      received: "Received",
      rejected: "Rejected",
    };
    return statusMap[status] || "Unknown";
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];

    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function formatPrice(price) {
    return `Rp ${parseInt(price).toLocaleString("id-ID")}`;
  }

  window.showOrderDetail = function (orderId) {
    showOrderDetailModal();
    showModalLoadingState();

    const xhr = new XMLHttpRequest();
    const url = `/${endpoint}/detail?id=${orderId}`;

    xhr.open("GET", url, true);
    xhr.setRequestHeader("Content-Type", "application/json");

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === "success") {
              populateOrderDetailModal(response.data);
            } else {
              showToast("Error: " + response.message, "error");
              closeOrderDetailModal();
            }
          } catch (e) {
            console.error("Error parsing response:", e);
            showToast("Terjadi kesalahan saat memuat detail pesanan.", "error");
            closeOrderDetailModal();
          }
        } else {
          console.error("HTTP Error:", xhr.status);
          showToast("Terjadi kesalahan jaringan.", "error");
          closeOrderDetailModal();
        }
      }
    };

    xhr.send();
  };

  function showOrderDetailModal() {
    const modal = document.getElementById("order-detail-modal");
    const overlay = document.getElementById("order-detail-modal-overlay");

    modal.classList.add("show");
    overlay.classList.add("show");
    document.body.style.overflow = "hidden";
  }

  function closeOrderDetailModal() {
    const modal = document.getElementById("order-detail-modal");
    const overlay = document.getElementById("order-detail-modal-overlay");

    modal.classList.remove("show");
    overlay.classList.remove("show");
    document.body.style.overflow = "";
  }

  function showModalLoadingState() {
    const content = document.querySelector(".order-detail-content");
    content.innerHTML =
      '<div class="loading-state">Memuat detail pesanan...</div>';
  }

  function populateOrderDetailModal(orderData) {
    const statusClass = getStatusClass(orderData.status);
    const statusText = getStatusText(orderData.status);

    const content = document.querySelector(".order-detail-content");

    let productsHTML = "";
    if (orderData.items && orderData.items.length > 0) {
      orderData.items.forEach((item) => {
        const imageSrc = item.main_image_path || "public/assets/no-image.png";
        const subtotal = item.quantity * item.price_at_order;
        productsHTML += `
          <div class="modal-product-item">
            <img class="modal-product-image" src="${imageSrc}" alt="${
          item.product_name
        }" onerror="this.src='public/assets/no-image.png'">
            <div class="modal-product-details">
              <div class="modal-product-name">${item.product_name}</div>
              <div class="modal-product-quantity">${
                item.quantity
              } x ${formatPrice(item.price_at_order)}</div>
              <div class="modal-product-price">${formatPrice(subtotal)}</div>
            </div>
          </div>
        `;
      });
    } else {
      productsHTML = "<p>Tidak ada produk</p>";
    }

    const deliveryTimeSection =
      orderData.status === "on_delivery" && orderData.delivery_time_formatted
        ? `
      <div class="order-info-item" id="delivery-time-section">
        <span class="info-label">Estimasi Delivery</span>
        <span class="info-value" id="modal-delivery-time">${orderData.delivery_time_formatted}</span>
      </div>
    `
        : "";

    let receivedTimeSection = "";
    if (orderData.status === "received" && orderData.received_at) {
      const receivedDate = new Date(orderData.received_at);
      const receivedTimeFormatted =
        formatDate(receivedDate.toISOString()) +
        ", " +
        receivedDate.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        });
      receivedTimeSection = `
        <div class="order-info-item" id="received-time-section">
          <span class="info-label">Waktu Diterima</span>
          <span class="info-value" id="modal-received-time">${receivedTimeFormatted}</span>
        </div>
      `;
    }

    const rejectionReasonSection =
      orderData.status === "rejected" && orderData.reject_reason
        ? `
      <div class="rejection-reason-section" id="rejection-reason-section">
      <span class="info-label">Alasan Pembatalan</span>
      <p class="rejection-reason" id="modal-rejection-reason">${orderData.reject_reason}</p>
      </div>
    `
        : "";

    const totalLabel =
      orderData.status === "rejected" ? "Dana Dikembalikan" : "Total Belanja";
    const totalColor = orderData.status === "rejected" ? "#B8404C" : "#00AA5B";

    content.innerHTML = `
      <div class="order-detail-header">
        <div class="order-status-section">
          <span class="order-status ${statusClass}" id="modal-order-status">${statusText}</span>
        </div>
        
        <div class="order-info-grid">
          <div class="order-info-item">
            <span class="info-label">No. Pesanan</span>
            <span class="info-value" id="modal-order-id">${
              orderData.order_id
            }</span>
          </div>
          
          <div class="order-info-item">
            <span class="info-label">Tanggal Pembelian</span>
            <span class="info-value" id="modal-order-date">${
              orderData.created_at_formatted
            }</span>
          </div>
          
          ${deliveryTimeSection}
          ${receivedTimeSection}
          
          <div class="order-info-item">
            <span class="info-label">Alamat Pengiriman</span>
            <span class="info-value" id="modal-shipping-address">${
              orderData.shipping_address
            }</span>
          </div>
        </div>
        
        ${rejectionReasonSection}
      </div>
      
      <div class="order-detail-body">
        <div class="detail-section-header">
          <h3>Detail Produk</h3>
          <a href="/store/${
            orderData.store_id
          }" class="store-link" id="modal-store-link">
            <span id="modal-store-name">${
              orderData.store_name || "Nama Toko"
            }</span>
            <span class="store-link-arrow">></span>
          </a>
        </div>
        
        <div class="modal-products-list" id="modal-products-list">
          ${productsHTML}
        </div>
        
        <div class="modal-total-section">
          <div class="total-breakdown">
            <div class="total-row">
              <span class="total-label" id="modal-total-label">${totalLabel}</span>
              <span class="total-amount" id="modal-total-amount" style="color: ${totalColor};">${formatPrice(
      orderData.total_price
    )}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  window.markOrderReceived = function (orderId) {
    const xhr = new XMLHttpRequest();
    const url = `/${endpoint}/mark-received`;

    xhr.open("POST", url, true);
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === "success") {
              showToast(
                "Pesanan berhasil ditandai sebagai diterima!",
                "success"
              );
              loadOrders();
            } else {
              showToast("Error: " + response.message, "error");
            }
          } catch (e) {
            console.error("Error parsing response:", e);
            showToast("Terjadi kesalahan saat memroses permintaan.", "error");
          }
        } else {
          console.error("HTTP Error:", xhr.status);
          showToast("Terjadi kesalahan jaringan.", "error");
        }
      }
    };

    xhr.send(`order_id=${orderId}`);
  };

  window.orderHistory = {
    resetFilters: resetFilters,
  };
});
