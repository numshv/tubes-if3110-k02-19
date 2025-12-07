import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, ImageIcon } from 'lucide-react';

// Dummy data - nanti bisa dipindah ke file terpisah atau fetch dari API
const auctionsData = [
  { 
    id: 1, 
    title: 'Celana Cargo Tactical Military Style Premium', 
    storeName: 'Toko wbdjaya', 
    storeId: 101,
    currentBid: 58000,
    startingPrice: 58000,
    bidderCount: 0, 
    endDateTime: new Date(Date.now() + 20 * 60 * 60 * 1000 + 18 * 60 * 1000 + 4 * 1000).toISOString(),
    startDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    description: 'Celana cargo tactical dengan bahan premium dan banyak kantong. Cocok untuk outdoor activities dan daily wear. Material breathable dan tahan lama.',
    quantity: 2,
    minIncrement: 5000,
    status: 'scheduled',
    winnerId: null,
    winnerName: null
  },
  { 
    id: 2, 
    title: 'Kemeja Flannel Kotak', 
    storeName: 'Fashion Store', 
    storeId: 102,
    currentBid: 125000,
    startingPrice: 100000,
    bidderCount: 12, 
    endDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000 + 45 * 60 * 1000 + 20 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    description: 'Kemeja flannel motif kotak-kotak yang stylish. Material cotton yang nyaman dan breathable. Cocok untuk casual dan semi-formal.',
    quantity: 1,
    minIncrement: 10000,
    status: 'active',
    winnerId: null,
    winnerName: null
  },
  { 
    id: 3, 
    title: 'Sepatu Running Nike', 
    storeName: 'Sport Station', 
    storeId: 103,
    currentBid: 850000,
    startingPrice: 700000,
    bidderCount: 25, 
    endDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    description: 'Sepatu Nike running original dengan teknologi air cushioning. Ringan dan nyaman untuk lari jarak jauh. Kondisi 95% like new.',
    quantity: 1,
    minIncrement: 50000,
    status: 'ended',
    winnerId: 5,
    winnerName: 'Anthony C.'
  },
  { 
    id: 4, 
    title: 'Headphone Wireless Sony', 
    storeName: 'Audio Store', 
    storeId: 104,
    currentBid: 450000,
    startingPrice: 400000,
    bidderCount: 20, 
    endDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    description: 'Headphone Sony wireless dengan noise cancelling. Battery life hingga 30 jam. Masih garansi resmi.',
    quantity: 1,
    minIncrement: 25000,
    status: 'cancelled',
    cancelReason: 'Barang tidak tersedia',
    winnerId: null,
    winnerName: null
  }
];

const bidHistoryData = {
  2: [
    { bidder: 'Anthony C.', amount: 125000, time: 'Sep 15 2025, 12:22:00', isCurrentUser: false },
    { bidder: 'Anda', amount: 120000, time: 'Sep 15 2025, 12:21:45', isCurrentUser: true },
    { bidder: 'Anthony C.', amount: 115000, time: 'Sep 15 2025, 12:21:30', isCurrentUser: false },
    { bidder: 'John D.', amount: 110000, time: 'Sep 15 2025, 12:21:00', isCurrentUser: false },
    { bidder: 'Sarah M.', amount: 105000, time: 'Sep 15 2025, 12:20:30', isCurrentUser: false },
  ],
  3: [
    { bidder: 'Anthony C.', amount: 850000, time: 'Sep 15 2025, 12:22:00', isCurrentUser: false },
    { bidder: 'Sarah M.', amount: 800000, time: 'Sep 15 2025, 12:21:00', isCurrentUser: false },
  ]
};

