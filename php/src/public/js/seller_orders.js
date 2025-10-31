document.addEventListener("DOMContentLoaded", () => {
  let currentStatus = "all";
  let currentPage = 1;
  let currentSearch = "";
  let searchTimeout = null;

  // DOM Elements
  const searchInput = document.getElementById("search-input");
  const tabBtns = document.querySelectorAll(".tab-btn");
  const loadingState = document.getElementById("loading-state");
  const emptyState = document.getElementById("empty-state");
  const ordersTableContainer = document.getElementById(
    "orders-table-container"
  );
  const ordersTbody = document.getElementById("orders-tbody");
  const pagination = document.getElementById("pagination");
  // Modals
  const detailModal = document.getElementById("detail-modal");
  const detailModalOverlay = document.getElementById("detail-modal-overlay"); // Ditambahkan
  const detailModalContent = document.getElementById("detail-modal-content");
  const closeDetailModal = document.getElementById("close-detail-modal");

  const approveModal = document.getElementById("approve-modal");
  const approveModalOverlay = document.getElementById("approve-modal-overlay");
  const approveOrderId = document.getElementById("approve-order-id");
  const approveError = document.getElementById("approve-error");
  const closeApproveModal = document.getElementById("close-approve-modal");
  const cancelApproveBtn = document.getElementById("cancel-approve-btn");
  const submitApproveBtn = document.getElementById("submit-approve-btn");
  const approveText = document.getElementById("approve-text");
  const approveSpinner = document.getElementById("approve-spinner");

  const rejectModal = document.getElementById("reject-modal");
  const rejectModalOverlay = document.getElementById("reject-modal-overlay"); // Ditambahkan
  const rejectForm = document.getElementById("reject-form");
  const rejectOrderId = document.getElementById("reject-order-id");
  const rejectReason = document.getElementById("reject-reason");
  const rejectError = document.getElementById("reject-error");
  const closeRejectModal = document.getElementById("close-reject-modal");
  const cancelRejectBtn = document.getElementById("cancel-reject-btn");
  const submitRejectBtn = document.getElementById("submit-reject-btn");
  const rejectText = document.getElementById("reject-text");
  const rejectSpinner = document.getElementById("reject-spinner");

  const deliveryModal = document.getElementById("delivery-modal");
  const deliveryModalOverlay = document.getElementById(
    "delivery-modal-overlay"
  );
  const deliveryForm = document.getElementById("delivery-form");
  const deliveryOrderId = document.getElementById("delivery-order-id");
  const deliveryTime = document.getElementById("delivery-time");
  const deliveryError = document.getElementById("delivery-error");
  const closeDeliveryModal = document.getElementById("close-delivery-modal");
  const cancelDeliveryBtn = document.getElementById("cancel-delivery-btn");
  const submitDeliveryBtn = document.getElementById("submit-delivery-btn");
  const deliveryText = document.getElementById("delivery-text");
  const deliverySpinner = document.getElementById("delivery-spinner");

  loadOrders();

  // Tab Navigation
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const status = btn.dataset.status;
      if (status === currentStatus) return;

      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      currentStatus = status;
      currentPage = 1;
      loadOrders();
    });
  });

  // Search
  searchInput.addEventListener("input", (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentSearch = e.target.value.trim();
      currentPage = 1;
      loadOrders();
    }, 300);
  });

  // Load Orders
  function loadOrders() {
    showLoading();

    const params = new URLSearchParams({
      status: currentStatus,
      page: currentPage,
    });
    if (currentSearch) {
      params.append("search", currentSearch);
    }

    const xhr = new XMLHttpRequest();
    xhr.open("GET", `/orders/data?${params.toString()}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        let data;
        try {
          data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            renderOrders(data.data);
            renderPagination(data.pagination);
            updateOrderCounts();
          } else {
            showToast(data.message || "Gagal memuat data order.", "error");
            showEmpty(
              "Terjadi kesalahan",
              data.message || "Gagal memuat data order."
            );
          }
        } catch (e) {
          console.error("Invalid JSON response:", xhr.responseText);
          showToast("Server mengembalikan respons yang tidak valid.", "error");
          showEmpty(
            "Terjadi kesalahan",
            "Server mengembalikan respons yang tidak valid."
          );
        }
      } else {
        console.error("HTTP error! status:", xhr.status);
        showToast(`Gagal memuat data order. (Error ${xhr.status})`, "error");
        showEmpty(
          "Terjadi kesalahan",
          `Gagal memuat data order. Silakan coba lagi. (Error ${xhr.status})`
        );
      }
    };

    xhr.onerror = function () {
      console.error("Error loading orders: Koneksi gagal");
      showToast("Gagal memuat data order: Gagal terhubung ke server.", "error");
      showEmpty(
        "Koneksi Gagal",
        "Gagal memuat data order. Silakan periksa koneksi Anda."
      );
    };

    xhr.send();
  }

  function renderOrders(orders) {
    if (!orders || orders.length === 0) {
      let message = "Belum ada order yang masuk.";
      if (currentSearch) {
        message = `Tidak ada hasil untuk "${currentSearch}".`;
      } else if (currentStatus !== "all") {
        message = `Belum ada order dengan status ini.`;
      }
      showEmpty("Tidak ada order", message);
      return;
    }

    ordersTbody.innerHTML = "";
    orders.forEach((order) => {
      const row = document.createElement("tr");
      let productSummary = "Tidak ada produk";
      if (order.items && order.items.length > 0) {
        productSummary = `${escapeHtml(order.items[0].product_name)} (x${
          order.items[0].quantity
        })`;
        if (order.items.length > 1) {
          productSummary += ` <span class="product-more">+ ${
            order.items.length - 1
          } lainnya</span>`;
        }
      } else if (order.product_name) {
        productSummary = `${escapeHtml(order.product_name)}`;
      }

      row.innerHTML = `
        <td><span class="order-id">#${order.order_id}</span></td>
        <td><span class="order-date">${formatDate(order.created_at)}</span></td>
        <td>
          <div class="buyer-info">
            <span class="buyer-name">${escapeHtml(order.buyer_name)}</span>
            <span class="buyer-email">${escapeHtml(order.buyer_email)}</span>
          </div>
        </td>
        <td>
          <div class="product-list">
             <div class="product-item">${productSummary}</div>
          </div>
        </td>
        <td><span class="total-price">Rp ${formatNumber(
          order.total_price
        )}</span></td>
        <td><span class="status-badge ${order.status}">${getStatusLabel(
        order.status
      )}</span></td>
        <td>
          <div class="action-buttons">
            <button class="btn btn-sm btn-outline" onclick="viewOrderDetail(${
              order.order_id
            })">
              Lihat Detail
            </button>
            ${renderActionButtons(order)}
          </div>
        </td>
      `;
      ordersTbody.appendChild(row);
    });

    hideLoading();
    ordersTableContainer.style.display = "block";
  }

  function renderActionButtons(order) {
    if (order.status === "waiting_approval") {
      return `
        <button class="btn btn-sm btn-success" onclick="approveOrder(${order.order_id})">
          Approve
        </button>
        <button class="btn btn-sm btn-danger" onclick="openRejectModal(${order.order_id})">
          Reject
        </button>
      `;
    } else if (order.status === "approved") {
      return `
        <button class="btn btn-sm btn-primary" onclick="openDeliveryModal(${order.order_id})">
          Kirim Barang
        </button>
      `;
    }
    return "";
  }

  // View Order Detail
  window.viewOrderDetail = function (orderId) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", `/orders/detail/${orderId}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            renderOrderDetail(data.data);
            detailModal.classList.add("show");
            detailModalOverlay.classList.add("show");
          } else {
            showToast(data.message || "Gagal memuat detail order.", "error");
          }
        } catch (e) {
          showToast("Gagal memproses respons detail order.", "error");
        }
      } else {
        showToast(`Gagal memuat detail order. (Error ${xhr.status})`, "error");
      }
    };

    xhr.onerror = function () {
      showToast("Gagal memuat detail order: Gagal terhubung.", "error");
    };

    xhr.send();
  };

  function renderOrderDetail(order) {
    let productsHtml = "";
    let subtotal = 0;

    order.items.forEach((item) => {
      const itemTotal = item.quantity * item.price_at_order;
      subtotal += itemTotal;
      productsHtml += `
        <div class="product-detail-item">
          <img src="${
            item.main_image_path || "/public/assets/icons/image-off.svg"
          }" 
               alt="${escapeHtml(item.product_name)}" 
               class="product-image"
               onerror="this.src='/public/assets/icons/image-off.svg'">
          <div class="product-detail-info">
            <div class="product-detail-name">${escapeHtml(
              item.product_name
            )}</div>
            <div class="product-detail-meta">
              ${item.quantity} × Rp ${formatNumber(item.price_at_order)}
            </div>
          </div>
          <div class="product-detail-price">
            Rp ${formatNumber(itemTotal)}
          </div>
        </div>
      `;
    });

    let statusHistory = `
      <div class="detail-item">
        <div class="detail-label">Status Saat Ini</div>
        <div class="detail-value">
          <span class="status-badge ${order.status}">${getStatusLabel(
      order.status
    )}</span>
        </div>
      </div>
      <div class="detail-item">
        <div class="detail-label">Dibuat</div>
        <div class="detail-value">${formatDateTime(order.created_at)}</div>
      </div>
    `;

    if (order.confirmed_at) {
      statusHistory += `
        <div class="detail-item">
          <div class="detail-label">${
            order.status === "rejected" ? "Ditolak" : "Disetujui"
          } pada</div>
          <div class="detail-value">${formatDateTime(order.confirmed_at)}</div>
        </div>
      `;
    }
    if (order.delivery_time) {
      statusHistory += `
        <div class="detail-item">
          <div class="detail-label">Estimasi Pengiriman</div>
          <div class="detail-value">${formatDate(order.delivery_time)}</div>
        </div>
      `;
    }
    if (order.received_at) {
      statusHistory += `
        <div class="detail-item">
          <div class="detail-label">Diterima pada</div>
          <div class="detail-value">${formatDateTime(order.received_at)}</div>
        </div>
      `;
    }
    if (order.reject_reason) {
      statusHistory += `
        <div class="detail-item">
          <div class="detail-label">Alasan Penolakan</div>
          <div class="detail-value" style="color:var(--color-danger);">${escapeHtml(
            order.reject_reason
          )}</div>
        </div>
      `;
    }

    detailModalContent.innerHTML = `
      <div class="detail-section">
        <h3>Informasi Order</h3>
        <div class="detail-grid">
          <div class="detail-item">
            <div class="detail-label">Order ID</div>
            <div class="detail-value"><span class="order-id">#${
              order.order_id
            }</span></div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Tanggal Order</div>
            <div class="detail-value">${formatDateTime(order.created_at)}</div>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h3>Informasi Buyer</h3>
        <div class="detail-grid">
          <div class="detail-item">
            <div class="detail-label">Nama</div>
            <div class="detail-value">${escapeHtml(order.buyer_name)}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Email</div>
            <div class="detail-value">${escapeHtml(order.buyer_email)}</div>
          </div>
          <div class="detail-item" style="grid-column: 1 / -1;">
            <div class="detail-label">Alamat Pengiriman</div>
            <div class="detail-value">${escapeHtml(
              order.shipping_address
            )}</div>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <h3>Produk</h3>
        ${productsHtml}
        <div class="total-summary">
          <div class="total-summary-label">Total</div>
          <div class="total-summary-value">Rp ${formatNumber(
            order.total_price
          )}</div>
        </div>
      </div>

      <div class="detail-section">
        <h3>Status History</h3>
        <div class="detail-grid-status">
          ${statusHistory}
        </div>
      </div>

      ${
        order.status === "waiting_approval"
          ? `
      <div class="detail-actions">
        <button class="btn btn-success" onclick="approveOrder(${order.order_id}); closeDetailModal();">
          Approve Order
        </button>
        <button class="btn btn-danger" onclick="openRejectModal(${order.order_id}); closeDetailModal();">
          Reject Order
        </button>
      </div>
      `
          : ""
      }
      ${
        order.status === "approved"
          ? `
      <div class="detail-actions">
        <button class="btn btn-primary" onclick="openDeliveryModal(${order.order_id}); closeDetailModal();">
          Kirim Barang
        </button>
      </div>
      `
          : ""
      }
    `;
  }

  window.closeDetailModal = function () {
    detailModal.classList.remove("show");
    detailModalOverlay.classList.remove("show");
  };
  closeDetailModal.addEventListener("click", window.closeDetailModal);
  detailModalOverlay.addEventListener("click", window.closeDetailModal); // Klik overlay untuk menutup
  // Approve Order - Open Modal
  window.approveOrder = function (orderId) {
    approveOrderId.value = orderId;
    approveError.classList.remove("show");
    approveModal.classList.add("show");
    approveModalOverlay.classList.add("show");
  };

  function closeApproveModalFn() {
    approveModal.classList.remove("show");
    approveModalOverlay.classList.remove("show");
  }
  closeApproveModal.addEventListener("click", closeApproveModalFn);
  cancelApproveBtn.addEventListener("click", closeApproveModalFn);
  approveModalOverlay.addEventListener("click", closeApproveModalFn);

  // Submit Approve
  submitApproveBtn.addEventListener("click", () => {
    const orderId = approveOrderId.value;

    submitApproveBtn.disabled = true;
    approveText.style.display = "none";
    approveSpinner.style.display = "inline-block";

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/orders/approve/${orderId}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            showToast(data.message, "success");
            closeApproveModalFn();
            loadOrders();
          } else {
            approveError.textContent =
              data.message || "Gagal menyetujui order.";
            approveError.classList.add("show");
          }
        } catch (e) {
          approveError.textContent = "Gagal memproses respons.";
          approveError.classList.add("show");
        }
      } else {
        approveError.textContent = `Gagal menyetujui order. (Error ${xhr.status})`;
        approveError.classList.add("show");
      }
      submitApproveBtn.disabled = false;
      approveText.style.display = "inline";
      approveSpinner.style.display = "none";
    };

    xhr.onerror = function () {
      approveError.textContent = "Gagal menyetujui order: Gagal terhubung.";
      approveError.classList.add("show");
      submitApproveBtn.disabled = false;
      approveText.style.display = "inline";
      approveSpinner.style.display = "none";
    };

    xhr.send();
  });

  window.openRejectModal = function (orderId) {
    rejectOrderId.value = orderId;
    rejectReason.value = "";
    rejectError.classList.remove("show");
    rejectModal.classList.add("show");
    rejectModalOverlay.classList.add("show");
  };

  function closeRejectModalFn() {
    rejectModal.classList.remove("show");
    rejectModalOverlay.classList.remove("show");
  }
  closeRejectModal.addEventListener("click", closeRejectModalFn);
  cancelRejectBtn.addEventListener("click", closeRejectModalFn);
  rejectModalOverlay.addEventListener("click", closeRejectModalFn);

  // Submit Reject
  rejectForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!rejectReason.value.trim()) {
      rejectError.textContent = "Alasan penolakan wajib diisi.";
      rejectError.classList.add("show");
      return;
    }

    submitRejectBtn.disabled = true;
    rejectText.style.display = "none";
    rejectSpinner.style.display = "inline-block";

    const formData = new FormData();
    formData.append("reason", rejectReason.value.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/orders/reject/${rejectOrderId.value}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            showToast(data.message, "success");
            closeRejectModalFn();
            loadOrders();
          } else {
            rejectError.textContent = data.message || "Gagal menolak order.";
            rejectError.classList.add("show");
          }
        } catch (e) {
          rejectError.textContent = "Gagal memproses respons.";
          rejectError.classList.add("show");
        }
      } else {
        rejectError.textContent =
          "Gagal menolak order. (Error " + xhr.status + ")";
        rejectError.classList.add("show");
      }
      submitRejectBtn.disabled = false;
      rejectText.style.display = "inline";
      rejectSpinner.style.display = "none";
    };

    xhr.onerror = function () {
      rejectError.textContent = "Gagal menolak order: Gagal terhubung.";
      rejectError.classList.add("show");
      submitRejectBtn.disabled = false;
      rejectText.style.display = "inline";
      rejectSpinner.style.display = "none";
    };

    xhr.send(formData);
  });

  window.openDeliveryModal = function (orderId) {
    deliveryOrderId.value = orderId;
    deliveryTime.value = "";
    deliveryError.classList.remove("show");
    deliveryModal.classList.add("show");
    deliveryModalOverlay.classList.add("show");
  };

  function closeDeliveryModalFn() {
    deliveryModal.classList.remove("show");
    deliveryModalOverlay.classList.remove("show");
  }
  closeDeliveryModal.addEventListener("click", closeDeliveryModalFn);
  cancelDeliveryBtn.addEventListener("click", closeDeliveryModalFn);
  deliveryModalOverlay.addEventListener("click", closeDeliveryModalFn);

  // Submit Delivery
  deliveryForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!deliveryTime.value) {
      deliveryError.textContent = "Waktu pengiriman wajib diisi.";
      deliveryError.classList.add("show");
      return;
    }

    submitDeliveryBtn.disabled = true;
    deliveryText.style.display = "none";
    deliverySpinner.style.display = "inline-block";

    const formData = new FormData();
    formData.append("delivery_time", deliveryTime.value);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/orders/set-delivery/${deliveryOrderId.value}`, true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            showToast(data.message, "success");
            closeDeliveryModalFn();
            loadOrders();
          } else {
            deliveryError.textContent =
              data.message || "Gagal mengubah status order.";
            deliveryError.classList.add("show");
          }
        } catch (e) {
          deliveryError.textContent = "Gagal memproses respons.";
          deliveryError.classList.add("show");
        }
      } else {
        deliveryError.textContent =
          "Gagal mengubah status. (Error " + xhr.status + ")";
        deliveryError.classList.add("show");
      }
      submitDeliveryBtn.disabled = false;
      deliveryText.style.display = "inline";
      deliverySpinner.style.display = "none";
    };

    xhr.onerror = function () {
      deliveryError.textContent = "Gagal mengubah status: Gagal terhubung.";
      deliveryError.classList.add("show");
      submitDeliveryBtn.disabled = false;
      deliveryText.style.display = "inline";
      deliverySpinner.style.display = "none";
    };

    xhr.send(formData);
  });

  function renderPagination(paginationData) {
    if (paginationData.total_pages <= 1) {
      pagination.innerHTML = "";
      return;
    }
    let html = `<button ${
      paginationData.current_page === 1 ? "disabled" : ""
    } onclick="goToPage(${
      paginationData.current_page - 1
    })">&laquo; Prev</button>`;
    for (let i = 1; i <= paginationData.total_pages; i++) {
      if (
        i === 1 ||
        i === paginationData.total_pages ||
        (i >= paginationData.current_page - 1 &&
          i <= paginationData.current_page + 1)
      ) {
        html += `<button class="${
          i === paginationData.current_page ? "active" : ""
        }" onclick="goToPage(${i})">${i}</button>`;
      } else if (
        i === paginationData.current_page - 2 ||
        i === paginationData.current_page + 2
      ) {
        html += `<span class="page-info">...</span>`;
      }
    }
    html += `<button ${
      paginationData.current_page === paginationData.total_pages
        ? "disabled"
        : ""
    } onclick="goToPage(${
      paginationData.current_page + 1
    })">Next &raquo;</button>`;
    pagination.innerHTML = html;
  }

  window.goToPage = function (page) {
    currentPage = page;
    loadOrders();
  };

  // Update Order Counts
  function updateOrderCounts() {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "/orders/counts", true);

    xhr.onload = function () {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === "success") {
            const counts = data.data;
            document.getElementById("count-all").textContent = counts.all || 0;
            document.getElementById("count-waiting_approval").textContent =
              counts.waiting_approval || 0;
            document.getElementById("count-approved").textContent =
              counts.approved || 0;
            document.getElementById("count-on_delivery").textContent =
              counts.on_delivery || 0;
            document.getElementById("count-received").textContent =
              counts.received || 0;
            document.getElementById("count-rejected").textContent =
              counts.rejected || 0;
          }
        } catch (e) {
          console.error("Error updating counts:", e);
        }
      }
    };

    xhr.onerror = function () {
      console.error("Error updating counts: Koneksi gagal.");
    };

    xhr.send();
  }

  // Helper
  function showLoading() {
    loadingState.style.display = "flex";
    emptyState.style.display = "none";
    ordersTableContainer.style.display = "none";
  }
  function hideLoading() {
    loadingState.style.display = "none";
  }
  function showEmpty(title, message) {
    hideLoading();
    emptyState.style.display = "flex";
    ordersTableContainer.style.display = "none";
    document.getElementById("empty-title").textContent = title;
    document.getElementById("empty-message").textContent = message;
  }
  function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }
  function formatNumber(num) {
    return parseInt(num).toLocaleString("id-ID");
  }
  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  function getStatusLabel(status) {
    const labels = {
      waiting_approval: "Menunggu Persetujuan",
      approved: "Disetujui",
      on_delivery: "Dalam Pengiriman",
      received: "Selesai",
      rejected: "Ditolak",
    };
    return labels[status] || status;
  }
  function escapeHtml(text) {
    if (text === null || text === undefined) return "";
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});
