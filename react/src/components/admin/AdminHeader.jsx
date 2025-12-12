import { useAdminAuth } from "../../context/AdminAuthContext";

export default function AdminHeader() {
  const { adminUser, logout } = useAdminAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-nimons-green font-jakarta tracking-wider">
          wbdpedia
        </h1>
        <span className="text-gray-400">|</span>
        <h1 className="text-lg font-semibold text-gray-700">Admin Dashboard</h1>
      </div>
      <button
        onClick={handleLogout}
        className="px-4 py-2 mr-4 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
      >
        Logout
      </button>
    </header>
  );
}
