import type { CalendarLabels, CalendarLayout } from './types';

/** Default grid dimensions, in pixels. */
export const DEFAULT_LAYOUT: Readonly<CalendarLayout> = Object.freeze({
    resourceColumnWidth: 156,
    dayColumnWidth: 120,
    headerHeight: 52,
    rowHeight: 52,
    eventGap: 2,
    minEventWidth: 24,
});

/** Default (English) user-facing strings. */
export const DEFAULT_LABELS: Readonly<CalendarLabels> = Object.freeze({
    resources: 'Resources',
    legend: 'Legend',
    today: 'Today',
    previous: 'Previous',
    next: 'Next',
    startDate: 'Start date',
    endDate: 'End date',
    empty: 'No resources to display.',
    closed: 'Closed',
});

/** Background of an event when neither a resolver nor `event.color` answers. */
export const DEFAULT_EVENT_COLOR = '#64748b';

/** Days moved by the toolbar's previous/next buttons. */
export const DEFAULT_SHIFT_DAYS = 7;

/** Length, in days, of the range selected by "Today". */
export const DEFAULT_TODAY_SPAN = 45;

/** Days shown before today when "Today" is pressed. */
export const DEFAULT_TODAY_LEAD_DAYS = 3;

/**
 * Upper bound on rendered day columns. A mistyped year (e.g. `20260`) would
 * otherwise create millions of cells and freeze the page.
 */
export const MAX_TIMELINE_DAYS = 3660;

/** How often the "now" marker moves, in milliseconds. */
export const NOW_TICK_MS = 60_000;

/** Milliseconds in a 24-hour day. Only used for whole-date arithmetic in UTC. */
export const MS_PER_DAY = 86_400_000;
