export default function MessageBubble({ message, isOwn }) {
  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderContent = () => {
    switch (message.message_type) {
      case "image":
        return (
          <div className="max-w-xs">
            <img
              src={message.content}
              alt="Gambar"
              className="rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(message.content, "_blank")}
            />
          </div>
        );

      case "item_preview":
        return (
          <a
            href={`/product/${message.product_id}`}
            className="block max-w-xs bg-white rounded-lg border overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="flex gap-3 p-3">
              <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                {message.product_image ? (
                  <img
                    src={message.product_image}
                    alt={message.product_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    📦
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {message.product_name || message.content}
                </p>
                {message.product_price && (
                  <p className="text-nimons-green font-semibold mt-1">
                    Rp {message.product_price.toLocaleString("id-ID")}
                  </p>
                )}
              </div>
            </div>
          </a>
        );

      default:
        return (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        );
    }
  };

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-2`}>
      <div
        className={`chat-bubble px-4 py-2 ${
          isOwn ? "chat-bubble-sent" : "chat-bubble-received"
        } ${message.isOptimistic ? "opacity-70" : ""}`}
      >
        {!isOwn && message.sender_name && (
          <p className="text-xs font-medium mb-1 opacity-75">
            {message.sender_name}
          </p>
        )}
        {renderContent()}{" "}
        <div
          className={`flex items-center gap-1 mt-1 text-xs ${
            isOwn ? "text-green-100 justify-end" : "text-gray-500 justify-start"
          }`}
        >
          <span>{formatTime(message.created_at)}</span>
          {isOwn && (
            <span>
              {message.isOptimistic ? (
                // Clock icon - sending
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              ) : message.is_read ? (
                <svg
                  className="w-4 h-4 text-blue-400"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" />
                </svg>
              ) : message.is_delivered ? (
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z" />
                </svg>
              ) : (
                // Single checkmark (gray) - sent
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
