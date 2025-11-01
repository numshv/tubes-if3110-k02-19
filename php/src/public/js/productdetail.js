document.addEventListener('DOMContentLoaded', () => {
    const toggleButtons = document.querySelectorAll('.expand-toggle');

    toggleButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetId = button.dataset.target;
            const contentElement = document.getElementById(targetId);
            
            if (contentElement) {
                const parentSection = contentElement.closest('.expandable-section');
                
                if (parentSection) {
                    parentSection.classList.toggle('expanded');
                    
                    if (parentSection.classList.contains('expanded')) {
                        button.textContent = 'Sembunyikan';
                    } else {
                        button.textContent = 'Lihat Selengkapnya';
                    }
                }
            }
        });

        checkInitialHeight(button); 
    });

    function checkInitialHeight(button) {
        const targetId = button.dataset.target;
        const contentElement = document.getElementById(targetId);
        if (contentElement) {
            if (contentElement.scrollHeight <= contentElement.offsetHeight) {
                button.style.display = 'none'; 
            }
        }
    }
    
    const addToCartForm = document.getElementById('add-to-cart-form');

    if (addToCartForm) {
        addToCartForm.addEventListener('submit', (event) => {
            const submitButton = addToCartForm.querySelector('.add-to-cart-box');
            if (submitButton && submitButton.classList.contains('requires-login')) {
                return; 
            }

            event.preventDefault(); 
            showLoading(); 

            const formData = new FormData(addToCartForm);
            
            const xhr = new XMLHttpRequest();
            xhr.open("POST", addToCartForm.action);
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
                            showToast(result.message || 'Berhasil!', 'success');
                            
                            const cartBadge = document.querySelector('.navbar-cart-badge');
                            if (cartBadge) {
                                if (typeof result.new_cart_count !== 'undefined') {
                                     if (result.new_cart_count > 99) {
                                        cartBadge.textContent = '99+';
                                     } else if (result.new_cart_count > 0) {
                                        cartBadge.textContent = result.new_cart_count;
                                     } else {
                                        cartBadge.textContent = '';
                                     }
                                }
                            }
                        } else {
                            showToast(result.message || 'Gagal menambahkan ke keranjang.', 'error');
                        }

                    } catch (e) {
                        console.error('Add to cart JSON parse error:', e);
                        console.error('Response text:', xhr.responseText);
                        showToast('Terjadi kesalahan server.', 'error');
                    }
                }
            };
            
            xhr.onerror = function() {
                hideLoading();
                showToast('Terjadi kesalahan koneksi.', 'error');
            };

            xhr.send(formData);
        });
    }
});