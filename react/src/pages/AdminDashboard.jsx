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
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [globalFlags, setGlobalFlags] = useState([]);
  
  const api = useAdminApi();
  const { showToast } = useToast();
  const isMounted = useRef(true);

  const fetchUsers = async (page = 1, search = "", role = "") => {
    try {
      setLoading(true);

      const response = await api.getUsers(null, 10, search, role, page);
      
      if (response.success && isMounted.current) {
        setUsers(response.data.users);
        setTotalPages(response.data.totalPages);
        setCurrentPage(response.data.currentPage);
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
    setCurrentPage(1);
    fetchUsers(1, query, selectedRole);
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setCurrentPage(1);
    fetchUsers(1, searchQuery, role);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    fetchUsers(page, searchQuery, selectedRole);
  };

  const handleManageUserFlags = async (userId, flags) => {
    try {
      const response = await api.updateUserFeatureFlags(userId, flags);
      if (response.success) {
        showToast("Feature flags berhasil diperbarui", "success");
        fetchUsers(currentPage, searchQuery, selectedRole);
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
                <LoadingSpinner />
              ) : (
                <>
                  <UserTable
                    users={users}
                    onManageFlags={handleManageUserFlags}
                  />

                  {totalPages > 1 && (
                    <div className="mt-6 flex justify-center items-center gap-2">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Sebelumnya
                      </button>
                      
                      <div className="flex items-center gap-1">
                        {[...Array(totalPages)].map((_, index) => {
                          const page = index + 1;
                          if (
                            page === 1 ||
                            page === totalPages ||
                            (page >= currentPage - 1 && page <= currentPage + 1)
                          ) {
                            return (
                              <button
                                key={page}
                                onClick={() => handlePageChange(page)}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                                  currentPage === page
                                    ? "bg-nimons-green text-white"
                                    : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                                }`}
                              >
                                {page}
                              </button>
                            );
                          } else if (page === currentPage - 2 || page === currentPage + 2) {
                            return (
                              <span key={page} className="px-2 text-gray-500">
                                ...
                              </span>
                            );
                          }
                          return null;
                        })}
                      </div>

                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Selanjutnya
                      </button>
                    </div>
                  )}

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
