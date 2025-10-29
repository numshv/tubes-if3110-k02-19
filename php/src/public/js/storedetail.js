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
});