let currentPage = 1;
let totalPages = 1;
let currentImageIndex = 0;
let currentImages = [];

document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, productId:', productId);
  
  if (!productId) {
    showToast('Product ID tidak valid', 'error');
    return;
  }

  loadReviews(1);

  document.getElementById('prev-btn').addEventListener('click', () => {
    if (currentPage > 1) {
      loadReviews(currentPage - 1);
    }
  });

  document.getElementById('next-btn').addEventListener('click', () => {
    if (currentPage < totalPages) {
      loadReviews(currentPage + 1);
    }
  });

  document.getElementById('close-image-modal').addEventListener('click', closeImageModal);
  document.getElementById('prev-image').addEventListener('click', () => navigateImage(-1));
  document.getElementById('next-image').addEventListener('click', () => navigateImage(1));
  document.getElementById('image-modal').addEventListener('click', (e) => {
    if (e.target.id === 'image-modal') closeImageModal();
  });
});

async function loadReviews(page) {
  const loadingState = document.getElementById('loading-state');
  const emptyState = document.getElementById('empty-state');
  const reviewsContainer = document.getElementById('reviews-container');
  const reviewsList = document.getElementById('reviews-list');

  console.log('loadReviews called with page:', page, 'productId:', productId);

  loadingState.style.display = 'flex';
  emptyState.style.display = 'none';
  reviewsContainer.style.display = 'none';

  try {
    const url = `/api/seller/reviews?product_id=${productId}&page=${page}`;
    console.log('Fetching:', url);
    
    const response = await fetch(url);
    console.log('Response status:', response.status);
    
    const data = await response.json();
    console.log('Response data:', data);

    if (data.status !== 'success') {
      throw new Error(data.message || 'Gagal memuat review');
    }

    const { reviews, pagination } = data.data;
    currentPage = pagination.current_page;
    totalPages = pagination.total_pages;

    if (reviews.length === 0) {
      loadingState.style.display = 'none';
      emptyState.style.display = 'flex';
      return;
    }

    reviewsList.innerHTML = reviews.map(review => renderReviewCard(review)).join('');
    
    reviews.forEach(review => {
      if (!review.seller_reply) {
          setupReplyForm(review.review_id);
      }
    });

    document.querySelectorAll('.review-image-thumb').forEach(img => {
      img.addEventListener('click', () => {
        const images = JSON.parse(img.dataset.images);
        const index = parseInt(img.dataset.index);
        openImageModal(images, index);
      });
    });

    document.getElementById('prev-btn').disabled = currentPage === 1;
    document.getElementById('next-btn').disabled = currentPage === totalPages;
    document.getElementById('page-info').textContent = `Halaman ${currentPage} dari ${totalPages}`;
    document.getElementById('pagination').style.display = totalPages > 1 ? 'flex' : 'none';

    loadingState.style.display = 'none';
    reviewsContainer.style.display = 'block';
  } catch (error) {
    console.error('Load reviews error:', error);
    showToast(error.message, 'error');
    loadingState.style.display = 'none';
  }
}

