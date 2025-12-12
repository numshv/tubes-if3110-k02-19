import { useLocation } from "react-router-dom";

export default function FeatureDisabled() {
  const location = useLocation();
  const { reason, isGlobal } = location.state || {};

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto bg-yellow-100 rounded-full flex items-center justify-center">
            <svg
              className="w-10 h-10 text-yellow-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          Fitur Tidak Tersedia
        </h1>

        <p className="text-gray-600 mb-6">
          {reason || "Fitur ini sedang tidak tersedia untuk saat ini."}
        </p>

        {isGlobal && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-yellow-700">
              Fitur sedang dalam maintenance. Silakan coba lagi nanti.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <button
            onClick={() => window.location.href = '/'}
            className="w-full py-2 px-4 bg-nimons-green text-white rounded-lg hover:bg-nimons-green-dark transition-colors"
          >
            Kembali ke Beranda
          </button>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    </div>
  );
}
