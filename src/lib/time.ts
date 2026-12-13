/** Russian plural helper: pluralize(3, ['минута', 'минуты', 'минут']) => 'минуты' */
export function pluralize(count: number, forms: readonly [string, string, string]): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;
  if (abs > 10 && abs < 20) {
    return forms[2];
  }
  if (lastDigit === 1) {
    return forms[0];
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return forms[1];
  }
  return forms[2];
}

/**
 * Countdown clock, `MM:SS`. Rounds up so that a freshly started 25 minute
 * timer reads `25:00` and only reaches `00:00` when the interval is over.
 */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** `2 ч 15 мин`, `43 мин`, `< 1 мин` */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  if (safe === 0) {
    return '0 мин';
  }
  if (safe < 60) {
    return '< 1 мин';
  }
  const hours = Math.floor(safe / 3600);
  const minutes = Math.round((safe % 3600) / 60);
  if (hours === 0) {
    return `${minutes} мин`;
  }
  if (minutes === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${minutes} мин`;
}

/** `43 мин` — always rounded to whole minutes, minimum 1. */
export function formatMinutes(totalSeconds: number): string {
  const minutes = Math.max(1, Math.round(totalSeconds / 60));
  return `${minutes} мин`;
}

/** `14:05` in local time. */
export function formatTimeOfDay(timestamp: number): string {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** `14:05 – 14:48` */
export function formatTimeRange(startedAt: number, endedAt: number): string {
  return `${formatTimeOfDay(startedAt)} – ${formatTimeOfDay(endedAt)}`;
}

export function minutesToSeconds(minutes: number): number {
  return Math.round(minutes * 60);
}

export function secondsToMinutes(seconds: number): number {
  return Math.round(seconds / 60);
}
