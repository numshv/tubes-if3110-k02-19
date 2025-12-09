import { useState, useEffect } from "react";
import ConfirmationModal from "./ConfirmationModal";

export default function GlobalFlagsSection({ initialFlags, onSave }) {
  const [flags, setFlags] = useState({
    auction_enabled: { is_enabled: true, reason: "" },
    chat_enabled: { is_enabled: true, reason: "" },
    checkout_enabled: { is_enabled: true, reason: "" },
  });
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (initialFlags && initialFlags.length > 0) {
      const flagsObj = {};
      initialFlags.forEach((flag) => {
        flagsObj[flag.feature_name] = {
          is_enabled: flag.is_enabled,
          reason: flag.reason || "",
        };
      });
      
      // Merge with defaults
      setFlags({
        auction_enabled: flagsObj.auction_enabled || { is_enabled: true, reason: "" },
        chat_enabled: flagsObj.chat_enabled || { is_enabled: true, reason: "" },
        checkout_enabled: flagsObj.checkout_enabled || { is_enabled: true, reason: "" },
      });
    }
  }, [initialFlags]);

  const handleToggle = (flagName) => {
    setFlags((prev) => ({
      ...prev,
      [flagName]: {
        ...prev[flagName],
        is_enabled: !prev[flagName].is_enabled,
        reason: !prev[flagName].is_enabled ? prev[flagName].reason : "",
      },
    }));
    setHasChanges(true);
  };

  const handleReasonChange = (flagName, reason) => {
    setFlags((prev) => ({
      ...prev,
      [flagName]: {
        ...prev[flagName],
        reason,
      },
    }));
    setHasChanges(true);
  };

  const handleSaveClick = () => {
    setShowConfirm(true);
  };

  const isFormValid = () => {
    for (const [flagName, config] of Object.entries(flags)) {
      if (!config.is_enabled && (!config.reason || config.reason.trim().length < 20)) {
        return false;
      }
    }
    return true;
  };

  const handleConfirmSave = async () => {
    setLoading(true);
    try {
      await onSave(flags);
      setHasChanges(false);
      setShowConfirm(false);
    } catch (error) {
      alert(error.message || "Gagal menyimpan global flags");
    } finally {
      setLoading(false);
    }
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
    const flag = initialFlags?.find((f) => f.feature_name === flagName);
    if (!flag) return { enabled: true, reason: null };
    return { enabled: flag.is_enabled, reason: flag.reason };
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 lg:p-5 h-full">
      <div className="mb-4">
        <h2 className="text-lg lg:text-xl font-bold text-gray-900 mb-2">Global Feature Flags</h2>
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-4 w-4 text-yellow-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-2">
              <p className="text-xs text-yellow-700">
                <strong>Peringatan:</strong> Menonaktifkan global flag akan memengaruhi semua pengguna.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {Object.entries(flags).map(([flagName, config]) => {
          const currentStatus = getCurrentStatus(flagName);
          return (
            <div
              key={flagName}
              className={`border rounded-lg p-3 ${
                !config.is_enabled ? "border-red-300 bg-red-50" : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm lg:text-base font-semibold text-gray-900 truncate">
                    {getFeatureLabel(flagName)}
                  </h3>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-xs text-gray-500">Status:</span>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                        currentStatus.enabled
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {currentStatus.enabled ? "✓ Aktif" : "✗ Nonaktif"}
                    </span>
                  </div>
                  {!currentStatus.enabled && currentStatus.reason && (
                    <p className="text-xs text-red-600 mt-1 italic line-clamp-2">
                      Alasan: {currentStatus.reason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(flagName)}
                  className={`ml-2 relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
                    config.is_enabled ? "bg-green-600" : "bg-red-600"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      config.is_enabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {!config.is_enabled && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Alasan Maintenance (min 20 karakter) <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    value={config.reason}
                    onChange={(e) => handleReasonChange(flagName, e.target.value)}
                    placeholder="Masukkan alasan menonaktifkan fitur ini..."
                    className={`w-full px-2 py-1.5 border rounded-lg focus:outline-none focus:ring-2 text-xs ${
                      config.reason.trim().length > 0 && config.reason.trim().length < 20
                        ? "border-red-300 focus:ring-red-500"
                        : "border-gray-300 focus:ring-blue-500"
                    }`}
                    rows={2}
                    required
                  />
                  {config.reason.trim().length > 0 && config.reason.trim().length < 20 && (
                    <p className="text-red-600 text-xs mt-1">
                      {config.reason.trim().length}/20 karakter minimum 
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex justify-end">
        <button
          onClick={handleSaveClick}
          disabled={!hasChanges || !isFormValid()}
          className="px-4 py-1.5 bg-nimons-green text-white text-sm font-medium rounded-lg hover:bg-nimons-green-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Simpan Global Flags
        </button>
      </div>

      <ConfirmationModal
        isOpen={showConfirm}
        title="Konfirmasi Perubahan Global Flags"
        message="Apakah Anda yakin ingin menyimpan perubahan global flags? Ini akan memengaruhi semua pengguna di platform."
        onConfirm={handleConfirmSave}
        onCancel={() => setShowConfirm(false)}
        loading={loading}
      />
    </div>
  );
}
