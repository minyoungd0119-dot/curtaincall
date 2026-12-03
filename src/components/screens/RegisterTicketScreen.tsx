import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  HandHeart,
  Loader2,
  Lock,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { POSTER_BY_CATEGORY } from '../../data/sampleData';
import { createTicketInSupabase } from '../../lib/supabase';
import { Ticket, TicketCategory, UserProfile } from '../../types/curtaincall';

interface RegisterTicketScreenProps {
  currentUser: UserProfile;
  onBack: () => void;
  onTicketCreated: (ticket: Ticket, persistedToDb: boolean, errorMessage?: string) => void;
}

const REGISTER_CATEGORIES: Array<Exclude<TicketCategory, '전체'>> = [
  '뮤지컬',
  '콘서트',
  '연극',
  '클래식',
  '페스티벌·공연',
  '전시·미술관',
];

const TICKETING_PLATFORMS = [
  '인터파크 티켓 (NOL 인터파크)',
  '멜론티켓',
  '예스24 티켓',
  '티켓링크',
];

const TRANSFER_REASONS = ['갑작스러운 일정 변경', '동행인 취소', '좌석 변경'];

const RECEIPT_PRESETS = [
  {
    fileName: '예매내역서_M261205.pdf',
    category: '뮤지컬' as const,
    title: '뮤지컬 <오페라의 유령> 서울',
    eventDate: '12.05(토) 14:00',
    venue: '샤롯데씨어터',
    region: '잠실·송파',
    seatInfo: 'VIP석 · 1층 A구역 7열 14번',
    originalPrice: 190000,
    askingPrice: 180000,
  },
  {
    fileName: '예매내역서_C261219.pdf',
    category: '콘서트' as const,
    title: '아이유 앙코르 콘서트 <HEREH>',
    eventDate: '12.19(토) 18:00',
    venue: '서울월드컵경기장',
    region: '서울 전체',
    seatInfo: 'R석 · 서측 2층 12구역 3열 9번',
    originalPrice: 165000,
    askingPrice: 165000,
  },
];

