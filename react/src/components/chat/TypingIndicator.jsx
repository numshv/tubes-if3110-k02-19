export default function TypingIndicator() {
  return (
    <div className="chat-bubble chat-bubble-received px-4 py-3">
      <div className="flex items-center gap-1">
        <div className="typing-dot w-2 h-2 bg-gray-500 rounded-full"></div>
        <div className="typing-dot w-2 h-2 bg-gray-500 rounded-full"></div>
        <div className="typing-dot w-2 h-2 bg-gray-500 rounded-full"></div>
      </div>
    </div>
  );
}
