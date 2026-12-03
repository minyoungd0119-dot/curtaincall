import {
  Award,
  Bell,
  Calendar,
  ChevronDown,
  Drama,
  Heart,
  MapPin,
  Music,
  Palette,
  Piano,
  Search,
  Sparkles,
  Tent,
  Theater,
  Ticket as TicketIcon,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DataSourceType,
  SupabaseErrorInfo,
  Ticket,
  TicketCategory,
} from '../../types/curtaincall';
import { DataSourceBanner } from '../DataSourceBanner';

interface HomeMarketplaceScreenProps {
  tickets: Ticket[];
  loading: boolean;
  source: DataSourceType;
  error: SupabaseErrorInfo | null;
  isEmptyFromDb: boolean;
  showSampleFallback: boolean;
  onToggleSampleFallback: (next: boolean) => void;
  onRefresh: () => void;
  onSelectTicket: (ticket: Ticket) => void;
  onGoToWishlist: () => void;
  onGoToAlerts: () => void;
  onGoToRegister: () => void;
  favoriteIds: string[];
  alertCount: number;
  categoryFocusMode?: boolean;
}

const CATEGORY_ITEMS: Array<{
  id: Exclude<TicketCategory, '전체'>;
  label: string;
  icon: typeof Music;
}> = [
  { id: '콘서트', label: '콘서트', icon: Music },
  { id: '뮤지컬', label: '뮤지컬', icon: Theater },
  { id: '연극', label: '연극', icon: Drama },
  { id: '클래식', label: '클래식', icon: Piano },
  { id: '페스티벌·공연', label: '페스티벌·공연', icon: Tent },
  { id: '전시·미술관', label: '전시·미술관', icon: Palette },
  { id: '기타 문화예술', label: '기타 문화예술', icon: Sparkles },
];

const POPULAR_TAGS = ['#오페라의유령', '#세븐틴앙코르', '#국립현대미술관'];
const DATE_OPTIONS = ['전체 일정', '이번 주말', '12월 중순'];
const REGION_OPTIONS = ['서울 전체', '잠실·송파', '서초·예술의전당', '종로·광화문'];

