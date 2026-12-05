import { MAX_TIMELINE_DAYS, MS_PER_DAY } from './constants';
import type {
    CalendarDateTime,
    CalendarEvent,
    CalendarFormatters,
} from './types';

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const HEX_COLOR_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Formats a date as `YYYY-MM-DD` in local time (the `<input type="date">` format). */
export function toDateInput(value: Date): string {
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');

    return `${value.getFullYear()}-${month}-${day}`;
}

/**
 * Parses a `YYYY-MM-DD` string into local midnight. Returns `null` for
 * malformed or impossible dates such as `2025-02-30`.
 */
export function parseDateInput(value: string): Date | null {
    const match = DATE_INPUT_PATTERN.exec(value);

    if (match === null) {
        return null;
    }

    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(year, monthIndex, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== monthIndex ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

/** Local midnight of the given instant. */
export function startOfDay(value: Date): Date {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);

    return date;
}

/** Adds calendar days in local time; DST-safe because it never adds raw milliseconds. */
export function addDays(value: Date, days: number): Date {
    const date = new Date(value);
    date.setDate(date.getDate() + days);

    return date;
}

/** Moves a `YYYY-MM-DD` string by whole days. Malformed input is returned as is. */
export function shiftDateString(value: string, days: number): string {
    const date = parseDateInput(value);

    return date === null ? value : toDateInput(addDays(date, days));
}

/** Whole calendar days from `from` to `to`, ignoring time of day and DST. */
export function calendarDaysBetween(from: Date, to: Date): number {
    const fromUtc = Date.UTC(
        from.getFullYear(),
        from.getMonth(),
        from.getDate(),
    );
    const toUtc = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());

    return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/** True when both instants fall on the same local calendar day. */
export function isSameDay(a: Date, b: Date): boolean {
    return calendarDaysBetween(a, b) === 0;
}

/** True on Saturdays and Sundays. */
export function isWeekend(date: Date): boolean {
    const day = date.getDay();

    return day === 0 || day === 6;
}

/** Epoch milliseconds of a date-time value, or `NaN` when it cannot be parsed. */
export function toTimestamp(value: CalendarDateTime): number {
    return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * Fraction (0 to <1) of the local day elapsed at `value`. Uses the real length
 * of that day, so 23- and 25-hour DST days stay proportional.
 */
export function dayFraction(value: Date): number {
    const dayStart = startOfDay(value);
    const dayLength = addDays(dayStart, 1).getTime() - dayStart.getTime();

    return (value.getTime() - dayStart.getTime()) / dayLength;
}

/**
 * Position of an instant measured in day columns from `rangeStart` (local
 * midnight = column 0). Whole days and the intra-day fraction are computed
 * separately so DST transitions never shift a box off its column.
 */
export function dayOffset(value: Date | number, rangeStart: Date): number {
    const date = new Date(value);

    return calendarDaysBetween(rangeStart, date) + dayFraction(date);
}

/**
 * Converts an inclusive `YYYY-MM-DD` range into `[start, endExclusive)` local
 * midnights. Returns `null` for malformed input or an inverted range.
 */
export function resolveRange(
    start: string,
    end: string,
): { start: Date; endExclusive: Date } | null {
    const first = parseDateInput(start);
    const last = parseDateInput(end);

    if (first === null || last === null || last < first) {
        return null;
    }

    return { start: first, endExclusive: addDays(last, 1) };
}

/**
 * Every local day from `start` to `end` (inclusive, `YYYY-MM-DD`). Returns an
 * empty list for malformed input or an inverted range, and stops after
 * `maxDays` columns.
 */
export function buildTimeline(
    start: string,
    end: string,
    maxDays: number = MAX_TIMELINE_DAYS,
): Date[] {
    const first = parseDateInput(start);
    const last = parseDateInput(end);

    if (first === null || last === null) {
        return [];
    }

    const count = Math.min(calendarDaysBetween(first, last) + 1, maxDays);
    const dates: Date[] = [];

    for (let index = 0; index < count; index++) {
        dates.push(addDays(first, index));
    }

    return dates;
}

/**
 * True when the event intersects the half-open interval `[from, to)`. A
 * zero-length event counts as a 1 ms instant, so it still shows up.
 */
export function overlapsInterval(
    event: Pick<CalendarEvent, 'startsAt' | 'endsAt'>,
    from: Date,
    to: Date,
): boolean {
    const start = toTimestamp(event.startsAt);
    const end = toTimestamp(event.endsAt);

    if (Number.isNaN(start) || Number.isNaN(end)) {
        return false;
    }

    const effectiveEnd = Math.max(end, start + 1);

    return start < to.getTime() && effectiveEnd > from.getTime();
}

/** True when the event intersects the local calendar day containing `day`. */
export function overlapsDay(
    event: Pick<CalendarEvent, 'startsAt' | 'endsAt'>,
    day: Date,
): boolean {
    const dayStart = startOfDay(day);

    return overlapsInterval(event, dayStart, addDays(dayStart, 1));
}

/** Title and subtitle joined with a middle dot. */
export function eventLabel(
    event: Pick<CalendarEvent, 'title' | 'subtitle'>,
): string {
    return [event.title, event.subtitle]
        .filter(
            (part): part is string => typeof part === 'string' && part !== '',
        )
        .join(' · ');
}

/** Expands `#abc` / `abc` / `#aabbcc` to `[r, g, b]`, or `null` when not a hex colour. */
export function parseHexColor(color: string): [number, number, number] | null {
    const digits = HEX_COLOR_PATTERN.exec(color.trim())?.[1];

    if (digits === undefined) {
        return null;
    }

    const hex =
        digits.length === 3
            ? digits
                  .split('')
                  .map((digit) => digit + digit)
                  .join('')
            : digits;

    return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
    ];
}

/** True when a hex colour is dark enough to need light text. Non-hex input returns `false`. */
export function isDark(color: string): boolean {
    const rgb = parseHexColor(color);

    if (rgb === null) {
        return false;
    }

    const [red, green, blue] = rgb;
    const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

    return luminance < 0.6;
}

/** Readable foreground colour for the given background. */
export function textColor(background: string): string {
    return isDark(background) ? '#ffffff' : '#0f172a';
}

/** `Intl`-based formatters for the given BCP 47 locale (runtime default when omitted). */
export function createFormatters(locale?: string): CalendarFormatters {
    const day = new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
    });
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const time = new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });

    return {
        day: (date) => day.format(date),
        weekday: (date) => weekday.format(date),
        time: (date) => time.format(date),
    };
}
