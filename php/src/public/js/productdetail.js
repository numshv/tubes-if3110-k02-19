document.addEventListener('DOMContentLoaded', () => {
    // Temukan semua tombol expand/collapse
    const toggleButtons = document.querySelectorAll('.expand-toggle');

    toggleButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Dapatkan target ID dari atribut data-target
            const targetId = button.dataset.target;
            const contentElement = document.getElementById(targetId);
            
            if (contentElement) {
                // Dapatkan section induk
                const parentSection = contentElement.closest('.expandable-section');
                
                if (parentSection) {
                    // Toggle class 'expanded' pada section induk
                    parentSection.classList.toggle('expanded');
                    
                    // Ubah teks tombol
                    if (parentSection.classList.contains('expanded')) {
                        button.textContent = 'Sembunyikan';
                    } else {
                        button.textContent = 'Lihat Selengkapnya';
                    }
                }
            }
        });

        // Panggil fungsi untuk set state awal (jika perlu)
        checkInitialHeight(button); 
    });

    // Opsional: Fungsi untuk menyembunyikan tombol jika teksnya pendek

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
        addToCartForm.addEventListener('submit', async (event) => {
            // Check if the submit was triggered by a guest (which should open the modal)
            const submitButton = addToCartForm.querySelector('.add-to-cart-box');
            if (submitButton && submitButton.classList.contains('requires-login')) {
                // Let the modalTrigger.js handle it
                return; 
            }

            // If user is logged in, proceed with AJAX
            event.preventDefault(); // Stop the form from reloading the page
            showLoading(); // Show the global loading overlay

            const formData = new FormData(addToCartForm);

            try {
                const response = await fetch(addToCartForm.action, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        // Tell the server we expect a JSON response back
                        'Accept': 'application/json' 
                    }
                });

                const result = await response.json();

                if (response.ok && result.status === 'success') {
                    showToast(result.message || 'Berhasil!', 'success');
                    
                    // Update cart count in navbar
                    const cartBadge = document.querySelector('.navbar-cart-badge');
                    if (cartBadge) {
                        // This is a simple update; a better way would be to fetch the new count
                        // For now, let's just show the new count if the server sends it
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

            } catch (error) {
                console.error('Add to cart fetch error:', error);
                showToast('Terjadi kesalahan koneksi.', 'error');
            } finally {
                hideLoading();
            }
        });
    }
});