function AuctionStatusCard({ auction, timeRemaining }) {
  if (auction.status === 'cancelled') {
    return (
      <div className="bg-red-50 border border-[#E02954] rounded-lg px-8 py-4">
        <h3 className="text-[#E02954] text-xl font-bold mb-1">CANCELLED</h3>
        <p className="text-[#40444E] text-sm">Reason for cancelling is {auction.cancelReason}</p>
      </div>
    );
  }

  if (auction.status === 'ended') {
    // TODO
    const progressPercent = 100;
    return (
      <div className="bg-green-50 border border-[#42B549] rounded-lg px-8 py-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-green-700 text-sm font-semibold">Started from</span>
          <span className="text-green-700 text-sm font-semibold">End at</span>
        </div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-green-800 text-sm font-medium">
            {new Date(auction.startDateTime).toLocaleString('id-ID')}
          </span>
          <span className="text-green-800 text-sm font-medium">
            {new Date(auction.endDateTime).toLocaleString('id-ID')}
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
            Winning Bid - {auction.winnerName}
          </h3>
          <p className="text-green-700 text-2xl font-bold">
            Rp {auction.currentBid.toLocaleString('id-ID')} 
            <span className="text-sm font-normal ml-2">({auction.bidderCount} bids)</span>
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
            {new Date(auction.startDateTime).toLocaleString('id-ID')}
          </span>
          <span className="text-[#40444E] text-[14px] font-bold">
            {new Date(auction.endDateTime).toLocaleString('id-ID')}
          </span>
        </div>
        <h3 className="text-black text-lg font-bold">Starting Bid</h3>
        <p className="text-[#42B549] text-xl font-bold">
          Rp {auction.startingPrice.toLocaleString('id-ID')}
        </p>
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
          style={{  width: `${progressPercent}%` }}
        />
        <div 
          className="absolute w-4 h-4 bg-[#42B549] rounded-full border-2 border-white -top-1"
          style={{  left: `calc(${progressPercent}% - 8px)` }}
        />
      </div>
      <div className="flex justify-between items-center">
        <span className="text-[#6F7071] text-[12px] font-semibold">Started from</span>
        <span className="text-[#6F7071] text-[12px] font-semibold">End at</span>
      </div>
      <div className="flex justify-between items-center mb-3">
        <span className="text-[#40444E] text-[14px] font-bold">
          {new Date(auction.startDateTime).toLocaleString('id-ID')}
        </span>
        <span className="text-[#40444E] text-[14px] font-bold">
          {new Date(auction.endDateTime).toLocaleString('id-ID')}
        </span>
      </div>
      <h3 className="text-black text-lg font-bold">
        Current Winning Bid - Anthony C.
      </h3>
      <div className='flex gap-2 items-center'>
        <p className="text-[#42B549] text-xl font-bold">
        Rp {auction.currentBid.toLocaleString('id-ID')} 
        </p>
        <p className="text-sm font-semibold text-[#6F7071]">({auction.bidderCount} bids)</p>
      </div>
    </div>
  );
}

function BidForm({ auction, userBalance = 100000 }) {
  const [bidAmount, setBidAmount] = useState('');
  const minBid = auction.currentBid + auction.minIncrement;
  const isInsufficientBalance = bidAmount && parseInt(bidAmount) > userBalance;
  const isBidTooLow = bidAmount && parseInt(bidAmount) < minBid;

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
            className="w-full pl-12 pr-3 py-2 text-xl border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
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
        disabled={!bidAmount || isBidTooLow || isInsufficientBalance}
        className="w-full py-3 bg-gray-200 text-gray-400 rounded-lg font-semibold disabled:cursor-not-allowed hover:bg-gray-300 transition-colors"
      >
        Bid
      </button>

      {isInsufficientBalance && (
        <p className="text-center text-sm mt-2">
          Balance tidak cukup? <a href="#" className="text-green-600 hover:underline">Top-up balance anda</a>
        </p>
      )}
    </div>
  );
}

