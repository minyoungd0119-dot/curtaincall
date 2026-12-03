import {
  Bell,
  ChevronRight,
  Database,
  Headphones,
  Heart,
  LogOut,
  Scale,
  Settings,
  ShieldCheck,
  Ticket as TicketIcon,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { SUPABASE_SETUP_SQL, supabase } from '../../lib/supabase';
import {
  PerformanceAlert,
  Ticket,
  TradeTransaction,
  UserProfile,
  UserReview,
} from '../../types/curtaincall';

export type MyPageTab = 'reviews' | 'trades' | 'wishlist' | 'alerts';

interface MyPageScreenProps {
  profile: UserProfile;
  reviews: UserReview[];
  reviewsSource: 'supabase' | 'sample';
  transactions: TradeTransaction[];
  favoriteTickets: Ticket[];
  alerts: PerformanceAlert[];
  activeTab: MyPageTab;
  onChangeTab: (tab: MyPageTab) => void;
  onOpenTicketDetail: (ticket: Ticket) => void;
  onOpenTransaction: (txId: string) => void;
  onToggleAlert: (alertId: string) => void;
  onAddAlert: (title: string) => void;
  onToggleFavorite: (ticketId: string) => void;
  onResetToOnboarding: () => void;
  onSearchPerformance: (keyword: string) => void;
}

export function MyPageScreen({
  profile,
  reviews,
  reviewsSource,
  transactions,
  favoriteTickets,
  alerts,
  activeTab,
  onChangeTab,
  onOpenTicketDetail,
  onOpenTransaction,
  onToggleAlert,
  onAddAlert,
  onToggleFavorite,
  onResetToOnboarding,
  onSearchPerformance,
}: MyPageScreenProps) {
  const [infoModal, setInfoModal] = useState<'support' | 'policy' | 'settings' | null>(null);
  const [newAlertTitle, setNewAlertTitle] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const highlightAlert = alerts.find((a) => a.newCount > 0) || alerts[0];

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      setCopiedSql(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut().catch(() => undefined);
    setInfoModal(null);
    onResetToOnboarding();
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 h-14 px-4 bg-white border-b border-[#EAE5FF] flex items-center justify-between">
        <h1 className="text-[17px] font-extrabold text-[#6D4AFF]">마이페이지</h1>
        <button
          type="button"
          onClick={() => setInfoModal('settings')}
          aria-label="설정 및 Supabase 정보"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
        >
          <Settings size={20} />
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
        {/* Profile Card */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 flex items-center gap-3.5">
          <span className="w-13 h-13 rounded-full bg-[#6D4AFF] text-white text-lg font-extrabold flex items-center justify-center shrink-0">
            {profile.name.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[17px] font-extrabold text-[#29243A]">{profile.name}</span>
              <span className="text-[12px] font-medium text-[#6E6785]">
                {profile.membershipLabel}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  profile.isSample
                    ? 'bg-[#F3EEFF] text-[#6D4AFF]'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {profile.isSample ? '샘플 프로필' : 'Supabase 연동'}
              </span>
            </div>

            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
              {profile.phoneVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  <ShieldCheck size={12} />
                  휴대폰 본인인증
                </span>
              )}
              {profile.ticketPlatformLinked && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F3] text-[#E11D48] text-[11px] font-bold">
                  공식 예매처 연동
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Trust Metrics Card */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-extrabold text-[#29243A]">거래 신뢰도 지표</h2>
            <span className="text-[11px] font-bold text-[#6D4AFF]">객관적 이력 기반</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#F7F5FF] p-3 text-center">
              <p className="text-[11px] text-[#6E6785]">거래 완료율</p>
              <p className="mt-1 text-[17px] font-extrabold text-[#6D4AFF] tabular-nums">
                {profile.completionRate}%
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F5FF] p-3 text-center">
              <p className="text-[11px] text-[#6E6785]">거래 완료</p>
              <p className="mt-1 text-[17px] font-extrabold text-[#29243A] tabular-nums">
                {profile.completedTrades}건
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F5FF] p-3 text-center">
              <p className="text-[11px] text-[#6E6785]">취소·귀책</p>
              <p className="mt-1 text-[17px] font-extrabold text-emerald-600 tabular-nums">
                {profile.cancelledByFault}건
              </p>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-[#6E6785]">
            신뢰도는 실제 거래 완료율과 확인된 이력만 반영하며, 단순 신고 접수만으로 임의 감점되지
            않습니다.
          </p>
        </section>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-[#EAE5FF] overflow-hidden">
          <div className="grid grid-cols-4 border-b border-[#EAE5FF]">
            {[
              { id: 'reviews' as const, label: `후기 (${reviews.length || profile.reviewCount})` },
              { id: 'trades' as const, label: '거래 내역' },
              { id: 'wishlist' as const, label: '찜한 티켓' },
              { id: 'alerts' as const, label: '공연 알림' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`min-h-[44px] text-[12px] font-bold transition-colors border-b-2 whitespace-nowrap ${
                    active
                      ? 'border-[#6D4AFF] text-[#6D4AFF]'
                      : 'border-transparent text-[#6E6785] hover:text-[#29243A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-3.5 space-y-3">
            {activeTab === 'reviews' && (
              <>
                {highlightAlert && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200/70 px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <Bell size={15} className="shrink-0 text-amber-700 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[11.5px] font-bold text-[#29243A]">
                          관심 공연 새 티켓 등록 알림
                        </p>
                        <p className="text-[11px] text-amber-900 truncate">
                          {highlightAlert.description}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSearchPerformance(highlightAlert.performanceTitle)}
                      className="text-xs font-bold text-amber-900 underline shrink-0"
                    >
                      보기
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between text-[10.5px] text-[#6E6785]">
                  <span>거래 후기</span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${
                      reviewsSource === 'supabase'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-[#F3EEFF] text-[#6D4AFF]'
                    }`}
                  >
                    {reviewsSource === 'supabase' ? 'Supabase DB' : '샘플 데이터'}
                  </span>
                </div>

                {reviews.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#6E6785]">
                    아직 등록된 거래 후기가 없습니다.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-bold text-[#29243A]">
                            {rev.reviewerName} · {rev.reviewerRole}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#EAE5FF] text-[10.5px] font-semibold text-[#5B5372] truncate max-w-[140px]">
                            {rev.performanceTitle}
                          </span>
                        </div>
                        <p className="text-[12px] leading-relaxed text-[#5B5372]">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTab === 'trades' && (
              <div className="space-y-2.5">
                {transactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#6E6785]">
                    진행 중이거나 완료된 거래 내역이 없습니다.
                  </p>
                ) : (
                  transactions.map((tx) => (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onOpenTransaction(tx.id)}
                      className="w-full text-left rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 flex items-center justify-between gap-2.5 hover:border-[#A78BFA]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : tx.status === 'cancelled'
                                  ? 'bg-[#FFF1F3] text-[#E11D48]'
                                  : 'bg-[#6D4AFF] text-white'
                            }`}
                          >
                            {tx.status === 'completed'
                              ? '정산 완료'
                              : tx.status === 'cancelled'
                                ? '취소됨'
                                : `${tx.currentStep}단계 진행 중`}
                          </span>
                          <span className="text-[10px] text-[#6E6785]">
                            {tx.isSample ? '샘플' : 'DB'}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-bold text-[#29243A] truncate">
                          {tx.ticketTitle}
                        </p>
                        <p className="text-[11.5px] text-[#6D4AFF] font-semibold tabular-nums">
                          {tx.totalAmount.toLocaleString('ko-KR')}원 · {tx.counterpartyName}
                        </p>
                      </div>
                      <ChevronRight size={16} className="text-[#8B83A3] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div className="space-y-2.5">
                {favoriteTickets.length === 0 ? (
                  <div className="py-6 text-center space-y-1.5">
                    <Heart size={20} className="mx-auto text-[#A78BFA]" />
                    <p className="text-xs font-semibold text-[#29243A]">찜한 티켓이 없습니다</p>
                    <p className="text-[11px] text-[#6E6785]">
                      티켓 상세에서 하트를 누르면 이곳에 저장됩니다.
                    </p>
                  </div>
                ) : (
                  favoriteTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenTicketDetail(ticket)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="text-[13px] font-bold text-[#29243A] truncate">
                          {ticket.title}
                        </p>
                        <p className="text-[11px] text-[#6E6785] truncate tabular-nums">
                          {ticket.eventDate} · {ticket.askingPrice.toLocaleString('ko-KR')}원
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ticket.id)}
                        aria-label="찜 해제"
                        className="p-2 text-[#E11D48]"
                      >
                        <Heart size={16} fill="#E11D48" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newAlertTitle.trim()) return;
                    onAddAlert(newAlertTitle.trim());
                    setNewAlertTitle('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={newAlertTitle}
                    onChange={(e) => setNewAlertTitle(e.target.value)}
                    placeholder="알림 받을 공연명 추가..."
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-xs focus:outline-none focus:border-[#6D4AFF]"
                  />
                  <button
                    type="submit"
                    className="px-3 min-h-[38px] rounded-xl bg-[#6D4AFF] text-white text-xs font-bold shrink-0"
                  >
                    추가
                  </button>
                </form>

                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#29243A] truncate">
                        {alert.performanceTitle}
                      </p>
                      <p className="text-[11px] text-[#6E6785] truncate">{alert.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleAlert(alert.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        alert.enabled
                          ? 'bg-[#6D4AFF] text-white'
                          : 'bg-white border border-[#E2DCFF] text-[#6E6785]'
                      }`}
                    >
                      {alert.enabled ? '알림 ON' : '꺼짐'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Support Menu Card */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] divide-y divide-[#F3EEFF] overflow-hidden">
          <button
            type="button"
            onClick={() => setInfoModal('support')}
            className="w-full min-h-[52px] px-4 flex items-center justify-between text-left hover:bg-[#F7F5FF]"
          >
            <div className="flex items-center gap-2.5">
              <Headphones size={17} className="text-[#6D4AFF]" />
              <span className="text-[13.5px] font-bold text-[#29243A]">
                고객센터 및 에스크로 분쟁 해결
              </span>
            </div>
            <ChevronRight size={17} className="text-[#8B83A3]" />
          </button>

          <button
            type="button"
            onClick={() => setInfoModal('policy')}
            className="w-full min-h-[52px] px-4 flex items-center justify-between text-left hover:bg-[#F7F5FF]"
          >
            <div className="flex items-center gap-2.5">
              <Scale size={17} className="text-[#6D4AFF]" />
              <span className="text-[13.5px] font-bold text-[#29243A]">
                암표 방지 및 공식 양도 원칙 안내
              </span>
            </div>
            <ChevronRight size={17} className="text-[#8B83A3]" />
          </button>
        </section>
      </div>

      {/* Info / Settings Modals */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#29243A]">
                {infoModal === 'support'
                  ? '고객센터 및 에스크로 분쟁 해결'
                  : infoModal === 'policy'
                    ? '암표 방지 및 공식 양도 원칙'
                    : '계정 및 Supabase 연동 설정'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#6E6785]"
              >
                <X size={18} />
              </button>
            </div>

            {infoModal === 'support' && (
              <div className="space-y-2.5 text-xs text-[#5B5372] leading-relaxed">
                <p className="rounded-xl bg-[#F7F5FF] p-3">
                  에스크로 결제 대금은 구매자의 수령 확정 전까지 커튼콜 안전계좌에 예치됩니다.
                  예매처 공식 양도 불가 시 영업일 기준 즉시 전액 환불됩니다.
                </p>
                <p className="rounded-xl bg-[#F7F5FF] p-3">
                  <strong className="text-[#29243A]">전담 분쟁 조정실:</strong> 평일·공휴일
                  09:00~22:00 (공연 당일 긴급 대응 24시간 운영)
                </p>
              </div>
            )}

            {infoModal === 'policy' && (
              <div className="space-y-2.5 text-xs text-[#5B5372] leading-relaxed">
                <p className="rounded-xl bg-[#F7F5FF] p-3">
                  <strong className="text-[#29243A]">정가 이하 양도 원칙:</strong> 최초 예매 정가를
                  초과하는 금액 등록 및 별도 수수료·웃돈 요구는 시스템에서 자동 차단됩니다.
                </p>
                <p className="rounded-xl bg-[#FFF1F3] p-3 text-[#E11D48] font-semibold">
                  공식 예매처 양도 기능이 아닌 스크린샷·아이디 공유 거래는 전면 금지됩니다.
                </p>
              </div>
            )}

            {infoModal === 'settings' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#29243A]">
                    <Database size={14} className="text-[#6D4AFF]" />
                    <span>연결된 Supabase 프로젝트</span>
                  </div>
                  <p className="text-[#5B5372] break-all font-mono text-[11px]">
                    https://cquufhndxtizgwltiaor.supabase.co
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopySql}
                  className="w-full min-h-[42px] rounded-xl bg-[#F3EEFF] text-[#6D4AFF] font-bold flex items-center justify-center gap-1.5"
                >
                  <TicketIcon size={14} />
                  <span>{copiedSql ? '테이블/RLS SQL 복사됨!' : 'Supabase 테이블 생성 SQL 복사'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full min-h-[42px] rounded-xl bg-[#FFF1F3] text-[#E11D48] font-bold flex items-center justify-center gap-1.5"
                >
                  <LogOut size={14} />
                  <span>온보딩(본인인증) 화면으로 돌아가기</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full min-h-[44px] rounded-xl bg-[#6D4AFF] text-white text-sm font-bold"
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
