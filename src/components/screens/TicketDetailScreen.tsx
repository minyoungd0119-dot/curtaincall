import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  ChevronRight,
  EyeOff,
  Heart,
  Info,
  Loader2,
  Lock,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Ticket as TicketIcon,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Ticket } from '../../types/curtaincall';

interface TicketDetailScreenProps {
  ticket: Ticket;
  isFavorite: boolean;
  onToggleFavorite: (ticketId: string) => void;
  onBack: () => void;
  onRequestSafePurchase: (ticket: Ticket) => Promise<void>;
}

function formatPrice(value: number) {
  return `${value.toLocaleString('ko-KR')}원`;
}

export function TicketDetailScreen({
  ticket,
  isFavorite,
  onToggleFavorite,
  onBack,
  onRequestSafePurchase,
}: TicketDetailScreenProps) {
  const [purchasing, setPurchasing] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [showSellerModal, setShowSellerModal] = useState(false);

  const escrowFee = Math.round(ticket.askingPrice * 0.02);
  const totalAmount = ticket.askingPrice + escrowFee;
  const priceDiff = ticket.originalPrice - ticket.askingPrice;

  const handleShare = async () => {
    const shareText = `[커튼콜 정가 양도] ${ticket.title} (${ticket.fullEventDate}) - ${formatPrice(ticket.askingPrice)}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setShareToast('티켓 양도 정보가 클립보드에 복사되었습니다.');
    } catch {
      setShareToast('공유 링크를 준비했습니다.');
    }
    setTimeout(() => setShareToast(null), 2400);
  };

  const handlePurchaseClick = async () => {
    setPurchasing(true);
    await onRequestSafePurchase(ticket);
    setPurchasing(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden relative">
      {/* Top Bar */}
      <header className="shrink-0 h-14 px-3 bg-white border-b border-[#EAE5FF] flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로 가기"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
        >
          <ArrowLeft size={20} />
        </button>

        <h1 className="text-[15.5px] font-bold text-[#29243A] truncate">티켓 상세 및 안전거래</h1>

        <button
          type="button"
          onClick={handleShare}
          aria-label="티켓 공유"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
        >
          <Share2 size={18} />
        </button>
      </header>

      {shareToast && (
        <div className="absolute top-16 left-4 right-4 z-30 rounded-xl bg-[#29243A] text-white text-xs font-semibold px-3.5 py-2.5 text-center shadow-lg">
          {shareToast}
        </div>
      )}

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
        {/* Card 1: Ticket Hero Summary */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
          <div className="flex gap-3.5">
            <div className="w-[88px] h-[112px] rounded-xl overflow-hidden bg-[#F3EEFF] shrink-0">
              {ticket.posterUrl ? (
                <img
                  src={ticket.posterUrl}
                  alt={ticket.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#6D4AFF]">
                  <TicketIcon size={24} />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-[#FFF1F3] text-[#E11D48] text-[10.5px] font-bold">
                  {ticket.category}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10.5px] font-bold tabular-nums">
                  동일 회차 잔여 {ticket.quantity}매
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    ticket.isSample
                      ? 'bg-[#F3EEFF] text-[#6D4AFF]'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {ticket.isSample ? '샘플 데이터' : 'Supabase DB'}
                </span>
              </div>

              <h2 className="mt-1.5 text-[18px] font-extrabold text-[#29243A] leading-snug">
                {ticket.title}
              </h2>
              <p className="mt-1 text-[12.5px] text-[#5B5372] font-medium tabular-nums">
                {ticket.fullEventDate}
              </p>
              <p className="text-[12px] text-[#6E6785] truncate">
                {ticket.venue} · {ticket.ticketingPlatform}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-[#6E6785]">좌석 등급 및 위치</p>
              <p className="mt-0.5 text-[14px] font-bold text-[#6D4AFF]">
                {ticket.maskedSeatInfo}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E6785] shrink-0">
              <EyeOff size={13} />
              일부 마스킹
            </span>
          </div>
        </section>

        {/* Card 2: Price Comparison */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold text-[#29243A]">정가 대비 양도 가격</h3>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold tabular-nums">
              {priceDiff > 0
                ? `정가 대비 -${priceDiff.toLocaleString('ko-KR')}원`
                : '정가와 동일'}
            </span>
          </div>

          <div className="space-y-2 pt-1 text-[13px]">
            <div className="flex items-center justify-between text-[#6E6785]">
              <span>최초 예매 가격 (정가)</span>
              <span className="line-through tabular-nums">{formatPrice(ticket.originalPrice)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#29243A]">판매 희망 가격</span>
              <span className="text-[17px] font-extrabold text-[#6D4AFF] tabular-nums">
                {formatPrice(ticket.askingPrice)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#F3EEFF] flex items-center justify-between text-[#5B5372]">
              <span>에스크로 안전결제 이용료 (2%)</span>
              <span className="font-semibold text-[#29243A] tabular-nums">
                +{formatPrice(escrowFee)}
              </span>
            </div>
          </div>
        </section>

        {/* Card 3: Verification & Seller */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-2.5">
          <h3 className="text-[15px] font-extrabold text-[#29243A]">진위 검증 및 안전거래 보장</h3>

          <div className="space-y-2">
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3 py-2.5 flex items-center gap-2 text-[12px] font-bold text-emerald-800">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>공식 예매 내역({ticket.ticketingPlatform.split(' ')[0]}) 사전 검증 완료</span>
            </div>
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3 py-2.5 flex items-center gap-2 text-[12px] font-bold text-emerald-800">
              <Lock size={15} className="shrink-0" />
              <span>동일 예매번호 중복 판매 방지 잠금 적용 중</span>
            </div>
            <div className="rounded-xl bg-[#FFF1F3] border border-[#FF8A9A]/35 px-3 py-2.5 flex items-center gap-2 text-[12px] font-bold text-[#E11D48]">
              <ArrowLeftRight size={15} className="shrink-0" />
              <span>주최 측 허용 공식 예매처 양도 가능 티켓</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSellerModal(true)}
            className="w-full pt-2 mt-1 border-t border-[#F3EEFF] flex items-center justify-between gap-3 text-left group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[#6D4AFF] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {ticket.sellerName.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[14px] font-bold text-[#29243A]">
                    {ticket.sellerName}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold">
                    본인인증 완료
                  </span>
                </div>
                <p className="text-[11.5px] text-[#6E6785] tabular-nums mt-0.5">
                  거래 완료 {ticket.sellerCompletedCount}회 · 완료율 {ticket.sellerCompletionRate}% ·
                  후기 {ticket.sellerReviewCount}건
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-[#8B83A3] group-hover:text-[#6D4AFF] shrink-0" />
          </button>
        </section>

        {/* Card 4: Transfer & Refund Policy */}
        <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
          <h3 className="text-[15px] font-extrabold text-[#29243A]">양도 방식 및 취소·환불 정책</h3>
          <p className="text-[12.5px] leading-relaxed text-[#5B5372]">
            안전결제 완료 후 판매자가 예매처 공식 양도하기 기능으로 티켓을 전달합니다. 비공식
            계정 공유나 명의 변경 우회 방식은 지원하지 않습니다.
          </p>

          <div className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 flex items-start gap-2">
            <Info size={15} className="shrink-0 text-[#6D4AFF] mt-0.5" />
            <div className="text-[11.5px] leading-relaxed text-[#5B5372]">
              <p className="font-bold text-[#29243A]">에스크로 100% 환불 보장</p>
              <p className="mt-0.5">
                구매자가 티켓 수령을 확정하기 전까지 판매자에게 대금이 정산되지 않으며, 판매자
                미승인·양도 불가 시 전액 자동 환불됩니다.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF1F3] border border-[#FF8A9A]/35 p-3 flex items-start gap-2">
            <ShieldAlert size={15} className="shrink-0 text-[#E11D48] mt-0.5" />
            <p className="text-[11.5px] font-semibold leading-relaxed text-[#E11D48]">
              주최 측이 양도를 금지하거나 현장 본인확인이 필수인 티켓은 커튼콜에서 거래가 원천
              차단됩니다.
            </p>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Purchase Bar */}
      <div className="shrink-0 bg-white border-t border-[#EAE5FF] px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleFavorite(ticket.id)}
          aria-label={isFavorite ? '찜 해제' : '찜하기'}
          className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-colors shrink-0 ${
            isFavorite
              ? 'bg-[#FFF1F3] border-[#FF8A9A] text-[#E11D48]'
              : 'bg-white border-[#E2DCFF] text-[#6E6785] hover:border-[#A78BFA]'
          }`}
        >
          <Heart size={20} fill={isFavorite ? '#E11D48' : 'none'} />
        </button>

        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#6E6785]">총 결제 예정</p>
          <p className="text-[16px] font-extrabold text-[#6D4AFF] tabular-nums truncate">
            {formatPrice(totalAmount)}
          </p>
        </div>

        <button
          type="button"
          onClick={handlePurchaseClick}
          disabled={purchasing}
          className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#6D4AFF] text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 shadow-sm hover:bg-[#5B38EC] active:scale-[0.99] transition-all disabled:opacity-60 whitespace-nowrap"
        >
          {purchasing && <Loader2 size={15} className="animate-spin" />}
          <span>안전결제로 구매 요청하기</span>
        </button>
      </div>

      {/* Seller Trust Modal */}
      {showSellerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-full bg-[#6D4AFF] text-white font-bold flex items-center justify-center">
                  {ticket.sellerName.slice(0, 1)}
                </span>
                <div>
                  <p className="text-base font-bold text-[#29243A]">{ticket.sellerName} 판매자</p>
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck size={13} /> 휴대폰 본인인증 · 예매처 연동 완료
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSellerModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#6E6785] hover:bg-[#F7F5FF]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#F7F5FF] p-3">
                <p className="text-[11px] text-[#6E6785]">거래 완료율</p>
                <p className="mt-1 text-base font-extrabold text-[#6D4AFF] tabular-nums">
                  {ticket.sellerCompletionRate}%
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F5FF] p-3">
                <p className="text-[11px] text-[#6E6785]">거래 완료</p>
                <p className="mt-1 text-base font-extrabold text-[#29243A] tabular-nums">
                  {ticket.sellerCompletedCount}건
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F5FF] p-3">
                <p className="text-[11px] text-[#6E6785]">누적 후기</p>
                <p className="mt-1 text-base font-extrabold text-emerald-600 tabular-nums">
                  {ticket.sellerReviewCount}건
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSellerModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#6D4AFF] text-white text-sm font-bold"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
