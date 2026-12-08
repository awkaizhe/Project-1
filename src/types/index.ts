export type UserRole = 'customer' | 'seller' | 'admin';

export type AccountStatus = 'active' | 'suspended' | 'pending';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  avatar: string;
  bio: string;
  stylePreferences: string[];
  location?: string;
  createdAt: string;
}

export type User = UserProfile;

export type ClothingCategory =
  | 'Tops'
  | 'Bottoms'
  | 'Outerwear'
  | 'Dresses'
  | 'Shoes'
  | 'Accessories';

export type ClothingColour =
  | 'Black'
  | 'White'
  | 'Navy'
  | 'Beige'
  | 'Olive'
  | 'Brown'
  | 'Grey'
  | 'Cream'
  | 'Burgundy'
  | 'Denim';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'All-Season';

export type Occasion = 'Casual' | 'Formal' | 'Business' | 'Sport' | 'Party' | 'Travel';

export interface ClothingItem {
  id: string;
  name: string;
  category: ClothingCategory;
  colour: ClothingColour | string;
  season: Season;
  occasion: Occasion;
  imageUrl: string;
  brand?: string;
  size?: string;
  notes?: string;
  material?: string;
  wearCount?: number;
  addedAt: string;
}

export interface Outfit {
  id: string;
  name: string;
  itemIds: string[];
  occasion: Occasion | string;
  season: Season | string;
  tags?: string[];
  createdAt: string;
  previewImage?: string;
}

export interface CalendarEntry {
  id: string;
  date: string; // YYYY-MM-DD
  outfitId: string;
  notes?: string;
}

export type ItemCondition = 'Like New' | 'Excellent' | 'Good' | 'Fair';

export interface MarketplaceProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: ClothingCategory;
  size: string;
  colour: string;
  condition: ItemCondition;
  sellerId: string;
  sellerName: string;
  sellerAvatar?: string;
  description: string;
  imageUrl: string;
  additionalImages?: string[];
  status: 'active' | 'pending' | 'sold';
  createdAt: string;
  isReported?: boolean;
}

export interface CartItem {
  product: MarketplaceProduct;
  quantity: number;
}

export interface OrderItem {
  sellerId?: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
  size: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  status: 'Processing' | 'Shipped' | 'Delivered';
  deliveryAddress: {
    fullName: string;
    address: string;
    city: string;
    postalCode: string;
    phone: string;
    country?: string;
  };
  paymentMethod: string;
}

export interface PostComment {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  createdAt: string;
  /** Publish time as Unix seconds, used to show "5 minutes ago". */
  createdTs?: number;
  sentiment?: 'Positive' | 'Neutral' | 'Flagged';
}

export interface OutfitPost {
  id: string;
  userId: string;
  userName: string;
  userHandle: string;
  userAvatar: string;
  userRole: UserRole;
  imageUrl: string;
  outfitTitle: string;
  description: string;
  taggedItems: string[];
  likes: number;
  likesCount?: number;
  likedByMe?: boolean;
  isLiked: boolean;
  comments: PostComment[];
  isFollowed: boolean;
  createdAt: string;
  /** Publish time as Unix seconds, used to show "5 minutes ago". */
  createdTs?: number;
  isFlagged?: boolean;
  sentiment?: 'Positive' | 'Neutral' | 'Flagged';
  authorId?: string;
  authorName?: string;
  authorAvatar?: string;
  caption?: string;
  tags?: string[];
}

export type SocialPost = OutfitPost;

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'assistant';
  text: string;
  timestamp: string;
  suggestedActions?: string[];
}

export interface ModerationItem {
  id: string;
  type: 'post' | 'comment' | 'listing';
  targetId: string;
  title: string;
  content: string;
  author: string;
  reportedReason: string;
  sentiment?: 'Positive' | 'Neutral' | 'Flagged';
  status: 'pending' | 'reviewed' | 'removed';
  date: string;
  imageUrl?: string;
  price?: number;
}

export interface SystemMetric {
  totalUsers: number;
  activeUsersToday: number;
  totalListings: number;
  activeListings: number;
  totalOrders: number;
  totalGMV: number;
  systemUptime: string;
  apiAvgLatencyMs: number;
  serverStatus: 'Healthy' | 'Degraded' | 'Maintenance';
}

export interface ReportRecord {
  id: string;
  title: string;
  type: 'user_activity' | 'marketplace_activity' | 'system_activity';
  period: string;
  generatedDate: string;
  summaryMetrics: { label: string; value: string; change?: string }[];
  tableData: {
    columns: string[];
    rows: (string | number)[][];
  };
}
