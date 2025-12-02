import { useState, useEffect, useCallback } from "react";
import { useToast } from "../context/ToastContext";

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const supported = "serviceWorker" in navigator && "PushManager" in window;
    setIsSupported(supported);

    if (supported) {
      checkSubscription();
    } else {
      setLoading(false);
    }
  }, []);

  const checkSubscription = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      setSubscription(sub);
      setIsSubscribed(!!sub);
    } catch (error) {
      console.error("Error checking subscription:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribe = useCallback(async () => {
    if (!isSupported) {
      showToast("Push notifications tidak didukung di browser ini", "error");
      return false;
    }

    try {
      setLoading(true);

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const response = await fetch("/api/push/vapid-public-key", {
        credentials: "include",
      });
      const { publicKey } = await response.json();

      const vapidKey = urlBase64ToUint8Array(publicKey);

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKey,
      });

      const saveResponse = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      if (saveResponse.ok) {
        setSubscription(sub);
        setIsSubscribed(true);
        showToast("Notifikasi berhasil diaktifkan", "success");
        return true;
      } else {
        throw new Error("Failed to save subscription");
      }
    } catch (error) {
      console.error("Error subscribing to push:", error);

      if (error.name === "NotAllowedError") {
        showToast(
          "Izin notifikasi ditolak. Mohon aktifkan di pengaturan browser.",
          "error"
        );
      } else {
        showToast("Gagal mengaktifkan notifikasi", "error");
      }
      return false;
    } finally {
      setLoading(false);
    }
  }, [isSupported, showToast]);

  const unsubscribe = useCallback(async () => {
    if (!subscription) return false;

    try {
      setLoading(true);

      await subscription.unsubscribe();

      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });

      setSubscription(null);
      setIsSubscribed(false);
      showToast("Notifikasi berhasil dinonaktifkan", "success");
      return true;
    } catch (error) {
      console.error("Error unsubscribing:", error);
      showToast("Gagal menonaktifkan notifikasi", "error");
      return false;
    } finally {
      setLoading(false);
    }
  }, [subscription, showToast]);

  return {
    isSupported,
    isSubscribed,
    loading,
    subscribe,
    unsubscribe,
  };
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