function AuctionDetailPage() {
  const { auctionId } = useParams();
  const navigate = useNavigate();
  const auction = auctionsData.find(a => a.id === parseInt(auctionId));
  const [timeRemaining, setTimeRemaining] = useState({ hours: '00', minutes: '00', seconds: '00' });
  const [showAllBids, setShowAllBids] = useState(false);

  useEffect(() => {
    if (!auction) return;

    const calculateTimeRemaining = () => {
      const now = new Date().getTime();
      const targetTime = auction.status === 'scheduled' 
        ? new Date(auction.startDateTime).getTime()
        : new Date(auction.endDateTime).getTime();
      const distance = targetTime - now;

      if (distance < 0) {
        setTimeRemaining({ hours: '00', minutes: '00', seconds: '00' });
        return;
      }

      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      setTimeRemaining({
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0'),
        seconds: String(seconds).padStart(2, '0')
      });
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [auction]);

  if (!auction) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Auction not found</h2>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Back to Auctions
          </button>
        </div>
      </div>
    );
  }

  const bidHistory = bidHistoryData[auction.id] || [];
  const displayedBids = showAllBids ? bidHistory : bidHistory.slice(0, 10);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 py-3 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="text-gray-600 hover:text-gray-800"
            >
              ← Back
            </button>
            <span className="text-xl font-bold text-green-600">wbdpedia</span>
            <span className="text-gray-400">|</span>
            <h1 className="text-lg font-semibold text-gray-700">Auction</h1>
          </div>
          <div className="flex items-center gap-4">
            <button className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold">
              Rp 1.125.000
            </button>
            <div className="flex items-center gap-2">
              <User className="w-6 h-6 text-gray-600" />
              <span className="font-semibold">Noumi</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className='flex w-full justify-between items-center mb-2'>
            <h1 className="text-3xl font-bold">{auction.title}</h1>
            <p className="text-m font-bold text-[#40444E]">Qty: {auction.quantity}</p>
          </div>
          <div className='flex w-full justify-between items-center'>
            <p className="text-[#6F7071] font-semibold flex items-center gap-2">
              Auctioned by 
              <span className="font-semibold text-[#40444E] underline">{auction.storeName}</span>
            </p>
            {auction.status !== 'ended' && auction.status !== 'cancelled' && (
              <div className="flex items-center gap-2 text-gray-700">
                <span className="text-sm font-semibold">
                  {auction.status === 'scheduled' ? 'Starts on' : 'Ends on'}
                </span>
                <div className="flex items-center gap-1">
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeRemaining.hours}
                  </div>
                  <span className="text-xl font-semibold">:</span>
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeRemaining.minutes}
                  </div>
                  <span className="text-xl font-semibold">:</span>
                  <div className="px-2 py-1 bg-[#00AA5B] rounded text-[#E4EBF5] text-sm font-bold">
                    {timeRemaining.seconds}
                  </div>
                </div>
              </div>
          )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Left: Image */}
          <div className="lg:col-span-1">
            <div className="w-full aspect-square bg-[#E4EBF5] rounded-lg flex items-center justify-center">
              {auction.imageUrl ? (
                <img src={auction.imageUrl} alt={auction.title} className="w-full h-full object-cover rounded-lg" />
              ) : (
                <ImageIcon className="w-24 h-24 text-[#C9CED5]" strokeWidth={1.5} />
              )}
            </div>
          </div>

          {/* Right: Status and Info */}
          <div className="lg:col-span-2 space-y-4">
            <AuctionStatusCard auction={auction} timeRemaining={timeRemaining} />

            <div className="flex gap-4">
              <div>
                <span className="text-[#00AA5B] text-[14px] font-bold">Starting Price:</span>
                <span className="ml-2 font-bold text-[#00AA5B] text-[14px]">
                  Rp {auction.startingPrice.toLocaleString('id-ID')}
                </span>
              </div>
              <div>
                <span className="text-[#40444E] text-[14px] font-bold">Minimum increment:</span>
                <span className="ml-2 text-[14px] font-bold text-[#40444E]">
                  Rp {auction.minIncrement.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div>
              <p className="text-black leading-relaxed text-[14px]">{auction.description}</p>
            </div>

            <a href="#" className="text-[#00AA5B] text-[14px] hover:underline text-sm font-semibold inline-block">
              Lihat Selengkapnya
            </a>
          </div>
        </div>

        {/* Bid History and Bid Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-4">Bid History</h2>
            
            {bidHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No bids yet</div>
            ) : (
              <>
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
                            bid.isCurrentUser ? 'bg-green-50' : ''
                          }`}
                        >
                          <td className="py-3 px-4">
                            {bid.isCurrentUser ? (
                              <span className="font-semibold text-green-700">Current user</span>
                            ) : (
                              bid.bidder
                            )}
                          </td>
                          <td className="text-right py-3 px-4 font-semibold">
                            Rp {bid.amount.toLocaleString('id-ID')}
                          </td>
                          <td className="text-right py-3 px-4 text-sm">
                            {bid.time}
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
            {auction.status === 'active' && <BidForm auction={auction} />}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AuctionDetailPage;