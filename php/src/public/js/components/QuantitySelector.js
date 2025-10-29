document.addEventListener('DOMContentLoaded', () => {
    const selectors = document.querySelectorAll('.quantity-selector');

    selectors.forEach(selector => {
        const max = parseInt(selector.dataset.max, 10);
        const valueEl = document.getElementById(selector.dataset.valueId);
        const minusBtn = document.getElementById(selector.dataset.minusId);
        const plusBtn = document.getElementById(selector.dataset.plusId);
        const inputEl = selector.dataset.inputId ? document.getElementById(selector.dataset.inputId) : null;
        const updateSelector = (newValue) => {
            const currentValue = Math.max(1, Math.min(newValue, max));
            valueEl.textContent = currentValue;
            
            if (inputEl) {
                inputEl.value = currentValue;
            }
            
            minusBtn.disabled = (currentValue <= 1);
            plusBtn.disabled = (currentValue >= max);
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