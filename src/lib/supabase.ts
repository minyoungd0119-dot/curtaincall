import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://cquufhndxtizgwltiaor.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_gtNXkdmk7S3VrTlmMg4vgA_Q8kB8OAd';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

import {
  POSTER_BY_CATEGORY,
  SAMPLE_ALERTS,
  SAMPLE_MESSAGES,
  SAMPLE_REVIEWS,
  SAMPLE_TICKETS,
  SAMPLE_TRANSACTIONS,
  SAMPLE_USER_PROFILE,
} from '../data/sampleData';
import {
  ChatMessage,
  DataResult,
  PerformanceAlert,
  SupabaseErrorInfo,
  Ticket,
  TradeStepNumber,
  TradeTransaction,
  UserProfile,
  UserReview,
} from '../types/curtaincall';

export const SUPABASE_SETUP_SQL = `-- 커튼콜(CurtainCall) Supabase 테이블 & 익명(anon) 테스트 정책
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT '뮤지컬',
  event_date text NOT NULL,
  full_event_date text,
  venue text NOT NULL,
  region text DEFAULT '서울 전체',
  seat_info text NOT NULL,
  masked_seat_info text,
  original_price integer NOT NULL CHECK (original_price > 0),
  asking_price integer NOT NULL CHECK (asking_price > 0 AND asking_price <= original_price),
  quantity integer NOT NULL DEFAULT 1,
  d_day_badge text,
  ticketing_platform text DEFAULT '인터파크 티켓 (NOL 인터파크)',
  receipt_file_name text,
  transfer_reason text,
  seller_name text NOT NULL DEFAULT '이준호',
  seller_verified boolean NOT NULL DEFAULT true,
  seller_completed_count integer NOT NULL DEFAULT 14,
  seller_completion_rate integer NOT NULL DEFAULT 100,
  seller_review_count integer NOT NULL DEFAULT 11,
  poster_url text,
  is_popular boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'available',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id text NOT NULL,
  ticket_title text NOT NULL,
  ticket_price integer NOT NULL,
  escrow_fee integer NOT NULL,
  total_amount integer NOT NULL,
  seat_info text NOT NULL,
  poster_url text,
  counterparty_name text NOT NULL,
  counterparty_verified boolean NOT NULL DEFAULT true,
  current_step integer NOT NULL DEFAULT 4,
  status text NOT NULL DEFAULT 'in_progress',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id text NOT NULL,
  sender_role text NOT NULL DEFAULT 'buyer',
  sender_name text NOT NULL,
  content text NOT NULL,
  time_label text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_name text NOT NULL,
  reviewer_role text NOT NULL,
  performance_title text NOT NULL,
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id text NOT NULL,
  user_key text NOT NULL DEFAULT 'default_user',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.performance_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  performance_title text NOT NULL,
  new_count integer NOT NULL DEFAULT 1,
  enabled boolean NOT NULL DEFAULT true,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id text PRIMARY KEY,
  name text NOT NULL,
  membership_label text NOT NULL DEFAULT '실명 회원',
  phone_verified boolean NOT NULL DEFAULT true,
  ticket_platform_linked boolean NOT NULL DEFAULT true,
  preferred_categories text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['tickets','transactions','chat_messages','reviews','favorites','performance_alerts','user_profiles']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "public_rw_%s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "public_rw_%s" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);', tbl, tbl);
  END LOOP;
END $$;`;

function formatSupabaseError(table: string, error: { code?: string; message?: string; hint?: string }): SupabaseErrorInfo {
  return {
    table,
    code: error.code,
    message: error.message || 'Supabase 요청 중 오류가 발생했습니다.',
    hint: error.hint,
  };
}

