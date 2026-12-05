import { computed, toValue } from 'vue';
import type { MaybeRefOrGetter } from 'vue';
import { DEFAULT_EVENT_COLOR } from '../constants';
import type {
    CalendarEvent,
    CalendarEventBox,
    CalendarFilters,
    CalendarLayout,
    EventColorResolver,
    LaneAssignment,
    ResourceOffsets,
} from '../types';
import { dayOffset, resolveRange, textColor, toTimestamp } from '../utils';

export interface UseEventStylingOptions<TEvent extends CalendarEvent> {
    filters: MaybeRefOrGetter<CalendarFilters>;
    layout: MaybeRefOrGetter<CalendarLayout>;
    laneAssignment: MaybeRefOrGetter<LaneAssignment>;
    resourceTopOffsets: MaybeRefOrGetter<ResourceOffsets>;
    /** Custom colour lookup; falls back to `event.color`, then {@link DEFAULT_EVENT_COLOR}. */
    eventColor?: EventColorResolver<TEvent>;
}

/** Inline style of a positioned event box. */
export interface CalendarEventStyle {
    left: string;
    top: string;
    width: string;
    height: string;
    backgroundColor: string;
    color: string;
}

export interface UseEventStylingReturn<TEvent extends CalendarEvent> {
    /** Resolved background colour of an event. */
    eventColor: (event: TEvent) => string;
    /** Pixel box of an event, or `null` when it lies outside the range or has invalid dates. */
    eventBox: (event: TEvent) => CalendarEventBox | null;
    /** Ready-to-bind inline style, or `null` when the event is not visible. */
    eventStyle: (event: TEvent) => CalendarEventStyle | null;
}

/** Positions and colours event boxes on the grid. */
export function useEventStyling<TEvent extends CalendarEvent>(
    options: UseEventStylingOptions<TEvent>,
): UseEventStylingReturn<TEvent> {
    const range = computed(() => {
        const filters = toValue(options.filters);

        return resolveRange(filters.start, filters.end);
    });

    function eventColor(event: TEvent): string {
        const candidates = [options.eventColor?.(event), event.color];

        return (
            candidates.find(
                (color): color is string =>
                    typeof color === 'string' && color !== '',
            ) ?? DEFAULT_EVENT_COLOR
        );
    }

    function eventBox(event: TEvent): CalendarEventBox | null {
        const visible = range.value;
        const start = toTimestamp(event.startsAt);
        const end = Math.max(toTimestamp(event.endsAt), start);

        if (visible === null || Number.isNaN(end)) {
            return null;
        }

        const rangeStart = visible.start.getTime();
        const rangeEnd = visible.endExclusive.getTime();

        if (start >= rangeEnd || Math.max(end, start + 1) <= rangeStart) {
            return null;
        }

        const layout = toValue(options.layout);
        const startColumn = dayOffset(
            Math.max(start, rangeStart),
            visible.start,
        );
        const endColumn = dayOffset(Math.min(end, rangeEnd), visible.start);
        const resourceTop =
            toValue(options.resourceTopOffsets).map.get(event.resourceId) ?? 0;
        const lane =
            toValue(options.laneAssignment).eventLane.get(event.id) ?? 0;

        return {
            left:
                layout.resourceColumnWidth +
                startColumn * layout.dayColumnWidth,
            top: resourceTop + lane * layout.rowHeight + layout.eventGap,
            width: Math.max(
                (endColumn - startColumn) * layout.dayColumnWidth,
                layout.minEventWidth,
            ),
            height: Math.max(layout.rowHeight - layout.eventGap * 2, 0),
            clippedStart: start < rangeStart,
            clippedEnd: end > rangeEnd,
        };
    }

    function eventStyle(event: TEvent): CalendarEventStyle | null {
        const box = eventBox(event);

        if (box === null) {
            return null;
        }

        const background = eventColor(event);

        return {
            left: `${box.left}px`,
            top: `${box.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
            backgroundColor: background,
            color: textColor(background),
        };
    }

    return { eventColor, eventBox, eventStyle };
}
