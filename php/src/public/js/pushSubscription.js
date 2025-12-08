/**
 * Auto-subscribe to push notifications after login
 */
(function () {
  // Only run on pages after login (not on login/register pages)
  const isAuthPage =
    window.location.pathname.includes("/login") ||
    window.location.pathname.includes("/register");

  if (isAuthPage) {
    return;
  }

  // Wait for page load and service worker registration
  window.addEventListener("load", async () => {
    // Check if user is logged in by checking session
    try {
      const response = await fetch("/api/session/check", {
        credentials: "include",
      });

      if (!response.ok) {
        return;
      }

      const data = await response.json();
      if (!data.authenticated) {
        return;
      }

      // User is logged in, try to subscribe
      await subscribeUserToPush();
    } catch (error) {
      console.log("Auto-subscribe check failed:", error);
    }
  });

  async function subscribeUserToPush() {
    // Check if push notifications are supported
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      console.log("Push notifications not supported");
      return;
    }

    // Check if already subscribed
    try {
      const registration = await navigator.serviceWorker.ready;
      const existingSubscription =
        await registration.pushManager.getSubscription();

      if (existingSubscription) {
        console.log("Already subscribed to push");
        // Verify subscription is in database
        await verifySubscription(existingSubscription);
        return;
      }
    } catch (error) {
      console.log("Error checking existing subscription:", error);
    }

    // Check permission
    if (Notification.permission === "denied") {
      console.log("Push notification permission denied");
      return;
    }

    // If permission is default, don't auto-request (let user do it manually in profile)
    if (Notification.permission === "default") {
      console.log("Push notification permission not yet requested");
      return;
    }

    // Permission is granted, subscribe
    if (Notification.permission === "granted") {
      await createSubscription();
    }
  }

  async function createSubscription() {
    try {
      // Get VAPID public key
      const keyResponse = await fetch("/api/push/vapid-public-key");
      if (!keyResponse.ok) {
        console.log("Failed to get VAPID key");
        return;
      }

      const { publicKey } = await keyResponse.json();
      if (!publicKey) {
        console.log("No VAPID public key available");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      // Send subscription to server
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(subscription),
      });

      if (response.ok) {
        console.log("Successfully subscribed to push notifications");
      }
    } catch (error) {
      console.log("Error creating push subscription:", error);
    }
  }

  async function verifySubscription(subscription) {
    try {
      // Send subscription to server to ensure it's in database
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(subscription),
      });
    } catch (error) {
      console.log("Error verifying subscription:", error);
    }
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
})();