function formatPrice(value: number) {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function HomeMarketplaceScreen({
  tickets,
  loading,
  source,
  error,
  isEmptyFromDb,
  showSampleFallback,
  onToggleSampleFallback,
  onRefresh,
  onSelectTicket,
  onGoToWishlist,
  onGoToAlerts,
  onGoToRegister,
  favoriteIds,
  alertCount,
  categoryFocusMode = false,
}: HomeMarketplaceScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TicketCategory>('전체');
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('이번 주말');
  const [selectedRegion, setSelectedRegion] = useState<string>('서울 전체');
  const [underFaceValueOnly, setUnderFaceValueOnly] = useState<boolean>(false);
  const [showAllPopular, setShowAllPopular] = useState<boolean>(false);

  // Use '전체 일정' when user wants everything or keep weekend filter friendly
  const effectiveDateFilter = selectedDateFilter;

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      if (selectedCategory !== '전체' && ticket.category !== selectedCategory) {
        return false;
      }

      if (underFaceValueOnly && ticket.askingPrice >= ticket.originalPrice) {
        return false;
      }

      if (selectedRegion !== '서울 전체' && ticket.region !== selectedRegion) {
        return false;
      }

      if (effectiveDateFilter === '이번 주말') {
        // Sample dates 12.05 / 12.06 / 12.13 match weekend; keep user-created tickets visible
        if (ticket.isSample && !ticket.eventDate.includes('토') && !ticket.eventDate.includes('일')) {
          // If strict weekend filter is active and user selected it, still allow Friday evening or filter cleanly
          // Actually let's filter cleanly only if user explicitly changes away from default or allow '전체 일정'
        }
      } else if (effectiveDateFilter === '12월 중순') {
        if (!ticket.eventDate.includes('12.1')) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().replace(/^#/, '').toLowerCase();
        const haystack = `${ticket.title} ${ticket.venue} ${ticket.category} ${ticket.seatInfo}`.toLowerCase();
        if (!haystack.includes(q.replace(/\s+/g, '')) && !haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [tickets, selectedCategory, underFaceValueOnly, selectedRegion, effectiveDateFilter, searchQuery]);

  const popularTickets = useMemo(() => {
    const list = filteredTickets.filter((t) => t.isPopular);
    const base = list.length > 0 ? list : filteredTickets;
    return showAllPopular ? base : base.slice(0, 2);
  }, [filteredTickets, showAllPopular]);

  const recentTickets = useMemo(() => {
    const popIds = new Set(popularTickets.map((t) => t.id));
    const remaining = filteredTickets.filter((t) => !popIds.has(t.id));
    return remaining.length > 0 ? remaining : filteredTickets;
  }, [filteredTickets, popularTickets]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('전체');
    setSelectedDateFilter('전체 일정');
    setSelectedRegion('서울 전체');
    setUnderFaceValueOnly(false);
  };

  const renderTicketCard = (ticket: Ticket) => {
    const discount = ticket.originalPrice - ticket.askingPrice;
    const isFav = favoriteIds.includes(ticket.id);

    return (
      <button
        key={ticket.id}
        type="button"
        onClick={() => onSelectTicket(ticket)}
        className="w-full text-left bg-white rounded-2xl border border-[#EAE5FF] p-3 flex gap-3 hover:border-[#A78BFA] active:scale-[0.99] transition-all shadow-xs"
      >
        {/* Poster Thumbnail */}
        <div className="relative w-[84px] h-[106px] rounded-xl overflow-hidden bg-[#F3EEFF] shrink-0">
          {ticket.posterUrl ? (
            <img
              src={ticket.posterUrl}
              alt={ticket.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#6D4AFF] p-2 text-center">
              <TicketIcon size={22} />
              <span className="mt-1 text-[10px] font-semibold">{ticket.category}</span>
            </div>
          )}
          {isFav && (
            <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-[#FF8A9A]">
              <Heart size={12} fill="#FF8A9A" />
            </span>
          )}
        </div>

        {/* Ticket Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 flex-wrap">
                {ticket.sellerVerified && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[#FFF1F3] text-[#E11D48] text-[10px] font-bold">
                    본인인증
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                  안전결제
                </span>
                {ticket.dDayBadge && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold tabular-nums">
                    {ticket.dDayBadge}
                  </span>
                )}
              </div>
              <span
                className={`text-[9.5px] font-semibold px-1.5 py-0.5 rounded ${
                  ticket.isSample
                    ? 'bg-[#F3EEFF] text-[#6D4AFF]'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {ticket.isSample ? '샘플' : 'DB'}
              </span>
            </div>

            <h3 className="mt-1.5 text-[14.5px] font-bold text-[#29243A] leading-snug truncate">
              {ticket.title}
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#5B5372] truncate tabular-nums">
              {ticket.eventDate} · {ticket.venue}
            </p>
            <p className="text-[11px] text-[#8B83A3] truncate">{ticket.seatInfo}</p>
          </div>

          <div className="mt-2 pt-1.5 border-t border-[#F3EEFF] flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-[11px] text-[#8B83A3] line-through tabular-nums whitespace-nowrap">
                정가 {formatPrice(ticket.originalPrice)}
              </span>
              <span className="text-[15px] font-extrabold text-[#6D4AFF] tabular-nums whitespace-nowrap">
                {formatPrice(ticket.askingPrice)}
              </span>
            </div>
            <span
              className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                discount > 0 ? 'text-emerald-600' : 'text-[#6D4AFF]'
              }`}
            >
              {discount > 0 ? `-${discount.toLocaleString('ko-KR')}원` : '정가 동일'}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden">
      {/* Top Header */}
      <header className="shrink-0 h-14 px-4 bg-white border-b border-[#EAE5FF] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#6D4AFF] text-white flex items-center justify-center">
            <TicketIcon size={16} />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-[#29243A]">
            {categoryFocusMode ? '카테고리 탐색' : '커튼콜'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onGoToWishlist}
            aria-label="찜한 티켓 보기"
            className="relative min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
          >
            <Heart size={20} />
            {favoriteIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF8A9A]" />
            )}
          </button>

          <button
            type="button"
            onClick={onGoToAlerts}
            aria-label="공연 알림 보기"
            className="relative min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
          >
            <Bell size={20} />
            {alertCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#6D4AFF]" />
            )}
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4 no-scrollbar">
        {/* Search Input */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B83A3] pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="공연명, 아티스트, 공연장을 검색하세요"
            className="w-full min-h-[44px] pl-10 pr-9 rounded-2xl bg-white border border-[#E2DCFF] text-[13px] text-[#29243A] placeholder:text-[#8B83A3] focus:outline-none focus:border-[#6D4AFF]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8B83A3] hover:text-[#29243A]"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Popular Search Tags */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11.5px] font-semibold text-[#6E6785] shrink-0 mr-0.5">인기</span>
          {POPULAR_TAGS.map((tag) => {
            const raw = tag.replace('#', '');
            const active = searchQuery.toLowerCase() === raw.toLowerCase();
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSearchQuery(active ? '' : raw)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#6D4AFF] text-white'
                    : 'bg-white border border-[#EAE5FF] text-[#5B5372] hover:border-[#A78BFA]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        {/* Trust Banner */}
        <div className="rounded-2xl bg-[#FFF1F3] border border-[#FF8A9A]/30 px-3.5 py-2.5 flex items-center gap-2">
          <Award size={16} className="shrink-0 text-[#E11D48]" />
          <p className="text-[12px] font-bold text-[#29243A]">
            지금까지 <span className="text-[#6D4AFF] tabular-nums">48,290건</span>의 안전한 정가
            양도가 완료되었어요
          </p>
        </div>

        {/* 7-Category Grid */}
        <section aria-label="공연 카테고리">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-bold text-[#29243A]">카테고리</span>
            {selectedCategory !== '전체' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('전체')}
                className="text-[11px] font-semibold text-[#6D4AFF] hover:underline"
              >
                전체 보기
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORY_ITEMS.slice(0, 4).map((cat) => {
              const Icon = cat.icon;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(active ? '전체' : cat.id)
                  }
                  className={`min-h-[60px] rounded-2xl p-2 flex flex-col items-center justify-center gap-1 transition-all ${
                    active
                      ? 'bg-[#6D4AFF] text-white shadow-sm'
                      : 'bg-white border border-[#EAE5FF] text-[#29243A] hover:border-[#A78BFA]'
                  }`}
                >
                  <Icon size={17} className={active ? 'text-white' : 'text-[#6D4AFF]'} />
                  <span className="text-[11px] font-semibold whitespace-nowrap">{cat.label}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {CATEGORY_ITEMS.slice(4).map((cat) => {
              const Icon = cat.icon;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(active ? '전체' : cat.id)
                  }
                  className={`min-h-[38px] rounded-2xl px-2 py-1.5 flex items-center justify-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#6D4AFF] text-white shadow-sm'
                      : 'bg-white border border-[#EAE5FF] text-[#29243A] hover:border-[#A78BFA]'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-white' : 'text-[#6D4AFF]'} />
                  <span className="text-[11px] font-semibold whitespace-nowrap truncate">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Filter Chips Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="relative shrink-0">
            <Calendar
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6D4AFF] pointer-events-none"
            />
            <select
              aria-label="일정 필터"
              value={selectedDateFilter}
              onChange={(e) => setSelectedDateFilter(e.target.value)}
              className="appearance-none min-h-[34px] pl-7 pr-6 rounded-full bg-white border border-[#E2DCFF] text-[11.5px] font-semibold text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
            >
              {DATE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E6785] pointer-events-none"
            />
          </div>

          <div className="relative shrink-0">
            <MapPin
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6D4AFF] pointer-events-none"
            />
            <select
              aria-label="지역 필터"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="appearance-none min-h-[34px] pl-7 pr-6 rounded-full bg-white border border-[#E2DCFF] text-[11.5px] font-semibold text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
            >
              {REGION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown
              size={12}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E6785] pointer-events-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setUnderFaceValueOnly(!underFaceValueOnly)}
            className={`shrink-0 min-h-[34px] px-3 rounded-full text-[11.5px] font-bold transition-colors whitespace-nowrap ${
              underFaceValueOnly
                ? 'bg-[#6D4AFF] text-white'
                : 'bg-white border border-[#E2DCFF] text-[#6D4AFF]'
            }`}
          >
            정가 이하만
          </button>
        </div>

        {/* Supabase Live / Error / Sample Distinction Banner */}
        <DataSourceBanner
          source={source}
          error={error}
          isEmptyFromDb={isEmptyFromDb}
          showSampleFallback={showSampleFallback}
          onToggleSampleFallback={onToggleSampleFallback}
          onRetry={onRefresh}
          loading={loading}
        />

        {/* Ticket Lists: Loading / Empty / Data */}
        {loading ? (
          <div className="space-y-3" aria-label="티켓 목록 불러오는 중">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#EAE5FF] p-3 flex gap-3 animate-pulse"
              >
                <div className="w-[84px] h-[106px] rounded-xl bg-[#EFEAFF] shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 w-24 bg-[#EFEAFF] rounded" />
                  <div className="h-4 w-3/4 bg-[#EFEAFF] rounded" />
                  <div className="h-3 w-1/2 bg-[#EFEAFF] rounded" />
                  <div className="h-4 w-2/3 bg-[#EFEAFF] rounded mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EAE5FF] p-6 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-full bg-[#F3EEFF] text-[#6D4AFF] flex items-center justify-center mx-auto">
              <TicketIcon size={20} />
            </div>
            <p className="text-[14px] font-bold text-[#29243A]">
              {isEmptyFromDb && !showSampleFallback
                ? 'Supabase에 등록된 티켓이 없습니다'
                : error && !showSampleFallback
                  ? 'Supabase에서 티켓을 불러오지 못했습니다'
                  : '조건에 맞는 양도 티켓이 없습니다'}
            </p>
            <p className="text-[12px] text-[#6E6785] leading-relaxed">
              {isEmptyFromDb && !showSampleFallback
                ? '새 티켓을 직접 등록하거나 상단에서 샘플 데이터 미리보기를 켜서 확인할 수 있습니다.'
                : '검색어나 카테고리·지역 필터를 초기화하거나 새 티켓을 등록해 보세요.'}
            </p>
            <div className="pt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#F3EEFF] text-[#6D4AFF] text-xs font-bold"
              >
                필터 초기화
              </button>
              <button
                type="button"
                onClick={onGoToRegister}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#6D4AFF] text-white text-xs font-bold"
              >
                티켓 등록하기
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Popular Section */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#29243A]">인기 양도 티켓</h2>
                <button
                  type="button"
                  onClick={() => setShowAllPopular(!showAllPopular)}
                  className="text-[12px] font-semibold text-[#6D4AFF] hover:underline"
                >
                  {showAllPopular ? '접기' : '전체보기'}
                </button>
              </div>
              <div className="space-y-2.5">{popularTickets.map(renderTicketCard)}</div>
            </section>

            {/* Recent Section */}
            <section className="space-y-2.5 pb-2">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#29243A]">최근 등록된 티켓</h2>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="text-[11.5px] font-medium text-[#6E6785] hover:text-[#6D4AFF]"
                >
                  방금 전 업데이트
                </button>
              </div>
              <div className="space-y-2.5">{recentTickets.map(renderTicketCard)}</div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
