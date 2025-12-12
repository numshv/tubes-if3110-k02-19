import { useState, useEffect } from "react";
import { MessageSquare, ChevronLeft, ChevronRight } from "../icons/Icons";
import { useAdminApi } from "../../hooks/useAdminApi";
import { useToast } from "../../context/ToastContext";
import ReviewCard from "./ReviewCard";
import LoadingSpinner from "../common/LoadingSpinner";

export default function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const pageSize = 12;

  const api = useAdminApi();
  const { showToast } = useToast();

  const fetchReviews = async (page = 1) => {
    try {
      setLoading(true);
      const response = await api.getReviews(page, pageSize);

      if (response.success) {
        setReviews(response.data.reviews);
        setCurrentPage(response.data.page);
        setTotalPages(response.data.totalPages);
        setTotalReviews(response.data.totalReviews);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
      showToast("Gagal mengambil data review", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleHide = async (reviewId, isHidden) => {
    try {
      const response = await api.hideReview(reviewId, isHidden);
      if (response.success) {
        showToast(response.message, "success");
        fetchReviews(currentPage);
      }
    } catch (error) {
      console.error("Error hiding review:", error);
      showToast(error.message || "Gagal memperbarui status review", "error");
    }
  };

  const handleRespond = async (reviewId, responseText) => {
    try {
      const response = await api.respondToReview(reviewId, responseText);
      if (response.success) {
        showToast(response.message, "success");
        fetchReviews(currentPage);
      }
    } catch (error) {
      console.error("Error responding to review:", error);
      showToast(error.message || "Gagal mengirim balasan", "error");
      throw error;
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      fetchReviews(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      fetchReviews(currentPage + 1);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-6 h-6 text-nimons-green" />
          <h2 className="text-xl font-bold text-gray-900">Pantau Review</h2>
        </div>
        {totalReviews > 0 && (
          <span className="px-3 py-1 bg-nimons-green/10 text-nimons-green text-sm font-medium rounded-full">
            {totalReviews} Review
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex w-full items-center justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Belum ada review</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {reviews.map((review) => (
              <ReviewCard
                key={review.review_id}
                review={review}
                onHide={handleHide}
                onRespond={handleRespond}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 pt-4 border-t border-gray-200">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <span className="text-sm text-gray-600">
                Halaman {currentPage} dari {totalPages}
              </span>

              <button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
