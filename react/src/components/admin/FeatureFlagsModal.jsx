import { useState } from "react";

export default function FeatureFlagsModal({ user, onClose, onSave }) {
  const [loading, setLoading] = useState(false);
  const [flags, setFlags] = useState({
    auction_enabled: {
      is_enabled: user.feature_flags?.find(f => f.feature_name === "auction_enabled")?.is_enabled ?? true,
      reason: user.feature_flags?.find(f => f.feature_name === "auction_enabled")?.reason || "",
    },
    chat_enabled: {
      is_enabled: user.feature_flags?.find(f => f.feature_name === "chat_enabled")?.is_enabled ?? true,
      reason: user.feature_flags?.find(f => f.feature_name === "chat_enabled")?.reason || "",
    },
    checkout_enabled: {
      is_enabled: user.feature_flags?.find(f => f.feature_name === "checkout_enabled")?.is_enabled ?? true,
      reason: user.feature_flags?.find(f => f.feature_name === "checkout_enabled")?.reason || "",
    },
  });

  const handleToggle = (flagName) => {
    setFlags(prev => ({
      ...prev,
      [flagName]: {
        ...prev[flagName],
        is_enabled: !prev[flagName].is_enabled,
        reason: !prev[flagName].is_enabled ? prev[flagName].reason : "", // Clear reason if enabling
      },
    }));
  };

  const handleReasonChange = (flagName, reason) => {
    setFlags(prev => ({
      ...prev,
      [flagName]: {
        ...prev[flagName],
        reason,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    try {
      await onSave(user.user_id, flags);
      onClose();
    } catch (error) {
      alert(error.message || "Gagal menyimpan feature flags");
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    for (const [flagName, config] of Object.entries(flags)) {
      if (!config.is_enabled && (!config.reason || config.reason.trim().length < 10)) {
        return false;
      }
    }
    return true;
  };

  const getFeatureLabel = (flagName) => {
    const labels = {
      auction_enabled: "Auction",
      chat_enabled: "Chat",
      checkout_enabled: "Checkout",
    };
    return labels[flagName] || flagName;
  };

  const getCurrentStatus = (flagName) => {
    const flag = user.feature_flags?.find(f => f.feature_name === flagName);
    if (!flag) return { enabled: true, reason: null };
    return { enabled: flag.is_enabled, reason: flag.reason };
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Kelola Feature Flags</h2>
          <p className="text-sm text-gray-600 mt-1">
            User: {user.name} ({user.email})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {Object.entries(flags).map(([flagName, config]) => {
            const currentStatus = getCurrentStatus(flagName);
            return (
              <div key={flagName} className={`border rounded-lg p-4 ${!config.is_enabled ? "bg-red-50 border-red-300" : "bg-white border-gray-200"}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="text-sm font-medium text-gray-900">
                      {getFeatureLabel(flagName)}
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      Status saat ini:{" "}
                      <span
                        className={`font-medium ${
                          currentStatus.enabled ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {currentStatus.enabled ? "Aktif" : "Nonaktif"}
                      </span>
                    </p>
                    {!currentStatus.enabled && currentStatus.reason && (
                      <p className="text-xs text-red-600 mt-1">
                        Alasan: {currentStatus.reason}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle(flagName)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      config.is_enabled ? "bg-green-600" : "bg-red-600"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        config.is_enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {!config.is_enabled && (
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Alasan (minimal 10 karakter) *
                    </label>
                    <textarea
                      value={config.reason}
                      onChange={(e) => handleReasonChange(flagName, e.target.value)}
                      placeholder="Masukkan alasan menonaktifkan fitur ini..."
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 text-sm ${
                        config.reason.trim().length > 0 && config.reason.trim().length < 10
                          ? "border-red-300 focus:ring-red-500"
                          : "border-gray-300 focus:ring-blue-500"
                      }`}
                      rows={2}
                      required
                    />
                    {config.reason.trim().length > 0 && config.reason.trim().length < 10 && (
                      <p className="text-xs text-red-600 mt-1">
                        {config.reason.trim().length}/10 karakter minimum
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || !isFormValid()}
              className="px-4 py-2 text-sm font-medium text-white bg-nimons-green rounded-lg hover:bg-nimons-green-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
