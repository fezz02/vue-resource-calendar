import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { useCalendarLanes } from '../src/composables/useCalendarLanes';
import { useEventStyling } from '../src/composables/useEventStyling';
import { DEFAULT_EVENT_COLOR, DEFAULT_LAYOUT } from '../src/constants';
import type {
    CalendarEvent,
    CalendarFilters,
    CalendarLayout,
    EventColorResolver,
} from '../src/types';
import { makeEvent, makeResource } from './fixtures';

const layout: CalendarLayout = {
    ...DEFAULT_LAYOUT,
    resourceColumnWidth: 100,
    dayColumnWidth: 240,
    rowHeight: 40,
    eventGap: 2,
    minEventWidth: 20,
};

function setup(
    events: CalendarEvent[],
    filters: CalendarFilters = { start: '2026-01-05', end: '2026-01-11' },
    eventColor?: EventColorResolver<CalendarEvent>,
) {
    const resources = [makeResource(1), makeResource(2)];
    const filterRef = ref(filters);
    const { laneAssignment, resourceTopOffsets } = useCalendarLanes(
        resources,
        events,
        layout.rowHeight,
    );
    const styling = useEventStyling<CalendarEvent>({
        filters: filterRef,
        layout,
        laneAssignment,
        resourceTopOffsets,
        eventColor,
    });

    return { ...styling, filterRef };
}

function local(day: number, hour = 0, month = 0): string {
    return new Date(2026, month, day, hour).toISOString();
}

describe('useEventStyling', () => {
    it('positions an event by day and hour', () => {
        const event = makeEvent(1, {
            startsAt: local(6, 6),
            endsAt: local(6, 18),
        });
        const { eventBox } = setup([event]);

        expect(eventBox(event)).toEqual({
            left: 100 + 1.25 * 240,
            top: 2,
            width: 120,
            height: 36,
            clippedStart: false,
            clippedEnd: false,
        });
    });

    it('places a second resource and lane below the first', () => {
        const first = makeEvent(1, { startsAt: local(5, 0), endsAt: local(7) });
        const second = makeEvent(2, {
            startsAt: local(6, 0),
            endsAt: local(8),
        });
        const other = makeEvent(3, {
            resourceId: 'resource-2',
            startsAt: local(5),
            endsAt: local(6),
        });
        const { eventBox } = setup([first, second, other]);

        expect(eventBox(second)?.top).toBe(40 + 2);
        expect(eventBox(other)?.top).toBe(80 + 2);
    });

    it('clips events to the visible range', () => {
        const event = makeEvent(1, {
            startsAt: local(1),
            endsAt: local(20),
        });
        const box = setup([event]).eventBox(event);

        expect(box?.left).toBe(100);
        expect(box?.width).toBe(7 * 240);
        expect(box?.clippedStart).toBe(true);
        expect(box?.clippedEnd).toBe(true);
    });

    it('enforces a minimum width', () => {
        const event = makeEvent(1, {
            startsAt: local(6, 9),
            endsAt: local(6, 9),
        });

        expect(setup([event]).eventBox(event)?.width).toBe(20);
    });

    it('returns null outside the range or with invalid dates', () => {
        const before = makeEvent(1, { startsAt: local(1), endsAt: local(5) });
        const after = makeEvent(2, { startsAt: local(12), endsAt: local(13) });
        const invalidStart = makeEvent(3, { startsAt: 'nope' });
        const invalidEnd = makeEvent(4, { endsAt: 'nope' });
        const { eventBox, eventStyle } = setup([]);

        expect(eventBox(before)).toBeNull();
        expect(eventBox(after)).toBeNull();
        expect(eventBox(invalidStart)).toBeNull();
        expect(eventBox(invalidEnd)).toBeNull();
        expect(eventStyle(after)).toBeNull();
    });

    it('returns null when the range is invalid', () => {
        const event = makeEvent(1, { startsAt: local(6), endsAt: local(7) });
        const { eventBox } = setup([event], {
            start: '2026-01-10',
            end: '2026-01-01',
        });

        expect(eventBox(event)).toBeNull();
    });

    it('falls back to lane 0 and top 0 for unpacked events', () => {
        const event = makeEvent(9, {
            resourceId: 'unknown',
            startsAt: local(6),
            endsAt: local(7),
        });

        expect(setup([]).eventBox(event)?.top).toBe(2);
    });

    it('keeps column widths exact across the DST change', () => {
        const event = makeEvent(1, {
            startsAt: local(8, 0, 2),
            endsAt: local(9, 0, 2),
        });
        const box = setup([event], {
            start: '2026-03-07',
            end: '2026-03-10',
        }).eventBox(event);

        expect(box?.left).toBe(100 + 240);
        expect(box?.width).toBe(240);
    });

    it('resolves colours: resolver, then event colour, then default', () => {
        const resolver: EventColorResolver<CalendarEvent> = (event) =>
            event.id === 'event-1' ? '#111111' : undefined;
        const { eventColor } = setup([], undefined, resolver);

        expect(eventColor(makeEvent(1, { color: '#222222' }))).toBe('#111111');
        expect(eventColor(makeEvent(2, { color: '#222222' }))).toBe('#222222');
        expect(eventColor(makeEvent(3, { color: '' }))).toBe(
            DEFAULT_EVENT_COLOR,
        );
        expect(setup([]).eventColor(makeEvent(4))).toBe(DEFAULT_EVENT_COLOR);
    });

    it('builds a CSS style with a readable text colour', () => {
        const event = makeEvent(1, {
            startsAt: local(5, 0),
            endsAt: local(6, 0),
            color: '#000000',
        });
        const style = setup([event]).eventStyle(event);

        expect(style).toEqual({
            left: '100px',
            top: '2px',
            width: '240px',
            height: '36px',
            backgroundColor: '#000000',
            color: '#ffffff',
        });
    });

    it('follows filter changes', () => {
        const event = makeEvent(1, { startsAt: local(6), endsAt: local(7) });
        const { eventBox, filterRef } = setup([event]);

        filterRef.value = { start: '2026-01-06', end: '2026-01-07' };

        expect(eventBox(event)?.left).toBe(100);
    });
});
