import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (isAuthenticated && !socket) {
      connectSocket();
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [isAuthenticated]);

  const connectSocket = useCallback(() => {
    setConnecting(true);

    const newSocket = io(window.location.origin, {
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    newSocket.on("connect", () => {
      console.log("Socket connected");
      setConnected(true);
      setConnecting(false);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
      setConnected(false);
      if (reason === "io server disconnect") {
        newSocket.connect();
      }
    });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      setConnecting(false);
      setConnected(false);

      if (
        error.message === "No session cookie found" ||
        error.message === "Invalid or expired session"
      ) {
        showToast("Sesi Anda telah berakhir. Silakan login kembali.", "error");
        window.location.href = "/login";
      }
    });

    newSocket.on("chat:feature_disabled", (data) => {
      showToast(data.message || "Fitur chat tidak tersedia", "warning");
    });

    setSocket(newSocket);
  }, [showToast]);

  const value = {
    socket,
    connected,
    connecting,
    connectionStatus: connecting
      ? "connecting"
      : connected
      ? "connected"
      : "disconnected",
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
