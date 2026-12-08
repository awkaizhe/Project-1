import React from 'react';
import {
  MessageSquare,
  Sparkles,
  Shirt,
  Layers,
  Calendar,
  Store,
  Tag,
  ShoppingBag,
  Clock,
  Heart,
  Users,
  ShieldAlert,
  SlidersHorizontal,
  FileSpreadsheet,
  Bot,
  User,
  Settings,
  ShieldCheck,
  Search,
  Sparkle,
  LogOut,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useApp, ActiveView } from '../../context/AppContext';
import { useNotifications } from '../../lib/notificationStore';
import { Avatar } from '../common/Avatar';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  desktopOpen: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen, desktopOpen }) => {
  const {
    currentUser,
    activeView,
    setActiveView,
    logout,
    cart,
    wishlist,
    moderationItems,
    showToast,
  } = useApp();
  const { unreadMessages } = useNotifications();

  const role = currentUser.role;

  const handleNav = (view: ActiveView) => {
    setActiveView(view);
    setMobileOpen(false);
  };

  const pendingModCount = (moderationItems || []).filter((i) => i?.status === 'pending').length;
  const cartItemCount = (cart || []).reduce((acc, i) => acc + (i?.quantity || 0), 0);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-white border-r border-stone-200 flex flex-col transition-transform duration-300 ease-in-out ${
          mobileOpen || desktopOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-lg tracking-tight text-stone-900 font-serif">
                  PerStyle
                </span>
                <span className="text-xs font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-700 uppercase">
                  AI
                </span>
              </div>
              <p className="text-xs text-stone-600 font-medium">
                Sustainable Wardrobe Intelligence
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-6">
          {/* CUSTOMER & SELLER NAVIGATION */}
          {role !== 'admin' && (
            <>
              {/* Wardrobe Module */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 px-3 mb-2">
                  Wardrobe
                </div>
                <nav className="space-y-1">
                  <button
                    id="nav-wardrobe-btn"
                    onClick={() => handleNav('wardrobe')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'wardrobe'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Shirt className="w-4 h-4" />
                      <span>Wardrobe Management</span>
                    </div>
                  </button>

                  <button
                    id="nav-outfit-creation-btn"
                    onClick={() => handleNav('outfit-creation')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'outfit-creation'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Layers className="w-4 h-4" />
                      <span>Outfit Creation</span>
                    </div>
                  </button>

                  <button
                    id="nav-calendar-btn"
                    onClick={() => handleNav('calendar-planning')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'calendar-planning'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4" />
                      <span>Calendar Planning</span>
                    </div>
                  </button>
                </nav>
              </div>

              {/* Marketplace Module */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 px-3 mb-2">
                  Marketplace
                </div>
                <nav className="space-y-1">
                  <button
                    id="nav-marketplace-btn"
                    onClick={() => handleNav('marketplace')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'marketplace'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Store className="w-4 h-4" />
                      <span>Marketplace Browsing</span>
                    </div>
                  </button>

                  {/* SELLER ONLY FUNCTION */}
                  {role === 'seller' && (
                    <button
                      id="nav-seller-listings-btn"
                      onClick={() => handleNav('seller-listings')}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        activeView === 'seller-listings'
                          ? 'bg-stone-900 text-white'
                          : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Tag className="w-4 h-4 text-emerald-600" />
                        <span>Seller Listings</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        Seller
                      </span>
                    </button>
                  )}

                  <button
                    id="nav-cart-btn"
                    onClick={() => handleNav('cart')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'cart' || activeView === 'checkout'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <ShoppingBag className="w-4 h-4" />
                      <span>Shopping Cart</span>
                    </div>
                    {cartItemCount > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-stone-200 text-stone-900 font-semibold">
                        {cartItemCount}
                      </span>
                    )}
                  </button>

                  <button
                    id="nav-orders-btn"
                    onClick={() => handleNav('orders')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'orders'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Clock className="w-4 h-4" />
                      <span>Order History</span>
                    </div>
                  </button>

                  <button
                    id="nav-messages-btn"
                    onClick={() => handleNav('messages')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'messages'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-4 h-4" />
                      <span>Messages</span>
                    </div>
                    {unreadMessages > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold">{unreadMessages}</span>
                    )}
                  </button>

                  <button
                    id="nav-wishlist-btn"
                    onClick={() => handleNav('wishlist')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'wishlist'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Heart className="w-4 h-4" />
                      <span>Wishlist</span>
                    </div>
                    {(wishlist || []).length > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-semibold">
                        {(wishlist || []).length}
                      </span>
                    )}
                  </button>

                  <button
                    id="nav-social-btn"
                    onClick={() => handleNav('social-feed')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'social-feed'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4" />
                      <span>Outfit Posts & Feed</span>
                    </div>
                  </button>
                </nav>
              </div>

              {/* AI Services Module */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 px-3 mb-2 flex items-center gap-1.5">
                  <Sparkle className="w-3 h-3 text-emerald-600" />
                  <span>AI Services</span>
                </div>
                <nav className="space-y-1">
                  <button
                    id="nav-ai-recommend-btn"
                    onClick={() => handleNav('ai-outfit-recommendation')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'ai-outfit-recommendation'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-4 h-4 text-emerald-500" />
                      <span>Outfit Recommendation</span>
                    </div>
                  </button>

                  <button
                    id="nav-visual-search-btn"
                    onClick={() => handleNav('visual-search')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'visual-search'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Search className="w-4 h-4" />
                      <span>Similarity Search</span>
                    </div>
                  </button>

                  <button
                    id="nav-ai-chat-btn"
                    onClick={() => handleNav('ai-fashion-chat')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'ai-fashion-chat'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Bot className="w-4 h-4" />
                      <span>Fashion Assistant Chat</span>
                    </div>
                  </button>
                </nav>
              </div>

              {/* Account Module */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 px-3 mb-2">
                  Account
                </div>
                <nav className="space-y-1">
                  <button
                    id="nav-profile-btn"
                    onClick={() => handleNav('profile')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'profile'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <User className="w-4 h-4" />
                      <span>Profile</span>
                    </div>
                  </button>

                  <button
                    id="nav-settings-btn"
                    onClick={() => handleNav('account-settings')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      activeView === 'account-settings'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Settings className="w-4 h-4" />
                      <span>Account Settings</span>
                    </div>
                  </button>
                </nav>
              </div>
            </>
          )}

          {/* ADMINISTRATOR MODULE */}
          {role === 'admin' && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 px-3 mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-stone-700" />
                <span>Administration</span>
              </div>
              <nav className="space-y-1">
                <button
                  id="nav-admin-users-btn"
                  onClick={() => handleNav('admin-users')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    activeView === 'admin-users'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4" />
                    <span>User Management</span>
                  </div>
                </button>

                <button
                  id="nav-admin-content-mod-btn"
                  onClick={() => handleNav('admin-content-moderation')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    activeView === 'admin-content-moderation'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Content Moderation</span>
                  </div>
                  {pendingModCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                      {pendingModCount}
                    </span>
                  )}
                </button>

                <button
                  id="nav-admin-market-mod-btn"
                  onClick={() => handleNav('admin-marketplace-moderation')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    activeView === 'admin-marketplace-moderation'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Marketplace Moderation</span>
                  </div>
                </button>

                <button
                  id="nav-admin-reports-btn"
                  onClick={() => handleNav('admin-reports')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    activeView === 'admin-reports'
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Report Generation</span>
                  </div>
                </button>
              </nav>
            </div>
          )}
        </div>

        {/* User Profile Card Footer */}
        <div className="p-4 border-t border-stone-200 bg-stone-50/50">
          <div className="flex items-center justify-between">
            <div
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => handleNav('profile')}
            >
              <Avatar src={currentUser.avatar} name={currentUser.name} className="w-10 h-10 rounded-full" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-stone-900 truncate group-hover:text-emerald-700">
                  {currentUser.name}
                </div>
                <div className="text-xs text-stone-600 capitalize flex items-center gap-1">
                  <span>{currentUser.role}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                </div>
              </div>
            </div>

            <button
              id="auth-screens-btn"
              title="Sign Out / Switch Account"
              onClick={() => logout()}
              className="p-2 text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
