document.addEventListener('DOMContentLoaded', function() {
    
    const container = document.getElementById('store-detail-container');
    if (!container) return; // Keluar jika tidak di halaman yang benar
    
    const storeId = container.dataset.storeId;
    
    const ajaxBaseUrl = `/store/${storeId}`; 
    
    let debounceTimeout;
    
    const searchBar = document.getElementById('home-search-bar');
    const categoryButton = document.getElementById('home-category-button');
    const categoryDropdown = document.getElementById('home-category-dropdown');
    const minPriceInput = document.getElementById('min-price');
    const maxPriceInput = document.getElementById('max-price');
    const productsGrid = document.getElementById('home-products-grid');
    const pagination = document.getElementById('home-pagination');
    
    const toggleButtons = document.querySelectorAll('.expand-toggle');
    toggleButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.dataset.target;
            const contentElement = document.getElementById(targetId);
            if (contentElement) {
                const parentSection = contentElement.closest('.expandable-section');
                if (parentSection) {
                    parentSection.classList.toggle('expanded');
                    button.textContent = parentSection.classList.contains('expanded') ? 'Sembunyikan' : 'Lihat Selengkapnya';
                }
            }
        });
        checkInitialHeight(button);
    });
    function checkInitialHeight(button) {
        const targetId = button.dataset.target;
        const contentElement = document.getElementById(targetId);
        if (contentElement && contentElement.scrollHeight <= contentElement.offsetHeight) {
            button.style.display = 'none'; 
        }
    }

    let currentPage = 1;
    const productsPerPage = 12; // Pastikan ini konsisten dengan controller
    let isLoading = false;
    let currentFilters = {
        keyword: '',
        categories: [],
        minPrice: '',
        maxPrice: ''
    };

    function init() {
        const urlParams = new URLSearchParams(window.location.search);
        currentFilters.keyword = urlParams.get('search') || '';
        currentFilters.categories = urlParams.getAll('categories[]');
        currentFilters.minPrice = urlParams.get('min_price') || '';
        currentFilters.maxPrice = urlParams.get('max_price') || '';
        currentPage = parseInt(urlParams.get('page'), 10) || 1;

        searchBar.value = currentFilters.keyword;
        minPriceInput.value = currentFilters.minPrice;
        maxPriceInput.value = currentFilters.maxPrice;
        
        loadCategories(); // Muat kategori, LALU fetch produk
        setupEventListeners();
    }

    function setupEventListeners() {
        searchBar.addEventListener('input', (e) => {
            clearTimeout(debounceTimeout);
            debounceTimeout = setTimeout(() => {
                currentFilters.keyword = e.target.value.trim();
                currentPage = 1;
                fetchProducts();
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
        }, 500); // Debounce 500ms
    }

    function loadCategories() {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', `${ajaxBaseUrl}/categories`, true);
        
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    try {
                        const data = JSON.parse(xhr.responseText);
                        if (data.success && data.data.categories) {
                            renderCategories(data.data.categories);
                        }
                    } catch (error) {
                        console.error('Error parsing categories:', error);
                    }
                }
                fetchProducts();
            }
        };
        xhr.send();
    }

    function renderCategories(categories) {
        if (categories.length === 0) {
            categoryButton.style.display = 'none'; // Sembunyikan jika tidak ada kategori
            return;
        }
        
        categoryDropdown.innerHTML = categories.map(category => `
            <div class="category-item">
                <input type="checkbox" id="category-${category.category_id}" 
                       value="${category.category_id}" 
                       data-name="${category.name}"
                       ${currentFilters.categories.includes(String(category.category_id)) ? 'checked' : ''} />
                <label for="category-${category.category_id}">${category.name}</label>
            </div>
        `).join('');

        categoryDropdown.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                updateSelectedCategories();
                currentPage = 1;
                fetchProducts();
            });
        });
    }

    function updateSelectedCategories() {
        const checkedBoxes = categoryDropdown.querySelectorAll('input[type="checkbox"]:checked');
        currentFilters.categories = Array.from(checkedBoxes).map(cb => cb.value);
    }

    function fetchProducts() {
        if (isLoading) return;
        
        isLoading = true;
        showLoadingSkeleton();
        updateURL(); 

        const params = new URLSearchParams({
            page: currentPage,
            limit: productsPerPage
        });

        if (currentFilters.keyword) {
            params.append('keyword', currentFilters.keyword);
        }
        if (currentFilters.categories.length > 0) {
            currentFilters.categories.forEach(category => {
                params.append('categories[]', category); 
            });
        }
        if (currentFilters.minPrice) {
            params.append('min_price', currentFilters.minPrice);
        }
        if (currentFilters.maxPrice) {
            params.append('max_price', currentFilters.maxPrice);
        }

        const xhr = new XMLHttpRequest();
        xhr.open('GET', `${ajaxBaseUrl}/filter?${params.toString()}`, true);
        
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
                            showError(data.message || 'Gagal memuat produk');
                        }
                    } catch (error) {
                        showError('Gagal memproses data produk.');
                    }
                } else {
                    showError('Terjadi kesalahan server saat memuat produk.');
                }
            }
        };
        xhr.onerror = function() {
            isLoading = false;
            showError('Kesalahan jaringan. Periksa koneksi Anda.');
        };
        xhr.send();
    }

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

    function renderProducts(products) {
        if (!products || products.length === 0) {
            productsGrid.innerHTML = `
                <div class="no-results">
                    <h3>Tidak ada produk ditemukan</h3>
                    <p>Coba ubah filter pencarian Anda.</p>
                </div>
            `;
            return;
        }

        productsGrid.innerHTML = products.map(product => `
            <div class="product-card ${product.stock === 0 ? 'out-of-stock' : ''}" onclick="window.location.href='/product/${product.product_id}'">
                <div class="product-image">
                    ${product.main_image_path ? 
                        `<img src="${product.main_image_path}" alt="${product.product_name}">` : 
                        '<span class="no-image-placeholder"><img src="../assets/icons/image-off.svg" alt="No image"></span>'
                    }
                    ${product.stock === 0 ? '<div class="stock-overlay"><span>Stok Habis</span></div>' : ''}
                </div>
                <div class="product-info">
                    <div class="product-name">${product.product_name}</div>
                    <div class="product-price">Rp ${formatPrice(product.price)}</div>
                    </div>
            </div>
        `).join('');
    }

    function formatPrice(price) {
        return new Intl.NumberFormat('id-ID').format(price);
    }

        function formatPrice(price) {
        return new Intl.NumberFormat('id-ID').format(price);
    }

    function renderPagination(paginationData) {
        if (!paginationData || paginationData.total_pages <= 1) {
            pagination.innerHTML = '';
            pagination.style.display = 'none'; 
            return;
        }

        pagination.style.display = 'flex'; 
        const { current_page, total_pages, has_previous, has_next } = paginationData;
        let paginationHTML = '';

        paginationHTML += `<button class="page-arrow" ${!has_previous ? 'disabled' : ''} onclick="changePage(${current_page - 1})">←</button>`;

        const startPage = Math.max(1, current_page - 2);
        const endPage = Math.min(total_pages, current_page + 2);

        if (startPage > 1) {
            paginationHTML += `<button onclick="changePage(1)">1</button>`;
            if (startPage > 2) paginationHTML += `<span>...</span>`;
        }
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `<button class="${i === current_page ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
        }
        if (endPage < total_pages) {
            if (endPage < total_pages - 1) paginationHTML += `<span>...</span>`;
            paginationHTML += `<button onclick="changePage(${total_pages})">${total_pages}</button>`;
        }

        paginationHTML += `<button class="page-arrow" ${!has_next ? 'disabled' : ''} onclick="changePage(${current_page + 1})">→</button>`;
        pagination.innerHTML = paginationHTML;
    }

    window.changePage = function(page) {
        if (page < 1 || page > pagination.total_pages || page === currentPage) return;
        currentPage = page;
        fetchProducts();
        window.scrollTo(0, 0); // Scroll ke atas
    };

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
        window.history.pushState({ path: newURL }, '', newURL);
    }

    function showError(message) {
        productsGrid.innerHTML = `
            <div class="no-results">
                <h3>Terjadi Kesalahan</h3>
                <p>${message}</p>
                <button onclick="fetchProducts()" class="button button-solid" style="margin-top: 10px;">Coba Lagi</button>
            </div>
        `;

        pagination.innerHTML = '';
        pagination.style.display = 'none';
    }

    // Inisialisasi
    init();
});