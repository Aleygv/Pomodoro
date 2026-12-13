import { createId } from '@/lib/id';
import { toDateKey } from '@/lib/date';

export type SessionStatus = 'completed' | 'partial';
export type SessionPhase = 'focus' | 'short_break' | 'long_break';

/**
 * One finished (fully or partially) interval. Breaks are not counted towards
 * focus statistics, but are stored so that the timeline can show them.
 */
export type Session = {
  id: string;
  categoryId: string;
  startedAt: number;
  endedAt: number;
  actualDurationSec: number;
  plannedDurationSec: number;
  status: SessionStatus;
  phase: SessionPhase;
  /** `YYYY-MM-DD`, local time, denormalized for fast calendar queries. */
  dateKey: string;
};

export type SessionWithCategory = Session & {
  categoryName: string;
  categoryColorHex: string;
  categoryDeleted: boolean;
};

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  completed: 'Полный',
  partial: 'Частичный',
};

export const SESSION_PHASE_LABELS: Record<SessionPhase, string> = {
  focus: 'Фокус',
  short_break: 'Короткий перерыв',
  long_break: 'Длинный перерыв',
};

export function isFocusSession(session: Pick<Session, 'phase'>): boolean {
  return session.phase === 'focus';
}

export function createSession(params: {
  categoryId: string;
  startedAt: number;
  endedAt: number;
  actualDurationSec: number;
  plannedDurationSec: number;
  status: SessionStatus;
  phase?: SessionPhase;
}): Session {
  return {
    id: createId(),
    categoryId: params.categoryId,
    startedAt: params.startedAt,
    endedAt: params.endedAt,
    actualDurationSec: Math.max(0, Math.round(params.actualDurationSec)),
    plannedDurationSec: Math.max(0, Math.round(params.plannedDurationSec)),
    status: params.status,
    phase: params.phase ?? 'focus',
    dateKey: toDateKey(new Date(params.startedAt)),
  };
}
