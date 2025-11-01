document.addEventListener('DOMContentLoaded', () => {
  let currentStatus = 'all';
  let currentPage = 1;
  let isLoading = false;

  // Initialize page
  init();

  function init() {
    loadOrders();
    setupEventListeners();
  }

  function setupEventListeners() {
    // Status filter buttons
    const statusButtons = document.querySelectorAll('.status-badge-button');
    statusButtons.forEach(button => {
      button.addEventListener('click', () => {
        const status = button.getAttribute('data-status');
        selectStatusFilter(status);
        currentStatus = status;
        currentPage = 1;
        loadOrders();
      });
    });

    // Search input
    const searchInput = document.getElementById('order-search-input');
    let searchTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        loadOrders();
      }, 500);
    });

    const resetButton = document.getElementById('reset-filter');
    if (resetButton) {
      resetButton.addEventListener('click', () => {
        resetFilters();
      });
    }
  }

  function selectStatusFilter(status) {
    document.querySelectorAll('.status-badge-button').forEach(btn => {
      btn.classList.remove('active');
    });
    
    document.querySelector(`[data-status="${status}"]`).classList.add('active');
  }

  function resetFilters() {
    selectStatusFilter('all');
    document.getElementById('order-search-input').value = '';
    currentStatus = 'all';
    currentPage = 1;
    loadOrders();
  }

  function loadOrders() {
    if (isLoading) return;
    
    isLoading = true;
    showLoadingState();

    const xhr = new XMLHttpRequest();
    const url = `/orders/filter?status=${currentStatus}&page=${currentPage}`;
    
    xhr.open('GET', url, true);
    xhr.setRequestHeader('Content-Type', 'application/json');

    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        isLoading = false;
        
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === 'success') {
              displayOrders(response.data.orders);
            } else {
              console.error('Error loading orders:', response.message);
              showErrorState();
            }
          } catch (e) {
            console.error('Error parsing response:', e);
            showErrorState();
          }
        } else {
          console.error('HTTP Error:', xhr.status);
          showErrorState();
        }
      }
    };

    xhr.send();
  }

  function showLoadingState() {
    const content = document.querySelector('.order-history-content');
    content.innerHTML = '<div class="loading-state">Memuat pesanan...</div>';
  }

  function showErrorState() {
    const content = document.querySelector('.order-history-content');
    content.innerHTML = `
      <div class="order-none" style="display: flex;">
        <img src="../../public/assets/icons/no-order.svg">
        <div class="order-none-text">
          <h2>Terjadi kesalahan</h2>
          <p>Gagal memuat data pesanan. Silakan coba lagi.</p>
        </div>
        <button onclick="location.reload()">Muat Ulang</button>
      </div>
    `;
  }

  function displayOrders(orders) {
    const content = document.querySelector('.order-history-content');
    
    if (!orders || orders.length === 0) {
      showEmptyState();
      return;
    }

    let html = '';
    orders.forEach(order => {
      html += createOrderCard(order);
    });

    content.innerHTML = html;
  }

  function showEmptyState() {
    const content = document.querySelector('.order-history-content');
    content.innerHTML = `
      <div class="order-none" style="display: flex;">
        <img src="../../public/assets/icons/no-order.svg">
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
    
    if (order.status === 'on_delivery' && order.can_mark_received) {
      actionButtons = `
        <button class="mark-received-button" onclick="markOrderReceived(${order.order_id})">Tandai Diterima</button>
        <button class="order-detail-button" onclick="showOrderDetail(${order.order_id})">Lihat Detail</button>
      `;
    }

    const totalText = order.status === 'rejected' ? 'Dana Dikembalikan' : 'Total Belanja';

    return `
      <div class="order-card">
        <div class="card-header">
          <span class="order-date">${formattedDate}</span>
          <span class="status-badge ${statusClass}">${statusText}</span>
          <span class="order-id">ID: ${order.order_id}</span>
        </div>

        <div class="store-name">
          <img src="../../public/assets/icons/store-green.svg" alt="store icon">
          <p>${order.store_name || 'Nama Toko'}</p>
        </div>

        <div class="card-body">
          <div class="product-section">
            ${createProductItems(order.items)}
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

  function createProductItems(items) {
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

    let html = '';
    items.forEach(item => {
      const imageSrc = item.main_image_path;

      html += `
        <div class="product-item">
          <img class="product-image" src="${imageSrc}" alt="${item.product_name}" onerror="this.src='../../public/assets/icons/no-image.png'">
          <div class="product-details">
            <div class="product-name">${item.product_name}</div>
            <div class="product-quantity">Qty: ${item.quantity}</div>
          </div>
        </div>
      `;
    });

    return html;
  }

  function getStatusClass(status) {
    const statusMap = {
      'waiting_approval': 'waiting',
      'approved': 'approved',
      'on_delivery': 'delivery',
      'received': 'received',
      'rejected': 'rejected'
    };
    return statusMap[status] || 'waiting';
  }

  function getStatusText(status) {
    const statusMap = {
      'waiting_approval': 'Waiting Approval',
      'approved': 'Approved',
      'on_delivery': 'On Delivery',
      'received': 'Received',
      'rejected': 'Rejected'
    };
    return statusMap[status] || 'Unknown';
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 
                   'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function formatPrice(price) {
    return `Rp ${parseInt(price).toLocaleString('id-ID')}`;
  }

  window.showOrderDetail = function(orderId) {
    console.log('Show order detail for order:', orderId);
    alert(`Detail untuk Order #${orderId} akan ditampilkan di modal`);
  };

  window.markOrderReceived = function(orderId) {

    const xhr = new XMLHttpRequest();
    const url = '/orders/mark-received';
    
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');

    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.status === 'success') {
              alert('Pesanan berhasil ditandai sebagai diterima!');
              loadOrders();
            } else {
              alert('Error: ' + response.message);
            }
          } catch (e) {
            console.error('Error parsing response:', e);
            alert('Terjadi kesalahan saat memproses permintaan.');
          }
        } else {
          console.error('HTTP Error:', xhr.status);
          alert('Terjadi kesalahan server. Silakan coba lagi.');
        }
      }
    };

    xhr.send(`order_id=${orderId}`);
  };

  window.orderHistory = {
    resetFilters: resetFilters
  };
})