function mapTicketRow(row: Record<string, unknown>): Ticket {
  const category = (String(row.category || '뮤지컬') as Ticket['category']);
  const seatInfo = String(row.seat_info ?? row.seatInfo ?? 'VIP석 · 1층 A구역');
  const maskedSeat = String(
    row.masked_seat_info ??
      row.maskedSeatInfo ??
      seatInfo.replace(/(\d+)번$/, '**번')
  );

  return {
    id: String(row.id),
    title: String(row.title ?? row.performance_title ?? '공연 티켓'),
    category,
    eventDate: String(row.event_date ?? row.eventDate ?? '12.20(일) 14:00'),
    fullEventDate: String(row.full_event_date ?? row.fullEventDate ?? row.event_date ?? '2026.12.20(일) 14:00'),
    venue: String(row.venue ?? '공연장 미정'),
    region: String(row.region ?? '서울 전체'),
    seatInfo,
    maskedSeatInfo: maskedSeat,
    originalPrice: Number(row.original_price ?? row.originalPrice ?? 150000),
    askingPrice: Number(row.asking_price ?? row.askingPrice ?? row.price ?? 150000),
    quantity: Number(row.quantity ?? 1),
    dDayBadge: row.d_day_badge ? String(row.d_day_badge) : undefined,
    ticketingPlatform: String(row.ticketing_platform ?? row.ticketingPlatform ?? '인터파크 티켓 (NOL 인터파크)'),
    receiptFileName: row.receipt_file_name ? String(row.receipt_file_name) : undefined,
    transferReason: row.transfer_reason ? String(row.transfer_reason) : undefined,
    sellerName: String(row.seller_name ?? row.sellerName ?? '인증 판매자'),
    sellerVerified: Boolean(row.seller_verified ?? true),
    sellerCompletedCount: Number(row.seller_completed_count ?? 12),
    sellerCompletionRate: Number(row.seller_completion_rate ?? 100),
    sellerReviewCount: Number(row.seller_review_count ?? 11),
    posterUrl: row.poster_url ? String(row.poster_url) : POSTER_BY_CATEGORY[category] || POSTER_BY_CATEGORY['뮤지컬'],
    isPopular: Boolean(row.is_popular ?? true),
    status: (row.status === 'reserved' || row.status === 'sold' ? row.status : 'available'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    isSample: false,
  };
}

export async function fetchTicketsFromSupabase(): Promise<DataResult<Ticket[]>> {
  try {
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: [],
        source: 'sample',
        error: formatSupabaseError('tickets', error),
        isEmptyFromDb: false,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        source: 'supabase',
        error: null,
        isEmptyFromDb: true,
      };
    }

    return {
      data: data.map((row) => mapTicketRow(row as Record<string, unknown>)),
      source: 'supabase',
      error: null,
      isEmptyFromDb: false,
    };
  } catch (err) {
    return {
      data: [],
      source: 'sample',
      error: {
        table: 'tickets',
        message: err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.',
      },
      isEmptyFromDb: false,
    };
  }
}

export async function createTicketInSupabase(
  input: Omit<Ticket, 'id' | 'createdAt' | 'status' | 'isSample'>
): Promise<{ ticket: Ticket; persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  const payload = {
    title: input.title,
    category: input.category,
    event_date: input.eventDate,
    full_event_date: input.fullEventDate,
    venue: input.venue,
    region: input.region,
    seat_info: input.seatInfo,
    masked_seat_info: input.maskedSeatInfo,
    original_price: input.originalPrice,
    asking_price: input.askingPrice,
    quantity: input.quantity,
    ticketing_platform: input.ticketingPlatform,
    receipt_file_name: input.receiptFileName,
    transfer_reason: input.transferReason,
    seller_name: input.sellerName,
    seller_verified: input.sellerVerified,
    seller_completed_count: input.sellerCompletedCount,
    seller_completion_rate: input.sellerCompletionRate,
    seller_review_count: input.sellerReviewCount,
    poster_url: input.posterUrl || POSTER_BY_CATEGORY[input.category] || POSTER_BY_CATEGORY['뮤지컬'],
    is_popular: true,
    status: 'available',
  };

  try {
    const { data, error } = await supabase
      .from('tickets')
      .insert(payload)
      .select()
      .single();

    if (error || !data) {
      const localTicket: Ticket = {
        ...input,
        id: `local-${Date.now()}`,
        status: 'available',
        createdAt: new Date().toISOString(),
        isSample: true,
      };
      return {
        ticket: localTicket,
        persistedToDb: false,
        error: error ? formatSupabaseError('tickets', error) : null,
      };
    }

    return {
      ticket: mapTicketRow(data as Record<string, unknown>),
      persistedToDb: true,
      error: null,
    };
  } catch (err) {
    return {
      ticket: {
        ...input,
        id: `local-${Date.now()}`,
        status: 'available',
        createdAt: new Date().toISOString(),
        isSample: true,
      },
      persistedToDb: false,
      error: {
        table: 'tickets',
        message: err instanceof Error ? err.message : '티켓 저장 중 오류가 발생했습니다.',
      },
    };
  }
}

