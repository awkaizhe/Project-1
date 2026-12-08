import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ToastContainer } from './components/common/ToastContainer';
import { ConfirmationModal } from './components/common/ConfirmationModal';

// Account Module
import { LoginRegisterView } from './components/account/LoginRegisterView';
import { ProfileView } from './components/account/ProfileView';
import { AccountSettingsView } from './components/account/AccountSettingsView';

// Wardrobe Module
import { WardrobeManagementView } from './components/wardrobe/WardrobeManagementView';
import { OutfitCreationView } from './components/wardrobe/OutfitCreationView';
import { CalendarPlanningView } from './components/wardrobe/CalendarPlanningView';

// Marketplace Module
import { MarketplaceBrowsingView } from './components/marketplace/MarketplaceBrowsingView';
import { SellerListingManagementView } from './components/marketplace/SellerListingManagementView';
import { ShoppingCartView } from './components/marketplace/ShoppingCartView';
import { CheckoutView } from './components/marketplace/CheckoutView';
import { OrderHistoryView } from './components/marketplace/OrderHistoryView';
import { WishlistView } from './components/marketplace/WishlistView';
import { MessagesView } from './components/marketplace/MessagesView';
import { SocialFeedView } from './components/marketplace/SocialFeedView';

// AI Services Module
import { OutfitRecommendationView } from './components/ai/OutfitRecommendationView';
import { VisualSimilaritySearchView } from './components/ai/VisualSimilaritySearchView';
import { FashionAssistantChatView } from './components/ai/FashionAssistantChatView';

// Admin Module
import { UserManagementView } from './components/admin/UserManagementView';
import { ContentModerationView } from './components/admin/ContentModerationView';
import { MarketplaceModerationView } from './components/admin/MarketplaceModerationView';
import { SystemMonitoringView } from './components/admin/SystemMonitoringView';
import { ReportGenerationView } from './components/admin/ReportGenerationView';

const MainAppContent: React.FC = () => {
  const { activeView, isAuthenticated } = useApp();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  // If user is unauthenticated or explicitly on login/register view
  if (!isAuthenticated || activeView === 'login-register') {
    return (
      <div className="min-h-screen bg-[#FBFBFA]">
        <LoginRegisterView />
        <ToastContainer />
        <ConfirmationModal />
      </div>
    );
  }

  const renderActiveView = () => {
    switch (activeView) {
      // Account
      case 'profile':
        return <ProfileView />;
      case 'account-settings':
        return <AccountSettingsView />;

      // Wardrobe
      case 'wardrobe':
        return <WardrobeManagementView />;
      case 'outfit-creation':
        return <OutfitCreationView />;
      case 'calendar-planning':
        return <CalendarPlanningView />;

      // Marketplace
      case 'marketplace':
        return <MarketplaceBrowsingView />;
      case 'seller-listings':
        return <SellerListingManagementView />;
      case 'cart':
        return <ShoppingCartView />;
      case 'checkout':
        return <CheckoutView />;
      case 'orders':
      case 'order-history':
        return <OrderHistoryView />;
      case 'wishlist':
        return <WishlistView />;
      case 'social-feed':
        return <SocialFeedView />;
      case 'messages':
        return <MessagesView />;

      // AI Services
      case 'ai-outfit-recommendation':
        return <OutfitRecommendationView />;
      case 'visual-search':
      case 'ai-visual-search':
        return <VisualSimilaritySearchView />;
      case 'ai-fashion-chat':
        return <FashionAssistantChatView />;

      // Admin
      case 'admin-users':
        return <UserManagementView />;
      case 'admin-content-moderation':
        return <ContentModerationView />;
      case 'admin-marketplace-moderation':
        return <MarketplaceModerationView />;
      case 'admin-system-monitoring':
        return <SystemMonitoringView />;
      case 'admin-reports':
        return <ReportGenerationView />;

      default:
        return <WardrobeManagementView />;
    }
  };

  return (
    <div className="flex h-screen bg-[#FBFBFA] text-[#1A1A1A] overflow-hidden antialiased">
      {/* Sidebar Navigation */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} desktopOpen={sidebarOpen} />

      {/* Main Layout Area */}
      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden transition-[margin] duration-300 ${sidebarOpen ? 'lg:ml-72' : 'lg:ml-0'}`}>
        {/* Top Header */}
        <Header setMobileOpen={setMobileOpen} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        {/* Dynamic View Scroll Canvas */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {renderActiveView()}
          </div>
        </main>
      </div>

      {/* Global Notifications & Modals */}
      <ToastContainer />
      <ConfirmationModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
