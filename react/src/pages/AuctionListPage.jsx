import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import SearchBar from '../components/common/SearchBar';
import AuctionCard from '../components/auction/AuctionCard';
import Pagination from '../components/common/Pagination';

// Dummy data - nanti bisa dipindah ke file terpisah atau fetch dari API
const auctionsData = [
  { 
    id: 1, 
    title: 'Celana Cargo Tactical Military Style Premium', 
    storeName: 'Toko wbdjaya', 
    currentBid: 58000,
    startingPrice: 58000,
    bidderCount: 0, 
    endDateTime: new Date(Date.now() + 20 * 60 * 60 * 1000 + 18 * 60 * 1000 + 4 * 1000).toISOString(),
    startDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 2,
    minIncrement: 5000,
    status: 'scheduled'
  },
  { 
    id: 2, 
    title: 'Kemeja Flannel Kotak', 
    storeName: 'Fashion Store', 
    currentBid: 125000,
    startingPrice: 100000,
    bidderCount: 12, 
    endDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000 + 45 * 60 * 1000 + 20 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 10000,
    status: 'active'
  },
  { 
    id: 3, 
    title: 'Sepatu Running Nike', 
    storeName: 'Sport Station', 
    currentBid: 850000,
    startingPrice: 700000,
    bidderCount: 25, 
    endDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 50000,
    status: 'ended'
  },
  { 
    id: 4, 
    title: 'Sepatu Running Adidas', 
    storeName: 'Sport Station', 
    currentBid: 750000,
    startingPrice: 650000,
    bidderCount: 18, 
    endDateTime: new Date(Date.now() + 3 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 25000,
    status: 'active'
  },
  { 
    id: 5, 
    title: 'Tas Ransel Laptop', 
    storeName: 'Bag Center', 
    currentBid: 250000,
    startingPrice: 200000,
    bidderCount: 10, 
    endDateTime: new Date(Date.now() + 2 * 60 * 60 * 1000 + 10 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 3,
    minIncrement: 15000,
    status: 'active'
  },
  { 
    id: 6, 
    title: 'Jam Tangan Swiss Army', 
    storeName: 'Watch Gallery', 
    currentBid: 1200000,
    startingPrice: 1000000,
    bidderCount: 30, 
    endDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 50000,
    status: 'active'
  },
  { 
    id: 7, 
    title: 'Jaket Kulit Premium', 
    storeName: 'Fashion Hub', 
    currentBid: 650000,
    startingPrice: 550000,
    bidderCount: 15, 
    endDateTime: new Date(Date.now() + 4 * 60 * 60 * 1000 + 20 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 2,
    minIncrement: 30000,
    status: 'active'
  },
  { 
    id: 8, 
    title: 'Headphone Wireless Sony', 
    storeName: 'Audio Store', 
    currentBid: 450000,
    startingPrice: 400000,
    bidderCount: 20, 
    endDateTime: new Date(Date.now() + 1 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 25000,
    status: 'active'
  },
  { 
    id: 9, 
    title: 'Kamera Mirrorless Canon', 
    storeName: 'Photo Pro', 
    currentBid: 5500000,
    startingPrice: 5000000,
    bidderCount: 35, 
    endDateTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 100000,
    status: 'active'
  },
  { 
    id: 10, 
    title: 'Drone DJI Mini', 
    storeName: 'Tech Zone', 
    currentBid: 3200000,
    startingPrice: 3000000,
    bidderCount: 22, 
    endDateTime: new Date(Date.now() + 6 * 60 * 60 * 1000 + 45 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 50000,
    status: 'active'
  },
  { 
    id: 11, 
    title: 'Smart Watch Apple Watch Series 8', 
    storeName: 'Tech Store Jakarta', 
    currentBid: 4500000,
    startingPrice: 4500000,
    bidderCount: 0, 
    endDateTime: new Date(Date.now() + 15 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 2,
    minIncrement: 100000,
    status: 'scheduled'
  },
  { 
    id: 12, 
    title: 'Gaming Laptop ASUS ROG', 
    storeName: 'Gadget Center', 
    currentBid: 15000000,
    startingPrice: 15000000,
    bidderCount: 0, 
    endDateTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    startDateTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    imageUrl: null,
    quantity: 1,
    minIncrement: 200000,
    status: 'scheduled'
  },
];

function AuctionListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'active');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filter auctions based on active tab
  const filteredAuctions = auctionsData.filter(auction => {
    if (activeTab === 'active') {
      return auction.status === 'active';
    } else {
      return auction.status === 'scheduled';
    }
  });

  // Apply search filter
  const searchedAuctions = filteredAuctions.filter(auction => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      auction.title.toLowerCase().includes(query) ||
      auction.storeName.toLowerCase().includes(query)
    );
  });

  const totalItems = searchedAuctions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentAuctions = searchedAuctions.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };
  
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setCurrentPage(1);
  };

  const handleSearchChange = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold text-[#00AA5B]">Nimonspedia</span>
          <span className="text-gray-400">|</span>
          <h1 className="text-lg font-semibold text-gray-700">Auction</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toggle Tabs */}
        <div className="flex justify-center mb-8">
          <div className="grid grid-cols-2 p-1 bg-[#E4EBF5] rounded-[5px] gap-1">
            <button
              onClick={() => handleTabChange('active')}
              className={`
                px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 
                text-center whitespace-nowrap
                ${activeTab === 'active' 
                  ? 'bg-white text-[#00AA5B] shadow-sm' 
                  : 'bg-transparent text-gray-500 hover:text-[#00AA5B]'}
              `}
            >
              Lelang Aktif
            </button>

            <button
              onClick={() => handleTabChange('upcoming')}
              className={`
                px-6 py-1.5 rounded-[5px] text-sm font-bold font-sans transition-all duration-200 
                text-center whitespace-nowrap
                ${activeTab === 'upcoming' 
                  ? 'bg-white text-[#00AA5B] shadow-sm' 
                  : 'bg-transparent text-gray-500 hover:text-[#00AA5B]'}
              `}
            >
              Lelang Akan Datang
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <SearchBar 
          value={searchQuery}
          onChange={handleSearchChange}
          placeholder="Cari di wbdpedia ..."
        />

        {/* Content Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 mt-6">
          {currentAuctions.length > 0 ? (
            currentAuctions.map((auction) => (
              <AuctionCard
                key={auction.id}
                auction={auction}
                onClick={() => navigate(`/auction/${auction.id}`)}
              />
            ))
          ) : (
            <div className="col-span-full text-center py-12 text-gray-500">
              <p className="text-lg font-semibold">No auctions found</p>
              <p className="text-sm mt-2">Try adjusting your search or check back later</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {currentAuctions.length > 0 && (
          <div className="mt-8 flex justify-center">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              itemsPerPage={itemsPerPage}
              totalItems={totalItems}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default AuctionListPage;