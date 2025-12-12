document.addEventListener("DOMContentLoaded", () => {
  const toggleButtons = document.querySelectorAll(".expand-toggle");

  toggleButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.target;
      const contentElement = document.getElementById(targetId);

      if (contentElement) {
        const parentSection = contentElement.closest(".expandable-section");

        if (parentSection) {
          parentSection.classList.toggle("expanded");

          if (parentSection.classList.contains("expanded")) {
            button.textContent = "Sembunyikan";
          } else {
            button.textContent = "Lihat Selengkapnya";
          }
        }
      }
    });

    checkInitialHeight(button);
    const productId = document.querySelector('input[name="product_id"]').value; // Ambil dari hidden input add-to-cart
    loadReviews(productId);
  });

  function checkInitialHeight(button) {
    const targetId = button.dataset.target;
    const contentElement = document.getElementById(targetId);
    if (contentElement) {
      if (contentElement.scrollHeight <= contentElement.offsetHeight) {
        button.style.display = "none";
      }
    }
  }

  const addToCartForm = document.getElementById("add-to-cart-form");

  if (addToCartForm) {
    addToCartForm.addEventListener("submit", (event) => {
      const submitButton = addToCartForm.querySelector(".add-to-cart-box");
      if (submitButton && submitButton.classList.contains("requires-login")) {
        return;
      }

      event.preventDefault();
      showLoading();

      const formData = new FormData(addToCartForm);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", addToCartForm.action);
      xhr.setRequestHeader("Accept", "application/json");

      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
          hideLoading();

          try {
            if (!xhr.responseText || xhr.responseText.trim() === "") {
              showToast("Response kosong dari server.", "error");
              return;
            }

            const result = JSON.parse(xhr.responseText);

            if (xhr.status === 200 && result.status === "success") {
              showToast(result.message || "Berhasil!", "success");

              const cartBadge = document.querySelector(".navbar-cart-badge");
              if (cartBadge) {
                if (typeof result.new_cart_count !== "undefined") {
                  if (result.new_cart_count > 99) {
                    cartBadge.textContent = "99+";
                  } else if (result.new_cart_count > 0) {
                    cartBadge.textContent = result.new_cart_count;
                  } else {
                    cartBadge.textContent = "";
                  }
                }
              }
            } else {
              showToast(
                result.message || "Gagal menambahkan ke keranjang.",
                "error"
              );
            }
          } catch (e) {
            console.error("Add to cart JSON parse error:", e);
            console.error("Response text:", xhr.responseText);
            showToast("Terjadi kesalahan server.", "error");
          }
        }
      };

      xhr.onerror = function () {
        hideLoading();
        showToast("Terjadi kesalahan koneksi.", "error");
      };
      xhr.send(formData);
    });
  }
});

let reviewPage = 1;
const renderedReviewIds = new Set();
function loadReviews(productId) {
  fetch(`/api/reviews/list?product_id=${productId}&page=${reviewPage}`)
    .then((res) => res.json())
    .then((data) => {
      if (data.status === "success") {
        renderReviewStats(data.data.stats);
        renderReviews(data.data.reviews);

        const loadMoreBtn = document.getElementById("load-more-reviews");
        if (data.data.has_more) {
          loadMoreBtn.style.display = "block";
          loadMoreBtn.onclick = () => {
            reviewPage++;
            loadReviews(productId);
          };
        } else {
          loadMoreBtn.style.display = "none";
        }
      }
    });
}

function renderReviewStats(stats) {
  if (!stats) return;
  const container = document.getElementById("review-stats-container");
  container.innerHTML = `
        <div class="rating-big">
            <span class="score">${parseFloat(stats.average_rating).toFixed(
              1
            )}</span>
            <span class="out-of">/ 5.0</span>
            <div class="total-count">(${stats.total_reviews} ulasan)</div>
        </div>
        `;
}

function renderReviews(reviews) {
  const list = document.getElementById("reviews-list");
  if ((!reviews || reviews.length === 0) && reviewPage === 1) {
    list.innerHTML = `
            <div class="empty-reviews-state" style="text-align: center; padding: 30px; background: #f9f9f9; border-radius: 8px; margin-top: 10px;">
                <p style="font-weight: 600; color: #40444E;">Belum ada ulasan untuk produk ini.</p>
                <span style="font-size: 13px; color: #999;">Jadilah yang pertama memberikan ulasan!</span>
            </div>
        `;
    return;
  }
  reviews.forEach((review) => {
    if (renderedReviewIds.has(review.review_id)) {
      return;
    }

    renderedReviewIds.add(review.review_id);
    const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);

    let imagesHtml = "";
    if (review.images && review.images.length > 0) {
      imagesHtml = '<div class="review-images">';
      review.images.forEach((img) => {
        imagesHtml += `<img src="${img}" class="review-img-thumb" onclick="window.open(this.src)">`;
      });
      imagesHtml += "</div>";
    }

    let sellerReplyHtml = "";
    if (review.seller_reply && review.seller_reply.trim() !== "") {
      sellerReplyHtml = `
        <div class="review-reply seller-reply">
          <div class="reply-header">
            <span class="reply-badge seller-badge">Balasan Penjual</span>
            <span class="reply-date">${review.seller_reply_at_formatted || ""}</span>
          </div>
          <p class="reply-text">${review.seller_reply}</p>
        </div>
      `;
    }

    let adminReplyHtml = "";
    if (review.admin_reply && review.admin_reply.trim() !== "") {
      adminReplyHtml = `
        <div class="review-reply admin-reply">
          <div class="reply-header">
            <span class="reply-badge admin-badge">Balasan Admin</span>
            <span class="reply-date">${review.admin_reply_at_formatted || ""}</span>
          </div>
          <p class="reply-text">${review.admin_reply}</p>
        </div>
      `;
    }

    const item = document.createElement("div");
    item.className = "review-item";
    item.innerHTML = `
            <div class="review-header">
                <span class="reviewer-name">${review.user_name}</span>
                <span class="review-date">${review.created_at_formatted}</span>
            </div>
            <div class="review-stars">${stars}</div>
            <p class="review-text">${review.review_text}</p>
            ${imagesHtml}
            ${sellerReplyHtml}
            ${adminReplyHtml}
        `;
    list.appendChild(item);
  });
}
function startChatWithStore(storeId) {
  if (!storeId) {
    showToast("Store ID tidak valid", "error");
    return;
  }

  showLoading();

  const formData = new FormData();
  formData.append("store_id", storeId);

  fetch("/api/chat/start", {
    method: "POST",
    body: formData,
    credentials: "include",
  })
    .then((response) => response.json())
    .then((data) => {
      hideLoading();
      if (data.success) {
        window.location.href =
          data.redirect_url || `/app/chat?store=${storeId}`;
      } else {
        showToast(data.error || "Gagal memulai chat", "error");
      }
    })
    .catch((error) => {
      hideLoading();
      console.error("Start chat error:", error);
      showToast("Terjadi kesalahan saat memulai chat", "error");
    });
}
