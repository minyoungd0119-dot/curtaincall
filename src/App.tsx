import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { ChatTradeScreen } from './components/screens/ChatTradeScreen';
import { HomeMarketplaceScreen } from './components/screens/HomeMarketplaceScreen';
import { MyPageScreen, MyPageTab } from './components/screens/MyPageScreen';
import { OnboardingScreen } from './components/screens/OnboardingScreen';
import { RegisterTicketScreen } from './components/screens/RegisterTicketScreen';
import { TicketDetailScreen } from './components/screens/TicketDetailScreen';
import { SAMPLE_ALERTS, SAMPLE_REVIEWS } from './data/sampleData';
import {
  createTransactionInSupabase,
  fetchAlertsFromSupabase,
  fetchReviewsFromSupabase,
  fetchTicketsFromSupabase,
  fetchTransactionsFromSupabase,
  SAMPLE_TICKETS,
  SAMPLE_TRANSACTIONS,
  SAMPLE_USER_PROFILE,
  toggleFavoriteInSupabase,
} from './lib/supabase';
import {
  DataSourceType,
  PerformanceAlert,
  ScreenId,
  SupabaseErrorInfo,
  Ticket,
  TradeTransaction,
  UserProfile,
  UserReview,
} from './types/curtaincall';

const SCREEN_LABELS: Array<{ id: ScreenId; label: string }> = [
  { id: 'onboarding', label: '1. 온보딩' },
  { id: 'home', label: '2. 홈 마켓' },
  { id: 'detail', label: '3. 티켓 상세' },
  { id: 'register', label: '4. 티켓 등록' },
  { id: 'chat', label: '5. 채팅·거래' },
  { id: 'mypage', label: '6. 마이페이지' },
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('onboarding');
  const [userProfile, setUserProfile] = useState<UserProfile>(SAMPLE_USER_PROFILE);

  // Tickets state + Supabase status
  const [dbTickets, setDbTickets] = useState<Ticket[]>([]);
  const [localTickets, setLocalTickets] = useState<Ticket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState<boolean>(true);
  const [ticketsSource, setTicketsSource] = useState<DataSourceType>('sample');
  const [ticketsError, setTicketsError] = useState<SupabaseErrorInfo | null>(null);
  const [ticketsEmptyFromDb, setTicketsEmptyFromDb] = useState<boolean>(false);
  const [showSampleFallback, setShowSampleFallback] = useState<boolean>(true);

  const [selectedTicketId, setSelectedTicketId] = useState<string>(SAMPLE_TICKETS[0].id);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([SAMPLE_TICKETS[0].id]);

  // Transactions state
  const [transactions, setTransactions] = useState<TradeTransaction[]>(SAMPLE_TRANSACTIONS);
  const [activeTransactionId, setActiveTransactionId] = useState<string | null>(
    SAMPLE_TRANSACTIONS[0].id
  );

  // Reviews & Alerts state
  const [reviews, setReviews] = useState<UserReview[]>(SAMPLE_REVIEWS);
  const [reviewsSource, setReviewsSource] = useState<DataSourceType>('sample');
  const [alerts, setAlerts] = useState<PerformanceAlert[]>(SAMPLE_ALERTS);
  const [myPageTab, setMyPageTab] = useState<MyPageTab>('reviews');

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const loadSupabaseData = useCallback(async () => {
    setTicketsLoading(true);
    const [ticketRes, txRes, revRes, alertRes] = await Promise.all([
      fetchTicketsFromSupabase(),
      fetchTransactionsFromSupabase(),
      fetchReviewsFromSupabase(),
      fetchAlertsFromSupabase(),
    ]);

    setTicketsSource(ticketRes.source);
    setTicketsError(ticketRes.error);
    setTicketsEmptyFromDb(ticketRes.isEmptyFromDb);
    setDbTickets(ticketRes.data);
    setTicketsLoading(false);

    if (txRes.source === 'supabase' && txRes.data.length > 0) {
      setTransactions(txRes.data);
      setActiveTransactionId(txRes.data[0].id);
    }

    setReviewsSource(revRes.source);
    if (revRes.source === 'supabase') {
      setReviews(revRes.data);
    } else {
      setReviews(SAMPLE_REVIEWS);
    }

    if (alertRes.source === 'supabase') {
      setAlerts(alertRes.data);
    }
  }, []);

  useEffect(() => {
    loadSupabaseData();
  }, [loadSupabaseData]);

  const visibleTickets = useMemo(() => {
    if (ticketsSource === 'supabase' && !ticketsError && !ticketsEmptyFromDb) {
      return [...localTickets, ...dbTickets];
    }
    if (showSampleFallback) {
      return [...localTickets, ...SAMPLE_TICKETS];
    }
    return [...localTickets];
  }, [ticketsSource, ticketsError, ticketsEmptyFromDb, showSampleFallback, localTickets, dbTickets]);

  const selectedTicket = useMemo(() => {
    return (
      visibleTickets.find((t) => t.id === selectedTicketId) ||
      visibleTickets[0] ||
      SAMPLE_TICKETS[0]
    );
  }, [visibleTickets, selectedTicketId]);

  const favoriteTickets = useMemo(() => {
    const allKnown = [...localTickets, ...dbTickets, ...SAMPLE_TICKETS];
    const uniqueById = new Map<string, Ticket>();
    allKnown.forEach((t) => uniqueById.set(t.id, t));
    return favoriteIds
      .map((id) => uniqueById.get(id))
      .filter((t): t is Ticket => Boolean(t));
  }, [favoriteIds, localTickets, dbTickets]);

  const handleToggleFavorite = async (ticketId: string) => {
    const isCurrentlyFav = favoriteIds.includes(ticketId);
    const nextFav = !isCurrentlyFav;
    setFavoriteIds((prev) =>
      nextFav ? [...prev, ticketId] : prev.filter((id) => id !== ticketId)
    );
    const res = await toggleFavoriteInSupabase(ticketId, nextFav);
    if (res.persistedToDb) {
      showToast(nextFav ? '찜한 티켓에 저장되었습니다 (Supabase).' : '찜 목록에서 제거했습니다.');
    } else {
      showToast(nextFav ? '찜한 티켓에 추가했습니다.' : '찜 목록에서 제거했습니다.');
    }
  };

  const handleRequestSafePurchase = async (ticket: Ticket) => {
    const res = await createTransactionInSupabase(ticket);
    setTransactions((prev) => [res.transaction, ...prev]);
    setActiveTransactionId(res.transaction.id);
    setActiveScreen('chat');
    showToast(
      res.persistedToDb
        ? '에스크로 안전거래가 Supabase에 생성되었습니다.'
        : '에스크로 안전거래 채팅방으로 이동합니다.'
    );
  };

  const handleTicketCreated = (
    ticket: Ticket,
    persistedToDb: boolean,
    errorMessage?: string
  ) => {
    if (persistedToDb) {
      setDbTickets((prev) => [ticket, ...prev]);
      setTicketsSource('supabase');
      setTicketsEmptyFromDb(false);
      setTicketsError(null);
      showToast('새 티켓이 Supabase에 등록되었습니다!');
    } else {
      setLocalTickets((prev) => [ticket, ...prev]);
      showToast(
        errorMessage
          ? 'DB 권한 제한으로 샘플 미리보기에 임시 등록되었습니다.'
          : '새 티켓이 등록되었습니다.'
      );
    }
    setSelectedTicketId(ticket.id);
    setActiveScreen('detail');
  };

  const handleUpdateTransaction = (updated: TradeTransaction) => {
    setTransactions((prev) => prev.map((tx) => (tx.id === updated.id ? updated : tx)));
    if (updated.status === 'completed') {
      setUserProfile((prev) => ({
        ...prev,
        completedTrades: prev.completedTrades + 1,
      }));
      showToast('구매 확정 및 판매자 정산이 완료되었습니다!');
    } else if (updated.status === 'cancelled') {
      showToast('거래가 취소되었으며 에스크로 환불이 진행됩니다.');
    }
  };

  const handleToggleAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleAddAlert = (title: string) => {
    const newAlert: PerformanceAlert = {
      id: `local-alert-${Date.now()}`,
      performanceTitle: title,
      newCount: 0,
      enabled: true,
      description: `<${title}> 정가 이하 티켓 등록 시 즉시 알림`,
      isSample: true,
    };
    setAlerts((prev) => [newAlert, ...prev]);
    showToast(`'${title}' 공연 알림이 추가되었습니다.`);
  };

  const showBottomNav =
    activeScreen === 'home' ||
    activeScreen === 'categories' ||
    activeScreen === 'mypage';

  const activeTradesCount = transactions.filter((t) => t.status === 'in_progress').length;

  return (
    <div className="min-h-dvh w-full bg-[#EFEAFF] flex flex-col items-center justify-center sm:py-4 sm:px-4">
      {/* Desktop-only quick screen jumper for effortless 6-screen inspection */}
      <div className="hidden sm:flex items-center gap-1.5 mb-3 px-2 py-1.5 rounded-2xl bg-white/80 backdrop-blur-xs border border-[#DFD7FF] shadow-xs">
        <span className="px-2 text-[11px] font-bold text-[#6D4AFF]">커튼콜 6화면</span>
        {SCREEN_LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveScreen(item.id)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
              activeScreen === item.id
                ? 'bg-[#6D4AFF] text-white'
                : 'text-[#5B5372] hover:bg-[#F3EEFF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Mobile 390x844px App Viewport */}
      <main className="relative w-full max-w-[390px] h-dvh sm:h-[844px] bg-[#F7F5FF] sm:rounded-[36px] sm:border sm:border-[#DFD7FF] sm:shadow-2xl overflow-hidden flex flex-col">
        {toastMessage && (
          <div
            role="status"
            className="absolute top-16 left-4 right-4 z-50 rounded-xl bg-[#29243A]/95 text-white text-xs font-semibold px-3.5 py-2.5 text-center shadow-lg"
          >
            {toastMessage}
          </div>
        )}

        {activeScreen === 'onboarding' && (
          <OnboardingScreen
            initialProfile={userProfile}
            onComplete={(nextProfile, notice) => {
              setUserProfile(nextProfile);
              setActiveScreen('home');
              if (notice) showToast(notice);
            }}
          />
        )}

        {(activeScreen === 'home' || activeScreen === 'categories') && (
          <HomeMarketplaceScreen
            tickets={visibleTickets}
            loading={ticketsLoading}
            source={ticketsSource}
            error={ticketsError}
            isEmptyFromDb={ticketsEmptyFromDb}
            showSampleFallback={showSampleFallback}
            onToggleSampleFallback={setShowSampleFallback}
            onRefresh={loadSupabaseData}
            onSelectTicket={(ticket) => {
              setSelectedTicketId(ticket.id);
              setActiveScreen('detail');
            }}
            onGoToWishlist={() => {
              setMyPageTab('wishlist');
              setActiveScreen('mypage');
            }}
            onGoToAlerts={() => {
              setMyPageTab('alerts');
              setActiveScreen('mypage');
            }}
            onGoToRegister={() => setActiveScreen('register')}
            favoriteIds={favoriteIds}
            alertCount={alerts.filter((a) => a.enabled).length}
            categoryFocusMode={activeScreen === 'categories'}
          />
        )}

        {activeScreen === 'detail' && (
          <TicketDetailScreen
            ticket={selectedTicket}
            isFavorite={favoriteIds.includes(selectedTicket.id)}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => setActiveScreen('home')}
            onRequestSafePurchase={handleRequestSafePurchase}
          />
        )}

        {activeScreen === 'register' && (
          <RegisterTicketScreen
            currentUser={userProfile}
            onBack={() => setActiveScreen('home')}
            onTicketCreated={handleTicketCreated}
          />
        )}

        {activeScreen === 'chat' && (
          <ChatTradeScreen
            transactions={transactions}
            activeTransactionId={activeTransactionId}
            currentUser={userProfile}
            onSelectTransaction={setActiveTransactionId}
            onUpdateTransaction={handleUpdateTransaction}
            onBackToHome={() => setActiveScreen('home')}
          />
        )}

        {activeScreen === 'mypage' && (
          <MyPageScreen
            profile={userProfile}
            reviews={reviews}
            reviewsSource={reviewsSource}
            transactions={transactions}
            favoriteTickets={favoriteTickets}
            alerts={alerts}
            activeTab={myPageTab}
            onChangeTab={setMyPageTab}
            onOpenTicketDetail={(ticket) => {
              setSelectedTicketId(ticket.id);
              setActiveScreen('detail');
            }}
            onOpenTransaction={(txId) => {
              setActiveTransactionId(txId);
              setActiveScreen('chat');
            }}
            onToggleAlert={handleToggleAlert}
            onAddAlert={handleAddAlert}
            onToggleFavorite={handleToggleFavorite}
            onResetToOnboarding={() => setActiveScreen('onboarding')}
            onSearchPerformance={() => {
              setActiveScreen('home');
              showToast('관심 공연의 정가 양도 티켓을 확인해 보세요.');
            }}
          />
        )}

        {showBottomNav && (
          <BottomNav
            activeScreen={activeScreen}
            onNavigate={setActiveScreen}
            activeChatCount={activeTradesCount}
          />
        )}
      </main>
    </div>
  );
}
