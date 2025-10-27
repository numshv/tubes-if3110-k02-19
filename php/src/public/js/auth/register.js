document.addEventListener('DOMContentLoaded', function() {
  const toggleRole = document.getElementById('register-toggle');
  const buyerButton = document.getElementById('buyer-button');
  const sellerButton = document.getElementById('seller-button');

  const buyerInputForm = document.getElementById('register-buyer-form');
  const sellerInputForm = document.getElementById('register-seller-form');

  sellerInputForm.style.display = 'none';

  buyerButton.addEventListener('click', function() {
    if (this.classList.contains('inactive')) {
      toggleRole.classList.remove('seller-active');
      toggleRole.classList.add('buyer-active');
      buyerButton.classList.remove('inactive');
      buyerButton.classList.add('active');
      sellerButton.classList.remove('active');
      sellerButton.classList.add('inactive');
      buyerInputForm.style.display = 'flex';
      sellerInputForm.style.display = 'none';
    }
  });

  sellerButton.addEventListener('click', function() {
    if (this.classList.contains('inactive')) {
      toggleRole.classList.remove('buyer-active');
      toggleRole.classList.add('seller-active');
      sellerButton.classList.remove('inactive');
      sellerButton.classList.add('active');
      buyerButton.classList.remove('active');
      buyerButton.classList.add('inactive');
      buyerInputForm.style.display = 'none';
      sellerInputForm.style.display = 'flex';
      
      // Initialize Quill after the form is visible
      setTimeout(initializeQuill, 100);
    }
  });

  function setupPasswordToggle(passwordInputId, toggleIconSelector) {
    const passwordInput = document.getElementById(passwordInputId);
    const toggleIcon = document.querySelector(toggleIconSelector);
    
    if (passwordInput && toggleIcon) {
      toggleIcon.style.cursor = 'pointer';
      
      toggleIcon.addEventListener('click', function() {
        if (passwordInput.type === 'password') {
          passwordInput.type = 'text';
          toggleIcon.src = '../../public/assets/icons/eye-closed.svg';
          toggleIcon.alt = 'hide password';
        } else {
          passwordInput.type = 'password';
          toggleIcon.src = '../../public/assets/icons/eye.svg';
          toggleIcon.alt = 'show password';
        }
      });
    }
  }

  setupPasswordToggle('register-buyer-password', '.buyer-password .password img');
  setupPasswordToggle('register-buyer-confirm-password', '.buyer-confirm-password .password img');
  
  setupPasswordToggle('register-seller-password', '.seller-password .password img');
  setupPasswordToggle('register-seller-confirm-password', '.seller-confirm-password .password img');

  // Initialize Quill editor only when seller form is visible
  let quill = null;
  
  function initializeQuill() {
    if (!quill) {
      const quillOptions = {
        placeholder: 'Masukkan deskripsi toko...',
        theme: 'snow',
        modules: {
          toolbar: [
            ['bold', 'italic', 'underline'],
            ['link'],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            ['clean']
          ]
        }
      };

      quill = new Quill('#register-seller-deskripsi-toko', quillOptions);
      
      const hiddenDeskripsiToko = document.getElementById('hidden-deskripsi-toko');
      
      // Update hidden textarea when content changes
      quill.on('text-change', function() {
        hiddenDeskripsiToko.value = quill.root.innerHTML;
      });
    }
  }

  // Initialize Quill when seller button is clicked
  sellerButton.addEventListener('click', function() {
    if (this.classList.contains('inactive')) {
      toggleRole.classList.remove('buyer-active');
      toggleRole.classList.add('seller-active');
      sellerButton.classList.remove('inactive');
      sellerButton.classList.add('active');
      buyerButton.classList.remove('active');
      buyerButton.classList.add('inactive');
      buyerInputForm.style.display = 'none';
      sellerInputForm.style.display = 'flex';
      
      // Initialize Quill after the form is visible
      setTimeout(initializeQuill, 100);
    }
  });

  // Handle seller form submission
  const sellerForm = document.getElementById('register-seller-form');
  const sellerSubmitBtn = document.getElementById('register-seller-button');
  
  if (sellerSubmitBtn) {
    sellerSubmitBtn.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Update hidden textarea with Quill content before validation
      if (quill) {
        const hiddenDeskripsiToko = document.getElementById('hidden-deskripsi-toko');
        hiddenDeskripsiToko.value = quill.root.innerHTML;
      }
      
      // Get form values
      const nama = document.getElementById('register-seller-nama').value;
      const email = document.getElementById('register-seller-email').value;
      const password = document.getElementById('register-seller-password').value;
      const confirmPassword = document.getElementById('register-seller-confirm-password').value;
      const namaToko = document.getElementById('register-seller-nama-toko').value;
      const deskripsiToko = document.getElementById('hidden-deskripsi-toko').value;
      const gambarToko = document.getElementById('register-seller-gambar-toko').files[0];
      
      // Basic validation
      if (!nama || !email || !password || !confirmPassword || !namaToko || !deskripsiToko || !gambarToko) {
        alert('Please fill in all fields');
        return;
      }
      
      // Check if passwords match
      if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
      }
      
      // Check password strength
      if (password.length < 6) {
        alert('Password must be at least 6 characters long');
        return;
      }
      
      // If validation passes, submit the form
      sellerForm.submit();
    });
  }

  // Buyer form validation (existing code)
  const buyerForm = document.getElementById('register-buyer-form');
  const buyerSubmitBtn = document.getElementById('register-buyer-button');
  
  if (buyerSubmitBtn) {
    buyerSubmitBtn.addEventListener('click', function(e) {
      e.preventDefault();
      
      const nama = document.getElementById('register-buyer-nama').value;
      const email = document.getElementById('register-buyer-email').value;
      const password = document.getElementById('register-buyer-password').value;
      const confirmPassword = document.getElementById('register-buyer-confirm-password').value;
      
      if (!nama || !email || !password || !confirmPassword) {
        alert('Please fill in all fields');
        return;
      }
      
      if (password !== confirmPassword) {
        alert('Passwords do not match');
        return;
      }
      
      if (password.length < 6) {
        alert('Password must be at least 6 characters long');
        return;
      }
      
      buyerForm.submit();
    });
  }

  
  
});