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
        // checkInitialHeight(button); 
    });

    // Opsional: Fungsi untuk menyembunyikan tombol jika teksnya pendek
    /*
    function checkInitialHeight(button) {
        const targetId = button.dataset.target;
        const contentElement = document.getElementById(targetId);
        if (contentElement) {
            // Cek apakah tinggi scroll lebih besar dari tinggi offset
            if (contentElement.scrollHeight <= contentElement.offsetHeight) {
                button.style.display = 'none'; // Sembunyikan tombol jika tidak perlu
            }
        }
    }
    */
});