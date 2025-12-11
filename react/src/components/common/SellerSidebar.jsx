import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { useAuth } from '../../context/AuthContext'; 

const useUnreadChatCountSeller = (storeId) => {
  const [count, setCount] = useState(0);

  const fetchChatCount = useCallback(async () => {
    if (!storeId) return;
    try {
      const response = await fetch(`/api/chat/unread-count?store_id=${storeId}`, {
        headers: { 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (response.ok && data.count !== undefined) {
        setCount(data.count);
      }
    } catch (error) {
      console.error('Failed to fetch seller chat count:', error);
      setCount(0); 
    }
  }, [storeId]);

  useEffect(() => {
    fetchChatCount();
    const interval = setInterval(fetchChatCount, 30000);
    return () => clearInterval(interval);
  }, [fetchChatCount]);

  return count;
};


export default function SellerSidebar() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [isCollapsed, setIsCollapsed] = useState(false);

  const storeName = user?.storeName || 'Toko Saya';
  const storeBalance = user?.balance || 0;
  const storeLogoPath = user?.storeLogoPath || '/public/assets/icons/user-round.svg'; 
  const storeId = user?.storeId;

  const unreadChatCountSeller = useUnreadChatCountSeller(storeId);
  
  if (authLoading || user?.role !== 'SELLER') {
    return null;
  }
  
  const formattedBalance = storeBalance.toLocaleString('id-ID');
  const currentPath = window.location.pathname; 

  const handleLogout = (e) => {
    e.preventDefault();
    window.location.href = '/logout'; 
  };
  
  const renderBadge = (count) => {
    if (count > 99) return '99+';
    if (count > 0) return count.toString();
    return null;
  };
  
  const isActive = (path) => currentPath === path;
  
  const navItems = [
    { path: '/dashboard', text: 'Dashboard', icon: '/public/assets/icons/store.svg' },
    { path: '/orders', text: 'Orders', icon: '/public/assets/icons/group.svg' },
    { path: '/products', text: 'Products', icon: '/public/assets/icons/package.svg' },
    { path: '/app/chat', text: 'Chat', isChat: true, badgeCount: unreadChatCountSeller },
    { path: '/profile', text: 'Profile', icon: '/public/assets/icons/user-round.svg' },
  ];
  

  return (
    <aside 
        className={`bg-white shadow-xl fixed top-0 left-0 z-50 transition-all duration-300 overflow-x-hidden ${isCollapsed ? 'w-20' : 'w-72'}`} 
        id="seller-sidebar"
        style={{ height: '100vh', boxShadow: '0px 0px 10px 2px rgba(170, 180, 200, 0.5)' }} // Box shadow custom
    >
      <div className="flex flex-col justify-between p-5" style={{ minHeight: 'calc(100vh - 40px)' }}>
        
        <div className="sidebar-top">
            
            <a href="/dashboard" className={`block text-center text-[#42b549] text-3xl font-bold tracking-wider mb-8 ${isCollapsed ? 'hidden' : ''}`}>
                wbdpedia
            </a>

            <div className="store-info mb-5">
                <div className={`store-profile flex items-center gap-2 mb-2 ${isCollapsed ? 'justify-center' : ''}`}>
                    <div className="store-avatar w-8 h-8 bg-[#cccccc] rounded-full overflow-hidden flex justify-center items-center flex-shrink-0">
                        <img 
                            src={storeLogoPath} 
                            alt={`${storeName} Avatar`} 
                            className={storeLogoPath.includes('user-round.svg') ? 'w-5 h-5' : 'w-full h-full object-cover'}
                        />
                    </div>
                    <span className={`store-name text-[#40444e] text-base font-bold whitespace-nowrap overflow-hidden ${isCollapsed ? 'hidden' : ''}`}>
                        {storeName}
                    </span>
                </div>
                <div className={`store-balance flex justify-between items-center text-sm font-bold ${isCollapsed ? 'hidden' : ''}`}>
                    <span className="balance-label text-[#aab4c8]">Saldo</span>
                    <span className="balance-amount text-[#42b549]">Rp {formattedBalance}</span>
                </div>
            </div>

            <hr className="border-none h-px bg-gray-300 my-5" />

            <nav className="sidebar-nav">
                <ul className="list-none p-0 m-0 flex flex-col gap-5">
                    {navItems.map(item => (
                        <li key={item.path} className={`nav-item ${isCollapsed ? 'relative' : ''} group`}>
                            <a 
                                href={item.path} 
                                className={`
                                    nav-link flex items-center p-2 rounded-lg text-sm font-semibold transition-all duration-200 
                                    ${isActive(item.path) 
                                        ? 'bg-[#42b549] text-white' 
                                        : 'text-[#6f7071] hover:text-[#42b549] hover:bg-[#f1fff3]'
                                    }
                                    ${isCollapsed ? 'justify-center mx-0' : 'gap-4 mx-[-8px]'}
                                `}
                            >
                                <div className="flex-shrink-0">
                                    {!item.isChat ? (
                                        <img 
                                            src={item.icon} 
                                            alt="" 
                                            className={`nav-icon w-5 h-5 transition-all duration-300 
                                                ${isActive(item.path) ? 'filter brightness-0 invert' : 'group-hover:filter group-hover:invert group-hover:sepia group-hover:saturate-1091 group-hover:hue-rotate-75 group-hover:brightness-94 group-hover:contrast-86'}
                                            `} 
                                            style={!isActive(item.path) ? {filter: 'initial'} : {}}
                                        />
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" 
                                            className={`nav-icon w-5 h-5 transition-all duration-300 
                                                ${isActive(item.path) ? 'text-white' : 'text-[#6f7071] group-hover:text-[#42b549]'}
                                            `}
                                        >
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                                        </svg>
                                    )}
                                </div>
                                
                                <span className={`nav-text whitespace-nowrap overflow-hidden text-ellipsis ${isCollapsed ? 'hidden' : ''}`}>{item.text}</span>
                                
                                {item.isChat && renderBadge(item.badgeCount) && (
                                    <span 
                                        className={`nav-badge bg-[#e02954] text-white font-semibold text-[11px] rounded-xl min-w-[20px] h-5 px-1.5 flex justify-center items-center ml-auto 
                                        ${isActive(item.path) ? 'bg-white text-[#e02954]' : ''}
                                        ${isCollapsed ? 'absolute top-[-4px] right-[-4px] min-w-[16px] h-4 text-[9px] px-1' : ''}
                                        ${!isCollapsed && item.badgeCount === 0 ? 'hidden' : ''}
                                        `}
                                    >
                                        {renderBadge(item.badgeCount)}
                                    </span>
                                )}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
        
        <div className="sidebar-bottom flex flex-col gap-3 mt-5">
            <button 
                onClick={() => setIsCollapsed(prev => !prev)}
                className="sidebar-toggle flex items-center justify-center bg-[#42b549] text-white border-none rounded-md w-full h-9 cursor-pointer font-bold text-lg transition-colors duration-300 hover:bg-[#389f3f]"
                aria-label="sidebartoggle"
            >
                {isCollapsed ? '»' : '«'} 
            </button>            
            
            <button onClick={handleLogout} className="sidebar-logout-button flex justify-center items-center w-full h-9 bg-[#e02954] rounded-md border-none text-white text-base font-bold transition-colors duration-300 hover:bg-[#c0244a]">
                <span className={`nav-text ${isCollapsed ? 'hidden' : ''}`}>Logout</span>
                {isCollapsed && <span className="text-xl">⎋</span>}
            </button>
        </div>
        
      </div>
    </aside>
  );
}