document.addEventListener('DOMContentLoaded', () => {
    const selectAllCheckbox = document.getElementById('select-all');
    const storeCheckboxes = document.querySelectorAll('.store-checkbox');
    const itemCheckboxes = document.querySelectorAll('.cart-item .item-checkbox');

    function getEnabledItemsInStore(storeGroup) {
        const items = storeGroup.querySelectorAll('.cart-item .item-checkbox');
        return Array.from(items).filter(item => !item.disabled);
    }

    function getEnabledStores() {
        return Array.from(storeCheckboxes).filter(store => !store.disabled);
    }
    
    function updateSelectAllState() {
        const enabledStores = getEnabledStores();
        if (enabledStores.length > 0 && enabledStores.every(store => store.checked)) {
            selectAllCheckbox.checked = true;
        } else {
            selectAllCheckbox.checked = false;
        }
    }

    function updateStoreState(storeGroup) {
        const storeBox = storeGroup.querySelector('.store-checkbox');
        const itemsInStore = getEnabledItemsInStore(storeGroup);
        
        if (itemsInStore.length > 0 && itemsInStore.every(item => item.checked)) {
            storeBox.checked = true;
        } else {
            storeBox.checked = false;
        }
        
        updateSelectAllState();
    }

    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', () => {
            const isChecked = selectAllCheckbox.checked;
            
            storeCheckboxes.forEach(storeBox => {
                if (!storeBox.disabled) storeBox.checked = isChecked;
            });
            
            itemCheckboxes.forEach(itemBox => {
                if (!itemBox.disabled) itemBox.checked = isChecked;
            });
        });
    }

    storeCheckboxes.forEach(storeBox => {
        storeBox.addEventListener('change', () => {
            const isChecked = storeBox.checked;
            const storeGroup = storeBox.closest('.store-group');
            const itemsInStore = getEnabledItemsInStore(storeGroup);
            
            itemsInStore.forEach(itemBox => {
                itemBox.checked = isChecked;
            });
            
            updateSelectAllState();
        });
    });

    itemCheckboxes.forEach(itemBox => {
        itemBox.addEventListener('change', () => {
            const storeGroup = itemBox.closest('.store-group');
            updateStoreState(storeGroup);
        });
    });
    
    document.querySelectorAll('.store-group').forEach(storeGroup => {
        updateStoreState(storeGroup);
    });


    function debounce(func, delay = 500) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                func.apply(this, args);
            }, delay);
        };
    }

    function updateCartQuantity(cartItemId, newQuantity) {
        showLoading(); // Tampilkan loading global
        
        const formData = new FormData();
        formData.append('cart_item_id', cartItemId);
        formData.append('quantity', newQuantity);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/cart/update");
        
        // Header ini penting agar backend tahu ini AJAX
        xhr.setRequestHeader("Accept", "application/json"); 

        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) { 
                hideLoading(); 
                try {
                    // FIX: Cek dulu apakah responseText kosong atau bukan JSON
                    if (!xhr.responseText || xhr.responseText.trim() === '') {
                        showToast('Response kosong dari server.', 'error');
                        return;
                    }

                    const result = JSON.parse(xhr.responseText);

                    if (xhr.status === 200 && result.status === 'success') {
                        showToast(result.message, 'success');
                        
                        // FIX: Pastikan data.new_summary ada
                        if (result.new_summary) {
                            updateSummaryUI(result.new_summary);
                        }
                        
                        // FIX: Pastikan data.new_subtotal ada
                        if (result.new_subtotal !== undefined) {
                            updateItemSubtotalUI(cartItemId, result.new_subtotal);
                        }
                    } else {
                        showToast(result.message || 'Gagal mengupdate', 'error');
                    }
                } catch (e) {
                    console.error("Gagal parse JSON:", e);
                    console.error("Response text:", xhr.responseText);
                    showToast('Terjadi kesalahan server.', 'error');
                }
            }
        };
        
        // Menangani error koneksi
        xhr.onerror = function() {
            hideLoading();
            showToast('Kesalahan koneksi.', 'error');
        };

        xhr.send(formData);
    }

    function updateSummaryUI(summary) {
        const totalItemEl = document.querySelector('.summary-row span:last-child'); // Cara cepat, bisa diganti ID
        const totalPriceEl = document.querySelectorAll('.summary-row span:last-child')[1];
        
        if (totalItemEl) totalItemEl.textContent = summary.total_item > 0 ? summary.total_item : '-';
        if (totalPriceEl) totalPriceEl.textContent = summary.total_price > 0 ? summary.total_price_formatted : '-';
        
        // Update tombol checkout
        document.querySelector('.summary-checkout-btn').disabled = (summary.total_item <= 0);
    }

    function updateItemSubtotalUI(cartItemId, newSubtotal) {
        // Cari item-price-total yang spesifik
        const inputEl = document.getElementById(`cart-${cartItemId}-input`);
        const cartItemEl = inputEl ? inputEl.closest('.cart-item') : null;
        if (cartItemEl) {
            const subtotalEl = cartItemEl.querySelector('.item-price-total');
            if (subtotalEl) {
                subtotalEl.textContent = `Rp ${newSub(newSubtotal)}`;
            }
        }
    }

    function newSub(number) {
        return new Intl.NumberFormat('id-ID').format(number);
    }

    const debouncedUpdate = debounce(updateCartQuantity, 500);

    // Pasang listener ke semua quantity selector di keranjang
    const quantitySelectors = document.querySelectorAll('.cart-item .quantity-selector');

    quantitySelectors.forEach(selector => {
        // Dapatkan ID item dari ID selector
        // ID selector adalah "cart-123-selector"
        const idParts = selector.id.split('-');
        const cartItemId = idParts[1]; 
        
        if (!cartItemId) return;

        const minusBtn = document.getElementById(selector.dataset.minusId);
        const plusBtn = document.getElementById(selector.dataset.plusId);
        const inputEl = document.getElementById(selector.dataset.inputId);

        [minusBtn, plusBtn].forEach(btn => {
            btn.addEventListener('click', () => {
                // Ambil nilai BARU dari hidden input (yang diupdate oleh QuantitySelector.js)
                // Kita perlu delay sedikit agar QuantitySelector.js selesai update
                setTimeout(() => {
                    const newQuantity = parseInt(inputEl.value, 10);
                    // Panggil fungsi debounced
                    debouncedUpdate(cartItemId, newQuantity);
                    
                    // Optimistic UI Update (Subtotal)
                    const itemEl = selector.closest('.cart-item');
                    const priceEl = itemEl.querySelector('.item-price-unit');
                    const priceUnit = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''), 10);
                    updateItemSubtotalUI(cartItemId, priceUnit * newQuantity);
                    
                }, 50); // 50ms delay
            });
        });
    });

    function deleteCartItem(cartItemId, productName) {
        showLoading();
        
        const formData = new FormData();
        formData.append('cart_item_id', cartItemId);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/cart/delete");
        xhr.setRequestHeader("Accept", "application/json");

        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                hideLoading();
                
                try {
                    if (!xhr.responseText || xhr.responseText.trim() === '') {
                        showToast('Response kosong dari server.', 'error');
                        return;
                    }

                    const result = JSON.parse(xhr.responseText);

                    if (xhr.status === 200 && result.status === 'success') {
                        showToast(result.message, 'success');
                        
                        // Remove item from DOM
                        const inputEl = document.getElementById(`cart-${cartItemId}-input`);
                        const cartItemEl = inputEl ? inputEl.closest('.cart-item') : null;
                        
                        if (cartItemEl) {
                            cartItemEl.remove();
                        }
                        
                        // Update summary
                        if (result.new_summary) {
                            updateSummaryUI(result.new_summary);
                        }
                        
                        // Check if store group is empty
                        checkEmptyStoreGroups();
                        
                        // Check if cart is completely empty
                        checkEmptyCart();
                        
                    } else {
                        showToast(result.message || 'Gagal menghapus item', 'error');
                    }
                } catch (e) {
                    console.error("Error parsing JSON:", e);
                    console.error("Response text:", xhr.responseText);
                    showToast('Terjadi kesalahan server.', 'error');
                }
            }
        };
        
        xhr.onerror = function() {
            hideLoading();
            showToast('Kesalahan koneksi.', 'error');
        };

        xhr.send(formData);
    }

    function checkEmptyStoreGroups() {
        const storeGroups = document.querySelectorAll('.store-group');
        storeGroups.forEach(group => {
            const items = group.querySelectorAll('.cart-item');
            if (items.length === 0) {
                group.remove();
            }
        });
    }

    function checkEmptyCart() {
        const cartItems = document.querySelectorAll('.cart-item');
        if (cartItems.length === 0) {
            // Reload page to show empty cart message
            location.reload();
        }
    }

    // Attach delete listeners to all delete buttons
    const deleteButtons = document.querySelectorAll('.cart-item .button-icon[title="Hapus"]');
    
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const cartItemEl = this.closest('.cart-item');
            const quantitySelector = cartItemEl.querySelector('.quantity-selector');
            
            if (!quantitySelector) return;
            
            const idParts = quantitySelector.id.split('-');
            const cartItemId = idParts[1];
            
            const productNameEl = cartItemEl.querySelector('.item-name');
            const productName = productNameEl ? productNameEl.textContent : 'item ini';
            
            // Show confirm modal
            showConfirmModal({
                title: 'Hapus item',
                message: `Apakah anda yakin ingin menghapus <strong>${productName}</strong> dari keranjang anda?`,
                isHtml: true,
                confirmText: 'Hapus',
                cancelText: 'Batal',
                onConfirm: () => {
                    deleteCartItem(cartItemId, productName);
                }
            });
        });
    });

    const deleteSelectedBtn = document.getElementById('delete-selected');
    
    if (deleteSelectedBtn) {
        deleteSelectedBtn.addEventListener('click', function() {
            const checkedItems = document.querySelectorAll('.cart-item .item-checkbox:checked:not(:disabled)');
            
            if (checkedItems.length === 0) {
                showToast('Pilih item yang ingin dihapus', 'error');
                return;
            }
            
            const itemCount = checkedItems.length;
            const itemText = itemCount === 1 ? 'item' : 'item';
            
            showConfirmModal({
                title: 'Hapus item terpilih',
                message: `Apakah anda yakin ingin menghapus <strong>${itemCount} ${itemText}</strong> dari keranjang anda?`,
                isHtml: true,
                confirmText: 'Hapus',
                cancelText: 'Batal',
                onConfirm: () => {
                    deleteMultipleItems(checkedItems);
                }
            });
        });
    }


    function deleteMultipleItems(checkedItems) {
        let deletedCount = 0;
        const totalCount = checkedItems.length;
        
        showLoading();
        
        checkedItems.forEach((checkbox, index) => {
            const cartItemEl = checkbox.closest('.cart-item');
            const quantitySelector = cartItemEl.querySelector('.quantity-selector');
            
            if (!quantitySelector) return;
            
            const idParts = quantitySelector.id.split('-');
            const cartItemId = idParts[1];
            
            const formData = new FormData();
            formData.append('cart_item_id', cartItemId);

            const xhr = new XMLHttpRequest();
            xhr.open("POST", "/cart/delete");
            xhr.setRequestHeader("Accept", "application/json");

            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {
                    deletedCount++;
                    
                    try {
                        const result = JSON.parse(xhr.responseText);
                        
                        if (xhr.status === 200 && result.status === 'success') {
                            cartItemEl.remove();
                        }
                        
                        // If this is the last item
                        if (deletedCount === totalCount) {
                            hideLoading();
                            showToast(`${deletedCount} item berhasil dihapus`, 'success');
                            
                            // Refresh summary - use the last response's summary
                            if (result.new_summary) {
                                updateSummaryUI(result.new_summary);
                            }
                            
                            checkEmptyStoreGroups();
                            checkEmptyCart();
                        }
                    } catch (e) {
                        console.error("Error:", e);
                    }
                }
            };

            xhr.send(formData);
        });
    }
    
});