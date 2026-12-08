import React, { useEffect, useRef } from 'react';
import {
  Menu,
  Search,
  ShoppingBag,
  Heart,
  Bell,
  Sparkles,
  Shield,
  Store,
  UserCheck,
} from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { useApp, ActiveView } from '../../context/AppContext';

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ setMobileOpen, sidebarOpen, setSidebarOpen }) => {
  const {
    activeView,
    setActiveView,
    currentUser,
    cart,
    wishlist,
    globalSearch,
    setGlobalSearch,
  } = useApp();

  const keepSearch = useRef(false);
  useEffect(() => {
    if (keepSearch.current) { keepSearch.current = false; return; }
    setGlobalSearch('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);

  const cartItemCount = (cart || []).reduce((acc, i) => acc + (i?.quantity || 0), 0);

  const getPageTitle = (view: ActiveView): { title: string; subtitle: string } => {
    switch (view) {
      // Account
      case 'profile':
        return { title: 'My Profile', subtitle: 'Manage your personal style profile and sustainability footprint' };
      case 'account-settings':
        return { title: 'Account Settings', subtitle: 'Password, security preferences and notification controls' };
      case 'login-register':
        return { title: 'Authentication', subtitle: 'Sign in or create your PerStyle AI account' };

      // Wardrobe
      case 'wardrobe':
        return { title: 'Wardrobe Management', subtitle: 'Digital wardrobe items catalogued with smart filters' };
      case 'outfit-creation':
        return { title: 'Outfit Studio', subtitle: 'Visual workspace to coordinate pieces and save styled looks' };
      case 'calendar-planning':
        return { title: 'Style Calendar', subtitle: 'Plan daily outfits and schedule looks for upcoming events' };

      // Marketplace
      case 'marketplace':
        return { title: 'Pre-Loved Marketplace', subtitle: 'Curated circular fashion from verified community sellers' };
      case 'seller-listings':
        return { title: 'Seller Listing Management', subtitle: 'Manage your active listings, pricing and marketplace inventory' };
      case 'cart':
        return { title: 'Shopping Cart', subtitle: 'Review your selected second-hand fashion pieces' };
      case 'checkout':
        return { title: 'Checkout & Payment', subtitle: 'Fast delivery details and simulated payment confirmation' };
      case 'orders':
        return { title: 'Order History', subtitle: 'Track previous circular fashion purchases and receipts' };
      case 'wishlist':
        return { title: 'Saved Wishlist', subtitle: 'Your curated list of pre-loved items for later' };
      case 'messages':
        return { title: 'Order Messages', subtitle: 'Chat with buyers and sellers about your orders' };
      case 'social-feed':
        return { title: 'Community Style Feed', subtitle: 'Outfit inspirations, styling posts and sustainable fashion creators' };

      // AI Services
      case 'ai-outfit-recommendation':
        return { title: 'AI Outfit Recommendation', subtitle: 'Smart ensemble generation tailored to weather, occasion and style' };
      case 'visual-search':
        return { title: 'Visual Similarity Search', subtitle: 'Upload any style inspiration to find matching wardrobe & marketplace items' };
      case 'ai-fashion-chat':
        return { title: 'AI Fashion Assistant', subtitle: 'Conversational styling guidance with optional Gemini integration' };

      // Admin
      case 'admin-system-monitoring':
        return { title: 'System Monitoring', subtitle: 'Real-time telemetry, server health and active user metrics' };
      case 'admin-users':
        return { title: 'User Management', subtitle: 'Directory of customers, sellers and system access permissions' };
      case 'admin-content-moderation':
        return { title: 'Content Moderation', subtitle: 'Review flagged community posts, comments and sentiment insights' };
      case 'admin-marketplace-moderation':
        return { title: 'Marketplace Moderation', subtitle: 'Inspect seller listings, verify authenticity and approve items' };
      case 'admin-reports':
        return { title: 'System Reports & Analytics', subtitle: 'Exportable analytics on circular volume, GMV and user activity' };

      default:
        return { title: 'PerStyle AI', subtitle: 'AI-Powered Fashion Intelligence' };
    }
  };

  const { title, subtitle } = getPageTitle(activeView);

  return (
    <header className="sticky top-0 z-30 bg-[#FBFBFA]/90 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
      {/* Left: Mobile hamburger & Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="mobile-sidebar-toggle-btn"
          onClick={() => {
            if (window.innerWidth >= 1024) setSidebarOpen(!sidebarOpen);
            else setMobileOpen(true);
          }}
          className="p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
          aria-label={sidebarOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-stone-900 truncate tracking-tight font-serif">
              {title}
            </h1>
            {currentUser.role === 'admin' && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-900 text-white">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
            {currentUser.role === 'seller' && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                <Store className="w-3 h-3" /> Seller
              </span>
            )}
          </div>
          <p className="text-xs text-stone-600 truncate hidden md:block mt-0.5">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Search */}
        <div className="relative hidden md:block w-48 lg:w-64">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="global-search-input"
            type="text"
            placeholder={currentUser?.role === 'admin' ? 'Search users, listings...' : 'Search wardrobe, items...'}
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              const searchable = ['wardrobe', 'marketplace', 'admin-users', 'admin-marketplace-moderation'];
              if (!searchable.includes(activeView)) { keepSearch.current = true; setActiveView(currentUser?.role === 'admin' ? 'admin-users' : 'wardrobe'); }
            }}
            className="w-full bg-white border border-stone-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-400 focus:border-transparent transition-all"
          />
        </div>

        {/* Customer / Seller Quick Access Icons */}
        {currentUser.role !== 'admin' && (
          <>
            <NotificationBell />
            <button
              id="header-wishlist-btn"
              onClick={() => setActiveView('wishlist')}
              className="relative p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              title="View Wishlist"
            >
              <Heart className="w-5 h-5" />
              {(wishlist || []).length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {(wishlist || []).length}
                </span>
              )}
            </button>

            <button
              id="header-cart-btn"
              onClick={() => setActiveView('cart')}
              className="relative p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              title="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-stone-900 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartItemCount}
                </span>
              )}
            </button>
          </>
        )}

        {/* AI Stylist Shortcut */}
        <button
          id="header-ai-stylist-shortcut-btn"
          onClick={() => setActiveView('ai-fashion-chat')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-all shadow-xs cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">AI Stylist</span>
        </button>
      </div>
    </header>
  );
};
