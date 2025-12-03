const CACHE_NAME = "nimonspedia-cache-v1";

self.addEventListener("install", (event) => {
  console.log("Service Worker installed");
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  console.log("Service Worker activated");
  event.waitUntil(clients.claim());
});

self.addEventListener("push", (event) => {
  console.log("Push notification received");

  let data = {
    title: "Nimonspedia",
    body: "Anda memiliki notifikasi baru",
    icon: "/assets/icons/icon-192x192.png",
    badge: "/assets/icons/badge.png",
    data: {},
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      data = {
        ...data,
        ...payload,
      };
    } catch (e) {
      data.body = event.data.text();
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
    requireInteraction: data.type === "chat",
    actions: getActionsForType(data.type),
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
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
