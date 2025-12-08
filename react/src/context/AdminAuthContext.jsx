import { createContext, useContext, useState, useEffect } from "react";

const AdminAuthContext = createContext(null);

const API_BASE_URL = import.meta.env.VITE_NODE_API_URL || "http://localhost:3000";

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    // check storage
    const storedToken = localStorage.getItem("adminToken");
    if (storedToken) {
      setToken(storedToken);
      verifyToken(storedToken);
    } else {
      setLoading(false);
    }
  }, []);

  const verifyToken = async (tokenToVerify) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/verify`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${tokenToVerify}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.authenticated) {
          setAdmin(data.data.user);
        } else {
          localStorage.removeItem("adminToken"); // hapus
          setToken(null);
          setAdmin(null);
        }
      } else {
        localStorage.removeItem("adminToken");
        setToken(null);
        setAdmin(null);
      }
    } catch (error) {
      console.error("Token verification error:", error);
      localStorage.removeItem("adminToken");
      setToken(null);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  };

  // login berhasil, store token at local storage and context state
  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const { token: newToken, user } = data.data;
        
        localStorage.setItem("adminToken", newToken);
        setToken(newToken);
        setAdmin(user);

        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message || "Login gagal" };
      }
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, message: "Terjadi kesalahan saat login" };
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await fetch(`${API_BASE_URL}/api/admin/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("adminToken");
      setToken(null);
      setAdmin(null);
    }
  };

  const getAuthHeader = () => {
    return token ? `Bearer ${token}` : null;
  };

  const value = {
    admin,
    token,
    loading,
    isAuthenticated: !!admin && !!token,
    isAdmin: admin?.role === "ADMIN",
    login,
    logout,
    getAuthHeader,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
