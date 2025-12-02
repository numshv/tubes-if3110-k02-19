/**
 * Chat Notification Handler
 * Handles real-time unread count updates using Socket.io
 */
(function () {
  "use strict";

  // Check if user is logged in
  const chatBadge = document.getElementById("navbar-chat-badge");
  if (!chatBadge) return;

  let socket = null;
  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 5;

  // Load Socket.io from CDN if not already loaded
  function loadSocketIO(callback) {
    if (typeof io !== "undefined") {
      callback();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.socket.io/4.7.4/socket.io.min.js";
    script.onload = callback;
    script.onerror = function () {
      console.error("Failed to load Socket.io");
    };
    document.head.appendChild(script);
  }

  // Initialize socket connection
  function initSocket() {
    // First check session
    fetch("/api/session/check", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.authenticated) {
          console.log("User not authenticated, skipping socket connection");
          return;
        }

        connectSocket();
      })
      .catch((err) => {
        console.error("Error checking session:", err);
      });
  }

  // Connect to socket
  function connectSocket() {
    try {
      socket = io(window.location.origin, {
        withCredentials: true,
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: MAX_RECONNECT_ATTEMPTS,
      });

      socket.on("connect", function () {
        console.log("Chat notification socket connected");
        reconnectAttempts = 0;
      });

      socket.on("disconnect", function (reason) {
        console.log("Chat notification socket disconnected:", reason);
      });

      socket.on("connect_error", function (error) {
        console.error("Socket connection error:", error.message);
        reconnectAttempts++;
        if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          console.log("Max reconnection attempts reached");
        }
      });

      // Listen for unread count updates
      socket.on("chat:unread_count", function (data) {
        updateUnreadBadge(data.count);
      });

      // Listen for room updates (new messages)
      socket.on("chat:room_updated", function (data) {
        // Refresh unread count from server
        refreshUnreadCount();
      });
    } catch (error) {
      console.error("Error initializing socket:", error);
    }
  }

  // Update unread badge in navbar
  function updateUnreadBadge(count) {
    if (!chatBadge) return;

    if (count > 99) {
      chatBadge.textContent = "99+";
      chatBadge.style.display = "flex";
    } else if (count > 0) {
      chatBadge.textContent = count;
      chatBadge.style.display = "flex";
    } else {
      chatBadge.textContent = "";
      chatBadge.style.display = "none";
    }
  }

  // Refresh unread count from server
  function refreshUnreadCount() {
    fetch("/api/chat/unread-count", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.count !== undefined) {
          updateUnreadBadge(data.count);
        }
      })
      .catch((err) => {
        console.error("Error refreshing unread count:", err);
      });
  }

  // Initialize on DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      loadSocketIO(initSocket);
    });
  } else {
    loadSocketIO(initSocket);
  }

  // Expose refresh function globally
  window.refreshChatUnreadCount = refreshUnreadCount;
})();
