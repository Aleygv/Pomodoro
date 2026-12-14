const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

/** Local-time `YYYY-MM-DD` key used for fast calendar lookups. */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parses `YYYY-MM-DD` into a local Date at midnight. */
export function fromDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = startOfDay(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function isSameDateKey(a: string | null | undefined, b: string | null | undefined): boolean {
  return !!a && !!b && a === b;
}

export function isToday(dateKey: string): boolean {
  return dateKey === toDateKey(new Date());
}

/** Inclusive range of date keys covering the given month. */
export function monthDateKeyRange(date: Date): { startKey: string; endKey: string } {
  return {
    startKey: toDateKey(startOfMonth(date)),
    endKey: toDateKey(endOfMonth(date)),
  };
}

/** `Декабрь 2026` */
export function formatMonthTitle(date: Date): string {
  return `${MONTHS_NOMINATIVE[date.getMonth()]} ${date.getFullYear()}`;
}

/** `14 декабря` */
export function formatDayTitle(dateKey: string): string {
  const date = fromDateKey(dateKey);
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
}

/** `14 декабря 2026` */
export function formatDayTitleWithYear(dateKey: string): string {
  const date = fromDateKey(dateKey);
  return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}`;
}

/** `пн, 14 декабря` */
export function formatDayTitleWithWeekday(dateKey: string): string {
  const date = fromDateKey(dateKey);
  const weekday = WEEKDAYS_SHORT[(date.getDay() + 6) % 7].toLowerCase();
  return `${weekday}, ${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
}

/**
 * Month grid, weeks start on Monday. Cells outside the month are included so
 * the grid always stays rectangular (6 rows × 7 columns).
 */
export function buildMonthGrid(date: Date): Date[] {
  const first = startOfMonth(date);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const gridStart = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: Date): Date {
  const start = startOfDay(date);
  const offset = (start.getDay() + 6) % 7;
  return addDays(start, -offset);
}

/** Seven days of the week containing `date`, Monday first. */
export function buildWeek(date: Date): Date[] {
  const start = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function weekDateKeyRange(date: Date): { startKey: string; endKey: string } {
  const start = startOfWeek(date);
  return { startKey: toDateKey(start), endKey: toDateKey(addDays(start, 6)) };
}

/**
 * Calendar-style year grid: columns are weeks (Monday first), rows are
 * weekdays. Always starts on the Monday on or before 1 January and ends on the
 * Sunday on or after 31 December, so the first and last weeks may include a few
 * days of the neighbouring years.
 */
export function buildYearWeeks(year: number): Date[][] {
  const first = new Date(year, 0, 1);
  const last = new Date(year, 11, 31);
  const gridStart = startOfWeek(first);

  const weeks: Date[][] = [];
  let cursor = gridStart;
  while (cursor.getTime() <= last.getTime()) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(cursor, index)));
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

/** Month names placed at the week where the month starts. */
export function yearMonthLabels(year: number): { weekIndex: number; label: string }[] {
  const weeks = buildYearWeeks(year);
  const labels: { weekIndex: number; label: string }[] = [];

  for (let month = 0; month < 12; month += 1) {
    const firstOfMonth = new Date(year, month, 1);
    const weekIndex = weeks.findIndex((week) =>
      week.some((day) => toDateKey(day) === toDateKey(firstOfMonth))
    );
    if (weekIndex >= 0) {
      labels.push({ weekIndex, label: MONTHS_NOMINATIVE[month].slice(0, 3) });
    }
  }
  return labels;
}

export function yearDateKeyRange(year: number): { startKey: string; endKey: string } {
  return { startKey: toDateKey(new Date(year, 0, 1)), endKey: toDateKey(new Date(year, 11, 31)) };
}

/** `14 – 20 декабря` */
export function formatWeekRange(date: Date): string {
  const days = buildWeek(date);
  const start = days[0];
  const end = days[6];
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} ${MONTHS_GENITIVE[end.getMonth()]}`;
  }
  return `${start.getDate()} ${MONTHS_GENITIVE[start.getMonth()]} – ${end.getDate()} ${
    MONTHS_GENITIVE[end.getMonth()]
  }`;
}

/** `пн` — short weekday for a date. */
export function weekdayShort(date: Date): string {
  return WEEKDAYS_SHORT[(date.getDay() + 6) % 7];
}

/** `2026` */
export function formatYearTitle(year: number): string {
  return String(year);
}
