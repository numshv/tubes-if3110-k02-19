import { useAdminAuth } from "../context/AdminAuthContext";

const API_BASE_URL = "http://localhost:3000";

export function useAdminApi() {
  const { getAuthHeader, logout } = useAdminAuth();

  const fetchApi = async (endpoint, options = {}) => {
    const authHeader = getAuthHeader();

    if (!authHeader) {
      throw new Error("No authentication token available");
    }

    const config = {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

      if (response.status === 401) {
        await logout();
        throw new Error("Session expired. Please login again.");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "API request failed");
      }

      return data;
    } catch (error) {
      console.error("API request error:", error);
      throw error;
    }
  };

  const get = (endpoint) => fetchApi(endpoint, { method: "GET" });

  const post = (endpoint, body) => fetchApi(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
  });

  const adminActions = {
    // user 
    getUsers: (cursor = null, limit = 5, search = "", role = "", direction = "next") => {
      const params = new URLSearchParams();
      params.append("limit", limit);
      if (cursor) params.append("cursor", cursor);
      if (search) params.append("search", search);
      if (role) params.append("role", role);
      if (direction) params.append("direction", direction);
      return get(`/api/admin-action/users?${params.toString()}`);
    },
    
    getUserDetails: (userId) => get(`/api/admin-action/users/${userId}`),
    
    // feature flags
    getUserFeatureFlags: (userId) => get(`/api/admin-action/feature-flags/${userId}`),
    
    updateUserFeatureFlags: (userId, flags) => post(`/api/admin-action/feature-flags/${userId}`, { flags }),
    
    getGlobalFlags: () => get("/api/admin-action/global-flags"),
    
    updateGlobalFlags: (flags) => post("/api/admin-action/global-flags", { flags }),

    // reviews
    getReviews: (page = 1, limit = 4) => {
      const params = new URLSearchParams();
      params.append("page", page);
      params.append("limit", limit);
      return get(`/api/admin-action/reviews?${params.toString()}`);
    },

    getReviewDetail: (reviewId) => get(`/api/admin-action/reviews/${reviewId}`),

    hideReview: (reviewId, isHidden) => post(`/api/admin-action/reviews/${reviewId}/hide`, { isHidden }),

    respondToReview: (reviewId, responseText) => post(`/api/admin-action/reviews/${reviewId}/respond`, { responseText }),
  };

  return { get, post, fetchApi, ...adminActions };
}