function renderReviewCard(review) {
  const stars = Array.from({ length: 5 }, (_, i) => 
      `<svg class="star ${i < review.rating ? '' : 'empty'}" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>`
  ).join('');

  const images = review.images && review.images.length > 0
    ? `<div class="review-images">
      ${review.images.map((img, idx) => 
        `<img src="${img}" alt="Review image ${idx + 1}" class="review-image-thumb" data-images='${JSON.stringify(review.images)}' data-index="${idx}">`
      ).join('')}
      </div>`
    : '';

  const adminReply = review.admin_reply
    ? `<div class="admin-reply">
        <div class="reply-header">
          <span class="reply-label">Balasan Admin</span>
          <span class="reply-date">${review.admin_reply_at_formatted}</span>
        </div>
        <p class="reply-text">${escapeHtml(review.admin_reply)}</p>
      </div>`
    : '';

  const sellerReply = review.seller_reply
    ? `<div class="seller-reply">
        <div class="reply-header">
          <span class="reply-label">Balasan Anda</span>
          <span class="reply-date">${review.seller_reply_at_formatted}</span>
        </div>
        <p class="reply-text">${escapeHtml(review.seller_reply)}</p>
        </div>`
    : `<div class="reply-form">
          <textarea 
            id="reply-${review.review_id}" 
            class="reply-input" 
            placeholder="Tulis balasan Anda..."
            maxlength="500"></textarea>
          <button 
            id="reply-btn-${review.review_id}" 
            class="reply-btn" 
            disabled>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Balas
          </button>
        </div>
        <div id="char-counter-${review.review_id}" class="char-counter">
          0 / 500
        </div>`;

  return `
    <div class="review-card ${review.is_hidden ? 'hidden' : ''}" data-review-id="${review.review_id}">
      <div class="review-header">
        <div class="reviewer-info">
          <h3 class="reviewer-name">
              ${escapeHtml(review.user_name)}
              ${review.is_hidden ? '<span class="hidden-badge">Disembunyikan Admin</span>' : ''}
          </h3>
          <p class="reviewer-meta">${review.created_at_formatted}</p>
        </div>
        <div class="rating-stars">${stars}</div>
      </div>
      ${review.review_text ? `<p class="review-text">${escapeHtml(review.review_text)}</p>` : ''}
      ${images}
      <div class="reply-section">
        ${adminReply}
        ${sellerReply}
      </div>
    </div>
  `;
}

function setupReplyForm(reviewId) {
  const textarea = document.getElementById(`reply-${reviewId}`);
  const button = document.getElementById(`reply-btn-${reviewId}`);
  const counter = document.getElementById(`char-counter-${reviewId}`);

  textarea.addEventListener('input', () => {
    const length = textarea.value.trim().length;
    counter.textContent = `${length} / 500`;
    counter.classList.toggle('error', length > 500);
    button.disabled = length < 10 || length > 500;
  });

  button.addEventListener('click', () => submitReply(reviewId));
}

async function submitReply(reviewId) {
  const textarea = document.getElementById(`reply-${reviewId}`);
  const button = document.getElementById(`reply-btn-${reviewId}`);
  const replyText = textarea.value.trim();

  if (replyText.length < 10 || replyText.length > 500) {
      showToast('Balasan harus 10-500 karakter', 'error');
      return;
  }

  button.disabled = true;
  button.innerHTML = `
      <div class="spinner" style="width: 18px; height: 18px; border-width: 2px;"></div>
      Mengirim...
  `;

  try {
    const formData = new FormData();
    formData.append('review_id', reviewId);
    formData.append('reply_text', replyText);

    const response = await fetch('/api/seller/reviews/reply', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (data.status !== 'success') {
      throw new Error(data.message || 'Gagal mengirim balasan');
    }

    showToast(data.message, 'success');
    loadReviews(currentPage);
  } catch (error) {
    console.error('Reply error:', error);
    showToast(error.message, 'error');
    button.disabled = false;
    button.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke-width="2" stroke-linecap="round"/>
      </svg>
      Reply
    `;
  }
}

function openImageModal(images, startIndex) {
  currentImages = images;
  currentImageIndex = startIndex;
  updateModalImage();
  document.getElementById('image-modal').style.display = 'flex';
}

function closeImageModal() {
  document.getElementById('image-modal').style.display = 'none';
}

function navigateImage(direction) {
  currentImageIndex += direction;
  if (currentImageIndex < 0) currentImageIndex = currentImages.length - 1;
  if (currentImageIndex >= currentImages.length) currentImageIndex = 0;
  updateModalImage();
}

function updateModalImage() {
  document.getElementById('modal-image').src = currentImages[currentImageIndex];
  document.getElementById('image-counter').textContent = `${currentImageIndex + 1} / ${currentImages.length}`;
  document.getElementById('prev-image').disabled = currentImages.length <= 1;
  document.getElementById('next-image').disabled = currentImages.length <= 1;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}
