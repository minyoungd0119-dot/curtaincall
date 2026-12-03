import { AlertTriangle, Check, Copy, Database, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { SUPABASE_SETUP_SQL } from '../lib/supabase';
import { DataSourceType, SupabaseErrorInfo } from '../types/curtaincall';

interface DataSourceBannerProps {
  source: DataSourceType;
  error: SupabaseErrorInfo | null;
  isEmptyFromDb: boolean;
  showSampleFallback: boolean;
  onToggleSampleFallback: (next: boolean) => void;
  onRetry: () => void;
  loading?: boolean;
}

export function DataSourceBanner({
  source,
  error,
  isEmptyFromDb,
  showSampleFallback,
  onToggleSampleFallback,
  onRetry,
  loading = false,
}: DataSourceBannerProps) {
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const isLive = source === 'supabase' && !error && !isEmptyFromDb;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-2xl border px-3.5 py-2.5 text-xs transition-colors ${
          isLive
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
            : error
              ? 'bg-[#FFF5F7] border-[#FF8A9A]/40 text-[#29243A]'
              : 'bg-[#F3EEFF] border-[#A78BFA]/40 text-[#29243A]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {error ? (
              <AlertTriangle size={14} className="shrink-0 text-[#E11D48]" />
            ) : (
              <Database
                size={14}
                className={`shrink-0 ${isLive ? 'text-emerald-700' : 'text-[#6D4AFF]'}`}
              />
            )}
            <span className="font-semibold truncate">
              {isLive
                ? 'Supabase 실시간 데이터 연동 중'
                : error
                  ? showSampleFallback
                    ? '샘플(더미) 데이터 표시 중 · Supabase 권한/테이블 확인 필요'
                    : 'Supabase 조회 오류 발생'
                  : isEmptyFromDb
                    ? showSampleFallback
                      ? '샘플(더미) 미리보기 표시 중 · DB 테이블 비어 있음'
                      : 'Supabase 연결됨 · 등록된 데이터 없음'
                    : '샘플(더미) 데이터 표시 중'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              aria-label="Supabase 다시 조회"
              className="min-h-[28px] px-2 py-1 rounded-lg bg-white border border-[#E2DCFF] text-[11px] font-medium text-[#29243A] hover:bg-[#F7F5FF] flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
              <span>새로고침</span>
            </button>
          </div>
        </div>

        {(error || isEmptyFromDb) && (
          <div className="mt-2 pt-2 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B5372]">
            <p className="leading-snug flex-1 min-w-[180px]">
              {error
                ? `${error.table} 테이블: ${error.code ? `[${error.code}] ` : ''}${error.message}`
                : 'Supabase 테이블이 비어 있습니다. 티켓을 등록하거나 샘플 미리보기를 전환할 수 있습니다.'}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleSampleFallback(!showSampleFallback)}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#D8CEFF] text-[#6D4AFF] font-semibold hover:bg-[#F7F5FF]"
              >
                {showSampleFallback ? '실제 DB 상태 보기' : '샘플 데이터 보기'}
              </button>
              {error && (
                <button
                  type="button"
                  onClick={() => setShowSqlModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#6D4AFF] text-white font-semibold hover:bg-[#5B38EC]"
                >
                  SQL 설정
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {showSqlModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Supabase 테이블 및 RLS 설정 SQL"
        >
          <div className="w-full max-w-[390px] bg-white rounded-t-3xl sm:rounded-3xl p-5 max-h-[82vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EAE5FF]">
              <div>
                <h3 className="text-base font-bold text-[#29243A]">Supabase 연동 SQL 안내</h3>
                <p className="text-xs text-[#6E6785] mt-0.5">
                  Supabase SQL Editor에 실행하면 6개 화면 모두 실데이터로 즉시 동작합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6E6785] hover:bg-[#F7F5FF]"
              >
                <X size={18} />
              </button>
            </div>

            <pre className="mt-3 p-3 rounded-2xl bg-[#29243A] text-[#F7F5FF] text-[10.5px] leading-relaxed overflow-auto flex-1 font-mono">
              {SUPABASE_SETUP_SQL}
            </pre>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySql}
                className="flex-1 min-h-[44px] rounded-xl bg-[#6D4AFF] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#5B38EC]"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'SQL 복사 완료' : 'SQL 스크립트 복사하기'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
