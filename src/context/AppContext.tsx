import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  UserRole,
  ClothingItem,
  Outfit,
  CalendarEntry,
  MarketplaceProduct,
  CartItem,
  Order,
  OutfitPost,
  ModerationItem,
  SystemMetric,
  ReportRecord,
  ChatMessage,
} from '../types';
import {
  initialUsers,
  initialSystemMetrics,
  initialReports,
} from '../data/initialData';
import { api } from '../lib/api';

export type ActiveView =
  // Account
  | 'profile'
  | 'account-settings'
  | 'login-register'
  // Wardrobe
  | 'wardrobe'
  | 'outfit-creation'
  | 'calendar-planning'
  // Marketplace
  | 'marketplace'
  | 'seller-listings'
  | 'cart'
  | 'checkout'
  | 'orders'
  | 'order-history'
  | 'wishlist'
  | 'social-feed'
  | 'messages'
  // AI Services
  | 'ai-outfit-recommendation'
  | 'visual-search'
  | 'ai-visual-search'
  | 'ai-fashion-chat'
  // Admin
  | 'admin-users'
  | 'admin-content-moderation'
  | 'admin-marketplace-moderation'
  | 'admin-system-monitoring'
  | 'admin-reports';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface AppContextType {
  currentUser: UserProfile;
  setCurrentUser: (user: UserProfile) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (auth: boolean) => void;
  login: (user: UserProfile, destinationView?: ActiveView) => void;
  logout: () => void;
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;

  // Wardrobe
  wardrobeItems: ClothingItem[];
  addClothingItem: (item: Omit<ClothingItem, 'id' | 'addedAt'>) => void;
  updateClothingItem: (id: string, updates: Partial<ClothingItem>) => void;
  deleteClothingItem: (id: string) => void;

  // Outfits
  outfits: Outfit[];
  addOutfit: (outfit: Omit<Outfit, 'id' | 'createdAt'>) => void;
  deleteOutfit: (id: string) => void;
  updateOutfit: (id: string, updates: Partial<Omit<Outfit, 'id' | 'createdAt'>>) => void;

  // Calendar
  calendarEntries: CalendarEntry[];
  assignOutfitToDate: (date: string, outfitId: string, notes?: string) => void;
  removeCalendarEntry: (id: string) => void;

  // Marketplace
  marketplaceProducts: MarketplaceProduct[];
  addProduct: (product: Omit<MarketplaceProduct, 'id' | 'createdAt' | 'sellerId' | 'sellerName' | 'status'>) => void;
  updateProduct: (id: string, updates: Partial<MarketplaceProduct>) => void;
  deleteProduct: (id: string) => void;
  approveProduct: (id: string) => void;
  selectedProduct: MarketplaceProduct | null;
  setSelectedProduct: (p: MarketplaceProduct | null) => void;

  // Cart & Orders
  cart: CartItem[];
  addToCart: (product: MarketplaceProduct, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  orders: Order[];
  placeOrder: (deliveryAddress: Order['deliveryAddress'], paymentMethod: string) => Order;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Social Feed
  socialPosts: OutfitPost[];
  addSocialPost: (post: {
    authorName?: string;
    authorAvatar?: string;
    imageUrl: string;
    caption?: string;
    outfitTitle?: string;
    description?: string;
    tags?: string[];
    taggedItems?: string[];
  }) => void;
  toggleLikePost: (postId: string) => void;
  likePost: (postId: string) => void;
  addCommentToPost: (postId: string, text: string) => void;
  addComment: (postId: string, text: string) => void;
  toggleFollowUser: (userId: string) => void;
  removeSocialPost: (postId: string) => void;
  deleteSocialPost: (postId: string) => void;
  removeSocialComment: (postId: string, commentId: string) => void;
  refreshData: () => Promise<void>;
  reportContent: (targetType: 'post' | 'comment', targetId: string, reason: string) => Promise<boolean>;

  // Admin & Users
  users: UserProfile[];
  updateUser: (id: string, updates: Partial<UserProfile>) => void;
  upgradeToSeller: () => Promise<boolean>;
  updateOrderAddress: (orderId: string, address: Order['deliveryAddress']) => Promise<boolean>;
  toggleSuspendUser: (id: string) => void;
  registeredUsers: UserProfile[];
  updateUserStatus: (id: string, status: UserProfile['status']) => void;
  updateUserRole: (id: string, role: UserRole) => void;
  deleteUser: (id: string) => void;
  moderationItems: ModerationItem[];
  resolveModerationItem: (id: string, action: 'approve' | 'remove') => void;
  systemMetrics: SystemMetric;
  reports: ReportRecord[];

  // Fashion assistant chat
  chatMessages: ChatMessage[];
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChat: () => void;

  // Global Toasts & Modals
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  confirmDialog: ConfirmDialogState;
  showConfirmDialog: (options: Omit<ConfirmDialogState, 'isOpen'>) => void;
  closeConfirmDialog: () => void;

  // Search query helper
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Users & Auth
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [currentUser, setCurrentUser] = useState<UserProfile>(initialUsers[0]);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ActiveView>('wardrobe');
  const [globalSearch, setGlobalSearch] = useState('');

  const login = (user: UserProfile, destinationView?: ActiveView) => {
    // Do not momentarily show a previous account's records while the new
    // account's MySQL bootstrap request is loading.
    setWardrobeItems([]); setOutfits([]); setCalendarEntries([]); setMarketplaceProducts([]);
    setCart([]); setOrders([]); setWishlist([]); setSocialPosts([]); setModerationItems([]); setChatMessages([]);
    setCurrentUser(user);
    setIsAuthenticated(true);
    const dest =
      destinationView ||
      (user.role === 'admin'
        ? 'admin-users'
        : user.role === 'seller'
        ? 'seller-listings'
        : 'wardrobe');
    setActiveView(dest);
  };

  const logout = () => {
    void api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setIsAuthenticated(false);
    setWardrobeItems([]); setOutfits([]); setCalendarEntries([]); setMarketplaceProducts([]);
    setCart([]); setOrders([]); setWishlist([]); setSocialPosts([]); setModerationItems([]); setChatMessages([]);
    setActiveView('login-register');
    showToast('You have been signed out.', 'info');
  };

  // Wardrobe & Outfits
  const [wardrobeItems, setWardrobeItems] = useState<ClothingItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [calendarEntries, setCalendarEntries] = useState<CalendarEntry[]>([]);

  // Marketplace & Cart
  const [marketplaceProducts, setMarketplaceProducts] = useState<MarketplaceProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<MarketplaceProduct | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Social
  // Social posts must come from MySQL. Keeping local demo posts here causes
  // likes/comments to reference IDs which do not exist in the database.
  const [socialPosts, setSocialPosts] = useState<OutfitPost[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Admin
  const [moderationItems, setModerationItems] = useState<ModerationItem[]>([]);
  const [systemMetrics] = useState<SystemMetric>(initialSystemMetrics);
  const [reports] = useState<ReportRecord[]>(initialReports);

  useEffect(() => {
    api<{ user: UserProfile }>('/api/auth/me').then(({ user }) => login(user)).catch(() => setIsAuthenticated(false));
  }, []);

  const refreshData = () => api<any>('/api/bootstrap').then((data) => {
      setUsers(data.users || []); setWardrobeItems(data.wardrobeItems || []); setOutfits(data.outfits || []);
      setCalendarEntries(data.calendarEntries || []); setMarketplaceProducts(data.marketplaceProducts || []);
      setCart(data.cart || []); setOrders(data.orders || []); setWishlist(data.wishlist || []); setSocialPosts(data.socialPosts || []);
      setModerationItems(data.moderationItems || []);
    }).catch(() => {});

  useEffect(() => {
    if (!isAuthenticated) return;
    void refreshData();
  }, [isAuthenticated, currentUser.id]);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = 'toast-' + Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Confirmation Modal
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showConfirmDialog = (options: Omit<ConfirmDialogState, 'isOpen'>) => {
    setConfirmDialog({ ...options, isOpen: true });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
  };

  // Wardrobe Handlers
  const addClothingItem = (item: Omit<ClothingItem, 'id' | 'addedAt'>) => {
    const newItem: ClothingItem = {
      ...item,
      id: 'w-' + Date.now(),
      addedAt: new Date().toISOString().split('T')[0],
      wearCount: 0,
    };
    setWardrobeItems((prev) => [newItem, ...prev]);
    void api<ClothingItem>('/api/wardrobe', { method: 'POST', body: JSON.stringify(item) })
      .then((saved) => setWardrobeItems((prev) => [saved, ...prev.filter((x) => x.id !== newItem.id)]))
      .catch((error: Error) => { setWardrobeItems((prev) => prev.filter((x) => x.id !== newItem.id)); showToast(error.message, 'error'); });
    showToast(`"${newItem.name}" added to your wardrobe!`);
  };

  const updateClothingItem = (id: string, updates: Partial<ClothingItem>) => {
    void api<ClothingItem>(`/api/wardrobe/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }).catch((error: Error) => showToast(error.message, 'error'));
    setWardrobeItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast('Wardrobe item updated successfully');
  };

  const deleteClothingItem = (id: string) => {
    void api(`/api/wardrobe/${id}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    const item = wardrobeItems.find((w) => w.id === id);
    setWardrobeItems((prev) => prev.filter((w) => w.id !== id));
    // Also remove from outfits
    setOutfits((prev) =>
      prev.map((o) => ({ ...o, itemIds: o.itemIds.filter((itemId) => itemId !== id) }))
    );
    showToast(`Deleted "${item?.name || 'Item'}" from wardrobe`, 'info');
  };

  // Outfit Handlers
  const addOutfit = (outfit: Omit<Outfit, 'id' | 'createdAt'>) => {
    const newOutfit: Outfit = {
      ...outfit,
      id: 'outfit-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0],
    };
    setOutfits((prev) => [newOutfit, ...prev]);
    void api<Outfit>('/api/outfits', { method: 'POST', body: JSON.stringify(outfit) }).then((saved) => setOutfits((prev) => [saved, ...prev.filter((x) => x.id !== newOutfit.id)])).catch((error: Error) => showToast(error.message, 'error'));
    showToast(`Saved outfit "${newOutfit.name}"!`);
  };

  const updateOutfit = (id: string, updates: Partial<Omit<Outfit, 'id' | 'createdAt'>>) => {
    setOutfits((prev) => prev.map((o) => (o.id === id ? { ...o, ...updates } : o)));
    void api(`/api/outfits/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }).catch((error: Error) => showToast(error.message, 'error'));
    showToast('Outfit updated successfully');
  };

  const deleteOutfit = (id: string) => {
    void api(`/api/outfits/${id}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    const outfit = outfits.find((o) => o.id === id);
    setOutfits((prev) => prev.filter((o) => o.id !== id));
    setCalendarEntries((prev) => prev.filter((c) => c.outfitId !== id));
    showToast(`Removed outfit "${outfit?.name || 'Outfit'}"`, 'info');
  };

  // Calendar Handlers
  const assignOutfitToDate = (date: string, outfitId: string, notes?: string) => {
    void api<CalendarEntry>('/api/calendar', { method: 'POST', body: JSON.stringify({ date, outfitId, notes }) }).then((saved) => setCalendarEntries((prev) => [...prev.filter((x) => x.date !== date), saved])).catch((error: Error) => showToast(error.message, 'error'));
    setCalendarEntries((prev) => {
      const filtered = prev.filter((entry) => entry.date !== date);
      const newEntry: CalendarEntry = {
        id: 'cal-' + Date.now(),
        date,
        outfitId,
        notes: notes || '',
      };
      return [...filtered, newEntry];
    });
    const outfit = outfits.find((o) => o.id === outfitId);
    showToast(`Outfit "${outfit?.name}" scheduled for ${date}!`);
  };

  const removeCalendarEntry = (id: string) => {
    void api(`/api/calendar/${id}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setCalendarEntries((prev) => prev.filter((entry) => entry.id !== id));
    showToast('Removed planned outfit from date', 'info');
  };

  // Marketplace Handlers
  const addProduct = (product: Omit<MarketplaceProduct, 'id' | 'createdAt' | 'sellerId' | 'sellerName' | 'status'>) => {
    const newProduct: MarketplaceProduct = {
      ...product,
      id: 'p-' + Date.now(),
      sellerId: currentUser.id,
      sellerName: currentUser.name,
      sellerAvatar: currentUser.avatar,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setMarketplaceProducts((prev) => [newProduct, ...prev]);
    void api<MarketplaceProduct>('/api/listings', { method: 'POST', body: JSON.stringify(product) })
      .then((saved) => setMarketplaceProducts((prev) => [saved, ...prev.filter((x) => x.id !== newProduct.id)]))
      .catch((error: Error) => { setMarketplaceProducts((prev) => prev.filter((x) => x.id !== newProduct.id)); showToast(error.message, 'error'); });
    showToast(`Listing "${newProduct.name}" is now live!`);
  };

  const updateProduct = (id: string, updates: Partial<MarketplaceProduct>) => {
    void api<MarketplaceProduct>(`/api/listings/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }).catch((error: Error) => showToast(error.message, 'error'));
    setMarketplaceProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    showToast('Listing updated successfully');
  };

  const deleteProduct = (id: string) => {
    void api(`/api/listings/${id}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setMarketplaceProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((item) => item.product.id !== id));
    setWishlist((prev) => prev.filter((itemId) => itemId !== id));
    showToast('Listing removed from marketplace', 'info');
  };

  const approveProduct = (id: string) => {
    setMarketplaceProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: 'active' as const } : p))
    );
    showToast('Listing approved and published');
  };

  // Cart Handlers
  const addToCart = (product: MarketplaceProduct, quantity = 1) => {
    void api(`/api/cart/${product.id}`, { method: 'POST' }).catch((error: Error) => showToast(error.message, 'error'));
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showToast(`Added "${product.name}" to cart!`);
  };

  const removeFromCart = (productId: string) => {
    void api(`/api/cart/${productId}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Item removed from cart', 'info');
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    void api(`/api/cart/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }).catch((error: Error) => showToast(error.message, 'error'));
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);
  const cartTotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const placeOrder = (deliveryAddress: Order['deliveryAddress'], paymentMethod: string): Order => {
    const validCart = (cart || []).filter((item) => Boolean(item && item.product));
    const subtotal = validCart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const shippingFee = subtotal > 150 ? 0 : 12;
    const totalAmount = subtotal + shippingFee;

    const newOrder: Order = {
      id: 'ord-' + Date.now(),
      orderNumber: 'PST-' + Math.floor(10000 + Math.random() * 90000),
      date: new Date().toISOString().split('T')[0],
      items: validCart.map((c) => ({
        productId: c.product.id,
        sellerId: c.product.sellerId,
        name: c.product.name,
        price: c.product.price,
        quantity: c.quantity,
        imageUrl: c.product.imageUrl,
        size: c.product.size,
      })),
      subtotal,
      shippingFee,
      totalAmount,
      status: 'Processing',
      deliveryAddress,
      paymentMethod,
    };

    setOrders((prev) => [newOrder, ...prev]);
    void api<{ id: string; orderNumber: string; totalAmount: number; status: string }>('/api/checkout', { method: 'POST', body: JSON.stringify({ deliveryAddress, paymentMethod }) }).then((saved) => setOrders((prev) => prev.map((order) => order.id === newOrder.id ? { ...order, id: saved.id, orderNumber: saved.orderNumber, totalAmount: saved.totalAmount, status: saved.status as Order['status'] } : order))).catch((error: Error) => showToast(error.message, 'error'));
    clearCart();
    showToast(`Order #${newOrder.orderNumber} placed successfully!`, 'success');
    return newOrder;
  };

  // Wishlist Handlers
  const toggleWishlist = (productId: string) => {
    void api<{ saved: boolean }>(`/api/wishlist/${productId}`, { method: 'POST' })
      .then(({ saved }) => {
        setWishlist((previous) => saved ? [...new Set([...previous, productId])] : previous.filter((id) => id !== productId));
        showToast(saved ? 'Added to wishlist!' : 'Removed from wishlist', saved ? 'success' : 'info');
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // Social Feed Handlers
  const addSocialPost = (postData: {
    authorName?: string;
    authorAvatar?: string;
    imageUrl: string;
    caption?: string;
    outfitTitle?: string;
    description?: string;
    tags?: string[];
    taggedItems?: string[];
  }) => {
    const title = postData.outfitTitle || postData.caption || 'Community Styling Look';
    const desc = postData.description || postData.caption || '';
    const newPost: OutfitPost = {
      id: '',
      userId: currentUser.id,
      userName: postData.authorName || currentUser.name,
      userHandle: '@' + (currentUser.name.toLowerCase().replace(/\s+/g, '') || 'stylist'),
      userAvatar: postData.authorAvatar || currentUser.avatar,
      userRole: currentUser.role,
      authorId: currentUser.id,
      authorName: postData.authorName || currentUser.name,
      authorAvatar: postData.authorAvatar || currentUser.avatar,
      imageUrl: postData.imageUrl,
      outfitTitle: title,
      description: desc,
      caption: desc || title,
      taggedItems: postData.taggedItems || postData.tags || ['CapsuleStyle'],
      tags: postData.tags || postData.taggedItems || ['CapsuleStyle'],
      likes: 1,
      likesCount: 1,
      isLiked: true,
      likedByMe: true,
      comments: [],
      isFollowed: false,
      createdAt: new Date().toISOString().split('T')[0],
      createdTs: Math.floor(Date.now() / 1000),
      sentiment: 'Positive',
    };
    void api<OutfitPost>('/api/posts', { method: 'POST', body: JSON.stringify({ imageUrl: postData.imageUrl, caption: desc || title, tags: postData.tags || [] }) })
      .then((saved) => { setSocialPosts((prev) => [{ ...newPost, ...saved, id: saved.id }, ...prev]); showToast('Look published to community feed!', 'success'); })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const toggleLikePost = (postId: string) => {
    void api<Partial<OutfitPost>>(`/api/posts/${postId}/like`, { method: 'POST' })
      .then((saved) => setSocialPosts((prev) => prev.map((x) => x.id === postId ? { ...x, ...saved } : x)))
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const likePost = toggleLikePost;

  const addCommentToPost = (postId: string, text: string) => {
    if (!text.trim()) return;
    const newComment = {
      id: 'c-' + Date.now(),
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      text: text.trim(),
      createdAt: new Date().toISOString().split('T')[0],
      createdTs: Math.floor(Date.now() / 1000),
      sentiment: 'Positive' as const,
    };
    void api<any>(`/api/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ text }) })
      .then((comment) => setSocialPosts((prev) => prev.map((post) => post.id === postId ? { ...post, comments: [...post.comments.filter((x) => x.id !== newComment.id), comment] } : post)))
      .catch((error: Error) => showToast(error.message, 'error'));

    setSocialPosts((prev) =>
      prev.map((post) => {
        if (post.id === postId) {
          return {
            ...post,
            comments: [...(post.comments || []), newComment],
          };
        }
        return post;
      })
    );
    showToast('Comment posted!');
  };

  const addComment = addCommentToPost;

  const toggleFollowUser = (userId: string) => {
    void api<{ following: boolean }>(`/api/follows/${userId}`, { method: 'POST' })
      .then(({ following }) => {
        setSocialPosts((prev) => prev.map((post) =>
          post.userId === userId || post.authorId === userId ? { ...post, isFollowed: following } : post
        ));
      })
      .catch((error: Error) => showToast(error.message, 'error'));
  };

  const reportContent = async (targetType: 'post' | 'comment', targetId: string, reason: string): Promise<boolean> => {
    try {
      const { message } = await api<{ message: string }>('/api/moderation/report', { method: 'POST', body: JSON.stringify({ targetType, targetId, reason }) });
      showToast(message, 'success');
      return true;
    } catch (error) { showToast((error as Error).message, 'error'); return false; }
  };

  const removeSocialPost = (postId: string) => {
    void api(`/api/posts/${postId}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setSocialPosts((prev) => prev.filter((p) => p.id !== postId));
    showToast('Post removed successfully', 'info');
  };

  const deleteSocialPost = removeSocialPost;

  const removeSocialComment = (postId: string, commentId: string) => {
    void api(`/api/posts/${postId}/comments/${commentId}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setSocialPosts((prev) =>
      prev.map((post) => {
        if (post.id === postId) {
          return {
            ...post,
            comments: (post.comments || []).filter((c) => c.id !== commentId),
          };
        }
        return post;
      })
    );
    showToast('Comment removed', 'info');
  };

  // User Management
  const updateUser = (id: string, updates: Partial<UserProfile>) => {
    const endpoint = id === currentUser.id ? '/api/profile' : `/api/admin/users/${id}`;
    void api<{ user: UserProfile }>(endpoint, { method: 'PATCH', body: JSON.stringify(updates) })
      .then(({ user }) => {
        setUsers((prev) => prev.map((existing) => existing.id === id ? { ...existing, ...user } : existing));
        if (currentUser.id === id) setCurrentUser((prev) => ({ ...prev, ...user }));
      })
      .catch((error: Error) => showToast(error.message, 'error'));
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updates } : u))
    );
    if (currentUser.id === id) {
      setCurrentUser((prev) => ({ ...prev, ...updates }));
    }
    showToast('User record updated');
  };

  const toggleSuspendUser = (id: string) => {
    const target = users.find((user) => user.id === id);
    if (target) {
      const status = target.status === 'suspended' ? 'active' : 'suspended';
      void api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
        .catch((error: Error) => showToast(error.message, 'error'));
    }
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          const newStatus = u.status === 'suspended' ? 'active' : 'suspended';
          return { ...u, status: newStatus };
        }
        return u;
      })
    );
    showToast('User status updated', 'info');
  };

  const upgradeToSeller = async (): Promise<boolean> => {
    try {
      const { user } = await api<{ user: UserProfile }>('/api/profile/upgrade-to-seller', { method: 'POST', body: JSON.stringify({ acceptTerms: true }) });
      setCurrentUser((prev) => ({ ...prev, ...user }));
      setUsers((prev) => prev.map((existing) => existing.id === user.id ? { ...existing, ...user } : existing));
      showToast('Your account is now a Seller account. You can create listings.', 'success');
      setActiveView('seller-listings');
      return true;
    } catch (error) { showToast((error as Error).message, 'error'); return false; }
  };
  const updateOrderAddress = async (orderId: string, address: Order['deliveryAddress']): Promise<boolean> => {
    try {
      const { deliveryAddress } = await api<{ deliveryAddress: Order['deliveryAddress'] }>(`/api/orders/${orderId}/address`, { method: 'PATCH', body: JSON.stringify({ fullName: address.fullName, phone: address.phone, address: address.address, city: address.city, postalCode: address.postalCode, country: address.country || 'Malaysia' }) });
      setOrders((prev) => prev.map((order) => order.id === orderId ? { ...order, deliveryAddress } : order));
      showToast('Delivery address updated for this order.', 'success');
      return true;
    } catch (error) { showToast((error as Error).message, 'error'); return false; }
  };
  const updateUserStatus = (id: string, status: UserProfile['status']) => updateUser(id, { status });
  const updateUserRole = (id: string, role: UserRole) => updateUser(id, { role });
  const deleteUser = (id: string) => {
    void api(`/api/admin/users/${id}`, { method: 'DELETE' }).catch((error: Error) => showToast(error.message, 'error'));
    setUsers((previous) => previous.filter((user) => user.id !== id));
    showToast('User account deleted', 'info');
  };
  const addChatMessage = (message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    setChatMessages((previous) => [...previous, { ...message, id: `chat-${Date.now()}-${Math.random()}`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
  };
  const clearChat = () => setChatMessages([]);

  // Moderation
  const resolveModerationItem = (id: string, action: 'approve' | 'remove') => {
    void api(`/api/admin/moderation/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) })
      .catch((error: Error) => showToast(error.message, 'error'));
    setModerationItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: action === 'approve' ? 'reviewed' : 'removed' }
          : item
      )
    );
    showToast(
      action === 'approve'
        ? 'Item cleared and kept on platform'
        : 'Item removed due to policy violation',
      action === 'approve' ? 'success' : 'info'
    );
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isAuthenticated,
        setIsAuthenticated,
        login,
        logout,
        activeView,
        setActiveView,
        wardrobeItems,
        addClothingItem,
        updateClothingItem,
        deleteClothingItem,
        outfits,
        addOutfit,
        deleteOutfit,
        updateOutfit,
        calendarEntries,
        assignOutfitToDate,
        removeCalendarEntry,
        marketplaceProducts,
        addProduct,
        updateProduct,
        deleteProduct,
        approveProduct,
        selectedProduct,
        setSelectedProduct,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartTotal,
        cartCount,
        orders,
        placeOrder,
        wishlist,
        toggleWishlist,
        isInWishlist,
        socialPosts,
        addSocialPost,
        toggleLikePost,
        likePost,
        addCommentToPost,
        addComment,
        toggleFollowUser,
        removeSocialPost,
        deleteSocialPost,
        removeSocialComment,
        reportContent,
        refreshData,
        users,
        updateUser,
        upgradeToSeller,
        updateOrderAddress,
        toggleSuspendUser,
        registeredUsers: users,
        updateUserStatus,
        updateUserRole,
        deleteUser,
        moderationItems,
        resolveModerationItem,
        systemMetrics,
        reports,
        chatMessages,
        addChatMessage,
        clearChat,
        toasts,
        showToast,
        removeToast,
        confirmDialog,
        showConfirmDialog,
        closeConfirmDialog,
        globalSearch,
        setGlobalSearch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
