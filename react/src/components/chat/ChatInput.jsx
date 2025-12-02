import { useState, useRef, useCallback } from "react";

export default function ChatInput({
  onSend,
  onImageUpload,
  onTyping,
  onOpenProductPicker,
  canSendProduct,
  disabled = false,
}) {
  const [message, setMessage] = useState("");
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSend(message.trim(), "text");
      setMessage("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleChange = (e) => {
    setMessage(e.target.value);
    onTyping?.();
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageUpload(file);
      e.target.value = "";
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 border-t bg-white">
      <div className="flex items-end gap-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={handleImageClick}
            disabled={disabled}
            className="p-2 text-gray-500 hover:text-nimons-green hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
            title="Kirim gambar"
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
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {canSendProduct && (
            <button
              type="button"
              onClick={onOpenProductPicker}
              disabled={disabled}
              className="p-2 text-gray-500 hover:text-nimons-green hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
              title="Kirim produk"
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
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
              </svg>
            </button>
          )}
        </div>

        <div className="flex-1 relative">
          <textarea
            value={message}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Ketik pesan..."
            disabled={disabled}
            rows={1}
            className="w-full px-4 py-2 border rounded-2xl resize-none focus:outline-none focus:border-nimons-green disabled:bg-gray-100 disabled:cursor-not-allowed"
            style={{ maxHeight: "120px", minHeight: "42px" }}
          />
        </div>

        <button
          type="submit"
          disabled={!message.trim() || disabled}
          className="p-2 bg-nimons-green text-white rounded-full hover:bg-nimons-green-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </button>
      </div>
    </form>
  );
}
