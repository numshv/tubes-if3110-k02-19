import { useState } from "react";
import { Star, Eye, EyeOff, MessageSquare, Calendar, User, Package, Send } from "../icons/Icons";
import ReviewImageModal from "./ReviewImageModal";

export default function ReviewCard({ review, onHide, onRespond }) {
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [responseText, setResponseText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleImageClick = (index) => {
    setSelectedImageIndex(index);
    setShowImageModal(true);
  };

  const handleHideToggle = async () => {
    await onHide(review.review_id, !review.is_hidden);
  };

  const handleSubmitResponse = async () => {
    setError("");

    if (responseText.trim().length < 10) {
      setError("Balasan harus minimal 10 karakter");
      return;
    }

    if (responseText.length > 500) {
      setError("Balasan maksimal 500 karakter");
      return;
    }

    try {
      setLoading(true);
      await onRespond(review.review_id, responseText.trim());
      setResponseText("");
    } catch (err) {
      setError(err.message || "Gagal mengirim balasan");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("id-ID", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <div className={`bg-white rounded-lg border-2 p-4 transition-all h-full flex flex-col ${
        review.is_hidden ? "border-red-300 bg-red-50" : "border-gray-200"
      }`}>
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4 text-gray-500 flex-shrink-0" />
            <span className="font-semibold text-gray-900 text-sm truncate">{review.user_name}</span>
            {review.is_hidden && (
              <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded flex-shrink-0">
                Hidden
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1 mb-2">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-4 h-4 flex-shrink-0 ${
                  i < review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 text-xs text-gray-600 mb-1">
            <Package className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{review.product_name}</span>
          </div>
          <div className="text-xs text-gray-500 truncate">{review.store_name}</div>
          <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
            <Calendar className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{formatDate(review.created_at)}</span>
          </div>
        </div>

        {review.review_text && (
          <p className="text-gray-700 mb-3 text-xs leading-relaxed line-clamp-3">{review.review_text}</p>
        )}

        {review.images && review.images.length > 0 && (
          <div className="mb-3">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {review.images.slice(0, 3).map((image, index) => (
                <button
                  key={index}
                  onClick={() => handleImageClick(index)}
                  className="flex-shrink-0 w-16 h-16 rounded overflow-hidden border border-gray-200 hover:border-nimons-green transition-colors"
                >
                  <img
                    src={image}
                    alt={`Review ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {review.admin_reply && (
          <div className="mb-3 bg-blue-50 border-l-2 border-blue-400 p-2 rounded text-xs">
            <div className="flex items-center gap-1 mb-1">
              <MessageSquare className="w-3 h-3 text-blue-600 flex-shrink-0" />
              <span className="font-semibold text-blue-900">Admin</span>
            </div>
            <p className="text-blue-800 line-clamp-2">{review.admin_reply}</p>
          </div>
        )}

        {review.seller_reply && (
          <div className="mb-3 bg-green-50 border-l-2 border-green-400 p-2 rounded text-xs">
            <div className="flex items-center gap-1 mb-1">
              <MessageSquare className="w-3 h-3 text-green-600 flex-shrink-0" />
              <span className="font-semibold text-green-900">Seller</span>
            </div>
            <p className="text-green-800 line-clamp-2">{review.seller_reply}</p>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-gray-200">
          <button
            onClick={handleHideToggle}
            className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg font-medium text-xs transition-colors ${
              review.is_hidden
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-red-600 hover:bg-red-700 text-white"
            }`}
          >
            {review.is_hidden ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                Tampilkan
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Sembunyikan
              </>
            )}
          </button>
        </div>

        {!review.admin_reply && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
              Balas sebagai Admin
            </label>
            <textarea
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Write your response..."
              rows={2}
              disabled={loading}
              className="w-full px-2 py-1.5 border border-gray-300 rounded text-xs focus:ring-1 focus:ring-nimons-green focus:border-transparent resize-none mb-1.5"
            />
            <div className="flex justify-between items-center mb-2">
              <span className={`text-xs ${
                responseText.length > 500 ? "text-red-600" : "text-gray-500"
              }`}>
                {responseText.length}/500
              </span>
              {error && (
                <span className="text-xs text-red-600">{error}</span>
              )}
            </div>
            <button
              onClick={handleSubmitResponse}
              disabled={loading || responseText.trim().length < 10 || responseText.length > 500}
              className="w-full px-3 py-1.5 bg-nimons-green text-white rounded text-xs font-medium hover:bg-nimons-green/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Kirim Balasan
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {showImageModal && (
        <ReviewImageModal
          images={review.images}
          initialIndex={selectedImageIndex}
          onClose={() => setShowImageModal(false)}
        />
      )}
    </>
  );
}