export async function fetchTransactionsFromSupabase(): Promise<DataResult<TradeTransaction[]>> {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      return {
        data: [],
        source: 'sample',
        error: formatSupabaseError('transactions', error),
        isEmptyFromDb: false,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        source: 'supabase',
        error: null,
        isEmptyFromDb: true,
      };
    }

    const mapped: TradeTransaction[] = data.map((row) => ({
      id: String(row.id),
      ticketId: String(row.ticket_id),
      ticketTitle: String(row.ticket_title),
      ticketPrice: Number(row.ticket_price),
      escrowFee: Number(row.escrow_fee),
      totalAmount: Number(row.total_amount),
      seatInfo: String(row.seat_info),
      posterUrl: row.poster_url ? String(row.poster_url) : undefined,
      counterpartyName: String(row.counterparty_name),
      counterpartyVerified: Boolean(row.counterparty_verified ?? true),
      currentStep: (Number(row.current_step ?? 4) as TradeStepNumber),
      status: (row.status === 'completed' || row.status === 'cancelled' ? row.status : 'in_progress'),
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
      isSample: false,
    }));

    return {
      data: mapped,
      source: 'supabase',
      error: null,
      isEmptyFromDb: false,
    };
  } catch (err) {
    return {
      data: [],
      source: 'sample',
      error: {
        table: 'transactions',
        message: err instanceof Error ? err.message : '거래 조회 오류',
      },
      isEmptyFromDb: false,
    };
  }
}

export async function createTransactionInSupabase(
  ticket: Ticket
): Promise<{ transaction: TradeTransaction; persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  const escrowFee = Math.round(ticket.askingPrice * 0.02);
  const totalAmount = ticket.askingPrice + escrowFee;
  const payload = {
    ticket_id: ticket.id,
    ticket_title: ticket.title,
    ticket_price: ticket.askingPrice,
    escrow_fee: escrowFee,
    total_amount: totalAmount,
    seat_info: ticket.seatInfo.split('·')[0].trim(),
    poster_url: ticket.posterUrl || POSTER_BY_CATEGORY[ticket.category] || null,
    counterparty_name: ticket.sellerName,
    counterparty_verified: ticket.sellerVerified,
    current_step: 4,
    status: 'in_progress',
  };

  try {
    const { data, error } = await supabase
      .from('transactions')
      .insert(payload)
      .select()
      .single();

    if (error || !data) {
      return {
        transaction: {
          id: `local-tx-${Date.now()}`,
          ticketId: ticket.id,
          ticketTitle: ticket.title,
          ticketPrice: ticket.askingPrice,
          escrowFee,
          totalAmount,
          seatInfo: payload.seat_info,
          posterUrl: ticket.posterUrl,
          counterpartyName: ticket.sellerName,
          counterpartyVerified: ticket.sellerVerified,
          currentStep: 4,
          status: 'in_progress',
          updatedAt: new Date().toISOString(),
          isSample: true,
        },
        persistedToDb: false,
        error: error ? formatSupabaseError('transactions', error) : null,
      };
    }

    return {
      transaction: {
        id: String(data.id),
        ticketId: String(data.ticket_id),
        ticketTitle: String(data.ticket_title),
        ticketPrice: Number(data.ticket_price),
        escrowFee: Number(data.escrow_fee),
        totalAmount: Number(data.total_amount),
        seatInfo: String(data.seat_info),
        posterUrl: data.poster_url ? String(data.poster_url) : undefined,
        counterpartyName: String(data.counterparty_name),
        counterpartyVerified: Boolean(data.counterparty_verified),
        currentStep: Number(data.current_step) as TradeStepNumber,
        status: 'in_progress',
        updatedAt: String(data.updated_at),
        isSample: false,
      },
      persistedToDb: true,
      error: null,
    };
  } catch (err) {
    return {
      transaction: {
        id: `local-tx-${Date.now()}`,
        ticketId: ticket.id,
        ticketTitle: ticket.title,
        ticketPrice: ticket.askingPrice,
        escrowFee,
        totalAmount: totalAmount,
        seatInfo: payload.seat_info,
        posterUrl: ticket.posterUrl,
        counterpartyName: ticket.sellerName,
        counterpartyVerified: ticket.sellerVerified,
        currentStep: 4,
        status: 'in_progress',
        updatedAt: new Date().toISOString(),
        isSample: true,
      },
      persistedToDb: false,
      error: {
        table: 'transactions',
        message: err instanceof Error ? err.message : '거래 생성 오류',
      },
    };
  }
}

