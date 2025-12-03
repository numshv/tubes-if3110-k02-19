import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="mb-6">
          <div className="text-8xl font-bold text-gray-200">404</div>
        </div>

        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          Halaman Tidak Ditemukan
        </h1>

        <p className="text-gray-600 mb-6">
          Maaf, halaman yang Anda cari tidak dapat ditemukan.
        </p>

        <div className="flex flex-col gap-3">
          <Link
            to="/"
            className="w-full py-2 px-4 bg-nimons-green text-white rounded-lg hover:bg-nimons-green-dark transition-colors"
          >
            Kembali ke Beranda
          </Link>
          <button
            onClick={() => window.history.back()}
            className="w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Kembali
          </button>
        </div>
      </div>
    </div>
  );
}
