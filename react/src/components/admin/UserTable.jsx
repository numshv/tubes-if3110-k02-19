import { useState } from "react";
import FeatureFlagsModal from "./FeatureFlagsModal";
import FeatureFlagBadge from "./FeatureFlagBadge";

export default function UserTable({ users, onManageFlags }) {
  const [selectedUser, setSelectedUser] = useState(null);

  const handleManageFlags = (user) => {
    setSelectedUser(user);
  };

  const handleSaveFlags = async (userId, flags) => {
    await onManageFlags(userId, flags);
    setSelectedUser(null);
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      ADMIN: "bg-purple-100 text-purple-800",
      SELLER: "bg-blue-100 text-blue-800",
      BUYER: "bg-green-100 text-green-800",
    };
    return colors[role] || "bg-gray-100 text-gray-800";
  };

  const getFeatureFlagStatus = (user, featureName) => {
    const flag = user.feature_flags?.find(f => f.feature_name === featureName);
    return flag ? flag.is_enabled : true; // Default to enabled if not found
  };

  if (users.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">Tidak ada user ditemukan</h3>
        <p className="mt-1 text-sm text-gray-500">Coba ubah kata kunci pencarian.</p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Feature Flags
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.user_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.user_id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{user.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-wrap gap-1">
                      <FeatureFlagBadge
                        featureName="auction_enabled"
                        isEnabled={getFeatureFlagStatus(user, "auction_enabled")}
                      />
                      <FeatureFlagBadge
                        featureName="chat_enabled"
                        isEnabled={getFeatureFlagStatus(user, "chat_enabled")}
                      />
                      <FeatureFlagBadge
                        featureName="checkout_enabled"
                        isEnabled={getFeatureFlagStatus(user, "checkout_enabled")}
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => handleManageFlags(user)}
                      className="px-3 py-1 rounded-md font-medium transition-colors bg-nimons-green text-white hover:bg-nimons-green-dark"
                    >
                      Kelola Flags
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="md:hidden divide-y divide-gray-200">
          {users.map((user) => (
            <div key={user.user_id} className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
                <span
                  className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadgeColor(
                    user.role
                  )}`}
                >
                  {user.role}
                </span>
              </div>
              <div className="mb-3">
                <p className="text-gray-500 text-xs mb-1">Feature Flags</p>
                <div className="flex flex-wrap gap-1">
                  <FeatureFlagBadge
                    featureName="auction_enabled"
                    isEnabled={getFeatureFlagStatus(user, "auction_enabled")}
                  />
                  <FeatureFlagBadge
                    featureName="chat_enabled"
                    isEnabled={getFeatureFlagStatus(user, "chat_enabled")}
                  />
                  <FeatureFlagBadge
                    featureName="checkout_enabled"
                    isEnabled={getFeatureFlagStatus(user, "checkout_enabled")}
                  />
                </div>
              </div>
              <button
                onClick={() => handleManageFlags(user)}
                className="w-full px-3 py-2 rounded-md font-medium text-sm transition-colors bg-nimons-green text-white hover:bg-nimons-green-dark"
              >
                Kelola Flags
              </button>
            </div>
          ))}
        </div>
      </div>

      {selectedUser && (
        <FeatureFlagsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSave={handleSaveFlags}
        />
      )}
    </>
  );
}