export async function updateTransactionStepInSupabase(
  transactionId: string,
  step: TradeStepNumber,
  status: TradeTransaction['status']
): Promise<{ persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  if (transactionId.startsWith('sample-') || transactionId.startsWith('local-')) {
    return { persistedToDb: false, error: null };
  }

  try {
    const { error } = await supabase
      .from('transactions')
      .update({ current_step: step, status, updated_at: new Date().toISOString() })
      .eq('id', transactionId);

    if (error) {
      return { persistedToDb: false, error: formatSupabaseError('transactions', error) };
    }
    return { persistedToDb: true, error: null };
  } catch (err) {
    return {
      persistedToDb: false,
      error: {
        table: 'transactions',
        message: err instanceof Error ? err.message : '거래 단계 업데이트 오류',
      },
    };
  }
}

export async function fetchMessagesFromSupabase(transactionId: string): Promise<DataResult<ChatMessage[]>> {
  if (transactionId.startsWith('sample-') || transactionId.startsWith('local-')) {
    return {
      data: SAMPLE_MESSAGES.filter((m) => m.transactionId === transactionId || transactionId === 'sample-tx-1'),
      source: 'sample',
      error: null,
      isEmptyFromDb: false,
    };
  }

  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('transaction_id', transactionId)
      .order('created_at', { ascending: true });

    if (error) {
      return {
        data: [],
        source: 'sample',
        error: formatSupabaseError('chat_messages', error),
        isEmptyFromDb: false,
      };
    }

    if (!data || data.length === 0) {
      return { data: [], source: 'supabase', error: null, isEmptyFromDb: true };
    }

    return {
      data: data.map((row) => ({
        id: String(row.id),
        transactionId: String(row.transaction_id),
        senderRole: (row.sender_role === 'seller' || row.sender_role === 'system' ? row.sender_role : 'buyer'),
        senderName: String(row.sender_name),
        content: String(row.content),
        timeLabel: String(row.time_label || '방금 전'),
        createdAt: String(row.created_at),
        isSample: false,
      })),
      source: 'supabase',
      error: null,
      isEmptyFromDb: false,
    };
  } catch (err) {
    return {
      data: [],
      source: 'sample',
      error: {
        table: 'chat_messages',
        message: err instanceof Error ? err.message : '메시지 조회 오류',
      },
      isEmptyFromDb: false,
    };
  }
}

export async function sendMessageToSupabase(
  msg: Omit<ChatMessage, 'id' | 'createdAt' | 'isSample'>
): Promise<{ message: ChatMessage; persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  const optimistic: ChatMessage = {
    ...msg,
    id: `local-msg-${Date.now()}`,
    createdAt: new Date().toISOString(),
    isSample: msg.transactionId.startsWith('sample-') || msg.transactionId.startsWith('local-'),
  };

  if (optimistic.isSample) {
    return { message: optimistic, persistedToDb: false, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        transaction_id: msg.transactionId,
        sender_role: msg.senderRole,
        sender_name: msg.senderName,
        content: msg.content,
        time_label: msg.timeLabel,
      })
      .select()
      .single();

    if (error || !data) {
      return {
        message: { ...optimistic, isSample: true },
        persistedToDb: false,
        error: error ? formatSupabaseError('chat_messages', error) : null,
      };
    }

    return {
      message: {
        id: String(data.id),
        transactionId: String(data.transaction_id),
        senderRole: msg.senderRole,
        senderName: String(data.sender_name),
        content: String(data.content),
        timeLabel: String(data.time_label || msg.timeLabel),
        createdAt: String(data.created_at),
        isSample: false,
      },
      persistedToDb: true,
      error: null,
    };
  } catch (err) {
    return {
      message: { ...optimistic, isSample: true },
      persistedToDb: false,
      error: {
        table: 'chat_messages',
        message: err instanceof Error ? err.message : '메시지 전송 오류',
      },
    };
  }
}

