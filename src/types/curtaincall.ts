export type ScreenId =
  | 'onboarding'
  | 'home'
  | 'categories'
  | 'detail'
  | 'register'
  | 'chat'
  | 'mypage';

export type DataSourceType = 'supabase' | 'sample';

export type TicketCategory =
  | '전체'
  | '콘서트'
  | '뮤지컬'
  | '연극'
  | '클래식'
  | '페스티벌·공연'
  | '전시·미술관'
  | '기타 문화예술';

export interface SupabaseErrorInfo {
  code?: string;
  message: string;
  hint?: string;
  table: string;
}

export interface Ticket {
  id: string;
  title: string;
  category: Exclude<TicketCategory, '전체'>;
  eventDate: string;
  fullEventDate: string;
  venue: string;
  region: string;
  seatInfo: string;
  maskedSeatInfo: string;
  originalPrice: number;
  askingPrice: number;
  quantity: number;
  dDayBadge?: string;
  ticketingPlatform: string;
  receiptFileName?: string;
  transferReason?: string;
  sellerName: string;
  sellerVerified: boolean;
  sellerCompletedCount: number;
  sellerCompletionRate: number;
  sellerReviewCount: number;
  posterUrl?: string;
  isPopular?: boolean;
  status: 'available' | 'reserved' | 'sold';
  createdAt: string;
  isSample?: boolean;
}

export type TradeStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface TradeTransaction {
  id: string;
  ticketId: string;
  ticketTitle: string;
  ticketPrice: number;
  escrowFee: number;
  totalAmount: number;
  seatInfo: string;
  posterUrl?: string;
  counterpartyName: string;
  counterpartyVerified: boolean;
  currentStep: TradeStepNumber;
  status: 'in_progress' | 'completed' | 'cancelled';
  updatedAt: string;
  isSample?: boolean;
}

export interface ChatMessage {
  id: string;
  transactionId: string;
  senderRole: 'seller' | 'buyer' | 'system';
  senderName: string;
  content: string;
  timeLabel: string;
  createdAt: string;
  isSample?: boolean;
}

export interface UserReview {
  id: string;
  reviewerName: string;
  reviewerRole: '구매자' | '판매자';
  performanceTitle: string;
  comment: string;
  createdAt: string;
  isSample?: boolean;
}

export interface PerformanceAlert {
  id: string;
  performanceTitle: string;
  newCount: number;
  enabled: boolean;
  description: string;
  isSample?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  membershipLabel: string;
  phoneVerified: boolean;
  ticketPlatformLinked: boolean;
  completionRate: number;
  completedTrades: number;
  cancelledByFault: number;
  reviewCount: number;
  preferredCategories: string[];
  isAuthenticatedUser: boolean;
  isSample?: boolean;
}

export interface DataResult<T> {
  data: T;
  source: DataSourceType;
  error: SupabaseErrorInfo | null;
  isEmptyFromDb: boolean;
}
