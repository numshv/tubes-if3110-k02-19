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

    socket.on("chat:typing", ({ userId, name }) => {
      if (userId !== currentUserId) {
        setTypingUsers((prev) => {
          if (!prev.find((u) => u.userId === userId)) {
            return [...prev, { userId, name }];
          }
          return prev;
        });
      }
    });

    socket.on("chat:stop_typing", ({ userId }) => {
      setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
    });

    return () => {
      socket.off("chat:typing");
      socket.off("chat:stop_typing");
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

      const tempId = `temp-${Date.now()}`;
      const optimisticMessage = {
        message_id: tempId,
        store_id: room.store_id,
        buyer_id: room.buyer_id,
        sender_id: currentUserId,
        message_type: messageType,
        content,
        product_id: productId,
        is_read: false,
        created_at: new Date().toISOString(),
        sender_name: "Anda",
        isOptimistic: true,
      };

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
    [socket, room, currentUserId]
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
  return (
    <div className="flex-1 flex flex-col bg-white relative">
      <div className="p-4 border-b flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <svg
              className="w-6 h-6"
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
        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
          {room.partner?.store_logo_path ? (
            <img
              src={room.partner.store_logo_path}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-lg text-gray-500">
              {(
                room.partner?.store_name?.[0] ||
                room.partner?.name?.[0] ||
                "?"
              ).toUpperCase()}
            </span>
          )}
        </div>{" "}
        <div className="flex-1">
          <h2 className="font-semibold text-gray-900">
            {userRole === "BUYER" && room.partner?.store_id ? (
              <a
                href={`/store/${room.partner.store_id}`}
                className="hover:text-nimons-green hover:underline"
              >
                {room.partner?.store_name || room.partner?.name || "Chat"}
              </a>
            ) : (
              room.partner?.store_name || room.partner?.name || "Chat"
            )}
          </h2>
          {typingUsers.length > 0 && (
            <p className="text-sm text-nimons-green">
              {typingUsers.map((u) => u.name).join(", ")} sedang mengetik...
            </p>
          )}
        </div>
        {userRole === "BUYER" && room.partner?.store_id && (
          <a
            href={`/store/${room.partner.store_id}`}
            className="p-2 text-gray-500 hover:text-nimons-green hover:bg-gray-100 rounded-full transition-colors"
            title="Lihat Toko"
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
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {loadingMessages && hasMoreMessages && (
          <div className="flex justify-center py-2">
            <LoadingSpinner size="sm" />
          </div>
        )}
        {Object.entries(groupedMessages).map(([date, dateMessages]) => (
          <div key={date}>
            <div className="flex items-center justify-center my-4">
              <div className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
                {date}
              </div>
            </div>

            {dateMessages.map((message) => (
              <MessageBubble
                key={message.message_id}
                message={message}
                isOwn={message.sender_id === currentUserId}
              />
            ))}
          </div>
        ))}{" "}
        {typingUsers.length > 0 && (
          <div className="flex justify-start">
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
          className="absolute bottom-24 right-6 p-3 bg-nimons-green text-white rounded-full shadow-lg hover:bg-nimons-green-dark transition-all transform hover:scale-105 z-10"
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
