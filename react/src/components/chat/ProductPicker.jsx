import { useState, useEffect } from "react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function ProductPicker({ storeId, onSelect, onClose }) {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (query.length >= 2) {
      const timer = setTimeout(() => {
        searchProducts();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setProducts([]);
      setSearched(false);
    }
  }, [query]);

  const searchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/chat/products/search?storeId=${storeId}&query=${encodeURIComponent(
          query
        )}`,
        { credentials: "include" }
      );
      const data = await response.json();
      setProducts(data || []);
      setSearched(true);
    } catch (error) {
      console.error("Error searching products:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end md:items-center justify-center z-50">
      <div className="bg-white w-full md:max-w-md md:rounded-lg max-h-[80vh] flex flex-col">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-lg">Pilih Produk</h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-4 border-b">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk..."
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-nimons-green"
            autoFocus
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : products.length > 0 ? (
            <div className="space-y-2">
              {products.map((product) => (
                <button
                  key={product.product_id}
                  onClick={() => onSelect(product)}
                  className="w-full flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    {product.main_image_path ? (
                      <img
                        src={product.main_image_path}
                        alt={product.product_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        📦
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">
                      {product.product_name}
                    </p>
                    <p className="text-nimons-green font-semibold">
                      Rp {product.price.toLocaleString("id-ID")}
                    </p>
                    <p className="text-sm text-gray-500">
                      Stok: {product.stock}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : searched ? (
            <div className="text-center py-8 text-gray-500">
              <p>Tidak ada produk ditemukan</p>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Ketik minimal 2 karakter untuk mencari</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
