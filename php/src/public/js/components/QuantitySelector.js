document.addEventListener('DOMContentLoaded', () => {
    const selectors = document.querySelectorAll('.quantity-selector');

    selectors.forEach(selector => {
        const max = parseInt(selector.dataset.max, 10);
        const min = parseInt(selector.dataset.min, 10);
        const valueEl = document.getElementById(selector.dataset.valueId);
        const minusBtn = document.getElementById(selector.dataset.minusId);
        const plusBtn = document.getElementById(selector.dataset.plusId);
        const inputEl = selector.dataset.inputId ? document.getElementById(selector.dataset.inputId) : null;
        
        const cartItem = selector.closest('.cart-item');
        const isOverstocked = cartItem ? cartItem.classList.contains('overstocked') : false;
        
        const updateSelector = (newValue) => {
            let currentValue;
            
            if (isOverstocked) {
                currentValue = Math.max(1, newValue);
            } else {
                currentValue = Math.max(1, Math.min(newValue, max));
            }
            
            valueEl.textContent = currentValue;
            
            if (inputEl) {
                inputEl.value = currentValue;
            }
            
            minusBtn.disabled = (currentValue <= 1 || currentValue <= min);
            
            if (isOverstocked) {
                plusBtn.disabled = true;
            } else {
                plusBtn.disabled = (currentValue >= max);
            }
        };

        minusBtn.addEventListener('click', () => {
            const currentValue = parseInt(valueEl.textContent, 10);
            updateSelector(currentValue - 1);
        });

        plusBtn.addEventListener('click', () => {
            const currentValue = parseInt(valueEl.textContent, 10);
            updateSelector(currentValue + 1);
        });

        updateSelector(parseInt(valueEl.textContent, 10));
    });
});