export function RegisterTicketScreen({
  currentUser,
  onBack,
  onTicketCreated,
}: RegisterTicketScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [platform, setPlatform] = useState(TICKETING_PLATFORMS[0]);
  const [receiptFileName, setReceiptFileName] = useState('예매내역서_M261205.pdf');
  const [category, setCategory] = useState<Exclude<TicketCategory, '전체'>>('뮤지컬');
  const [title, setTitle] = useState('뮤지컬 <오페라의 유령> 서울');
  const [eventDate, setEventDate] = useState('12.05(토) 14:00');
  const [venue, setVenue] = useState('샤롯데씨어터');
  const [region, setRegion] = useState('잠실·송파');
  const [seatInfo, setSeatInfo] = useState('VIP석 · 1층 A구역 7열 14번');
  const [originalPrice, setOriginalPrice] = useState<number>(190000);
  const [originalLocked, setOriginalLocked] = useState<boolean>(true);
  const [askingPriceInput, setAskingPriceInput] = useState<string>('180000');
  const [transferReason, setTransferReason] = useState<string>('갑작스러운 일정 변경');
  const [agreedPolicy, setAgreedPolicy] = useState<boolean>(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [presetIndex, setPresetIndex] = useState(0);

  const askingPrice = Number(askingPriceInput.replace(/[^0-9]/g, '')) || 0;
  const exceedsFaceValue = askingPrice > originalPrice;
  const isInvalidPrice = askingPrice <= 0 || exceedsFaceValue;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceiptFileName(file.name);
      return;
    }
  };

  const handleCyclePresetReceipt = () => {
    const nextIdx = (presetIndex + 1) % RECEIPT_PRESETS.length;
    const preset = RECEIPT_PRESETS[nextIdx];
    setPresetIndex(nextIdx);
    setReceiptFileName(preset.fileName);
    setCategory(preset.category);
    setTitle(preset.title);
    setEventDate(preset.eventDate);
    setVenue(preset.venue);
    setRegion(preset.region);
    setSeatInfo(preset.seatInfo);
    setOriginalPrice(preset.originalPrice);
    setAskingPriceInput(String(preset.askingPrice));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim() || !eventDate.trim() || !venue.trim() || !seatInfo.trim()) {
      setFormError('공연명, 관람 날짜, 공연장, 좌석 정보를 모두 입력해 주세요.');
      return;
    }

    if (askingPrice <= 0) {
      setFormError('희망 양도 가격을 올바르게 입력해 주세요.');
      return;
    }

    if (exceedsFaceValue) {
      setFormError(
        `정가(${originalPrice.toLocaleString('ko-KR')}원)를 초과한 금액은 등록할 수 없습니다.`
      );
      return;
    }

    if (!agreedPolicy) {
      setFormError('중복 판매 금지 및 허위 등록 제재 필수 약관에 동의해 주세요.');
      return;
    }

    setSubmitting(true);

    const maskedSeat = seatInfo.replace(/(\d+)번/, '**번');
    const result = await createTicketInSupabase({
      title: title.trim(),
      category,
      eventDate: eventDate.trim(),
      fullEventDate: eventDate.startsWith('2026') ? eventDate.trim() : `2026.${eventDate.trim()}`,
      venue: venue.trim(),
      region,
      seatInfo: seatInfo.trim(),
      maskedSeatInfo: maskedSeat === seatInfo.trim() ? `${seatInfo.trim()} (번호 마스킹)` : maskedSeat,
      originalPrice,
      askingPrice,
      quantity: 1,
      ticketingPlatform: platform,
      receiptFileName,
      transferReason,
      sellerName: currentUser.name || '이준호',
      sellerVerified: currentUser.phoneVerified,
      sellerCompletedCount: currentUser.completedTrades,
      sellerCompletionRate: currentUser.completionRate,
      sellerReviewCount: currentUser.reviewCount,
      posterUrl: POSTER_BY_CATEGORY[category] || POSTER_BY_CATEGORY['뮤지컬'],
      isPopular: true,
    });

    setSubmitting(false);
    onTicketCreated(result.ticket, result.persistedToDb, result.error?.message);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden">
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

        <h1 className="text-[15.5px] font-bold text-[#29243A]">티켓 양도 등록하기</h1>

        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className="px-2 py-1 text-xs font-bold text-[#6D4AFF] hover:underline whitespace-nowrap"
        >
          등록 가이드
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
          {/* 1. Official Receipt Verification */}
          <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold text-[#29243A]">1. 공식 예매 내역 인증</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                <CheckCircle2 size={12} />
                인증 완료
              </span>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                공식 예매처
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[13px] font-semibold text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
              >
                {TICKETING_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-dashed border-[#A78BFA] bg-[#F7F5FF] p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#EAE5FF] text-[#6D4AFF] flex items-center justify-center shrink-0">
                  <FileText size={16} />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-[#29243A] truncate">
                    {receiptFileName}
                  </p>
                  <p className="text-[11px] text-[#6E6785] truncate">
                    예매번호 검증 및 정보 자동 입력 완료
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleCyclePresetReceipt();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DCFF] text-[11.5px] font-bold text-[#6D4AFF] hover:bg-[#F3EEFF]"
                >
                  변경
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/90 px-3 py-2 flex items-center gap-2 text-[11.5px] font-bold text-emerald-800">
              <CheckCircle2 size={14} className="shrink-0" />
              <span>주최 측 허용 공식 양도 가능 공연으로 확인되었어요</span>
            </div>
          </section>

          {/* 2. Performance & Seat Info */}
          <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
            <h2 className="text-[15px] font-extrabold text-[#29243A]">2. 공연 및 좌석 정보</h2>

            <div className="flex flex-wrap gap-1.5">
              {REGISTER_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[32px] px-3 py-1 rounded-full text-[11.5px] font-bold transition-colors ${
                      active
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F7F5FF] text-[#5B5372] border border-[#EAE5FF] hover:border-[#A78BFA]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                공연 및 전시명
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 뮤지컬 <오페라의 유령> 서울"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[13px] font-medium text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                  관람 날짜 및 시간
                </label>
                <input
                  type="text"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  placeholder="12.05(토) 14:00"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[12.5px] text-[#29243A] tabular-nums focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                  공연장
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="샤롯데씨어터"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[12.5px] text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                좌석 등급 및 좌석 정보
              </label>
              <input
                type="text"
                value={seatInfo}
                onChange={(e) => setSeatInfo(e.target.value)}
                placeholder="VIP석 · 1층 A구역 7열 14번"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[12.5px] text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
              />
              <p className="mt-1 text-[11px] text-[#8B83A3]">
                공개 목록에는 좌석 뒷번호가 자동 마스킹되어 노출됩니다.
              </p>
            </div>
          </section>

          {/* 3. Pricing & Face-Value Verification */}
          <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold text-[#29243A]">
                3. 양도 가격 및 정가 검증
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F3] text-[#E11D48] text-[11px] font-bold">
                정가 초과 금지
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11.5px] font-semibold text-[#5B5372]">
                    최초 예매가 (정가)
                  </label>
                  <button
                    type="button"
                    onClick={() => setOriginalLocked(!originalLocked)}
                    className="text-[10.5px] font-semibold text-[#6D4AFF]"
                  >
                    {originalLocked ? '수정' : '잠금'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    disabled={originalLocked}
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full min-h-[44px] pl-3 pr-8 rounded-xl bg-[#EFEAFF]/70 border border-[#E2DCFF] text-[14px] font-bold text-[#29243A] tabular-nums disabled:opacity-90 focus:outline-none focus:border-[#6D4AFF]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6785]">
                    {originalLocked ? <Lock size={14} /> : <Unlock size={14} />}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#5B5372] mb-1">
                  희망 양도 가격
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={askingPriceInput}
                  onChange={(e) => setAskingPriceInput(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="180000"
                  className={`w-full min-h-[44px] px-3 rounded-xl bg-white border text-[15px] font-extrabold tabular-nums focus:outline-none ${
                    exceedsFaceValue
                      ? 'border-[#E11D48] text-[#E11D48] bg-[#FFF1F3]/40'
                      : 'border-[#6D4AFF] text-[#6D4AFF]'
                  }`}
                />
              </div>
            </div>

            {exceedsFaceValue ? (
              <div className="rounded-xl bg-[#FFF1F3] border border-[#FF8A9A] px-3 py-2.5 flex items-start gap-2 text-[11.5px] font-bold text-[#E11D48]">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>
                  정가({originalPrice.toLocaleString('ko-KR')}원)를 초과한 웃돈 판매는 불가합니다.
                  정가 이하로 금액을 조정해 주세요.
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F3EEFF] px-3 py-2.5 flex items-center gap-2 text-[11.5px] font-semibold text-[#29243A]">
                <HandHeart size={15} className="shrink-0 text-[#6D4AFF]" />
                <span>문화생활을 사랑하는 팬들이 함께 지키는 정가 양도 원칙에 동참해 주세요.</span>
              </div>
            )}

            <div className="rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 space-y-1.5 text-[12px]">
              <div className="flex items-center justify-between text-[#5B5372]">
                <span>희망 양도 가격</span>
                <span className="font-semibold text-[#29243A] tabular-nums">
                  {askingPrice.toLocaleString('ko-KR')}원
                </span>
              </div>
              <div className="flex items-center justify-between text-[#5B5372]">
                <span>판매자 플랫폼 이용료</span>
                <span className="font-bold text-emerald-600 tabular-nums">0원 (판매자 무료)</span>
              </div>
              <div className="pt-1.5 border-t border-[#EAE5FF] flex items-center justify-between">
                <span className="font-bold text-[#29243A]">구매 확정 후 정산 예정액</span>
                <span className="text-[15px] font-extrabold text-[#6D4AFF] tabular-nums">
                  {askingPrice.toLocaleString('ko-KR')}원
                </span>
              </div>
            </div>
          </section>

          {/* 4. Transfer Reason & Required Agreement */}
          <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
            <h2 className="text-[15px] font-extrabold text-[#29243A]">4. 양도 사유 (선택)</h2>

            <div className="flex flex-wrap gap-2">
              {TRANSFER_REASONS.map((reason) => {
                const active = transferReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setTransferReason(reason)}
                    className={`min-h-[34px] px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F7F5FF] text-[#5B5372] border border-[#EAE5FF]'
                    }`}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAgreedPolicy(!agreedPolicy)}
              className="w-full text-left rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] p-3 flex items-start gap-2.5"
            >
              <span
                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                  agreedPolicy ? 'bg-[#6D4AFF] text-white' : 'bg-white border border-[#C7BFFF]'
                }`}
              >
                {agreedPolicy && <Check size={12} strokeWidth={3} />}
              </span>
              <span className="text-[11.5px] leading-snug text-[#29243A]">
                [필수] 타 플랫폼 중복 판매 금지 및 허위 등록 시 계정·법적 제재에 동의합니다.
              </span>
            </button>
          </section>

          {formError && (
            <div className="rounded-xl bg-[#FFF1F3] border border-[#FF8A9A] px-3.5 py-2.5 text-xs font-bold text-[#E11D48]">
              {formError}
            </div>
          )}
        </div>

        {/* Sticky Submit CTA */}
        <div className="shrink-0 bg-white border-t border-[#EAE5FF] px-4 py-3">
          <button
            type="submit"
            disabled={submitting || isInvalidPrice || !agreedPolicy}
            className="w-full min-h-[48px] rounded-2xl bg-[#6D4AFF] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm hover:bg-[#5B38EC] active:scale-[0.99] transition-all disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <ShieldCheck size={17} />
            )}
            <span>{submitting ? 'Supabase에 티켓 등록 중...' : '거래 조건 확인 후 티켓 등록하기'}</span>
          </button>
        </div>
      </form>

      {/* Guide Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#29243A]">공식 티켓 양도 등록 가이드</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#6E6785]"
              >
                <X size={18} />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#5B5372] leading-relaxed">
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">1. 예매 내역서 인증:</strong> 예매처 공식 PDF 또는
                모바일 예매번호 확인 후 좌석·정가가 자동 잠금됩니다.
              </li>
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">2. 정가 이하 양도 원칙:</strong> 최초 예매가를
                1원이라도 초과하면 등록이 차단됩니다.
              </li>
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">3. 판매자 수수료 0원:</strong> 구매 확정 시 판매
                희망 금액 전액이 정산됩니다.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#6D4AFF] text-white text-sm font-bold"
            >
              이해했습니다
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
