document.addEventListener('DOMContentLoaded', function() {
  
  const ajaxEndpoint = '/products';
  let debounceTimeout;
  
  const searchBar = document.getElementById('home-search-bar');
  const categoryButton = document.getElementById('home-category-button');
  const categoryDropdown = document.getElementById('home-category-dropdown');
  const minPriceInput = document.getElementById('min-price');
  const maxPriceInput = document.getElementById('max-price');
  const productsGrid = document.getElementById('home-products-grid');
  const pagination = document.getElementById('home-pagination');

  let currentPage = 1;
  const productsPerPage = 12;
  let isLoading = false;
  let currentFilters = {
    keyword: '',
    categories: [],
    minPrice: '',
    maxPrice: ''
  };

  function init() {
    loadCategories();
    fetchProducts();
    setupEventListeners();
  }

  function setupEventListeners() {
    searchBar.addEventListener('input', (e) => {
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => {
        currentFilters.keyword = e.target.value.trim();
        currentPage = 1;
        fetchProducts();
        updateURL();
      }, 500);
    });

    categoryButton.addEventListener('click', (e) => {
      e.preventDefault();
      categoryDropdown.classList.toggle('active');
    });

    document.addEventListener('click', (e) => {
      if (!categoryButton.contains(e.target) && !categoryDropdown.contains(e.target)) {
        categoryDropdown.classList.remove('active');
      }
    });

    minPriceInput.addEventListener('input', debouncePrice);
    maxPriceInput.addEventListener('input', debouncePrice);
  }

  function debouncePrice() {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      currentFilters.minPrice = minPriceInput.value;
      currentFilters.maxPrice = maxPriceInput.value;
      currentPage = 1;
      fetchProducts();
      updateURL();
    }, 500);
  }

  // Load categories for dropdown
  function loadCategories() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `${ajaxEndpoint}/categories`, true);
    
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.success && data.data.categories) {
              renderCategories(data.data.categories);
            }
          } catch (error) {
            // console.error('Error parsing categories response:', error);
            showError('Terjadi kesalahan saat memuat kategori');
          }
        } else {
          // console.error('Error loading categories:', xhr.status, xhr.statusText);
          showError('Terjadi kesalahan saat memuat kategori');
        }
      }
    };
    
    xhr.onerror = function() {
      // console.error('Network error loading categories');
      showError('Terjadi kesalahan saat memuat kategori');
    };
    
    xhr.send();
  }

  // categories dropdown
  function renderCategories(categories) {
    categoryDropdown.innerHTML = categories.map(category => `
      <div class="category-item">
        <input type="checkbox" id="category-${category.category_id}" value="${category.category_id}" data-name="${category.name}" />
        <label for="category-${category.category_id}">${category.name}</label>
      </div>
    `).join('');

    categoryDropdown.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        updateSelectedCategories();
        currentPage = 1;
        fetchProducts();
        updateURL();
      });
    });
  }

  function updateSelectedCategories() {
    const checkedBoxes = categoryDropdown.querySelectorAll('input[type="checkbox"]:checked');
    currentFilters.categories = Array.from(checkedBoxes).map(cb => cb.value);
    console.log('Selected categories:', currentFilters.categories);
  }

  function fetchProducts() {
    if (isLoading) return;
    
    isLoading = true;
    showLoadingSkeleton();

    const params = new URLSearchParams({
      page: currentPage,
      limit: productsPerPage
    });

    if (currentFilters.keyword) {
      params.append('keyword', currentFilters.keyword);
    }
    
    if (currentFilters.categories.length > 0) {
      currentFilters.categories.forEach(category => {
        params.append('categories', category);
      });
    }
    
    if (currentFilters.minPrice) {
      params.append('min_price', currentFilters.minPrice);
    }
    
    if (currentFilters.maxPrice) {
      params.append('max_price', currentFilters.maxPrice);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('GET', `${ajaxEndpoint}/filter?${params.toString()}`, true);
    
    xhr.onreadystatechange = function() {
      if (xhr.readyState === 4) {
        isLoading = false;
        
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.success) {
              renderProducts(data.data.products);
              renderPagination(data.data.pagination);
            } else {
              showError(data.message || 'Terjadi kesalahan saat memuat produk');
            }
          } catch (error) {
            // console.error('Error parsing products response:', error);
            showError('Terjadi kesalahan saat memuat produk');
          }
        } else {
          // console.error('Error fetching products:', xhr.status, xhr.statusText);
          showError('Terjadi kesalahan saat memuat produk');
        }
      }
    };
    
    xhr.onerror = function() {
      isLoading = false;
      // console.error('Network error fetching products');
      showError('Terjadi kesalahan saat memuat produk');
    };
    
    xhr.send();
  }

  // skeleton
  function showLoadingSkeleton() {
    productsGrid.innerHTML = Array(productsPerPage).fill(0).map(() => `
      <div class="product-card skeleton">
        <div class="product-image skeleton-shimmer"></div>
        <div class="product-info">
          <div class="skeleton-text skeleton-shimmer"></div>
          <div class="skeleton-text skeleton-shimmer" style="width: 70%;"></div>
          <div class="skeleton-text skeleton-shimmer" style="width: 50%;"></div>
        </div>
      </div>
    `).join('');
  }

  // Render products
  function renderProducts(products) {
    if (!products || products.length === 0) {
      productsGrid.innerHTML = `
        <div class="no-results">
          <h3>Tidak ada produk ditemukan</h3>
          <p>Coba ubah filter pencarian Anda</p>
        </div>
      `;
      return;
    }

    productsGrid.innerHTML = products.map(product => `
      <div class="product-card" onclick="window.location.href='/product/${product.product_id}'">
        <div class="product-image">
          ${product.main_image_path ? 
            `<img src="${product.main_image_path}" alt="${product.product_name}" style="width: 100%; height: 100%; object-fit: cover;">` : 
            '<span>No Image</span>'
          }
        </div>
        <div class="product-info">
          <div class="product-name">${product.product_name}</div>
          <div class="product-price">Rp ${formatPrice(product.price)}</div>
          <div class="product-store">
            ${product.store_logo_path ? 
              `<img src="${product.store_logo_path}" alt="${product.store_name}" class="store-logo" />` : 
              ''
            }
            ${product.store_name || 'Unknown Store'}
          </div>
        </div>
      </div>
    `).join('');
  }

  function formatPrice(price) {
    return new Intl.NumberFormat('id-ID').format(price);
  }

  // Render pagination
  function renderPagination(paginationData) {
    if (!paginationData || paginationData.total_pages <= 1) {
      pagination.innerHTML = '';
      return;
    }

    const { current_page, total_pages, has_previous, has_next } = paginationData;
    
    let paginationHTML = '';

    // Previous button
    paginationHTML += `
      <button ${!has_previous ? 'disabled' : ''} onclick="changePage(${current_page - 1})">
        ←
      </button>
    `;

    // Page numbers (show current page and 2 pages before/after)
    const startPage = Math.max(1, current_page - 2);
    const endPage = Math.min(total_pages, current_page + 2);

    if (startPage > 1) {
      paginationHTML += `<button onclick="changePage(1)">1</button>`;
      if (startPage > 2) {
        paginationHTML += `<span>...</span>`;
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      paginationHTML += `
        <button class="${i === current_page ? 'active' : ''}" onclick="changePage(${i})">
          ${i}
        </button>
      `;
    }

    if (endPage < total_pages) {
      if (endPage < total_pages - 1) {
        paginationHTML += `<span>...</span>`;
      }
      paginationHTML += `<button onclick="changePage(${total_pages})">${total_pages}</button>`;
    }

    // Next button
    paginationHTML += `
      <button ${!has_next ? 'disabled' : ''} onclick="changePage(${current_page + 1})">
        →
      </button>
    `;

    pagination.innerHTML = paginationHTML;
  }

  // Change page function (global scope for onclick)
  window.changePage = function(page) {
    currentPage = page;
    fetchProducts();
    updateURL();
  };

  // Update URL parameters
  function updateURL() {
    const params = new URLSearchParams();
    
    if (currentFilters.keyword) params.append('search', currentFilters.keyword);
    if (currentFilters.categories.length > 0) {
      currentFilters.categories.forEach(cat => params.append('categories[]', cat));
    }
    if (currentFilters.minPrice) params.append('min_price', currentFilters.minPrice);
    if (currentFilters.maxPrice) params.append('max_price', currentFilters.maxPrice);
    if (currentPage > 1) params.append('page', currentPage);

    const newURL = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
    window.history.pushState({}, '', newURL);
  }

  // Show error message
  function showError(message) {
    productsGrid.innerHTML = `
      <div class="no-results">
        <h3>Terjadi Kesalahan</h3>
        <p>${message}</p>
        <button onclick="location.reload()" style="margin-top: 10px; padding: 8px 16px; background: #00AA5B; color: white; border: none; border-radius: 4px; cursor: pointer;">
          Coba Lagi
        </button>
      </div>
    `;
  }

  // Initialize the page
  init();
});