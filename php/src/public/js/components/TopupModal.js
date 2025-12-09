document.addEventListener("DOMContentLoaded", async () => {
  let clientKey = "";
  try {
    const response = await fetch("/api/payment/client-key");
    const data = await response.json();
    if (data.status === "success" && data.client_key) {
      clientKey = data.client_key;
    }
  } catch (error) {
    console.warn("Failed to load client key from backend, using fallback");
  }

  const midtransScript = document.createElement("script");
  midtransScript.src = "https://app.sandbox.midtrans.com/snap/snap.js";
  midtransScript.setAttribute("data-client-key", clientKey);
  document.head.appendChild(midtransScript);

  const triggerButton = document.getElementById("top-up-button");
  const modalId = "topup-modal";
  const modal = document.getElementById(modalId);
  const overlay = document.getElementById(modalId + "-overlay");
  const closeBtn = modal ? modal.querySelector(".modal-close-btn") : null;
  const amountDisplayInput = document.getElementById(
    modalId + "-amount-display"
  );
  const amountHiddenInput = document.getElementById(modalId + "-amount-input");
  const clearBtn = document.getElementById(modalId + "-clear-btn");
  const presetButtons = modal
    ? modal.querySelectorAll(".preset-amount-btn")
    : [];
  const submitBtn = document.getElementById(modalId + "-submit-btn");
  const form = document.getElementById(modalId + "-form");

  if (!triggerButton || !modal) return;

  const formatCurrencyForDisplay = (value) => {
    return value > 0 ? new Intl.NumberFormat("id-ID").format(value) : "";
  };

  const updateAmountState = (numericValue) => {
    numericValue = parseInt(numericValue, 10) || 0;
    amountHiddenInput.value = numericValue;
    submitBtn.disabled = numericValue < 10000;
  };

  const resetModal = () => {
    amountDisplayInput.value = "";
    updateAmountState(0);
    presetButtons.forEach((btn) => btn.classList.remove("selected"));
  };

  const showModal = () => {
    resetModal();
    modal.classList.add("show");
    overlay.classList.add("show");
  };

  const hideModal = () => {
    modal.classList.remove("show");
    overlay.classList.remove("show");
  };

  triggerButton.addEventListener("click", showModal);
  if (closeBtn) closeBtn.addEventListener("click", hideModal);
  if (overlay) overlay.addEventListener("click", hideModal);
  if (clearBtn) clearBtn.addEventListener("click", resetModal);

  amountDisplayInput.addEventListener("input", (e) => {
    let value = e.target.value.replace(/[^0-9]/g, "");
    const numericValue = parseInt(value, 10) || 0;
    e.target.value = formatCurrencyForDisplay(numericValue);
    updateAmountState(numericValue);
    presetButtons.forEach((btn) => btn.classList.remove("selected"));
  });

  presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const amount = parseInt(button.dataset.amount, 10);
      presetButtons.forEach((btn) => btn.classList.remove("selected"));
      button.classList.add("selected");
      amountDisplayInput.value = formatCurrencyForDisplay(amount);
      updateAmountState(amount);
    });
  });
  const syncPaymentStatus = async (orderId) => {
    try {
      const response = await fetch(`/api/payment/status?order_id=${orderId}`);
      const data = await response.json();

      if (
        data.status === "success" ||
        data.transaction_status === "settlement"
      ) {
        showToast(
          "Saldo telah berhasil ditambahkan",
          "success",
          3000,
          "Pembayaran Berhasil!"
        );
        hideModal();
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        showToast(
          `Status pembayaran: ${data.transaction_status}`,
          "warning",
          3000,
          "Status Pembayaran"
        );
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    } catch (error) {
      console.error("Gagal sinkronisasi status:", error);
      showToast(
        "Silakan refresh halaman untuk melihat saldo terbaru",
        "warning",
        3000,
        "Pembayaran Selesai"
      );
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const amount = parseInt(amountHiddenInput.value, 10);
    if (amount < 10000) {
      showToast(
        "Minimum top-up adalah Rp 10.000",
        "error",
        3000,
        "Jumlah Tidak Valid"
      );
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";

    try {
      const response = await fetch("/api/payment/create-topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amount }),
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server error: Respon bukan JSON.");
      }

      const result = await response.json();

      if (result.status === "success" && result.snap_token) {
        const myOrderId = result.order_id;

        window.snap.pay(result.snap_token, {
          onSuccess: function (result) {
            console.log("Payment success trigger from Snap");
            submitBtn.textContent = "Verifying...";

            syncPaymentStatus(myOrderId);
          },
          onPending: function (result) {
            console.log("Payment pending trigger from Snap");
            showToast(
              "Silakan selesaikan pembayaran Anda",
              "warning",
              3000,
              "Pembayaran Pending"
            );
            hideModal();
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          },
          onError: function (result) {
            showToast(
              "Pembayaran gagal. Silakan coba lagi",
              "error",
              3000,
              "Pembayaran Gagal"
            );
            submitBtn.disabled = false;
            submitBtn.textContent = "Top Up";
          },
          onClose: function () {
            showToast(
              "Anda menutup popup sebelum menyelesaikan pembayaran",
              "warning",
              3000,
              "Pembayaran Dibatalkan"
            );
            submitBtn.disabled = false;
            submitBtn.textContent = "Top Up";
          },
        });
      } else {
        throw new Error(result.message || "Gagal mendapatkan token pembayaran");
      }
    } catch (error) {
      console.error("Error:", error);
      showToast(
        error.message || "Terjadi kesalahan. Silakan coba lagi",
        "error",
        3000,
        "Error"
      );
      submitBtn.disabled = false;
      submitBtn.textContent = "Top Up";
    }
  });
});
