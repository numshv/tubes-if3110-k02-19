import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Navigate } from 'react-router-dom'; 
import { useAuth } from '../context/AuthContext'; 
import LoadingSpinner from '../components/common/LoadingSpinner';
import AuctionCard from '../components/auction/AuctionCard'; 

export default function AuctionListPage() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'active');
  const [searchQuery, setSearchQuery] = useState('');
  const [auctions, setAuctions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Hanya Buyer
  if (!authLoading && user?.role !== 'BUYER') {
      if (user?.role === 'SELLER') return <Navigate to="/dashboard" replace />;
      return <Navigate to="/login" replace />;
  }

  // 2. Fetch Data dari API
  useEffect(() => {
    const fetchAuctions = async () => {
      setIsLoading(true);
      try {
        const query = new URLSearchParams({
            status: activeTab, 
            search: searchQuery
        }).toString();

        // Asumsi endpoint PHP: GET /auction/list?status=...&search=...
        const response = await fetch(`/auction/list?${query}`, {
            headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) throw new Error("Gagal memuat data lelang");
        
        const data = await response.json();
        setAuctions(data.data || []); // Asumsi response { status: 'success', data: [...] }
      } catch (err) {
        console.error(err);
        setError("Terjadi kesalahan saat memuat lelang.");
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce search sederhana
    const timeoutId = setTimeout(() => {
        if (!authLoading) fetchAuctions();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [activeTab, searchQuery, authLoading]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (authLoading) return <div className="flex justify-center p-10"><LoadingSpinner /></div>;

  return (
    <div className="min-h-screen bg-white">
       <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-nimons-green">Nimonspedia</span>
          <span className="text-gray-400">|</span>
          <h1 className="text-lg font-semibold text-gray-700">Lelang</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center mb-8">
            <div className="inline-flex items-center p-1 bg-[#E4EBF5] rounded-[5px] gap-1 w-80">
                <button
                    onClick={() => handleTabChange('active')}
                    className={`px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 flex-1 text-center ${activeTab === 'active' ? 'bg-white text-nimons-green shadow-sm' : 'bg-transparent text-gray-500 hover:text-nimons-green'}`}
                >
                    Lelang Aktif
                </button>
                <button
                    onClick={() => handleTabChange('upcoming')} 
                    className={`px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 flex-1 text-center ${activeTab === 'upcoming' ? 'bg-white text-nimons-green shadow-sm' : 'bg-transparent text-gray-500 hover:text-nimons-green'}`}
                >
                    Lelang Akan Datang
                </button>
            </div>
        </div>
        
        {/* Search Bar */}
        <div className="max-w-xl mx-auto mb-8">
             <input 
               type="text" 
               placeholder="Cari lelang..." 
               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-nimons-green"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
        </div>

        {/* Content Grid */}
        {isLoading ? (
           <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : error ? (
            <div className="text-center text-red-500 py-12">{error}</div>
        ) : auctions.length > 0 ? (
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {auctions.map(auction => (
                <AuctionCard key={auction.auction_id} auction={auction} />
              ))}
           </div>
        ) : (
           <div className="text-center py-12 text-gray-500">Tidak ada lelang ditemukan.</div>
        )}
      </main>
    </div>
  );
}