export async function fetchReviewsFromSupabase(): Promise<DataResult<UserReview[]>> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: SAMPLE_REVIEWS,
        source: 'sample',
        error: formatSupabaseError('reviews', error),
        isEmptyFromDb: false,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        source: 'supabase',
        error: null,
        isEmptyFromDb: true,
      };
    }

    return {
      data: data.map((row) => ({
        id: String(row.id),
        reviewerName: String(row.reviewer_name),
        reviewerRole: row.reviewer_role === '판매자' ? '판매자' : '구매자',
        performanceTitle: String(row.performance_title),
        comment: String(row.comment),
        createdAt: String(row.created_at).slice(0, 10),
        isSample: false,
      })),
      source: 'supabase',
      error: null,
      isEmptyFromDb: false,
    };
  } catch (err) {
    return {
      data: SAMPLE_REVIEWS,
      source: 'sample',
      error: {
        table: 'reviews',
        message: err instanceof Error ? err.message : '후기 조회 오류',
      },
      isEmptyFromDb: false,
    };
  }
}

export async function fetchAlertsFromSupabase(): Promise<DataResult<PerformanceAlert[]>> {
  try {
    const { data, error } = await supabase
      .from('performance_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: SAMPLE_ALERTS,
        source: 'sample',
        error: formatSupabaseError('performance_alerts', error),
        isEmptyFromDb: false,
      };
    }

    if (!data || data.length === 0) {
      return {
        data: [],
        source: 'supabase',
        error: null,
        isEmptyFromDb: true,
      };
    }

    return {
      data: data.map((row) => ({
        id: String(row.id),
        performanceTitle: String(row.performance_title),
        newCount: Number(row.new_count ?? 0),
        enabled: Boolean(row.enabled ?? true),
        description: String(row.description),
        isSample: false,
      })),
      source: 'supabase',
      error: null,
      isEmptyFromDb: false,
    };
  } catch (err) {
    return {
      data: SAMPLE_ALERTS,
      source: 'sample',
      error: {
        table: 'performance_alerts',
        message: err instanceof Error ? err.message : '알림 조회 오류',
      },
      isEmptyFromDb: false,
    };
  }
}

export async function saveOnboardingProfileToSupabase(
  profile: UserProfile
): Promise<{ persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  try {
    const { error } = await supabase.from('user_profiles').upsert({
      id: profile.id,
      name: profile.name,
      membership_label: profile.membershipLabel,
      phone_verified: profile.phoneVerified,
      ticket_platform_linked: profile.ticketPlatformLinked,
      preferred_categories: profile.preferredCategories,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return { persistedToDb: false, error: formatSupabaseError('user_profiles', error) };
    }
    return { persistedToDb: true, error: null };
  } catch (err) {
    return {
      persistedToDb: false,
      error: {
        table: 'user_profiles',
        message: err instanceof Error ? err.message : '프로필 저장 오류',
      },
    };
  }
}

export async function toggleFavoriteInSupabase(
  ticketId: string,
  shouldFavorite: boolean
): Promise<{ persistedToDb: boolean; error: SupabaseErrorInfo | null }> {
  try {
    if (shouldFavorite) {
      const { error } = await supabase
        .from('favorites')
        .insert({ ticket_id: ticketId, user_key: 'default_user' });
      if (error) return { persistedToDb: false, error: formatSupabaseError('favorites', error) };
    } else {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('ticket_id', ticketId)
        .eq('user_key', 'default_user');
      if (error) return { persistedToDb: false, error: formatSupabaseError('favorites', error) };
    }
    return { persistedToDb: true, error: null };
  } catch (err) {
    return {
      persistedToDb: false,
      error: {
        table: 'favorites',
        message: err instanceof Error ? err.message : '찜하기 저장 오류',
      },
    };
  }
}

export { SAMPLE_TICKETS, SAMPLE_TRANSACTIONS, SAMPLE_USER_PROFILE };
