import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, ImageIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmationModal from '../components/common/ConfirmationModal';
import TopUpModal from '../components/common/TopUpModal';
import BuyerNavbar from '../components/common/BuyerNavbar'; 
import SellerSidebar from '../components/common/SellerSidebar'; 

function AuctionStatusCard({ auction, user, onCancel, onStop, isLoadingAction }) {
  const isSeller = user?.role === 'SELLER' && parseInt(user?.storeId) === parseInt(auction.store_id);
  const hasBids = auction.bid_count > 0;

  if (auction.status === 'cancelled') {
    return (
      <div className="bg-red-50 border border-[#E02954] rounded-lg px-8 py-4">
        <h3 className="text-[#E02954] text-xl font-bold mb-1">CANCELLED</h3>
        <p className="text-[#40444E] text-sm">Reason for cancelling is {auction.cancelReason}</p>
      </div>
    );
  }

  if (auction.status === 'ended') {
    const progressPercent = 100;
    return (
      <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-green-700 text-sm font-semibold">Started from</span>
          <span className="text-green-700 text-sm font-semibold">End at</span>
        </div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-green-800 text-sm font-medium">
            {new Date(auction.start_time).toLocaleString('id-ID')}
          </span>
          <span className="text-green-800 text-sm font-medium">
            {new Date(auction.end_time).toLocaleString('id-ID')}
          </span>
        </div>
        <h3 className="text-black text-lg font-bold mb-1">
          Winning Bid - {auction.winner_name || 'No Winner'}
        </h3>
        <p className="text-[#42B549] text-2xl font-bold">
          Rp {parseInt(auction.current_price).toLocaleString('id-ID')} 
          <span className="text-sm font-normal ml-2">({auction.bid_count} bids)</span>
        </p>
      </div>
    );
  }

  if (auction.status === 'scheduled') {
    return (
      <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
        <div className="flex justify-between items-center">
          <span className="text-[#6F7071] text-[12px] font-semibold">Started from</span>
          <span className="text-[#6F7071] text-[12px] font-semibold">End at</span>
        </div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-[#40444E] text-[14px] font-bold">
            {new Date(auction.start_time).toLocaleString('id-ID')}
          </span>
          <span className="text-[#40444E] text-[14px] font-bold">
            {auction.end_time ? new Date(auction.end_time).toLocaleString('id-ID') : 'Saat selesai'}
          </span>
        </div>
        <div className='flex justify-between items-center'>
          <h3 className="text-black text-lg font-bold">Starting Bid</h3>
          <p className="text-[#42B549] text-xl font-bold">
            Rp {parseInt(auction.starting_price + auction.min_increment).toLocaleString('id-ID')}
          </p>
        </div>
        {isSeller && (
            <div className='w-full flex justify-end mt-4'>
              <button 
                onClick={onCancel}
                disabled={isLoadingAction || hasBids}
                className="w-1/3 py-2 px-2 bg-red-100 text-red-600 border border-red-200 rounded-lg text-[14px] font-semibold hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingAction ? 'Memproses...' : 'Batalkan Lelang'}
              </button>
            </div>
        )}
      </div>
    );
  }

  // Active status
  return (
    <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
      <div className="flex justify-between items-center">
        <span className="text-[#6F7071] text-[12px] font-semibold">Started from</span>
        <span className="text-[#6F7071] text-[12px] font-semibold">End at</span>
      </div>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[#40444E] text-[14px] font-bold">
          {new Date(auction.start_time).toLocaleString('id-ID')}
        </span>
        <span className="text-[#40444E] text-[14px] font-bold">
          {auction.end_time ? new Date(auction.end_time).toLocaleString('id-ID') : 'Saat selesai'}
        </span>
      </div>
      <div className='flex justify-between items-center'>
          <h3 className="text-black text-lg font-bold">
            {auction.bid_count === 0 ? 'Starting Bid' : `Current Winning Bid - ${auction.highest_bidder_name || 'Anonymous'}`}
          </h3>
          <p className="text-[#42B549] text-xl font-bold">
            Rp {parseInt(auction.current_price).toLocaleString('id-ID')} 
          </p>
        </div>
        {isSeller && (
        <div className='w-full flex justify-end mt-4'>
          {!hasBids ? (
            <button 
              onClick={onCancel}
              disabled={isLoadingAction}
              className="w-1/3 py-2 px-2 bg-red-100 text-red-600 border border-red-200 rounded-lg font-semibold hover:bg-red-200 transition-colors disabled:opacity-50"
            >
              {isLoadingAction ? 'Memproses...' : 'Batalkan Lelang'}
            </button>
          ) : (
            <button 
              onClick={onStop}
              disabled={isLoadingAction}
              className="w-1/3 py-2 px-2 bg-yellow-100 text-yellow-700 border border-yellow-200 rounded-lg font-semibold hover:bg-yellow-200 transition-colors disabled:opacity-50"
            >
              {isLoadingAction ? 'Memproses...' : 'Hentikan Lelang Sekarang'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function BidForm({ auction, user, socket, connected, userBalance = 0, onTopUpClick}) {
  const [bidAmount, setBidAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  const currentPrice = parseInt(auction.current_price);
  const minIncrement = parseInt(auction.min_increment);
  const minBid = currentPrice + minIncrement;
  const isHighestBidder = auction.bid_count > 0 && 
                          auction.highest_bidder_id === user.userId;
  const isInsufficientBalance = bidAmount && parseInt(bidAmount) > userBalance;
  const isBidTooLow = bidAmount && parseInt(bidAmount) < minBid;

  const handleBid = async () => {
    if (!socket || !connected) {
      showToast("Koneksi WebSocket tidak tersedia", "error");
      return;
    }
    
    setIsSubmitting(true);

    try {
      console.log("FRONTEND: Emitting auction:place_bid event now.");
      socket.emit('auction:place_bid', {
        auction_id: auction.auction_id,
        bid_amount: parseInt(bidAmount),
        user_id: user.userId
      });
      
      setBidAmount('');
      showToast("Bid berhasil ditempatkan!", "success");

    } catch (error) {
      console.error(error);
      showToast("Gagal melakukan bid", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-gray-300 rounded-lg p-4">
      <h3 className="text-lg font-bold mb-3">Bid your Price</h3>

      {isHighestBidder && (
        <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700 text-sm font-semibold">
            Anda adalah pemegang bid tertinggi saat ini
          </p>
        </div>
      )}
      
      <div className="mb-2">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600">Minimum bid</span>
          <span className="font-semibold">Rp {minBid.toLocaleString('id-ID')}</span>
        </div>
        <label className="block text-sm font-semibold mb-2">Bid Amount</label>
        <div className="relative">
          <span className="absolute left-3 top-3 text-gray-600 text-xl">Rp</span>
          <input
            type="number"
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
            className="w-full pl-12 pr-3 py-2 text-xl border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-green-500" 
            placeholder="0"
            disabled={isHighestBidder}
          />
        </div>
        {isBidTooLow && !isHighestBidder && (
          <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
            <span className="w-4 h-4 flex items-center justify-center rounded-full border border-red-500">!</span>
            You need to bid higher
          </p>
        )}
      </div>

      <div className="mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Your balance</span>
          <span className="font-semibold">Rp {userBalance.toLocaleString('id-ID')}</span>
        </div>
        {isInsufficientBalance && !isHighestBidder && (
          <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
            <span className="w-4 h-4 flex items-center justify-center rounded-full border border-red-500">!</span>
            Balance tidak cukup
          </p>
        )}
      </div>

      <button
        onClick={handleBid}
        disabled={!bidAmount || isBidTooLow || isInsufficientBalance || isSubmitting || isHighestBidder} 
        className="w-full py-3 bg-[#00AA5B] text-white rounded-lg font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-700 transition-colors"
      >
        {isSubmitting ? 'Memproses...' : 'Bid'}
      </button>

      {isInsufficientBalance && !isHighestBidder && (
        <p className="text-center text-sm mt-2">
          Balance tidak cukup? 
          <a 
            href="#" 
            onClick={(e) => { e.preventDefault(); onTopUpClick(); }} 
            className="text-green-600 hover:underline ml-1"
          >
            Top-up balance anda
          </a>
        </p>
      )}
    </div>
  );
}


export default function AuctionDetailPage() {
  const { auctionId } = useParams();
  const navigate = useNavigate();
  const { user, checkSession, isAuthenticated, loading: authLoading } = useAuth();
  const { socket, connected } = useSocket();
  const { showToast } = useToast();

  const [auction, setAuction] = useState(null);
  const [bidHistory, setBidHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [showFullDescription, setShowFullDescription] = useState(false);
  const [isDescriptionOverflow, setIsDescriptionOverflow] = useState(false);
  const descriptionRef = useRef(null); 

  const userBalance = user?.balance || 0;
  const isBuyer = user?.role === 'BUYER';

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showStopModal, setShowStopModal] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const [timeRemaining, setTimeRemaining] = useState(null);
  const fiveSecondsToastShown = useRef(false); 

  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreBids, setHasMoreBids] = useState(true);


  const isFinished = auction?.status === 'ended' || auction?.status === 'cancelled';
  const isSeller = user?.role === 'SELLER';
  const showBidForm = isBuyer && auction?.status === 'active';

  const isFullWidthLayout = isFinished || isSeller;
  const gridLayoutClass = isFullWidthLayout ? "lg:grid-cols-1" : "lg:grid-cols-3";
  const bidHistorySpanClass = isFullWidthLayout ? "lg:col-span-3" : "lg:col-span-2";

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/notfound', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Fetch Data Awal
  useEffect(() => {
    const fetchAuctionDetail = async () => {
      try {
        const response = await fetch(`/auction/${auctionId}`, {
          headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
          if (response.status === 404) throw new Error("Lelang tidak ditemukan");
          throw new Error("Gagal memuat data lelang");
        }

        const data = await response.json();
        setAuction(data.data);
        setBidHistory(data.bids || []);
      } catch (err) {
        showToast(err.message, "error");
        navigate('/app/auction');
      } finally {
        setLoading(false);
      }
    };

    fetchAuctionDetail();
  }, [auctionId, navigate, showToast]);

  // Countdown Timer Logic 
  useEffect(() => {
    if (!auction) return;

    // Helper function untuk hitung remaining time
    const calculateTimeRemaining = () => {
      const { status, end_time, start_time, bid_count } = auction;
      
      // Case 1: Scheduled, countdown ke start_time
      if (status === 'scheduled') {
        const startTime = new Date(start_time).getTime();
        const now = Date.now();
        const diff = startTime - now;
        
        if (diff <= 0) return 0;
        return Math.round(diff / 1000);
      }
      
      // Case 2: Active tanpa bid, freeze di 15 detik
      if (status === 'active' && bid_count === 0) {
        return 15;
      }
      
      // Case 3: Active dengan bid, countdown dari end_time
      if (status === 'active' && bid_count > 0 && end_time) {
        const endTime = new Date(end_time).getTime();
        const now = Date.now();
        const diff = endTime - now;
        
        console.log('=== COUNTDOWN DEBUG ===');
        console.log('end_time (raw):', end_time);
        console.log('end_time (parsed):', new Date(end_time).toISOString());
        console.log('endTime (ms):', endTime);
        console.log('now (ms):', now);
        console.log('diff (ms):', diff);
        console.log('diff (seconds):', Math.round(diff / 1000));
        console.log('======================');
        
        if (diff <= 0) return 0;
        return Math.round(diff / 1000); 
      }
      
      // Case 4: Ended/Cancelled
      return 0;
    };

    // Initial calculation
    setTimeRemaining(calculateTimeRemaining());

    // Setup interval untuk update setiap detik 
    if (
      (auction.status === 'active' && auction.bid_count > 0 && auction.end_time) ||
      auction.status === 'scheduled'
    ) {
      const interval = setInterval(() => {
        const remaining = calculateTimeRemaining();
        setTimeRemaining(remaining);
        
        if (remaining === 5 && !fiveSecondsToastShown.current && auction.status === 'active') {
            showToast("PERINGATAN! Lelang akan berakhir dalam 5 detik!", "warning");
            fiveSecondsToastShown.current = true; 
        } else if (remaining > 5) {
             fiveSecondsToastShown.current = false;
        }

        // if countdown habis, stop interval
        if (remaining <= 0) {
          clearInterval(interval);
        }
      }, 1000);

      const syncInterval = setInterval(async () => {
        try {
          const response = await fetch(`/auction/${auctionId}`, {
            headers: { 'Accept': 'application/json' }
          });
          if (response.ok) {
            const data = await response.json();
            setAuction(prev => ({
              ...prev,
              end_time: data.data.end_time,
              start_time: data.data.start_time
            }));
            console.log('Drift correction: synced with server');
          }
        } catch (err) {
          console.error('Drift sync error:', err);
        }
      }, 30000);
      
      return () => {
        clearInterval(interval);
        clearInterval(syncInterval);
      };
    }
    
  }, [auction]); // Re-run saat auction data berubah

  // Helper untuk format display
  const formatTimeDisplay = (totalSeconds) => {
    if (totalSeconds === null) return { hours: '00', minutes: '00', seconds: '00' };
    
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    return {
      hours: String(hours).padStart(2, '0'),
      minutes: String(minutes).padStart(2, '0'),
      seconds: String(seconds).padStart(2, '0'),
    };
  };
  
  const timeDisplay = formatTimeDisplay(timeRemaining);

  // WebSocket integration
  useEffect(() => {
    if (!socket || !auctionId) return;

    socket.emit('auction:join', { auctionId });

    const handleAuctionUpdate = (updatedAuctionData) => {
      console.log('Auction update received:', updatedAuctionData);
      
      // Update auction state dengan end_time baru
      setAuction(prev => ({ 
        ...prev, 
        ...updatedAuctionData 
      }));
      
      showToast("Penawaran baru masuk!", "info"); 
    };
    
    const handleAuctionEnded = (finalAuctionData) => {
      setAuction(prev => ({ ...prev, ...finalAuctionData, status: 'ended' }));
      
      if (finalAuctionData.winner_id && parseInt(finalAuctionData.winner_id) === parseInt(user?.userId)) {
        showToast("SELAMAT! Anda Memenangkan Lelang!", "success");
      } else {
        showToast("Lelang telah berakhir!", "success");
      }
      
      fiveSecondsToastShown.current = false;
    };

    const handleAuctionCancelled = (data) => {
      console.log('Auction cancelled:', data);
      setAuction(prev => ({ ...prev, status: 'cancelled' }));
      showToast("Lelang telah dibatalkan", "info");
    };

    const handleBalanceUpdateSuccess = () => {
      checkSession();
    };
    
    socket.on('auction:update', handleAuctionUpdate);
    socket.on('auction:ended', handleAuctionEnded);
    socket.on('auction:cancelled', handleAuctionCancelled);
    socket.on('auction:balance_update_success', handleBalanceUpdateSuccess);
    socket.on('auction:bid_history', (newBid) => {
      setBidHistory(prev => [newBid, ...prev]);
    });
    socket.on('auction:error', (data) => {
      const errorMessage = typeof data === 'string' ? data : (data?.message || 'Terjadi kesalahan');
      showToast(errorMessage, "error");
    });

    return () => {
      socket.emit('auction:leave', { auctionId });
      socket.off('auction:update', handleAuctionUpdate);
      socket.off('auction:ended', handleAuctionEnded);
      socket.off('auction:cancelled', handleAuctionCancelled);
      socket.off('auction:balance_update_success', handleBalanceUpdateSuccess);
      socket.off('auction:bid_history');
      socket.off('auction:error');
    };
  }, [socket, auctionId, showToast, checkSession, user?.userId]); 

  // Description overflow
  useEffect(() => {
    if (auction && descriptionRef.current) {
        const limitHeight = 100; 
        
        if (descriptionRef.current.scrollHeight > limitHeight) {
            setIsDescriptionOverflow(true);
        } else {
            setIsDescriptionOverflow(false);
        }
        
        descriptionRef.current.style.maxHeight = showFullDescription ? 'none' : `${limitHeight}px`;
        descriptionRef.current.style.overflow = showFullDescription ? 'visible' : 'hidden';
    }
  }, [auction, showFullDescription]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!auction) return null;

  const loadMoreBids = async () => {
    setLoadingMore(true);
    try {
      const response = await fetch(`/auction/${auctionId}/bids?offset=${bidHistory.length}&limit=10`);
      const data = await response.json();
      
      if (data.status === 'success') {
        setBidHistory(prev => [...prev, ...data.bids]);
        setHasMoreBids(data.has_more);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
};

  const handleCancelClick = () => setShowCancelModal(true);
  const handleStopClick = () => setShowStopModal(true);

  const handleConfirmCancel = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`/auction/cancel`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ auction_id: auctionId })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        showToast(result.message || 'Lelang berhasil dibatalkan', "success");
        setAuction(prev => ({ ...prev, status: 'cancelled' }));
        setShowCancelModal(false);
      } else {
        throw new Error(result.message || "Gagal membatalkan lelang");
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmStop = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`/auction/stop`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ auction_id: auctionId })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        showToast('Lelang berhasil dihentikan', "success");
        setAuction(prev => ({ ...prev, status: 'ended' }));
        setShowStopModal(false);
      } else {
        throw new Error(result.message || "Gagal menghentikan lelang");
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };
  return (
    <div className={`min-h-screen bg-white ${isSeller ? 'flex' : ''}`}>
      {isSeller && <SellerSidebar />}
      <div className={`flex-1 ${isSeller ? 'pt-0' : ''}`}>
        {!isSeller ? (
            <BuyerNavbar onTopUpClick={() => setShowTopUpModal(true)} />
        ) : (
            <></>
        )}

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className='flex w-full justify-between items-center mb-2'>
            <h1 className="text-3xl font-bold">{auction.product_name}</h1>
            <p className="text-m font-bold text-[#40444E]">Qty: {auction.quantity}</p>
          </div>
          <div className='flex w-full justify-between items-center'>
            <p className="text-[#6F7071] font-semibold flex items-center gap-2">
              Auctioned by 
              <a href={`/store/${auction.store_id}`} className="font-semibold text-[#40444E] hover:underline cursor-pointer">
                {auction.store_name}
              </a>
            </p>
            {auction.status !== 'ended' && auction.status !== 'cancelled' && (
              <div className="flex items-center gap-2 text-gray-700">
                <span className="text-sm font-semibold">
                  {auction.status === 'scheduled' ? 'Mulai dalam' : 'Sisa Waktu'}
                </span>
                <div className="flex items-center gap-1">
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeDisplay.hours}
                  </div>
                  <span className="text-xl font-semibold">:</span>
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeDisplay.minutes}
                  </div>
                  <span className="text-xl font-semibold">:</span>
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeDisplay.seconds}
                  </div>
                </div>
              </div>
            )}        
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-1">
            <div className="w-full aspect-square bg-[#E4EBF5] rounded-lg flex items-center justify-center">
              {auction.main_image_path ? (
                <img src={auction.main_image_path} alt={auction.product_name} className="w-full h-full object-cover rounded-lg" />
              ) : (
                <ImageIcon className="w-24 h-24 text-[#C9CED5]" strokeWidth={1.5} />
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <AuctionStatusCard 
              auction={auction} 
              timeRemaining={timeRemaining}
              user={user}
              onCancel={handleCancelClick}
              onStop={handleStopClick}
              isLoadingAction={actionLoading}
            />

            <div className="flex gap-4">
              <div>
                <span className="text-[#00AA5B] text-[14px] font-bold">Starting Price:</span>
                <span className="ml-2 font-bold text-[#00AA5B] text-[14px]">
                  Rp {parseInt(auction.starting_price).toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-[#40444E] text-[14px] font-bold">Minimum increment:</span>
                <span className="ml-2 text-[14px] font-bold text-[#40444E]">
                  Rp {parseInt(auction.min_increment).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div>
              <div 
                ref={descriptionRef}
                className="text-black leading-relaxed text-[14px] description-content"
                dangerouslySetInnerHTML={{ __html: auction.description }}
              />
              
              {(isDescriptionOverflow || showFullDescription) && (
                <button 
                    onClick={() => setShowFullDescription(prev => !prev)}
                    className="text-[#00AA5B] hover:underline text-sm font-semibold inline-block mt-2"
                >
                    {showFullDescription ? 'Tutup' : 'Lihat Selengkapnya'}
                </button>
              )}
              </div>
          </div>
        </div>

        <div className={`grid grid-cols-1 ${gridLayoutClass} gap-6`}>
          <div className={bidHistorySpanClass}>
            
            {bidHistory.length === 0 ? (
              <>
                <h2 className="text-2xl font-bold mb-4">Bid History</h2>
                {isBuyer ? (
                  <div>Become the first one to bid!</div>
                ) : (
                  <div>No one bid on it yet</div>
                )}
                
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold mb-4">Bid History</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b-2 border-gray-300">
                      <tr>
                        <th className="text-left py-3 px-4 font-semibold">Bidder</th>
                        <th className="text-right py-3 px-4 font-semibold">Amount</th>
                        <th className="text-right py-3 px-4 font-semibold">Time</th>
                      </tr>
                    </thead>
                    <tbody className='text-[14px] text-[#6F7071] font-semibold'>
                      {bidHistory.map((bid, index) => (
                        <tr
                          key={index}
                          className={`border-b border-gray-200 ${
                            bid.bidder_id === user?.userId ? 'bg-green-50' : ''
                          }`}
                        >
                          <td className="py-3 px-4">
                            {bid.user_name || 'Anonymous'}
                          </td>
                          <td className="text-right py-3 px-4 font-semibold">
                            Rp {parseInt(bid.bid_amount).toLocaleString('id-ID')}
                          </td>
                          <td className="text-right py-3 px-4 text-sm">
                            {new Date(bid.bid_time).toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                {hasMoreBids && bidHistory.length >= 10 &&  (
                  <div className="text-center mt-4">
                    <button
                      onClick={loadMoreBids}
                      disabled={loadingMore}
                      className="text-[#00AA5B] hover:underline font-semibold"
                    >
                      {loadingMore ? 'Loading...' : 'Load More'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {showBidForm && (
          <div className="lg:col-span-1">
            <BidForm 
              auction={auction} 
              user={user} 
              socket={socket}
              connected={connected}
              userBalance={userBalance}
              onTopUpClick={() => setShowTopUpModal(true)}
            />
          </div>
          )}
        </div>
      </main>
      </div>

      <ConfirmationModal
        show={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleConfirmCancel}
        title="Batalkan Lelang"
        message="Apakah Anda yakin ingin membatalkan lelang ini? Tindakan ini tidak dapat dibatalkan."
        confirmText="Ya, Batalkan"
        cancelText="Tidak"
        variant="danger"
        isLoading={actionLoading}
      />

      <ConfirmationModal
        show={showStopModal}
        onClose={() => setShowStopModal(false)}
        onConfirm={handleConfirmStop}
        title="Hentikan Lelang"
        message="Apakah Anda yakin ingin menghentikan lelang ini sekarang? Pemenang saat ini akan menjadi pemenang lelang."
        confirmText="Ya, Hentikan"
        cancelText="Tidak"
        variant="warning"
        isLoading={actionLoading}
      />

      <TopUpModal 
        show={showTopUpModal} 
        onClose={() => setShowTopUpModal(false)}
        onSuccess={checkSession} 
      />
    </div>
  );
}