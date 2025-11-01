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
            // For overstocked items: allow any value >= 1 (no max constraint)
            // For normal items: enforce max constraint
            let currentValue;
            
            if (isOverstocked) {
                // Only enforce minimum of 1, no maximum
                currentValue = Math.max(1, newValue);
            } else {
                // Normal behavior: enforce both min and max
                currentValue = Math.max(1, Math.min(newValue, max));
            }
            
            valueEl.textContent = currentValue;
            
            if (inputEl) {
                inputEl.value = currentValue;
            }
            
            // Update button states
            minusBtn.disabled = (currentValue <= 1 || currentValue <= min);
            
            // For overstocked items: plus is always disabled
            // For normal items: disable when reaching max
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

        // Initialize
        updateSelector(parseInt(valueEl.textContent, 10));
    });
});