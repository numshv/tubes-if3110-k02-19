import { useState, useEffect, useRef, useCallback } from "react";
import { useToast } from "../../context/ToastContext";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import ChatInput from "./ChatInput";
import ProductPicker from "./ProductPicker";
import LoadingSpinner from "../common/LoadingSpinner";

export default function ChatRoom({
  room,
  messages,
  currentUserId,
  userRole,
  storeId,
  socket,
  onBack,
  onLoadMore,
  hasMoreMessages,
  loadingMessages,
}) {
  const { showToast } = useToast();
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const [typingUsers, setTypingUsers] = useState([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const [partnerOnline, setPartnerOnline] = useState(false); // State untuk status online

  const typingTimeoutRef = useRef(null);
  const lastMessageCountRef = useRef(0);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  }, []);

  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    const isOwnMessage = lastMessage?.sender_id === currentUserId;

    if (
      (shouldAutoScroll || isOwnMessage) &&
      messages.length > lastMessageCountRef.current
    ) {
      scrollToBottom();
    }

    lastMessageCountRef.current = messages.length;
  }, [messages, shouldAutoScroll, currentUserId, scrollToBottom]);

  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    const isBottom = scrollHeight - scrollTop - clientHeight < 100;
    setIsAtBottom(isBottom);
    setShouldAutoScroll(isBottom);

    if (scrollTop < 100 && hasMoreMessages && !loadingMessages) {
      onLoadMore?.();
    }
  }, [hasMoreMessages, loadingMessages, onLoadMore]);

  useEffect(() => {
    if (!socket || !room) return;

    const targetUserId = room.partner?.user_id;

    if (targetUserId) {
      socket.emit("user:check_status", { userId: targetUserId });
    }

    // Handler Events
    const handleTyping = ({ userId, name }) => {
      if (userId !== currentUserId) {
        setTypingUsers((prev) => {
          if (!prev.find((u) => u.userId === userId)) {
            return [...prev, { userId, name }];
          }
          return prev;
        });
      }
    };

    const handleStopTyping = ({ userId }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    };

    const handleUserStatus = ({ userId, isOnline }) => {
      if (userId === targetUserId) setPartnerOnline(isOnline);
    };

    const handleUserOnline = ({ userId }) => {
      if (userId === targetUserId) setPartnerOnline(true);
    };

    const handleUserOffline = ({ userId }) => {
      if (userId === targetUserId) setPartnerOnline(false);
    };

    socket.on("chat:typing", handleTyping);
    socket.on("chat:stop_typing", handleStopTyping);
    socket.on("user:status", handleUserStatus);
    socket.on("user:online", handleUserOnline);
    socket.on("user:offline", handleUserOffline);

    // Cleanup
    return () => {
      socket.off("chat:typing", handleTyping);
      socket.off("chat:stop_typing", handleStopTyping);
      socket.off("user:status", handleUserStatus);
      socket.off("user:online", handleUserOnline);
      socket.off("user:offline", handleUserOffline);
    };
  }, [socket, room, currentUserId]);

  const sendTypingIndicator = useCallback(() => {
    if (!socket || !room) return;

    socket.emit("chat:typing", {
      storeId: room.store_id,
      buyerId: room.buyer_id,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("chat:stop_typing", {
        storeId: room.store_id,
        buyerId: room.buyer_id,
      });
    }, 3000);
  }, [socket, room]);

  const handleSendMessage = useCallback(
    async (content, messageType = "text", productId = null) => {
      if (!socket || !room) return;

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      socket.emit("chat:stop_typing", {
        storeId: room.store_id,
        buyerId: room.buyer_id,
      });

      socket.emit("chat:message", {
        storeId: room.store_id,
        buyerId: room.buyer_id,
        messageType,
        content,
        productId,
      });
    },
    [socket, room]
  );

  const handleImageUpload = useCallback(
    async (file) => {
      if (!file) return;

      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        showToast("Ukuran file maksimal 5MB", "error");
        return;
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
      ];
      if (!allowedTypes.includes(file.type)) {
        showToast("Hanya file gambar yang diperbolehkan", "error");
        return;
      }

      try {
        const formData = new FormData();
        formData.append("image", file);

        const response = await fetch("/api/chat/upload", {
          method: "POST",
          credentials: "include",
          body: formData,
        });

        if (!response.ok) {
          throw new Error("Upload failed");
        }

        const data = await response.json();
        handleSendMessage(data.imagePath, "image");
      } catch (error) {
        console.error("Image upload error:", error);
        showToast("Gagal mengupload gambar", "error");
      }
    },
    [handleSendMessage, showToast]
  );

  const handleSendProduct = useCallback(
    (product) => {
      handleSendMessage(
        product.product_name,
        "item_preview",
        product.product_id
      );
      setShowProductPicker(false);
    },
    [handleSendMessage]
  );

  const groupedMessages = messages.reduce((groups, message) => {
    const date = new Date(message.created_at).toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  if (!room) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center text-gray-500">
          <div className="text-6xl mb-4">💬</div>
          <p className="text-lg">Pilih percakapan untuk memulai chat</p>
        </div>
      </div>
    );
  }

  const partnerName = room.partner?.store_name || room.partner?.name || "Chat";
  const partnerImage = room.partner?.store_logo_path;
  const partnerInitial = (partnerName[0] || "?").toUpperCase();

  return (
    <div className="flex-1 flex flex-col bg-white relative h-full">
      {/* --- HEADER --- */}
      <div className="p-3 border-b flex items-center gap-3 bg-white shadow-sm z-10">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-full md:hidden"
          >
            <svg
              className="w-6 h-6 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        )}

        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border border-gray-100">
            {partnerImage ? (
              <img
                src={partnerImage}
                alt={partnerName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-lg font-bold text-gray-500">
                {partnerInitial}
              </span>
            )}
          </div>
          <span
            className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white ${
              partnerOnline ? "bg-green-500" : "bg-gray-400"
            }`}
            title={partnerOnline ? "Online" : "Offline"}
          ></span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="font-semibold text-gray-900 truncate">
              {userRole === "BUYER" && room.partner?.store_id ? (
                <a
                  href={`/store/${room.partner.store_id}`}
                  className="hover:text-nimons-green hover:underline"
                >
                  {partnerName}
                </a>
              ) : (
                partnerName
              )}
            </h2>
          </div>

          <div className="text-xs min-h-[1.25em]">
            {typingUsers.length > 0 ? (
              <span className="text-nimons-green font-medium animate-pulse">
                {typingUsers.length === 1
                  ? "sedang mengetik..."
                  : `${typingUsers.length} orang mengetik...`}
              </span>
            ) : (
              <span
                className={`${
                  partnerOnline ? "text-green-600" : "text-gray-500"
                }`}
              >
                {partnerOnline ? "Online" : "Offline"}
              </span>
            )}
          </div>
        </div>

        {userRole === "BUYER" && room.partner?.store_id && (
          <a
            href={`/store/${room.partner.store_id}`}
            className="p-2 text-gray-500 hover:text-nimons-green hover:bg-gray-50 rounded-full transition-colors"
            title="Kunjungi Toko"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
          </a>
        )}
      </div>

      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50 scroll-smooth"
      >
        {loadingMessages && hasMoreMessages && (
          <div className="flex justify-center py-2">
            <LoadingSpinner size="sm" />
          </div>
        )}

        {Object.entries(groupedMessages).map(([date, dateMessages]) => (
          <div key={date}>
            <div className="flex items-center justify-center mb-4 sticky top-0 z-0">
              <div className="bg-gray-200/80 backdrop-blur-sm text-gray-600 text-xs px-3 py-1 rounded-full shadow-sm">
                {date}
              </div>
            </div>

            <div className="space-y-1">
              {dateMessages.map((message) => (
                <MessageBubble
                  key={message.message_id}
                  message={message}
                  isOwn={message.sender_id === currentUserId}
                />
              ))}
            </div>
          </div>
        ))}

        {typingUsers.length > 0 && (
          <div className="flex justify-start animate-fade-in-up">
            <TypingIndicator />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {!isAtBottom && messages.length > 0 && (
        <button
          onClick={() => {
            scrollToBottom();
            setShouldAutoScroll(true);
          }}
          className="absolute bottom-24 right-6 p-3 bg-nimons-green text-white rounded-full shadow-lg hover:bg-nimons-green-dark transition-all transform hover:scale-105 z-10 flex items-center justify-center"
          title="Scroll ke bawah"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </button>
      )}

      <ChatInput
        onSend={handleSendMessage}
        onImageUpload={handleImageUpload}
        onTyping={sendTypingIndicator}
        onOpenProductPicker={() => setShowProductPicker(true)}
        canSendProduct={userRole === "SELLER" || userRole === "BUYER"}
      />

      {showProductPicker && (
        <ProductPicker
          storeId={userRole === "SELLER" ? storeId : room.store_id}
          onSelect={handleSendProduct}
          onClose={() => setShowProductPicker(false)}
        />
      )}
    </div>
  );
}
