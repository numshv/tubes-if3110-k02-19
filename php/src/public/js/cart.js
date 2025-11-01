document.addEventListener('DOMContentLoaded', () => {
    
    const selectAllCheckbox = document.getElementById('select-all');
    const storeCheckboxes = document.querySelectorAll('.store-checkbox');
    const itemCheckboxes = document.querySelectorAll('.cart-item .item-checkbox');
    const summaryTotalItemEl = document.getElementById('summary-total-item');
    const summaryTotalPriceEl = document.getElementById('summary-total-price');
    const checkoutBtn = document.getElementById('checkout-button');

    function resetAllCheckboxes() {
        if (selectAllCheckbox) selectAllCheckbox.checked = false;
        storeCheckboxes.forEach(storeBox => {
            if (!storeBox.disabled) storeBox.checked = false;
        });
        itemCheckboxes.forEach(itemBox => {
            if (!itemBox.disabled) itemBox.checked = false;
        });
    }

    function recalculateAndUpdateSummary() {
        let totalItem = 0;
        let totalPrice = 0;

        const checkedItems = document.querySelectorAll('.cart-item .item-checkbox:checked:not(:disabled)');
        
        checkedItems.forEach(checkbox => {
            const cartItem = checkbox.closest('.cart-item');
            if (!cartItem) return;

            const price = parseFloat(cartItem.dataset.price);
            
            const quantityEl = cartItem.querySelector('.quantity-value');
            const quantity = quantityEl ? parseInt(quantityEl.textContent, 10) : 0;
            
            if (!isNaN(price) && !isNaN(quantity)) {
                totalItem += quantity;
                totalPrice += price * quantity;
            }
        });

        if (summaryTotalItemEl) {
            summaryTotalItemEl.textContent = totalItem > 0 ? totalItem : '-';
        }
        if (summaryTotalPriceEl) {
            summaryTotalPriceEl.textContent = totalPrice > 0 ? `Rp ${newSub(totalPrice)}` : '-';
        }
        
        if (checkoutBtn) {
            checkoutBtn.disabled = (totalItem === 0);
        }
    }

    function getEnabledItemsInStore(storeGroup) {
        const items = storeGroup.querySelectorAll('.cart-item input.item-checkbox');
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
        if (!storeBox) {
            console.log('Store checkbox not found!');
            return;
        }
        
        const itemsInStore = getEnabledItemsInStore(storeGroup);
        console.log('Items in store:', itemsInStore.length);
        console.log('All checked?', itemsInStore.every(item => item.checked));
        
        if (itemsInStore.length > 0 && itemsInStore.every(item => item.checked)) {
            console.log('Setting store checkbox to TRUE');
            storeBox.checked = true;
        } else {
            console.log('Setting store checkbox to FALSE');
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
            
            recalculateAndUpdateSummary(); 
        });
    }

    storeCheckboxes.forEach(storeBox => {
        storeBox.addEventListener('change', () => {
            const isChecked = storeBox.checked;
            const storeGroup = storeBox.closest('.store-group');
            const itemsInStore = getEnabledItemsInStore(storeGroup);
            itemsInStore.forEach(itemBox => itemBox.checked = isChecked);
            updateSelectAllState();
            
            recalculateAndUpdateSummary();
        });
    });

    itemCheckboxes.forEach(itemBox => {
        itemBox.addEventListener('change', () => {
            const storeGroup = itemBox.closest('.store-group');
            updateStoreState(storeGroup);
            
            recalculateAndUpdateSummary(); 
        });
    });
    
    resetAllCheckboxes();
    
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
        showLoading(); 
        const formData = new FormData();
        formData.append('cart_item_id', cartItemId);
        formData.append('quantity', newQuantity);
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/cart/update");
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
                        
                        if (result.data && result.data.new_subtotal !== undefined) {
                            updateItemSubtotalUI(cartItemId, result.data.new_subtotal);
                        }
                        
                        // Cek apakah item sudah tidak overstocked lagi
                        const inputEl = document.getElementById(`cart-${cartItemId}-input`);
                        const cartItemEl = inputEl ? inputEl.closest('.cart-item') : null;
                        
                        if (cartItemEl && cartItemEl.classList.contains('overstocked')) {
                            // Reload page untuk refresh status
                            setTimeout(() => {
                                location.reload();
                            }, 500);
                        } else {
                            recalculateAndUpdateSummary();
                        }
                        
                    } else {
                        showToast(result.message || 'Gagal mengupdate', 'error');
                        // Revert UI jika gagal
                        location.reload();
                    }
                } catch (e) {
                    console.error("Gagal parse JSON:", e);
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
    
    function updateItemSubtotalUI(cartItemId, newSubtotal) {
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
    const quantitySelectors = document.querySelectorAll('.cart-item .quantity-selector');

    quantitySelectors.forEach(selector => {
        const idParts = selector.id.split('-');
        const cartItemId = idParts[1]; 
        if (!cartItemId) return;
        const minusBtn = document.getElementById(selector.dataset.minusId);
        const plusBtn = document.getElementById(selector.dataset.plusId);
        const inputEl = document.getElementById(selector.dataset.inputId);

        [minusBtn, plusBtn].forEach(btn => {
            btn.addEventListener('click', () => {
                setTimeout(() => {
                    const newQuantity = parseInt(inputEl.value, 10);
                    
                    debouncedUpdate(cartItemId, newQuantity);
                    
                    const itemEl = selector.closest('.cart-item');
                    const priceEl = itemEl.querySelector('.item-price-unit');
                    const priceUnit = parseInt(priceEl.textContent.replace(/[^0-9]/g, ''), 10);
                    updateItemSubtotalUI(cartItemId, priceUnit * newQuantity);
                    
                    recalculateAndUpdateSummary(); 
                    
                }, 50);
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
                        
                        const inputEl = document.getElementById(`cart-${cartItemId}-input`);
                        const cartItemEl = inputEl ? inputEl.closest('.cart-item') : null;
                        if (cartItemEl) {
                            cartItemEl.remove();
                        }
                        
                        recalculateAndUpdateSummary(); 
                        checkEmptyStoreGroups();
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
            location.reload();
        }
    }

    const deleteButtons = document.querySelectorAll('.cart-item .button-icon.delete-item-btn');
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation(); // Prevent any parent handlers
            
            const cartItemEl = this.closest('.cart-item');
            const quantitySelector = cartItemEl.querySelector('.quantity-selector');
            
            // Untuk deleted items, cari cart_item_id dari checkbox value
            let cartItemId;
            if (quantitySelector) {
                const idParts = quantitySelector.id.split('-');
                cartItemId = idParts[1];
            } else {
                // Fallback: ambil dari checkbox value
                const checkbox = cartItemEl.querySelector('.item-checkbox');
                if (checkbox) {
                    cartItemId = checkbox.value;
                }
            }
            
            if (!cartItemId) {
                console.error('Cart item ID not found');
                return;
            }
            
            const productNameEl = cartItemEl.querySelector('.item-name');
            const productName = productNameEl ? productNameEl.textContent : 'item ini';
            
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
                        if (deletedCount === totalCount) {
                            hideLoading();
                            showToast(`${deletedCount} item berhasil dihapus`, 'success');
                            
                            recalculateAndUpdateSummary(); 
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

    document.querySelectorAll('.cart-item.overstocked').forEach(item => {
        const selector = item.querySelector('.quantity-selector');
        if (!selector) return;
        
        const plusBtn = selector.querySelector('.quantity-button--plus');
        
        if (plusBtn) {
            plusBtn.disabled = true;
        }
    });

    recalculateAndUpdateSummary();
    
});