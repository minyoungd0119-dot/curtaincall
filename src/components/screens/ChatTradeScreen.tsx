import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Send,
  ShieldCheck,
  Ticket as TicketIcon,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  fetchMessagesFromSupabase,
  sendMessageToSupabase,
  supabase,
  updateTransactionStepInSupabase,
} from '../../lib/supabase';
import {
  ChatMessage,
  TradeStepNumber,
  TradeTransaction,
  UserProfile,
} from '../../types/curtaincall';

interface ChatTradeScreenProps {
  transactions: TradeTransaction[];
  activeTransactionId: string | null;
  currentUser: UserProfile;
  onSelectTransaction: (txId: string) => void;
  onUpdateTransaction: (tx: TradeTransaction) => void;
  onBackToHome: () => void;
}

const TRADE_STEPS: Array<{ step: TradeStepNumber; label: string }> = [
  { step: 1, label: '요청' },
  { step: 2, label: '승인' },
  { step: 3, label: '결제' },
  { step: 4, label: '공식양도' },
  { step: 5, label: '수령확인' },
  { step: 6, label: '정산' },
];

export function ChatTradeScreen({
  transactions,
  activeTransactionId,
  currentUser,
  onSelectTransaction,
  onUpdateTransaction,
  onBackToHome,
}: ChatTradeScreenProps) {
  const activeTx =
    transactions.find((t) => t.id === activeTransactionId) || transactions[0] || null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgError, setMsgError] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('판매자와 일정/양도 방식 미합의');

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeTx) return;
    let mounted = true;
    setLoadingMsgs(true);
    setMsgError(null);

    fetchMessagesFromSupabase(activeTx.id).then((res) => {
      if (!mounted) return;
      if (res.error) {
        setMsgError(res.error.message);
      }
      setMessages(res.data);
      setLoadingMsgs(false);
    });

    if (!activeTx.id.startsWith('sample-') && !activeTx.id.startsWith('local-')) {
      const channel = supabase
        .channel(`chat-${activeTx.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'chat_messages',
            filter: `transaction_id=eq.${activeTx.id}`,
          },
          (payload) => {
            const row = payload.new as Record<string, unknown>;
            const incoming: ChatMessage = {
              id: String(row.id),
              transactionId: String(row.transaction_id),
              senderRole:
                row.sender_role === 'seller' || row.sender_role === 'system'
                  ? row.sender_role
                  : 'buyer',
              senderName: String(row.sender_name),
              content: String(row.content),
              timeLabel: String(row.time_label || '방금 전'),
              createdAt: String(row.created_at),
              isSample: false,
            };
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          }
        )
        .subscribe();

      return () => {
        mounted = false;
        supabase.removeChannel(channel);
      };
    }

    return () => {
      mounted = false;
    };
  }, [activeTx?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  if (!activeTx) {
    return (
      <div className="flex-1 flex flex-col bg-[#F7F5FF]">
        <header className="shrink-0 h-14 px-4 bg-white border-b border-[#EAE5FF] flex items-center justify-between">
          <h1 className="text-[16px] font-bold text-[#29243A]">채팅 및 안전거래</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center space-y-3">
          <span className="w-12 h-12 rounded-full bg-[#F3EEFF] text-[#6D4AFF] flex items-center justify-center">
            <TicketIcon size={22} />
          </span>
          <h2 className="text-[15px] font-bold text-[#29243A]">진행 중인 안전거래가 없습니다</h2>
          <p className="text-[12.5px] text-[#6E6785] leading-relaxed">
            홈에서 원하는 정가 양도 티켓을 선택해 &lsquo;안전결제로 구매 요청하기&rsquo;를
            진행해 보세요.
          </p>
          <button
            type="button"
            onClick={onBackToHome}
            className="min-h-[44px] px-5 rounded-2xl bg-[#6D4AFF] text-white text-xs font-bold"
          >
            티켓 둘러보기
          </button>
        </div>
      </div>
    );
  }

  const formatTimeNow = () => {
    const now = new Date();
    const h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    return `${h >= 12 ? '오후' : '오전'} ${h % 12 || 12}:${m}`;
  };

  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const text = (customText ?? inputText).trim();
    if (!text || sending) return;

    setSending(true);
    if (!customText) setInputText('');

    const res = await sendMessageToSupabase({
      transactionId: activeTx.id,
      senderRole: 'buyer',
      senderName: currentUser.name || '이준호',
      content: text,
      timeLabel: formatTimeNow(),
    });

    setMessages((prev) => [...prev, res.message]);
    setSending(false);
  };

  const handleConfirmReceipt = async () => {
    if (confirmingReceipt || activeTx.status !== 'in_progress') return;
    setConfirmingReceipt(true);

    await updateTransactionStepInSupabase(activeTx.id, 6, 'completed');
    const updated: TradeTransaction = {
      ...activeTx,
      currentStep: 6,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    };
    onUpdateTransaction(updated);

    const sysMsg = await sendMessageToSupabase({
      transactionId: activeTx.id,
      senderRole: 'system',
      senderName: '커튼콜 에스크로',
      content: '구매자 티켓 수령 확인이 완료되어 판매자에게 대금 정산이 완료되었습니다.',
      timeLabel: formatTimeNow(),
    });
    setMessages((prev) => [...prev, sysMsg.message]);
    setConfirmingReceipt(false);
  };

  const handleCancelTrade = async () => {
    await updateTransactionStepInSupabase(activeTx.id, activeTx.currentStep, 'cancelled');
    onUpdateTransaction({
      ...activeTx,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    });
    const sysMsg = await sendMessageToSupabase({
      transactionId: activeTx.id,
      senderRole: 'system',
      senderName: '커튼콜 에스크로',
      content: `거래 취소 요청이 접수되었습니다. (${cancelReason}) 에스크로 결제 금액은 자동 환불 처리됩니다.`,
      timeLabel: formatTimeNow(),
    });
    setMessages((prev) => [...prev, sysMsg.message]);
    setShowCancelModal(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 h-14 px-3 bg-white border-b border-[#EAE5FF] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="뒤로 가기"
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-[#29243A] hover:bg-[#F7F5FF]"
          >
            <ArrowLeft size={19} />
          </button>
          <span className="text-[15.5px] font-bold text-[#29243A] truncate">
            {activeTx.counterpartyName}
          </span>
          {activeTx.counterpartyVerified && (
            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10.5px] font-bold shrink-0">
              본인인증
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowCancelModal(true)}
          className="px-2.5 py-1.5 rounded-xl border border-[#FF8A9A]/60 bg-[#FFF1F3] text-[#E11D48] text-[11px] font-bold flex items-center gap-1 shrink-0"
        >
          <AlertCircle size={12} />
          <span>취소·신고</span>
        </button>
      </header>

      {/* Multi-room switcher if >1 transaction */}
      {transactions.length > 1 && (
        <div className="shrink-0 bg-white border-b border-[#EAE5FF] px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {transactions.map((tx) => (
            <button
              key={tx.id}
              type="button"
              onClick={() => onSelectTransaction(tx.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                tx.id === activeTx.id
                  ? 'bg-[#6D4AFF] text-white'
                  : 'bg-[#F7F5FF] text-[#5B5372]'
              }`}
            >
              {tx.ticketTitle}
            </button>
          ))}
        </div>
      )}

      {/* Ticket Summary Row */}
      <div className="shrink-0 bg-white border-b border-[#EAE5FF] px-4 py-2.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#F3EEFF] shrink-0">
            {activeTx.posterUrl ? (
              <img
                src={activeTx.posterUrl}
                alt={activeTx.ticketTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#6D4AFF]">
                <TicketIcon size={16} />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#29243A] truncate">{activeTx.ticketTitle}</p>
            <p className="text-[11.5px] font-bold text-[#6D4AFF] tabular-nums truncate">
              {activeTx.ticketPrice.toLocaleString('ko-KR')}원 · {activeTx.seatInfo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold flex items-center gap-1">
            <CheckCircle2 size={11} />
            검증 완료
          </span>
        </div>
      </div>

      {/* 6-Step Escrow Progress Bar */}
      <div className="shrink-0 bg-white border-b border-[#EAE5FF] px-3 py-2.5">
        <div className="grid grid-cols-6 gap-1 text-center">
          {TRADE_STEPS.map((item) => {
            const isCompleted =
              activeTx.status === 'completed'
                ? true
                : item.step < activeTx.currentStep;
            const isCurrent =
              activeTx.status === 'in_progress' && item.step === activeTx.currentStep;

            return (
              <div key={item.step} className="flex flex-col items-center gap-1">
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                        ? 'bg-[#6D4AFF] text-white ring-4 ring-[#6D4AFF]/15'
                        : 'bg-[#EFEAFF] text-[#8B83A3]'
                  }`}
                >
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : item.step}
                </span>
                <span
                  className={`text-[10px] whitespace-nowrap ${
                    isCurrent
                      ? 'font-extrabold text-[#6D4AFF]'
                      : isCompleted
                        ? 'font-semibold text-[#29243A]'
                        : 'font-medium text-[#8B83A3]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Chat Thread & Step Card */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 no-scrollbar">
        {/* Escrow Protection Banner */}
        <div className="rounded-2xl bg-[#FFF1F3] border border-[#FF8A9A]/40 p-3 flex items-start gap-2">
          <ShieldCheck size={16} className="shrink-0 text-[#E11D48] mt-0.5" />
          <p className="text-[11.5px] font-bold leading-snug text-[#29243A]">
            에스크로 안전결제(
            <span className="text-[#6D4AFF] tabular-nums">
              {activeTx.totalAmount.toLocaleString('ko-KR')}원
            </span>
            )가 완료되어 대금이 보호 중입니다. 계좌 직접 이체는 사기 위험이 있으니 절대 응하지
            마세요.
          </p>
        </div>

        {/* Data origin indicator */}
        <div className="flex items-center justify-center">
          <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#EAE5FF] text-[10px] font-semibold text-[#6E6785]">
            {activeTx.isSample
              ? '샘플 거래방 미리보기 (메시지 입력 테스트 가능)'
              : 'Supabase 실시간 거래방 연동 중'}
          </span>
        </div>

        {loadingMsgs ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#6E6785]">
            <Loader2 size={14} className="animate-spin text-[#6D4AFF]" />
            <span>대화 내역을 불러오는 중...</span>
          </div>
        ) : msgError ? (
          <div className="rounded-xl bg-[#FFF1F3] px-3 py-2 text-xs text-[#E11D48]">
            메시지 조회 오류: {msgError}
          </div>
        ) : (
          <div className="space-y-2.5">
            {messages.map((msg) => {
              if (msg.senderRole === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="px-3 py-1.5 rounded-xl bg-[#EFEAFF] text-[#29243A] text-[11px] font-semibold text-center leading-snug">
                      {msg.content}
                    </span>
                  </div>
                );
              }

              const isBuyer = msg.senderRole === 'buyer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isBuyer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                      isBuyer
                        ? 'bg-[#6D4AFF] text-white rounded-br-sm'
                        : 'bg-white border border-[#EAE5FF] text-[#29243A] rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="mt-1 text-[10px] text-[#8B83A3] tabular-nums">
                    {msg.timeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Step 4 Action Card */}
        <section className="bg-white rounded-2xl border border-[#A78BFA]/50 p-4 space-y-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#F3EEFF] text-[#6D4AFF] flex items-center justify-center shrink-0">
              <TicketIcon size={18} />
            </span>
            <div>
              <h3 className="text-[14px] font-extrabold text-[#29243A]">
                {activeTx.status === 'completed'
                  ? '6단계: 수령 확인 및 정산 완료'
                  : activeTx.status === 'cancelled'
                    ? '거래 취소 및 에스크로 환불 진행'
                    : '4단계: 공식 티켓 양도 수령 확인'}
              </h3>
              <p className="text-[11.5px] font-medium text-[#6E6785]">
                {activeTx.status === 'completed'
                  ? '안전한 정가 양도가 성공적으로 마무리되었습니다.'
                  : activeTx.status === 'cancelled'
                    ? '에스크로 보호 금액이 원결제 수단으로 환불됩니다.'
                    : '예매처에서 티켓을 정상 수령하셨나요?'}
              </p>
            </div>
          </div>

          <p className="text-[12px] leading-relaxed text-[#5B5372]">
            {activeTx.status === 'completed'
              ? '판매자에게 양도 금액이 정산되었으며, 마이페이지 거래 내역에서 영수증 및 후기를 작성할 수 있습니다.'
              : '공식 예매처 앱에서 내 이름으로 티켓이 정상 등록된 것을 확인한 후 아래 버튼을 눌러주세요. 수령 확인 시 판매자에게 대금이 정산됩니다.'}
          </p>

          <div className="space-y-2">
            {activeTx.status === 'in_progress' && (
              <button
                type="button"
                onClick={handleConfirmReceipt}
                disabled={confirmingReceipt}
                className="w-full min-h-[44px] rounded-xl bg-[#6D4AFF] text-white font-bold text-[13px] flex items-center justify-center gap-2 hover:bg-[#5B38EC] active:scale-[0.99] transition-all disabled:opacity-60"
              >
                {confirmingReceipt && <Loader2 size={15} className="animate-spin" />}
                <span>티켓 수령 및 구매 확정하기</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="w-full min-h-[42px] rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-[#29243A] font-bold text-[12.5px] flex items-center justify-center gap-1.5 hover:border-[#A78BFA]"
            >
              <ShieldCheck size={14} className="text-[#6D4AFF]" />
              <span>공식 양도 절차 가이드 보기</span>
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Message Composer */}
      <form
        onSubmit={(e) => handleSendMessage(e)}
        className="shrink-0 bg-white border-t border-[#EAE5FF] px-3 py-2.5 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() =>
            handleSendMessage(undefined, '[예매처 수령 화면 확인 완료] 정상 등록 확인했습니다!')
          }
          aria-label="수령 확인 이미지/메시지 첨부"
          className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5B5372] hover:bg-[#F7F5FF]"
        >
          <ImagePlus size={20} />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="안전한 거래 메시지를 입력하세요"
          className="flex-1 min-h-[40px] px-3.5 rounded-full bg-[#F7F5FF] border border-[#E2DCFF] text-[12.5px] text-[#29243A] placeholder:text-[#8B83A3] focus:outline-none focus:border-[#6D4AFF]"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || sending}
          aria-label="메시지 보내기"
          className="w-10 h-10 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center shrink-0 hover:bg-[#5B38EC] disabled:opacity-45"
        >
          <Send size={16} />
        </button>
      </form>

      {/* Official Transfer Guide Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#29243A]">공식 예매처 양도 수령 가이드</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#6E6785]"
              >
                <X size={18} />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-[#5B5372] leading-relaxed">
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">1. 예매처 앱 알림 확인:</strong> 인터파크·멜론 등
                예매처 앱 내 &lsquo;양도받은 티켓&rsquo; 메뉴를 열어주세요.
              </li>
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">2. 좌석·회차 대조:</strong> 커튼콜 상세 정보와
                공연 날짜·좌석 등급이 일치하는지 확인 후 수락하세요.
              </li>
              <li className="rounded-xl bg-[#F7F5FF] p-3">
                <strong className="text-[#29243A]">3. 구매 확정 클릭:</strong> 본인 명의로 모바일
                티켓이 전환된 것을 확인한 뒤 구매 확정 버튼을 눌러 정산합니다.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#6D4AFF] text-white text-sm font-bold"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {/* Cancel / Report Modal */}
      {showCancelModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#29243A]">거래 취소 및 에스크로 신고</h3>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#6E6785]"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-[#5B5372] leading-relaxed">
              직거래 유도, 웃돈 요구, 양도 미발송 시 즉시 취소·신고가 가능하며 결제 금액은 100%
              보호됩니다.
            </p>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-xs font-semibold text-[#29243A]"
            >
              <option value="판매자와 일정/양도 방식 미합의">판매자와 일정/양도 방식 미합의</option>
              <option value="외부 계좌 이체 및 직거래 유도 신고">
                외부 계좌 이체 및 직거래 유도 신고
              </option>
              <option value="공식 예매처 양도 지연 및 미발송">공식 예매처 양도 지연 및 미발송</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="min-h-[44px] rounded-xl bg-[#F7F5FF] text-[#29243A] text-xs font-bold"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleCancelTrade}
                className="min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-bold"
              >
                취소·신고 접수
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
