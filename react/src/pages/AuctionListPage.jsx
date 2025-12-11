import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate, Navigate } from 'react-router-dom'; 
import { useAuth } from '../context/AuthContext'; 
import { io } from 'socket.io-client';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AuctionCard from '../components/auction/AuctionCard'; 

const socket = io('http://localhost:3000', {
  withCredentials: true,
  autoConnect: true
});

export default function AuctionListPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isAuthenticated} = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'active');
  const [searchQuery, setSearchQuery] = useState('');
  const [auctions, setAuctions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Hanya Buyer
  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        navigate('/notfound', { replace: true });
        return;
      }
      if (user?.role !== 'BUYER') {
        if (user?.role === 'SELLER') {
          navigate('/notfound', { replace: true });
        }
      }
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  // 2. Fetch dari PHP endpoint
  const fetchAuctions = useCallback(async () => {
    if (authLoading) return;
    
    setIsLoading(true);
    try {
      const status = activeTab === 'active' ? 'active' : 'scheduled';
      const query = new URLSearchParams({
          status: status, 
          search: searchQuery
      }).toString();

      // PHP endpoint
      const response = await fetch(`/auction/list?${query}`, {
          headers: { 'Accept': 'application/json' }
      });
      
      if (!response.ok) throw new Error("Gagal memuat data lelang");
      
      const data = await response.json();
      
      const transformedAuctions = (data.data || []).map(auction => ({
        auction_id: auction.auction_id,
        title: auction.product_name,
        storeName: auction.store_name,
        currentBid: parseInt(auction.current_price || 0),
        bidderCount: parseInt(auction.bid_count || 0),
        status: auction.status,
        imageUrl: auction.main_image_path,
        startDateTime: auction.start_time,
        endDateTime: auction.end_time
      }));
      
      setAuctions(transformedAuctions);
      setError(null);
    } catch (err) {
      console.error('Fetch auctions error:', err);
      setError("Terjadi kesalahan saat memuat lelang.");
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, searchQuery, authLoading]);

  // 3. Fetch data saat tab/search berubah
  useEffect(() => {
    const timeoutId = setTimeout(() => {
        fetchAuctions();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [fetchAuctions]);

  // 4. Setup Socket Listener untuk status update
  useEffect(() => {
      const handleStatusUpdate = (data) => {
          console.log('Auction status update received:', data);
          
          setAuctions(prev => prev.map(auction => 
              auction.auction_id === data.auction_id 
                  ? { ...auction, status: data.status, bidderCount: data.bid_count || auction.bidderCount }
                  : auction
          ));
          
          if (data.status === 'active' && activeTab === 'upcoming') {
              setAuctions(prev => prev.filter(a => a.auction_id !== data.auction_id));
          } else if (data.status === 'active' && activeTab === 'active') {
              fetchAuctions();
          }
      };

      const handleGlobalUpdate = (data) => {
          console.log('Global auction update:', data);
          
          setAuctions(prev => prev.map(auction => 
              auction.auction_id === data.auction_id 
                  ? { 
                      ...auction, 
                      bidderCount: data.bid_count !== undefined ? data.bid_count : auction.bidderCount,
                      endDateTime: data.end_time || auction.endDateTime,
                      status: data.status || auction.status
                    }
                  : auction
          ));
      };

      const handleNewAuction = (data) => {
          console.log('New auction created:', data);
          
          // Check if auction status matches current tab
          const shouldShow = (activeTab === 'active' && data.status === 'active') || 
                            (activeTab === 'upcoming' && data.status === 'scheduled');
          
          if (shouldShow) {
              // Transform the data to match our auction structure
              const newAuction = {
                  auction_id: data.auction_id,
                  title: data.product_name,
                  storeName: data.store_name,
                  currentBid: parseInt(data.current_price || 0),
                  bidderCount: 0,
                  status: data.status,
                  imageUrl: data.main_image_path,
                  startDateTime: data.start_time,
                  endDateTime: data.end_time
              };
              
              // Add to the beginning of the list
              setAuctions(prev => [newAuction, ...prev]);
          }
    };

      const handleAuctionEnded = (data) => {
          // Remove the ended auction from the list immediately
          setAuctions(prev => {
              const filtered = prev.filter(auction => auction.auction_id !== data.auction_id);
              console.log('Auctions after filter:', filtered.length);
              return filtered;
          });
          
      };

      const handleConnect = () => {
          console.log('Socket connected to auction service');
      };

      const handleError = (error) => {
          console.error('Socket error:', error);
      };
      
      socket.on('connect', handleConnect);
      socket.on('auction:new', handleNewAuction);
      socket.on('auction:status_update', handleStatusUpdate);
      socket.on('auction:update_global', handleGlobalUpdate);
      socket.on('auction:ended_global', handleAuctionEnded);
      socket.on('connect_error', handleError);

      // Connect socket saat component mount
      if (!socket.connected) {
          socket.connect();
      }

      return () => {
          socket.off('connect', handleConnect);
          socket.off('auction:new', handleNewAuction);
          socket.off('auction:status_update', handleStatusUpdate);
          socket.off('auction:update_global', handleGlobalUpdate);
          socket.off('auction:ended_global', handleAuctionEnded);
          socket.off('connect_error', handleError);
      };
  }, [fetchAuctions, activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  if (authLoading) return <div className="flex justify-center p-10"><LoadingSpinner /></div>;

  return (
    <div className="min-h-screen bg-white">
       <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-green-600">wbdpedia</span>
          <span className="text-gray-400">|</span>
          <h1 className="text-lg font-semibold text-gray-700">Lelang</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center mb-8">
            <div className="grid grid-cols-2 p-1 bg-[#E4EBF5] rounded-[5px] gap-1">
                <button
                    onClick={() => handleTabChange('active')}
                    className={`px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 flex-1 text-center ${activeTab === 'active' ? 'bg-white text-green-600 shadow-sm' : 'bg-transparent text-gray-500 hover:text-green-600'}`}
                >
                    Lelang Aktif
                </button>
                <button
                    onClick={() => handleTabChange('upcoming')} 
                    className={`px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 flex-1 text-center ${activeTab === 'upcoming' ? 'bg-white text-green-600 shadow-sm' : 'bg-transparent text-gray-500 hover:text-green-600'}`}
                >
                    Lelang Akan Datang
                </button>
            </div>
        </div>
        
        <div className="max-w-xl mx-auto mb-8">
             <input 
               type="text" 
               placeholder="Cari lelang..." 
               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-green-600"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
        </div>

        {isLoading ? (
           <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : error ? (
            <div className="text-center text-red-500 py-12">{error}</div>
        ) : auctions.length > 0 ? (
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {auctions.map(auction => (
                <AuctionCard 
                  key={auction.auction_id} 
                  auction={auction}
                  socket={socket}
                  onClick={() => navigate(`/auction/${auction.auction_id}`)}
                />
              ))}
           </div>
        ) : (
           <div className="text-center py-12 text-gray-500">Tidak ada lelang ditemukan.</div>
        )}
      </main>
    </div>
  );
}