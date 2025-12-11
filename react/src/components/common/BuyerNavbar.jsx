import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext'; // Asumsi lokasi AuthContext
import { useToast } from '../../context/ToastContext'; // Asumsi lokasi ToastContext

// Asumsi Anda menggunakan context/hook untuk chat dan cart
// Jika belum ada, kita akan menggunakan fetch langsung (seperti fetchCartCount)

// --- Hooks untuk data dinamis ---

// Hook kustom untuk mengambil jumlah item keranjang
const useCartCount = () => {
  const [count, setCount] = useState(0);
  const { isAuthenticated } = useAuth();

  const fetchCartCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      // Asumsi ada API endpoint untuk mengambil jumlah keranjang
      const response = await fetch('/api/cart/count', {
        headers: { 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (response.ok && data.status === 'success') {
        setCount(data.count || 0);
      }
    } catch (error) {
      console.error('Failed to fetch cart count:', error);
      setCount(0); // Set ke 0 jika gagal
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCartCount();
    // Anda bisa menambahkan interval polling atau event listener jika perlu real-time update
  }, [fetchCartCount]);

  return count;
};

// Hook kustom untuk mengambil jumlah chat belum dibaca
const useUnreadChatCount = () => {
  const [count, setCount] = useState(0);
  const { isAuthenticated } = useAuth();

  const fetchChatCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      // Menggunakan endpoint yang sudah ada di index.php
      const response = await fetch('/api/chat/unread-count', {
        headers: { 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (response.ok && data.count !== undefined) {
        setCount(data.count);
      }
    } catch (error) {
      console.error('Failed to fetch chat count:', error);
      setCount(0); // Set ke 0 jika gagal
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchChatCount();
    // Biasanya chat count di-update melalui WebSocket, tapi kita pakai polling sederhana/fetch jika perlu sinkronisasi awal
  }, [fetchChatCount]);

  return count;
};
// ------------------------------------

export default function BuyerNavbar({ onTopUpClick }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  // Data dinamis
  const cartCount = useCartCount();
  const unreadChatCount = useUnreadChatCount();
  
  if (authLoading || !isAuthenticated || user?.role !== 'BUYER') {
    return null; 
  }

  const userBalance = user?.balance || 0;
  const userName = user?.name || 'User';
  
  const formattedBalance = `Rp ${userBalance.toLocaleString('id-ID')}`;

  const renderBadge = (count) => {
    if (count > 99) return '99+';
    if (count > 0) return count.toString();
    return null;
  };

  const handleLogout = (e) => {
    e.preventDefault();
    // Menggunakan path absolut untuk logout PHP
    window.location.href = '/logout'; 
  };

  return (
    <nav className="bg-white shadow-sm border-b px-4 py-3 sticky top-0 z-20">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Logo/Title - Mengarah ke root webserver (PHP Home Page) */}
        <a href="/" className="text-xl font-bold text-green-600">
          wbdpedia
        </a>
        
        {/* Buyer Actions */}
        <div className="flex items-center gap-4">

          {/* Auction Link (React SPA) - MENGGUNAKAN PATH /app/auction */}
          <Link to="/auction" className="text-gray-600 hover:text-green-600 transition-colors" title="Lelang">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6"><path d="M12 2v3"/><path d="M15 4h.01"/><path d="M9 4h.01"/><path d="M8 11v6"/><path d="M16 11v6"/><path d="M3 7v10c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V7H3z"/><path d="M12 17c-2.76 0-5-4-5-4s2.24-4 5-4 5 4 5 4-2.24 4-5 4z"/><circle cx="12" cy="13" r="1.5"/></svg>
          </Link>

          {/* Chat Link (React SPA) - MENGGUNAKAN PATH /app/chat */}
          <Link to="/chat" className="relative text-gray-600 hover:text-green-600 transition-colors" title="Chat">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            {renderBadge(unreadChatCount) && (
              <span className="absolute top-[-8px] right-[-8px] inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 bg-red-600 rounded-full min-w-[20px] h-[20px]">
                {renderBadge(unreadChatCount)}
              </span>
            )}
          </Link>

          {/* Cart Link (Non-React/PHP) - MENGGUNAKAN PATH ABSOLUT /cart */}
          <a href="/cart" className="relative text-gray-600 hover:text-green-600 transition-colors" title="Keranjang">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            {renderBadge(cartCount) && (
              <span className="absolute top-[-8px] right-[-8px] inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full min-w-[20px] h-[20px]">
                {renderBadge(cartCount)}
              </span>
            )}
          </a>

          {/* Balance/Top Up Button */}
          <button 
            onClick={onTopUpClick} 
            className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold flex items-center gap-2 transition-colors hover:bg-green-700"
            title="Top Up Saldo"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/><path d="M16 12h-4"/><path d="M18 10h-2"/><path d="M12 16h-4"/></svg>
            <span className="hidden sm:inline">{formattedBalance}</span>
          </button>
          
          {/* User Dropdown (Simulasi) */}
          <div className="relative group">
            {/* ... (Dropdown Toggle tetap sama) ... */}
            <div className="flex items-center gap-2 cursor-pointer p-1 rounded-lg hover:bg-gray-100 transition-colors">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
              <span className="font-semibold hidden lg:inline">{userName}</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500 transition-transform group-hover:rotate-180"><path d="m6 9 6 6 6-6"/></svg>
            </div>
            
            {/* Dropdown Menu */}
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-30">
              <ul className="py-1">
                {/* Rute PHP/Non-React: Menggunakan <a> dengan href absolut */}
                <li>
                  <a href="/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Profile</a>
                </li>
                <li>
                  <a href="/order-history" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Order History</a>
                </li>
                <li>
                  {/* Logout: Menggunakan handleLogout yang mengarahkan ke window.location.href */}
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Logout</button>
                </li>
              </ul>
            </div>
          </div>
          
        </div>
      </div>
    </nav>
  );
}