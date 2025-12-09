import { useState, useEffect, useRef } from "react";
import { useAdminApi } from "../hooks/useAdminApi";
import { useToast } from "../context/ToastContext";
import AdminHeader from "../components/admin/AdminHeader";
import SearchBar from "../components/admin/SearchBar";
import RoleFilter from "../components/admin/RoleFilter";
import UserTable from "../components/admin/UserTable";
import GlobalFlagsSection from "../components/admin/GlobalFlagsSection";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [nextCursor, setNextCursor] = useState(null);
  const [prevCursor, setPrevCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [cursorHistory, setCursorHistory] = useState([null]);
  const [globalFlags, setGlobalFlags] = useState([]);
  
  const api = useAdminApi();
  const { showToast } = useToast();
  const isMounted = useRef(true);

  const fetchUsers = async (cursor = null, search = "", role = "", direction = "next", limit = pageSize) => {
    try {
      setLoading(true);

      const response = await api.getUsers(cursor, limit, search, role, direction);
      
      if (response.success && isMounted.current) {
        setUsers(response.data.users);
        setNextCursor(response.data.nextCursor);
        setPrevCursor(response.data.prevCursor);
        setHasMore(response.data.hasMore);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      if (isMounted.current) {
        showToast("Gagal mengambil data pengguna", "error");
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const fetchGlobalFlags = async () => {
    try {
      const response = await api.getGlobalFlags();
      if (response.success && isMounted.current) {
        setGlobalFlags(response.data);
      }
    } catch (error) {
      console.error("Error fetching global flags:", error);
      if (isMounted.current) {
        showToast("Gagal mengambil global flags", "error");
      }
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchGlobalFlags();
    
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCursorHistory([null]);
    fetchUsers(null, query, selectedRole, "next");
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setCursorHistory([null]);
    fetchUsers(null, searchQuery, role, "next");
  };

  const handleNext = () => {
    if (hasMore && nextCursor) {
      setCursorHistory(prev => [...prev, nextCursor]);
      fetchUsers(nextCursor, searchQuery, selectedRole, "next");
    }
  };

  const handlePrev = () => {
    if (cursorHistory.length > 1) {
      const newHistory = [...cursorHistory];
      newHistory.pop();
      const prevCursorFromHistory = newHistory[newHistory.length - 1];
      setCursorHistory(newHistory);
      fetchUsers(prevCursorFromHistory, searchQuery, selectedRole, "next");
    }
  };

  const handlePageSizeChange = (newSize) => {
    setPageSize(newSize);
    setCursorHistory([null]);
    fetchUsers(null, searchQuery, selectedRole, "next", newSize);
  };

  const handleManageUserFlags = async (userId, flags) => {
    try {
      const response = await api.updateUserFeatureFlags(userId, flags);
      if (response.success) {
        showToast("Feature flags berhasil diperbarui", "success");
        const currentCursor = cursorHistory[cursorHistory.length - 1];
        fetchUsers(currentCursor, searchQuery, selectedRole, "next");
      }
    } catch (error) {
      console.error("Error updating user flags:", error);
      throw error;
    }
  };

  const handleSaveGlobalFlags = async (flags) => {
    try {
      const response = await api.updateGlobalFlags(flags);
      if (response.success) {
        showToast("Global flags berhasil diperbarui", "success");
        fetchGlobalFlags();
      }
    } catch (error) {
      console.error("Error updating global flags:", error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AdminHeader />

      <main className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="lg:w-1/4 w-full">
            <GlobalFlagsSection initialFlags={globalFlags} onSave={handleSaveGlobalFlags} />
          </div>

          <div className="lg:w-3/4 w-full">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Manajemen Pengguna</h2>
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <div className="flex-1">
                    <SearchBar
                      onSearch={handleSearch}
                      placeholder="Cari user berdasarkan nama atau email..."
                      debounceMs={300}
                    />
                  </div>
                  <RoleFilter selectedRole={selectedRole} onRoleChange={handleRoleChange} />
                </div>
              </div>

              {loading ? (
                <div className="flex w-full items-center justify-center">
                  <LoadingSpinner />
                </div>
              ) : (
                <>
                  <UserTable
                    users={users}
                    onManageFlags={handleManageUserFlags}
                  />

                  <div className="mt-6 space-y-4">
                    {(cursorHistory.length > 1 || hasMore) && (
                      <div className="flex justify-center items-center gap-4">
                        <button
                          onClick={handlePrev}
                          disabled={cursorHistory.length <= 1}
                          className="px-6 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          ← Previous
                        </button>

                        <button
                          onClick={handleNext}
                          disabled={!hasMore}
                          className="px-6 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Next →
                        </button>
                      </div>
                    )}

                    <div className="flex justify-center items-center gap-3">
                      <span className="text-sm text-gray-600">Tampilkan:</span>
                      <div className="flex gap-2">
                        {[5, 10, 15, 20].map((size) => (
                          <button
                            key={size}
                            onClick={() => handlePageSizeChange(size)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                              pageSize === size
                                ? "bg-nimons-green text-white"
                                : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                      <span className="text-sm text-gray-600">user per halaman</span>
                    </div>
                  </div>

                  {users.length === 0 && (
                    <p className="text-center text-sm text-gray-500 mt-6">
                      Tidak ada data pengguna
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
