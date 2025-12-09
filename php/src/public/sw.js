const CACHE_NAME = "nimonspedia-cache-v1";
const SW_VERSION = "2.0.0"; // Increment this to force update

console.log(`[SW ${SW_VERSION}] Service Worker script loaded`);

self.addEventListener("install", (event) => {
  console.log(`[SW ${SW_VERSION}] Installing...`);
  // Force immediate activation
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log(`[SW ${SW_VERSION}] Activating...`);
  event.waitUntil(
    (async () => {
      // Clear old caches
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log(`[SW ${SW_VERSION}] Deleting old cache:`, name);
            return caches.delete(name);
          }
        })
      );

      // Take control of all clients immediately
      await clients.claim();
      console.log(`[SW ${SW_VERSION}] Activated and claimed clients`);
    })()
  );
});

self.addEventListener("push", (event) => {
  console.log("Push notification received");

  const defaultData = {
    title: "Nimonspedia",
    body: "Anda memiliki notifikasi baru",
    icon: "/assets/icons/icon-192x192.png",
    badge: "/assets/icons/badge.png",
    data: {},
  };

  event.waitUntil(
    (async () => {
      let data = { ...defaultData };

      if (event.data) {
        try {
          // coba parse JSON dulu
          const payload = event.data.json();
          data = { ...data, ...payload };
        } catch (e) {
          // kalau bukan JSON, ambil text (await!)
          try {
            const text = await event.data.text();
            // jika text bisa di-parse jadi JSON, coba lagi
            try {
              const maybeJson = JSON.parse(text);
              data = { ...data, ...maybeJson };
            } catch {
              // treat as simple string body
              data.body = text;
            }
          } catch (errText) {
            console.warn("Failed to read event.data.text():", errText);
          }
        }
      }

      const options = {
        body: data.body,
        icon: data.icon || "/assets/icons/icon-192x192.png",
        badge: data.badge || "/assets/icons/badge.png",
        vibrate: [100, 50, 100],
        data: data.data || {},
        tag: data.tag || "default",
        renotify: true,
        requireInteraction: true,
        actions: getActionsForType(data.type),
      };

      console.log(
        "Showing notification with title:",
        data.title,
        "options:",
        options
      );
      try {
        await self.registration.showNotification(data.title, options);
        console.log("✅ Notification shown");
      } catch (err) {
        console.error("❌ Notification error:", err);
      }
    })()
  );
});

// Get notification
function getActionsForType(type) {
  switch (type) {
    case "chat":
      return [
        { action: "reply", title: "Balas" },
        { action: "dismiss", title: "Tutup" },
      ];
    case "order":
      return [
        { action: "view", title: "Lihat" },
        { action: "dismiss", title: "Tutup" },
      ];
    case "auction":
      return [
        { action: "bid", title: "Bid" },
        { action: "view", title: "Lihat" },
      ];
    default:
      return [];
  }
}

self.addEventListener("notificationclick", (event) => {
  console.log("Notification clicked:", event.action);

  event.notification.close();

  const data = event.notification.data || {};
  let url = "/";

  if (event.action === "dismiss") {
    return;
  }

  if (data.url) {
    url = data.url;
  } else if (data.type === "chat") {
    url = `/app/chat?store=${data.storeId}&buyer=${data.buyerId}`;
  } else if (data.type === "order") {
    url = `/order-history?order=${data.orderId}`;
  } else if (data.type === "auction") {
    url = `/app/auction/${data.auctionId}`;
  }

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && "focus" in client) {
            client.navigate(url);
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

self.addEventListener("notificationclose", (event) => {
  console.log("Notification closed");
});

self.addEventListener("sync", (event) => {
  if (event.tag === "send-message") {
    event.waitUntil(sendPendingMessages());
  }
});

async function sendPendingMessages() {
  console.log("Sending pending messages...");
}
