import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, ImageIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmationModal from '../components/common/ConfirmationModal';
import TopUpModal from '../components/common/TopUpModal';

function AuctionStatusCard({ auction, timeRemaining, user, onCancel, onStop, isLoadingAction }) {
  const isSeller = user?.role === 'SELLER' && parseInt(user?.storeId) === parseInt(auction.store_id);
  const hasBids = auction.bid_count > 0;

  if (auction.status === 'cancelled') {
    return (
      <div className="bg-red-50 border border-[#E02954] rounded-lg px-8 py-4">
        <h3 className="text-[#E02954] text-xl font-bold mb-1">CANCELLED</h3>
        <p className="text-[#40444E] text-sm">Lelang ini telah dibatalkan oleh penjual.</p>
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
        <div className="relative w-full h-2 bg-green-200 rounded-full mb-4">
          <div 
            className="absolute h-2 bg-green-500 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
          <div 
            className="absolute w-4 h-4 bg-green-600 rounded-full border-2 border-white -top-1 transition-all"
            style={{ left: `calc(${progressPercent}% - 8px)` }}
          />
        </div>
        <div className="bg-white border border-green-300 rounded p-3">
          <h3 className="text-green-800 text-lg font-bold mb-1">
            Winning Bid - {auction.winner_name || 'No Winner'}
          </h3>
          <p className="text-green-700 text-2xl font-bold">
            Rp {parseInt(auction.current_price).toLocaleString('id-ID')} 
            <span className="text-sm font-normal ml-2">({auction.bid_count} bids)</span>
          </p>
        </div>
      </div>
    );
  }

  if (auction.status === 'scheduled') {
    return (
      <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
        <div className="relative w-full h-2 bg-gray-200 rounded-full mb-1">
          <div 
            className="absolute h-2 bg-green-500 rounded-full"
            style={{ width: '0%' }}
          />
          <div 
            className="absolute w-4 h-4 bg-[#42B549] rounded-full border-2 border-white -top-1"
            style={{ left: '0' }}
          />
        </div>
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
          <div className='flex flex-col'>
            <h3 className="text-black text-lg font-bold">Starting Bid</h3>
            <p className="text-[#42B549] text-xl font-bold">
              Rp {parseInt(auction.starting_price).toLocaleString('id-ID')}
            </p>
          </div>
          {isSeller && (
            <div>
              <button 
                onClick={onCancel}
                disabled={isLoadingAction || hasBids}
                className="w-full py-2 px-2 bg-red-100 text-red-600 border border-red-200 rounded-lg text-[14px] font-semibold hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingAction ? 'Memproses...' : 'Batalkan Lelang'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Active status
  const progressPercent = 50;
  return (
    <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
      <div className="relative w-full h-2 bg-gray-200 rounded-full mb-1">
        <div 
          className="absolute h-2 bg-green-500 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
        <div 
          className="absolute w-4 h-4 bg-[#42B549] rounded-full border-2 border-white -top-1"
          style={{ left: `calc(${progressPercent}% - 8px)` }}
        />
      </div>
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
          <div className='flex flex-col'>
            <h3 className="text-black text-lg font-bold">
              {auction.bid_count === 0 ? 'Starting Bid' : `Current Winning Bid - ${auction.highest_bidder_name || 'Anonymous'}`}
            </h3>
            <p className="text-[#42B549] text-xl font-bold">
              Rp {parseInt(auction.current_price).toLocaleString('id-ID')} 
            </p>
          </div>
          {isSeller && (
            <div>
              {!hasBids ? (
                <button 
                  onClick={onCancel}
                  disabled={isLoadingAction}
                  className="w-full py-2 px-2 bg-red-100 text-red-600 border border-red-200 rounded-lg font-semibold hover:bg-red-200 transition-colors disabled:opacity-50"
                >
                  {isLoadingAction ? 'Memproses...' : 'Batalkan Lelang'}
                </button>
              ) : (
                <button 
                  onClick={onStop}
                  disabled={isLoadingAction}
                  className="w-full py-2 px-2 bg-yellow-100 text-yellow-700 border border-yellow-200 rounded-lg font-semibold hover:bg-yellow-200 transition-colors disabled:opacity-50"
                >
                  {isLoadingAction ? 'Memproses...' : 'Hentikan Lelang Sekarang'}
                </button>
              )}
            </div>
          )}
        </div>
      {/* <h3 className="text-black text-lg font-bold">
        {auction.bid_count === 0 ? 'Starting Bid' : `Current Winning Bid - ${auction.highest_bidder_name || 'Anonymous'}`}
      </h3>
      <div className='flex gap-2 items-center'>
        <p className="text-[#42B549] text-xl font-bold">
          Rp {parseInt(auction.current_price).toLocaleString('id-ID')} 
        </p>
        <p className="text-sm font-semibold text-[#6F7071]">({auction.bid_count} bids)</p>
      </div>

      {isSeller && (
        <div>
          {!hasBids ? (
            <button 
              onClick={onCancel}
              disabled={isLoadingAction}
              className="w-full py-2 bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold hover:bg-red-200 transition-colors disabled:opacity-50"
            >
              {isLoadingAction ? 'Memproses...' : 'Batalkan Lelang'}
            </button>
          ) : (
            <button 
              onClick={onStop}
              disabled={isLoadingAction}
              className="w-full py-2 bg-yellow-100 text-yellow-700 border border-yellow-200 rounded-lg font-bold hover:bg-yellow-200 transition-colors disabled:opacity-50"
            >
              {isLoadingAction ? 'Memproses...' : 'Hentikan Lelang Sekarang'}
            </button>
          )}
        </div>
      )} */}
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
          />
        </div>
        {isBidTooLow && (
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
        {isInsufficientBalance && (
          <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
            <span className="w-4 h-4 flex items-center justify-center rounded-full border border-red-500">!</span>
            Balance tidak cukup
          </p>
        )}
      </div>

      <button
        onClick={handleBid}
        disabled={!bidAmount || isBidTooLow || isInsufficientBalance || isSubmitting} 
        className="w-full py-3 bg-[#00AA5B] text-white rounded-lg font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-green-700 transition-colors"
      >
        {isSubmitting ? 'Memproses...' : 'Bid'}
      </button>

      {isInsufficientBalance && (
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
  const { user, isAuthenticated, checkSession } = useAuth();
  const { socket, connected } = useSocket();
  const { showToast } = useToast();

  const [auction, setAuction] = useState(null);
  const [bidHistory, setBidHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showAllBids, setShowAllBids] = useState(false);

  const [showFullDescription, setShowFullDescription] = useState(false);
  const [isDescriptionOverflow, setIsDescriptionOverflow] = useState(false);
  const descriptionRef = useRef(null); 

  const userBalance = user?.balance || 0;
  const isBuyer = user?.role === 'BUYER';

  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showStopModal, setShowStopModal] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const [timeRemaining, setTimeRemaining] = useState(15); 
  const timerRef = useRef(null); 
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // 1. Fetch Data Awal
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

  useEffect(() => {
    if (!auction || auction.status !== 'active' || !connected) {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
            setIsTimerRunning(false);
        }
        // Jika Lelang Aktif tapi Belum ada Bid (Sesuai QnA: timer freeze di 15)
        if (auction?.status === 'active' && auction.bid_count === 0) {
            setTimeRemaining(15);
        }
        return;
    }
    
    if (isTimerRunning) {
        // Jika timer sudah berjalan, biarkan saja
        if (timerRef.current) return;
        
        // Setup interval (hanya sekali)
        timerRef.current = setInterval(() => {
            setTimeRemaining(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    timerRef.current = null;
                    setIsTimerRunning(false);
                    // Trigger reload data atau handle auction end (Otomatis di Node.js)
                    // Jika timer habis, asumsikan Node.js akan mengirim event 'auction:ended'
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    } else if (auction?.status === 'active' && auction.bid_count > 0 && timeRemaining === 0) {
        // Jika status aktif, ada bid, tapi timer 0 (kasus join saat lelang akan berakhir)
        // Node.js harus segera mengirim event ended, tapi kita jaga-jaga
        setTimeRemaining(0); 
    }

  }, [auction, connected, isTimerRunning]);

  // Helper untuk memformat tampilan waktu (Hours, Minutes, Seconds)
  const formatTimeDisplay = (totalSeconds) => {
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

  // 3. WebSocket Integration
  useEffect(() => {
      if (!socket || !auctionId || !auction) return; // Pastikan data auction sudah ada

      const roomKey = `auction:${auctionId}`;
      socket.emit('auction:join', { auctionId });

      const handleAuctionUpdate = (updatedAuctionData) => {
          setAuction(prev => ({ ...prev, ...updatedAuctionData }));
          showToast("Penawaran baru masuk!", "info");
          
          // <<< Logika Reset Timer 15 Detik saat ada bid baru >>>
          setTimeRemaining(15);
          setIsTimerRunning(true);
          // <<< End Logika Reset Timer >>>
      };
      
      // Listener untuk event saat Node.js secara eksplisit mengakhiri lelang
      const handleAuctionEnded = (finalAuctionData) => {
          setAuction(prev => ({ ...prev, ...finalAuctionData, status: 'ended' }));
          showToast("Lelang telah berakhir!", "success");
          setIsTimerRunning(false);
      };

      // Listener untuk sinkronisasi balance setelah bid berhasil
      const handleBalanceUpdateSuccess = () => {
          checkSession(); // Panggil fungsi dari useAuth untuk refresh saldo user
      };
      
      // Tambahkan listener baru
      socket.on('auction:update', handleAuctionUpdate);
      socket.on('auction:ended', handleAuctionEnded); // Event saat timer 15 detik berakhir
      socket.on('auction:balance_update_success', handleBalanceUpdateSuccess);
      socket.on('auction:bid_history', (newBid) => {
        setBidHistory(prev => [newBid, ...prev]);
      });

      socket.on('auction:error', (data) => {
        const errorMessage = typeof data === 'string' ? data : (data?.message || 'Terjadi kesalahan');
        showToast(errorMessage, "error");
      });
      
      // ... (listener lama: auction:bid_history, auction:error)

      return () => {
          socket.emit('auction:leave', { auctionId });
          socket.off('auction:update', handleAuctionUpdate);
          socket.off('auction:ended', handleAuctionEnded);
          socket.off('auction:balance_update_success', handleBalanceUpdateSuccess);
          socket.off('auction:bid_history');
          socket.off('auction:error');
          // ... (cleanup listener lama)
      };
  }, [socket, auctionId, showToast, auction, checkSession]); // Tambahkan auction & checkSession ke dependency array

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

  const displayedBids = showAllBids ? bidHistory : bidHistory.slice(0, 10);


  const handleCancelClick = () => {
    setShowCancelModal(true);
  };

  const handleStopClick = () => {
    setShowStopModal(true);
  };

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
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 py-3 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/app/auction')}
              className="text-gray-600 hover:text-gray-800"
            >
              ← Back
            </button>
            <span className="text-xl font-bold text-green-600">wbdpedia</span>
            <span className="text-gray-400">|</span>
            <h1 className="text-lg font-semibold text-gray-700">Auction</h1>
          </div>
          <div className="flex items-center gap-4">
            {user && (
              <>
                <button 
                  onClick={() => setShowTopUpModal(true)} 
                  className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold"
                >
                  Rp {userBalance.toLocaleString('id-ID')}
                </button>
                <div className="flex items-center gap-2">
                  <User className="w-6 h-6 text-gray-600" />
                  <span className="font-semibold">{user.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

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
                // use dangerouslySetInnerHTML to render HTML tags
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            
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
                      {displayedBids.map((bid, index) => (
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
                
                {!showAllBids && bidHistory.length > 10 && (
                  <div className="text-center mt-4">
                    <button
                      onClick={() => setShowAllBids(true)}
                      className="text-[#00AA5B] hover:underline font-semibold"
                    >
                      Load More
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="lg:col-span-1">
            {isBuyer && auction.status === 'active' && (
              
              <BidForm 
                auction={auction} 
                user={user} 
                socket={socket}
                connected={connected}
                userBalance={userBalance}
                onTopUpClick={() => setShowTopUpModal(true)}
              />
            )}
          </div>
        </div>
      </main>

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