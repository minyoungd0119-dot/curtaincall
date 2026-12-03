import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  Repeat,
  ShieldCheck,
  Smartphone,
  Ticket as TicketIcon,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { saveOnboardingProfileToSupabase, supabase } from '../../lib/supabase';
import { UserProfile } from '../../types/curtaincall';

interface OnboardingScreenProps {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile, notice?: string) => void;
}

const INTEREST_CATEGORIES = [
  '아이돌·콘서트',
  '뮤지컬',
  '연극',
  '클래식·오케스트라',
  '페스티벌·공연',
  '전시·미술관',
];

export function OnboardingScreen({ initialProfile, onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [agreements, setAgreements] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    initialProfile.preferredCategories.length > 0
      ? initialProfile.preferredCategories
      : ['아이돌·콘서트', '뮤지컬']
  );

  const [authMode, setAuthMode] = useState<'demo' | 'email'>('demo');
  const [nameInput, setNameInput] = useState(initialProfile.name || '이준호');
  const [phoneInput, setPhoneInput] = useState('010-4829-1205');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const allAgreed = agreements.every(Boolean);

  const toggleAllAgreements = () => {
    const next = !allAgreed;
    setAgreements([next, next, next]);
  };

  const toggleAgreement = (index: 0 | 1 | 2) => {
    setAgreements((prev) => {
      const copy: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
      copy[index] = !copy[index];
      return copy;
    });
  };

  const toggleInterest = (category: string) => {
    setSelectedInterests((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  const handleGoStep2 = () => {
    if (!allAgreed) return;
    setAuthError(null);
    setStep(2);
  };

  const handleFinishDemoVerification = async () => {
    setSubmitting(true);
    setAuthError(null);

    const trimmedName = nameInput.trim() || '이준호';
    const nextProfile: UserProfile = {
      ...initialProfile,
      id: 'sample-user-junho',
      name: trimmedName,
      membershipLabel: '실명 회원',
      phoneVerified: true,
      ticketPlatformLinked: true,
      preferredCategories: selectedInterests,
      isAuthenticatedUser: false,
      isSample: true,
    };

    const result = await saveOnboardingProfileToSupabase(nextProfile);
    setSubmitting(false);

    if (result.persistedToDb) {
      onComplete(
        { ...nextProfile, isSample: false },
        '본인인증 완료 · 관심 카테고리가 Supabase에 저장되었습니다.'
      );
    } else {
      onComplete(
        nextProfile,
        '본인인증 완료 (샘플 프로필로 시작 · DB 정책 미적용 시 로컬 반영)'
      );
    }
  };

  const handleSupabaseEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || passwordInput.length < 6) {
      setAuthError('이메일과 6자 이상의 비밀번호를 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setAuthError(null);

    try {
      const response = isSignUp
        ? await supabase.auth.signUp({
            email: emailInput.trim(),
            password: passwordInput,
            options: { data: { full_name: nameInput.trim() || '커튼콜 회원' } },
          })
        : await supabase.auth.signInWithPassword({
            email: emailInput.trim(),
            password: passwordInput,
          });

      if (response.error) {
        setAuthError(response.error.message);
        setSubmitting(false);
        return;
      }

      const authUser = response.data.user;
      const nextProfile: UserProfile = {
        ...initialProfile,
        id: authUser?.id || `auth-${Date.now()}`,
        name:
          (authUser?.user_metadata?.full_name as string | undefined) ||
          nameInput.trim() ||
          emailInput.split('@')[0],
        email: authUser?.email || emailInput.trim(),
        membershipLabel: 'Supabase 인증 회원',
        phoneVerified: true,
        ticketPlatformLinked: true,
        preferredCategories: selectedInterests,
        isAuthenticatedUser: true,
        isSample: false,
      };

      await saveOnboardingProfileToSupabase(nextProfile);
      setSubmitting(false);
      onComplete(
        nextProfile,
        isSignUp
          ? 'Supabase 회원가입이 완료되었습니다. 인증 메일을 확인하거나 바로 둘러보세요.'
          : 'Supabase 계정으로 로그인되었습니다.'
      );
    } catch (err) {
      setSubmitting(false);
      setAuthError(err instanceof Error ? err.message : '인증 처리 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#F7F5FF] overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 h-14 px-4 bg-white border-b border-[#EAE5FF] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#6D4AFF] text-white flex items-center justify-center">
            <TicketIcon size={16} />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-[#29243A]">커튼콜</span>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#F3EEFF] text-[#6D4AFF] text-xs font-semibold tabular-nums">
          {step} / 2 단계
        </span>
      </header>

      {step === 1 ? (
        <>
          <div className="flex-1 overflow-y-auto px-4 pt-5 pb-6 space-y-5 no-scrollbar">
            {/* Hero */}
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-semibold">
                <ShieldCheck size={13} />
                문화생활 정가 양도 플랫폼
              </span>
              <h1 className="mt-3 text-[24px] leading-[1.3] font-extrabold text-[#29243A] tracking-tight">
                웃돈 없는 정가 양도,
                <br />
                검증된 티켓만 안전하게
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-[#5B5372]">
                여기는 일반 중고거래 앱이 아닙니다. 갑작스러운 일정 변경으로 관람이 어려워진 티켓을
                예매 내역 검증과 에스크로 안전결제로 사기 없이 연결합니다.
              </p>
            </div>

            {/* 3 Trust Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white rounded-2xl border border-[#EAE5FF] p-3 text-center flex flex-col items-center">
                <span className="w-9 h-9 rounded-full bg-[#F3EEFF] text-[#6D4AFF] flex items-center justify-center">
                  <CheckCircle2 size={18} />
                </span>
                <p className="mt-2 text-[12px] font-bold text-[#29243A]">예매 내역 인증</p>
                <p className="mt-0.5 text-[10.5px] text-[#6E6785] leading-snug">허위 티켓 차단</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#EAE5FF] p-3 text-center flex flex-col items-center">
                <span className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Lock size={18} />
                </span>
                <p className="mt-2 text-[12px] font-bold text-[#29243A]">에스크로 결제</p>
                <p className="mt-0.5 text-[10.5px] text-[#6E6785] leading-snug">
                  먹튀·입금 사기 방지
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#EAE5FF] p-3 text-center flex flex-col items-center">
                <span className="w-9 h-9 rounded-full bg-[#FFF1F3] text-[#E11D48] flex items-center justify-center">
                  <Repeat size={18} />
                </span>
                <p className="mt-2 text-[12px] font-bold text-[#29243A]">공식 양도 정산</p>
                <p className="mt-0.5 text-[10.5px] text-[#6E6785] leading-snug">수령 확인 후 입금</p>
              </div>
            </div>

            {/* Agreement Card */}
            <section className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3">
              <div className="rounded-xl bg-[#F3EEFF] px-3 py-2.5 flex items-center gap-2 text-[11.5px] font-semibold text-[#29243A]">
                <Users size={15} className="shrink-0 text-[#6D4AFF]" />
                <span>이용자의 96%가 암표 없는 정가 양도 원칙에 동의하고 거래 중입니다.</span>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <h2 className="text-[14px] font-bold text-[#29243A]">안전거래 필수 원칙 동의</h2>
                <button
                  type="button"
                  onClick={toggleAllAgreements}
                  className="text-xs font-semibold text-[#6D4AFF] hover:underline py-1 px-1"
                >
                  {allAgreed ? '전체 해제' : '전체 동의'}
                </button>
              </div>

              <div className="space-y-2">
                {[
                  '[필수] 정가 초과 판매(암표·웃돈) 금지 및 위반 시 영구 이용 제한에 동의합니다.',
                  '[필수] 허위·중복 티켓 등록 금지 및 주최 측 공식 양도 정책을 준수합니다.',
                  '[필수] 에스크로 안전결제 외 계좌 직접 이체 및 직거래를 유도하지 않습니다.',
                ].map((label, idx) => {
                  const checked = agreements[idx as 0 | 1 | 2];
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleAgreement(idx as 0 | 1 | 2)}
                      className="w-full text-left rounded-xl bg-[#F7F5FF] border border-[#EAE5FF] px-3 py-2.5 flex items-start gap-2.5 transition-colors hover:border-[#A78BFA]"
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-[#6D4AFF] text-white'
                            : 'bg-white border border-[#C7BFFF]'
                        }`}
                      >
                        {checked && <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className="text-[12px] leading-snug text-[#29243A]">{label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Interest Categories */}
            <section className="space-y-2.5">
              <div>
                <h2 className="text-[14px] font-bold text-[#29243A]">
                  관심 문화생활을 선택해 주세요
                </h2>
                <p className="text-[12px] text-[#6E6785] mt-0.5">
                  선택한 카테고리의 정가 양도 티켓을 우선 추천해 드려요.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {INTEREST_CATEGORIES.map((category) => {
                  const active = selectedInterests.includes(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => toggleInterest(category)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#6D4AFF] text-white shadow-xs'
                          : 'bg-white text-[#29243A] border border-[#E2DCFF] hover:border-[#A78BFA]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Sticky Bottom CTA */}
          <div className="shrink-0 bg-white border-t border-[#EAE5FF] px-4 pt-2.5 pb-4 space-y-2">
            <p className="flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#5B5372]">
              <ShieldCheck size={14} className="text-emerald-600" />
              실명 인증된 1인 1계정만 거래할 수 있습니다
            </p>
            <button
              type="button"
              onClick={handleGoStep2}
              disabled={!allAgreed}
              className="w-full min-h-[48px] rounded-2xl bg-[#6D4AFF] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm hover:bg-[#5B38EC] active:scale-[0.99] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Smartphone size={17} />
              <span>휴대폰 본인 인증하고 시작하기</span>
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-[#6D4AFF] hover:underline"
              >
                ← 이전 단계로
              </button>
              <h1 className="mt-2 text-[22px] font-extrabold text-[#29243A]">
                본인인증 및 계정 연결
              </h1>
              <p className="mt-1 text-[13px] text-[#5B5372] leading-relaxed">
                실명 인증된 체험 프로필로 바로 시작하거나, Supabase 이메일 계정으로 로그인해 거래를
                기록할 수 있습니다.
              </p>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-2xl border border-[#EAE5FF]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('demo');
                  setAuthError(null);
                }}
                className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
                  authMode === 'demo'
                    ? 'bg-[#6D4AFF] text-white'
                    : 'text-[#5B5372] hover:bg-[#F7F5FF]'
                }`}
              >
                실명 체험 즉시 시작
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('email');
                  setAuthError(null);
                }}
                className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
                  authMode === 'email'
                    ? 'bg-[#6D4AFF] text-white'
                    : 'text-[#5B5372] hover:bg-[#F7F5FF]'
                }`}
              >
                Supabase 이메일 인증
              </button>
            </div>

            {authMode === 'demo' ? (
              <div className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3.5">
                <div className="rounded-xl bg-[#F3EEFF] px-3 py-2 text-[11.5px] text-[#5B5372]">
                  선택한 관심 분야:{' '}
                  <strong className="text-[#6D4AFF]">
                    {selectedInterests.length > 0 ? selectedInterests.join(', ') : '전체'}
                  </strong>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29243A] mb-1">
                    실명 (예매처 명의 일치 확인)
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="홍길동"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-sm text-[#29243A] focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29243A] mb-1">
                    휴대폰 번호 (PASS / 간편 인증)
                  </label>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="010-0000-0000"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-sm text-[#29243A] tabular-nums focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleFinishDemoVerification}
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-2xl bg-[#6D4AFF] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#5B38EC] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <ArrowRight size={17} />
                  )}
                  <span>본인인증 완료하고 커튼콜 시작하기</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSupabaseEmailAuth}
                className="bg-white rounded-2xl border border-[#EAE5FF] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#29243A]">
                    {isSignUp ? 'Supabase 회원가입' : 'Supabase 로그인'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSignUp(!isSignUp)}
                    className="text-xs font-semibold text-[#6D4AFF] hover:underline"
                  >
                    {isSignUp ? '기존 계정으로 로그인' : '새 계정 만들기'}
                  </button>
                </div>

                {isSignUp && (
                  <div>
                    <label className="block text-xs font-semibold text-[#29243A] mb-1">이름</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-sm focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#29243A] mb-1">이메일</label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-sm focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#29243A] mb-1">
                    비밀번호 (6자 이상)
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F5FF] border border-[#E2DCFF] text-sm focus:outline-none focus:border-[#6D4AFF]"
                  />
                </div>

                {authError && (
                  <p className="text-xs text-[#E11D48] bg-[#FFF1F3] border border-[#FF8A9A]/40 rounded-xl px-3 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] rounded-2xl bg-[#6D4AFF] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#5B38EC] disabled:opacity-60"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  <span>{isSignUp ? '가입하고 시작하기' : '로그인하고 시작하기'}</span>
                </button>
              </form>
            )}
          </div>

          <p className="text-center text-[11px] text-[#6E6785]">
            커튼콜은 모든 거래에 정가 초과 금지 및 에스크로 보호 원칙을 적용합니다.
          </p>
        </div>
      )}
    </div>
  );
}
