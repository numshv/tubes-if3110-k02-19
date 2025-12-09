function showLoading(id = "global-loading-overlay") {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.classList.add("show");
  }
}

function hideLoading(id = "global-loading-overlay") {
  const overlay = document.getElementById(id);
  if (overlay) {
    overlay.classList.remove("show");
  }
}

function showToast(message, type = "success", duration = 5000, title = null) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  if (!title) {
    title = type === "success" ? "Berhasil!" : "Gagal!";
  }

  let iconHtml =
    type === "success"
      ? '<img src="/public/assets/icons/check.svg" alt="Success" class="toast-icon">'
      : '<img src="/public/assets/icons/cross-white.svg" alt="Error" class="toast-icon">';

  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
        <div class="toast-sidebar"></div>
        <div class="toast-content">
            <div class="toast-icon-container">
                ${iconHtml}
            </div>
            <div class="toast-text">
                <p class="toast-title">${title}</p>
                <p class="toast-message">${message}</p>
            </div>
            <button class="toast-close-btn">
                <img src="/public/assets/icons/cross.svg" alt="Close" class="toast-close-icon">
            </button>
        </div>
    `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("show");
  }, 10);

  const removeToast = () => {
    toast.classList.remove("show");
    toast.addEventListener(
      "transitionend",
      () => {
        if (toast.parentNode === container) {
          container.removeChild(toast);
        }
      },
      { once: true }
    );
  };

  const timer = setTimeout(removeToast, duration);

  toast.querySelector(".toast-close-btn").addEventListener("click", () => {
    clearTimeout(timer);
    removeToast();
  });
}

// Register Service Worker for Push Notifications
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("Service Worker registered:", registration.scope);
      })
      .catch((error) => {
        console.log("Service Worker registration failed:", error);
      });
  });
}

/**
 * Subscribe to push notifications
 * Used for auto-subscribe on login
 */
async function subscribeToPushNotifications() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    console.warn("Push notifications not supported");
    return false;
  }

  try {
    // Wait for service worker to be ready
    const registration = await navigator.serviceWorker.ready;

    // Check if already subscribed
    let subscription = await registration.pushManager.getSubscription();

    // If not subscribed, create new subscription
    if (!subscription) {
      // Fetch VAPID public key from server
      const response = await fetch("/node/api/push/vapid-public-key");
      if (!response.ok) {
        throw new Error("Failed to fetch VAPID public key");
      }

      const { publicKey } = await response.json();

      // Subscribe to push notifications
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      console.log("✅ Created new push subscription");
    } else {
      console.log("ℹ️ Push subscription already exists");
    }

    // Send subscription to server
    const saveResponse = await fetch("/node/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription),
      credentials: "include",
    });

    if (!saveResponse.ok) {
      throw new Error("Failed to save push subscription to server");
    }

    console.log("✅ Push subscription saved to server");
    return true;
  } catch (error) {
    console.error("❌ Failed to subscribe to push notifications:", error);
    return false;
  }
}

/**
 * Helper function to convert VAPID key
 */
function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Make subscribeToPushNotifications available globally
window.subscribeToPushNotifications = subscribeToPushNotifications;

/**
 * DEBUGGING HELPERS
 * Call these from browser console if needed
 */

// Clear all service worker registrations
window.clearServiceWorkers = async function () {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (let registration of registrations) {
      await registration.unregister();
      console.log("Unregistered SW:", registration.scope);
    }
    console.log("✅ All service workers cleared. Refresh the page.");
  }
};

// Clear push subscription
window.clearPushSubscription = async function () {
  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await subscription.unsubscribe();
      console.log("✅ Push subscription cleared");
    } else {
      console.log("ℹ️ No push subscription found");
    }
  }
};

// Force service worker update
window.forceServiceWorkerUpdate = async function () {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (let registration of registrations) {
      await registration.update();
      console.log("Updated SW:", registration.scope);
    }
    console.log("✅ Service workers updated. Refresh the page.");
  }
};

console.log(
  "🛠️ Debug helpers available: clearServiceWorkers(), clearPushSubscription(), forceServiceWorkerUpdate()"
);
