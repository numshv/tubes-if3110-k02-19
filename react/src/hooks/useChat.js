import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";

export function useChatRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated } = useAuth();

  const fetchRooms = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      setLoading(true);
      const response = await fetch("/api/chat/rooms", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch chat rooms");
      }

      const data = await response.json();
      setRooms(data.rooms || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching chat rooms:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return {
    rooms,
    setRooms,
    loading,
    error,
    refresh: fetchRooms,
  };
}

export function useChatMessages(storeId, buyerId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState(null);

  const fetchMessages = useCallback(
    async (loadMore = false) => {
      if (!storeId || !buyerId) return;

      try {
        setLoading(true);
        const params = new URLSearchParams({ limit: "50" });
        if (loadMore && cursor) {
          params.append("cursor", cursor);
        }

        const response = await fetch(
          `/api/chat/messages/${storeId}/${buyerId}?${params}`,
          { credentials: "include" }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch messages");
        }

        const data = await response.json();

        if (loadMore) {
          setMessages((prev) => [...data.messages, ...prev]);
        } else {
          setMessages(data.messages || []);
        }

        setHasMore(data.hasMore);
        setCursor(data.nextCursor);
      } catch (err) {
        console.error("Error fetching messages:", err);
      } finally {
        setLoading(false);
      }
    },
    [storeId, buyerId, cursor]
  );

  const reset = useCallback(() => {
    setMessages([]);
    setCursor(null);
    setHasMore(false);
  }, []);

  useEffect(() => {
    if (storeId && buyerId) {
      reset();
      fetchMessages(false);
    }
  }, [storeId, buyerId]);

  return {
    messages,
    setMessages,
    loading,
    hasMore,
    loadMore: () => fetchMessages(true),
    reset,
  };
}
