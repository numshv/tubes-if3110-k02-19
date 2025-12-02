import { useState } from "react";
import SkeletonLoader from "../common/SkeletonLoader";

export default function ChatSidebar({
  rooms,
  selectedRoom,
  onSelectRoom,
  onStartNewChat,
  loading,
  userRole,
  userId,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [storeSearch, setStoreSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const filteredRooms = rooms.filter((room) => {
    if (!searchQuery) return true;
    const searchLower = searchQuery.toLowerCase();

    if (userRole === "BUYER") {
      return room.store_name?.toLowerCase().includes(searchLower);
    } else {
      return room.buyer_name?.toLowerCase().includes(searchLower);
    }
  });

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 86400000) {
      return date.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
    if (diff < 604800000) {
      return date.toLocaleDateString("id-ID", { weekday: "short" });
    }
    return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  };

  const getMessagePreview = (room) => {
    if (!room.last_message) return "Belum ada pesan";

    switch (room.last_message_type) {
      case "image":
        return "📷 Foto";
      case "item_preview":
        return "🛒 Produk";
      default:
        return room.last_message.length > 40
          ? room.last_message.substring(0, 40) + "..."
          : room.last_message;
    }
  };

  const isSelected = (room) => {
    return (
      selectedRoom?.store_id === room.store_id &&
      selectedRoom?.buyer_id === room.buyer_id
    );
  };

  const searchStores = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const response = await fetch(
        `/api/chat/stores/search?query=${encodeURIComponent(query)}`,
        {
          credentials: "include",
        }
      );
      const data = await response.json();
      setSearchResults(data || []);
    } catch (error) {
      console.error("Error searching stores:", error);
    } finally {
      setSearching(false);
    }
  };

  const handleStartChat = (store) => {
    setShowNewChatModal(false);
    setStoreSearch("");
    setSearchResults([]);
    onStartNewChat?.(store.store_id);
  };

  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r flex flex-col">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold text-lg">Chat</h2>
        {userRole === "BUYER" && (
          <button
            onClick={() => setShowNewChatModal(true)}
            className="p-2 bg-nimons-green text-white rounded-full hover:bg-nimons-green-dark transition-colors"
            title="Chat Baru"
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
                d="M12 4v16m8-8H4"
              />
            </svg>
          </button>
        )}
      </div>

      <div className="p-4 border-b">
        <div className="relative">
          <input
            type="text"
            placeholder="Cari chat..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:border-nimons-green"
          />
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <SkeletonLoader key={i} type="chatItem" />
            ))}
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {searchQuery ? (
              <>
                <p>Tidak ada hasil untuk "{searchQuery}"</p>
              </>
            ) : (
              <>
                <div className="text-4xl mb-4">💬</div>
                <p>Belum ada percakapan</p>
                {userRole === "BUYER" && (
                  <p className="text-sm mt-2">
                    Mulai chat dengan mengunjungi halaman toko
                  </p>
                )}
              </>
            )}
          </div>
        ) : (
          filteredRooms.map((room) => (
            <div
              key={`${room.store_id}-${room.buyer_id}`}
              onClick={() => onSelectRoom(room.store_id, room.buyer_id)}
              className={`p-4 border-b cursor-pointer transition-colors ${
                isSelected(room) ? "bg-nimons-green-light" : "hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {room.store_logo_path ? (
                    <img
                      src={room.store_logo_path}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl text-gray-500">
                      {userRole === "BUYER"
                        ? (room.store_name?.[0] || "?").toUpperCase()
                        : (room.buyer_name?.[0] || "?").toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900 truncate">
                      {userRole === "BUYER" ? room.store_name : room.buyer_name}
                    </span>
                    <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                      {formatTime(room.last_message_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-sm text-gray-500 truncate">
                      {getMessagePreview(room)}
                    </p>
                    {room.unread_count > 0 && (
                      <span className="ml-2 flex-shrink-0 bg-nimons-green text-white text-xs font-medium px-2 py-0.5 rounded-full">
                        {room.unread_count > 99 ? "99+" : room.unread_count}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showNewChatModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white w-full max-w-md mx-4 rounded-lg shadow-xl">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-lg">Chat Baru</h3>
              <button
                onClick={() => {
                  setShowNewChatModal(false);
                  setStoreSearch("");
                  setSearchResults([]);
                }}
                className="p-1 hover:bg-gray-100 rounded-full"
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="p-4">
              <input
                type="text"
                placeholder="Cari toko..."
                value={storeSearch}
                onChange={(e) => {
                  setStoreSearch(e.target.value);
                  searchStores(e.target.value);
                }}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-nimons-green"
                autoFocus
              />

              <div className="mt-4 max-h-64 overflow-y-auto">
                {searching ? (
                  <div className="text-center py-4 text-gray-500">
                    Mencari...
                  </div>
                ) : storeSearch.length < 2 ? (
                  <div className="text-center py-4 text-gray-500">
                    Ketik minimal 2 karakter untuk mencari
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    Tidak ada toko ditemukan
                  </div>
                ) : (
                  searchResults.map((store) => (
                    <button
                      key={store.store_id}
                      onClick={() => handleStartChat(store)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                        {store.store_logo_path ? (
                          <img
                            src={store.store_logo_path}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-lg text-gray-500">
                            {store.store_name?.[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="text-left">
                        <p className="font-medium">{store.store_name}</p>
                        {store.store_description && (
                          <p className="text-sm text-gray-500 truncate">
                            {store.store_description}
                          </p>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
