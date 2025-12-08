import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useToast } from "../context/ToastContext";
import ChatSidebar from "../components/chat/ChatSidebar";
import ChatRoom from "../components/chat/ChatRoom";
import ConnectionStatus from "../components/common/ConnectionStatus";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function ChatPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { socket, connected, connectionStatus } = useSocket();
  const { showToast } = useToast();

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [featureEnabled, setFeatureEnabled] = useState(true);
  const [featureDisabledReason, setFeatureDisabledReason] = useState("");
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [messageCursor, setMessageCursor] = useState(null);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [showSidebar, setShowSidebar] = useState(true);

  const storeIdParam = searchParams.get("store");
  const buyerIdParam = searchParams.get("buyer");

  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = "/login";
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    const checkFeatureStatus = async () => {
      try {
        const response = await fetch("/api/chat/feature-status", {
          credentials: "include",
        });
        const data = await response.json();

        if (!data.enabled) {
          setFeatureEnabled(false);
          setFeatureDisabledReason(data.reason);
          navigate("/feature-disabled", {
            state: { reason: data.reason, isGlobal: data.isGlobal },
          });
        }
      } catch (error) {
        console.error("Error checking feature status:", error);
      }
    };

    if (isAuthenticated) {
      checkFeatureStatus();
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!socket) return;

    socket.emit("chat:get_rooms", { page: 1, limit: 50 });

    const handleRooms = (data) => {
      setRooms(data.rooms || []);
      setLoadingRooms(false);
    };

    const handleNewMessage = (message) => {
      setMessages((prev) => {
        if (prev.some((m) => m.message_id === message.message_id)) {
          return prev;
        }
        return [...prev, message];
      });
    };

    const handleRoomUpdated = (data) => {
      setRooms((prev) => {
        const updated = prev.map((room) => {
          if (
            room.store_id === data.storeId &&
            room.buyer_id === data.buyerId
          ) {
            const isFromMe = data.lastMessage.sender_id === user?.userId;
            const isCurrentRoom =
              selectedRoom?.store_id === data.storeId &&
              selectedRoom?.buyer_id === data.buyerId;

            return {
              ...room,
              last_message: data.lastMessage.content,
              last_message_type: data.lastMessage.message_type,
              last_message_at: data.lastMessage.created_at,
              unread_count:
                isFromMe || isCurrentRoom
                  ? room.unread_count
                  : (room.unread_count || 0) + 1,
            };
          }
          return room;
        });

        return updated.sort(
          (a, b) =>
            new Date(b.last_message_at || 0) - new Date(a.last_message_at || 0)
        );
      });
    };

    socket.on("chat:rooms", handleRooms);
    socket.on("chat:new_message", handleNewMessage);
    socket.on("chat:room_updated", handleRoomUpdated);

    return () => {
      socket.off("chat:rooms", handleRooms);
      socket.off("chat:new_message", handleNewMessage);
      socket.off("chat:room_updated", handleRoomUpdated);
    };
  }, [socket, user?.userId, selectedRoom]);

  useEffect(() => {
    if (!socket) return;
    const handleMessagesRead = ({ readerId, storeId, buyerId }) => {
      if (readerId !== user?.userId) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (
              msg.store_id === storeId &&
              msg.buyer_id === buyerId &&
              msg.sender_id === user?.userId
            ) {
              return { ...msg, is_read: true, is_delivered: true };
            }
            return msg;
          })
        );
      }
    };

    const handleMessagesDelivered = ({ messageIds }) => {
      if (messageIds && messageIds.length > 0) {
        setMessages((prev) =>
          prev.map((msg) => {
            if (
              messageIds.includes(msg.message_id) &&
              msg.sender_id === user?.userId
            ) {
              return { ...msg, is_delivered: true };
            }
            return msg;
          })
        );
      }
    };

    const handleMessages = (data) => {
      if (data.messages) {
        setMessages((prev) => {
          if (data.isLoadMore) {
            const existingIds = new Set(prev.map((m) => m.message_id));
            const newMessages = data.messages.filter(
              (m) => !existingIds.has(m.message_id)
            );
            return [...newMessages, ...prev];
          } else {
            return data.messages;
          }
        });
        setHasMoreMessages(data.hasMore);
        setMessageCursor(data.nextCursor);
      }
      setLoadingMessages(false);
    };

    const handleJoined = ({ roomInfo }) => {
      setSelectedRoom(roomInfo);
      if (isMobileView) {
        setShowSidebar(false);
      }
    };

    const handleFeatureDisabled = ({ message, isGlobal }) => {
      setFeatureEnabled(false);
      setFeatureDisabledReason(message);
      showToast(message, "warning");
    };

    const handleError = ({ message }) => {
      showToast(message, "error");
    };
    socket.on("chat:messages_read", handleMessagesRead);
    socket.on("chat:messages_delivered", handleMessagesDelivered);
    socket.on("chat:messages", handleMessages);
    socket.on("chat:joined", handleJoined);
    socket.on("chat:feature_disabled", handleFeatureDisabled);
    socket.on("chat:error", handleError);

    return () => {
      socket.off("chat:messages_read", handleMessagesRead);
      socket.off("chat:messages_delivered", handleMessagesDelivered);
      socket.off("chat:messages", handleMessages);
      socket.off("chat:joined", handleJoined);
      socket.off("chat:feature_disabled", handleFeatureDisabled);
      socket.off("chat:error", handleError);
    };
  }, [socket, user?.userId, isMobileView, showToast]);
  useEffect(() => {
    if (storeIdParam && buyerIdParam && socket && connected && !loadingRooms) {
      const storeId = parseInt(storeIdParam);
      const buyerId = parseInt(buyerIdParam);

      if (storeId && buyerId) {
        if (
          selectedRoom?.store_id !== storeId ||
          selectedRoom?.buyer_id !== buyerId
        ) {
          console.log("Opening chat from URL params:", { storeId, buyerId });
          handleSelectRoom(storeId, buyerId);
        }
      }
    }
  }, [storeIdParam, buyerIdParam, socket, connected, loadingRooms, rooms]);

  const handleSelectRoom = useCallback(
    (storeId, buyerId) => {
      if (!socket) return;

      if (selectedRoom) {
        socket.emit("chat:leave", {
          storeId: selectedRoom.store_id,
          buyerId: selectedRoom.buyer_id,
        });
      }

      setMessages([]);
      setMessageCursor(null);
      setHasMoreMessages(false);
      setLoadingMessages(true);

      socket.emit("chat:join", { storeId, buyerId });

      socket.emit("chat:get_messages", { storeId, buyerId, limit: 50 });

      setSearchParams({ store: storeId, buyer: buyerId });

      socket.emit("chat:read", { storeId, buyerId });

      setRooms((prev) =>
        prev.map((room) =>
          room.store_id === storeId && room.buyer_id === buyerId
            ? { ...room, unread_count: 0 }
            : room
        )
      );
    },
    [socket, selectedRoom, setSearchParams]
  );

  const handleLoadMoreMessages = useCallback(() => {
    if (!socket || !selectedRoom || !hasMoreMessages || loadingMessages) return;

    setLoadingMessages(true);
    socket.emit("chat:get_messages", {
      storeId: selectedRoom.store_id,
      buyerId: selectedRoom.buyer_id,
      cursor: messageCursor,
      limit: 50,
    });
  }, [socket, selectedRoom, hasMoreMessages, loadingMessages, messageCursor]);
  const handleBackToList = useCallback(() => {
    if (selectedRoom && socket) {
      socket.emit("chat:leave", {
        storeId: selectedRoom.store_id,
        buyerId: selectedRoom.buyer_id,
      });
    }
    setSelectedRoom(null);
    setMessages([]);
    setSearchParams({});
    setShowSidebar(true);
  }, [selectedRoom, socket, setSearchParams]);

  const handleStartNewChat = useCallback(
    async (storeId) => {
      if (!socket || !user) return;

      try {
        const response = await fetch("/api/chat/room", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ storeId }),
        });

        if (!response.ok) {
          throw new Error("Failed to create chat room");
        }

        const data = await response.json();

        handleSelectRoom(storeId, user.userId);

        socket.emit("chat:get_rooms", { page: 1, limit: 50 });
      } catch (error) {
        console.error("Error starting new chat:", error);
        showToast("Gagal memulai chat baru", "error");
      }
    },
    [socket, user, handleSelectRoom, showToast]
  );

  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!featureEnabled) {
    return null;
  }

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/" className="text-xl font-bold text-nimons-green">
            Nimonspedia
          </a>
          <span className="text-gray-400">|</span>
          <h1 className="text-lg font-semibold text-gray-700">Chat</h1>
        </div>
        <div className="flex items-center gap-4">
          <ConnectionStatus status={connectionStatus} />
          <a
            href="/profile"
            className="text-sm text-gray-600 hover:text-nimons-green"
          >
            {user?.name}
          </a>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {" "}
        {(!isMobileView || showSidebar) && (
          <ChatSidebar
            rooms={rooms}
            selectedRoom={selectedRoom}
            onSelectRoom={handleSelectRoom}
            onStartNewChat={handleStartNewChat}
            loading={loadingRooms}
            userRole={user?.role}
            userId={user?.userId}
          />
        )}
        {(!isMobileView || !showSidebar) && (
          <ChatRoom
            room={selectedRoom}
            messages={messages}
            currentUserId={user?.userId}
            userRole={user?.role}
            storeId={user?.storeId}
            socket={socket}
            onBack={isMobileView ? handleBackToList : null}
            onLoadMore={handleLoadMoreMessages}
            hasMoreMessages={hasMoreMessages}
            loadingMessages={loadingMessages}
          />
        )}
      </div>
    </div>
  );
}
