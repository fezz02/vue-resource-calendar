/**
 * A row of the timeline: anything that can be booked (a room, a machine, a
 * person, a desk, ...).
 */
export interface CalendarResource {
    /** Unique, stable identifier. Events reference it through `resourceId`. */
    id: string;
    /** Primary label shown in the resource column. */
    name: string;
    /** Optional secondary line shown under the name. */
    description?: string | null;
    /** Optional accent colour, rendered as a stripe on the resource cell. */
    color?: string | null;
}

/** A value the calendar can turn into an instant: an ISO-8601 string or a `Date`. */
export type CalendarDateTime = string | Date;

/** A booking placed on a resource row. */
export interface CalendarEvent {
    /** Unique, stable identifier. */
    id: string;
    /** The `id` of the resource the event belongs to. */
    resourceId: string;
    /** Primary label. */
    title: string;
    /** Optional secondary label, joined to the title with a middle dot. */
    subtitle?: string | null;
    /** Start instant. Strings are parsed with `new Date(value)`. */
    startsAt: CalendarDateTime;
    /** End instant (exclusive). Strings are parsed with `new Date(value)`. */
    endsAt: CalendarDateTime;
    /** Fallback background colour when no `eventColor` resolver answers. */
    color?: string | null;
}

/** The visible range, as inclusive `YYYY-MM-DD` dates in local time. */
// A type alias (not an interface) so it stays assignable to index-signature
// shapes such as query-string or router payload types.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type CalendarFilters = {
    start: string;
    end: string;
};

/** Pixel dimensions of the grid. */
export interface CalendarLayout {
    /** Width of the sticky resource column. */
    resourceColumnWidth: number;
    /** Width of a single day column. */
    dayColumnWidth: number;
    /** Height of the day header row. */
    headerHeight: number;
    /** Height of one lane. A resource row is `lanes * rowHeight` tall. */
    rowHeight: number;
    /** Vertical gap between an event box and its lane edges. */
    eventGap: number;
    /** Minimum rendered width of an event box, so short events stay clickable. */
    minEventWidth: number;
}

/** One swatch of the legend. */
export interface CalendarLegendItem {
    label: string;
    color: string;
}

/** Every user-facing string the calendar renders. */
export interface CalendarLabels {
    /** Header of the resource column. */
    resources: string;
    /** Title of the legend. */
    legend: string;
    /** "Jump to today" button. */
    today: string;
    /** Accessible label of the "previous range" button. */
    previous: string;
    /** Accessible label of the "next range" button. */
    next: string;
    /** Accessible label of the start date input. */
    startDate: string;
    /** Accessible label of the end date input. */
    endDate: string;
    /** Shown when there are no resources. */
    empty: string;
    /** Tooltip of a closed day. */
    closed: string;
}

/** Date formatting functions used by the grid. */
export interface CalendarFormatters {
    /** Day header and range label, e.g. "05 Mar". */
    day: (date: Date) => string;
    /** Weekday line of the day header, e.g. "Thu". */
    weekday: (date: Date) => string;
    /** Event start/end times and the "now" marker, e.g. "09:30". */
    time: (date: Date) => string;
}

/** Result of packing events into non-overlapping lanes. */
export interface LaneAssignment {
    /** Event id to zero-based lane index within its resource. */
    eventLane: Map<string, number>;
    /** Resource id to number of lanes (always at least 1). */
    resourceLanes: Map<string, number>;
}

/** Vertical offset of every resource row. */
export interface ResourceOffsets {
    /** Resource id to top offset in pixels. */
    map: Map<string, number>;
    /** Total height of all rows in pixels. */
    total: number;
}

/** Absolute position of an event box inside the grid, in pixels. */
export interface CalendarEventBox {
    left: number;
    top: number;
    width: number;
    height: number;
    /** The event starts before the visible range. */
    clippedStart: boolean;
    /** The event ends after the visible range. */
    clippedEnd: boolean;
}

/** Picks the background colour of an event; return nothing to fall back. */
export type EventColorResolver<TEvent extends CalendarEvent> = (
    event: TEvent,
) => string | null | undefined;

/** Scope of `ResourceCalendar`'s `toolbar` slot. */
export interface CalendarToolbarSlotProps {
    filters: CalendarFilters;
    /** Formatted "first – last" day of the range. */
    rangeLabel: string;
    apply: () => void;
    setRange: (next: CalendarFilters) => void;
    shiftRange: (days: number) => void;
    jumpToToday: () => void;
}

/** Scope of `ResourceCalendar`'s `resource` slot. */
export interface CalendarResourceSlotProps<TResource extends CalendarResource> {
    resource: TResource;
    /** Number of lanes the row currently uses. */
    lanes: number;
}

/** Scope of `ResourceCalendar`'s `day-header` slot. */
export interface CalendarDaySlotProps {
    date: Date;
    index: number;
    isToday: boolean;
    isWeekend: boolean;
    isClosed: boolean;
}

/** Scope of `ResourceCalendar`'s `event` slot. */
export interface CalendarEventSlotProps<TEvent extends CalendarEvent> {
    event: TEvent;
    /** Title and subtitle joined with a middle dot. */
    label: string;
    /** Resolved background colour. */
    color: string;
    /** Readable foreground colour for `color`. */
    textColor: string;
    startTime: string;
    endTime: string;
    selected: boolean;
}

/** Tells whether a day should be rendered as closed (hatched). */
export type DateClosedResolver = (date: Date) => boolean;
