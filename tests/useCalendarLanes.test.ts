import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import {
    computeResourceOffsets,
    packLanes,
    useCalendarLanes,
} from '../src/composables/useCalendarLanes';
import type { CalendarEvent, CalendarResource } from '../src/types';
import { makeEvent, makeResource } from './fixtures';

const resources = [makeResource(1), makeResource(2)];

function at(day: number, hour: number): string {
    return new Date(2026, 0, day, hour).toISOString();
}

describe('packLanes', () => {
    it('gives every resource one lane when it has no events', () => {
        const { eventLane, resourceLanes } = packLanes(resources, []);

        expect(eventLane.size).toBe(0);
        expect(resourceLanes.get('resource-1')).toBe(1);
        expect(resourceLanes.get('resource-2')).toBe(1);
    });

    it('keeps sequential events in one lane', () => {
        const events = [
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(5, 12) }),
            makeEvent(2, { startsAt: at(5, 12), endsAt: at(5, 15) }),
        ];
        const { eventLane, resourceLanes } = packLanes(resources, events);

        expect(eventLane.get('event-1')).toBe(0);
        expect(eventLane.get('event-2')).toBe(0);
        expect(resourceLanes.get('resource-1')).toBe(1);
    });

    it('splits overlapping events into lanes and reuses freed lanes', () => {
        const events = [
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(7, 9) }),
            makeEvent(2, { startsAt: at(6, 9), endsAt: at(6, 18) }),
            makeEvent(3, { startsAt: at(6, 10), endsAt: at(8, 10) }),
            makeEvent(4, { startsAt: at(6, 20), endsAt: at(6, 22) }),
        ];
        const { eventLane, resourceLanes } = packLanes(resources, events);

        expect(eventLane.get('event-1')).toBe(0);
        expect(eventLane.get('event-2')).toBe(1);
        expect(eventLane.get('event-3')).toBe(2);
        expect(eventLane.get('event-4')).toBe(1);
        expect(resourceLanes.get('resource-1')).toBe(3);
    });

    it('is independent of input order', () => {
        const events = [
            makeEvent(3, { startsAt: at(6, 10), endsAt: at(8, 10) }),
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(7, 9) }),
            makeEvent(2, { startsAt: at(6, 9), endsAt: at(6, 18) }),
        ];
        const { eventLane } = packLanes(resources, events);

        expect(eventLane.get('event-1')).toBe(0);
        expect(eventLane.get('event-2')).toBe(1);
        expect(eventLane.get('event-3')).toBe(2);
    });

    it('packs per resource', () => {
        const events = [
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(5, 18) }),
            makeEvent(2, {
                resourceId: 'resource-2',
                startsAt: at(5, 9),
                endsAt: at(5, 18),
            }),
        ];
        const { eventLane, resourceLanes } = packLanes(resources, events);

        expect(eventLane.get('event-1')).toBe(0);
        expect(eventLane.get('event-2')).toBe(0);
        expect(resourceLanes.get('resource-2')).toBe(1);
    });

    it('stacks identical zero-length events instead of hiding them', () => {
        const events = [
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(5, 9) }),
            makeEvent(2, { startsAt: at(5, 9), endsAt: at(5, 9) }),
        ];
        const { resourceLanes } = packLanes(resources, events);

        expect(resourceLanes.get('resource-1')).toBe(2);
    });

    it('treats an end before the start as an instant', () => {
        const events = [
            makeEvent(1, { startsAt: at(5, 12), endsAt: at(5, 9) }),
            makeEvent(2, { startsAt: at(5, 13), endsAt: at(5, 14) }),
        ];
        const { resourceLanes } = packLanes(resources, events);

        expect(resourceLanes.get('resource-1')).toBe(1);
    });

    it('ignores unknown resources and invalid dates', () => {
        const events = [
            makeEvent(1, { resourceId: 'missing' }),
            makeEvent(2, { startsAt: 'nope' }),
            makeEvent(3, { endsAt: 'nope' }),
        ];
        const { eventLane } = packLanes(resources, events);

        expect(eventLane.size).toBe(0);
    });

    it('accepts Date instances', () => {
        const events = [
            makeEvent(1, {
                startsAt: new Date(2026, 0, 5, 9),
                endsAt: new Date(2026, 0, 5, 17),
            }),
        ];

        expect(packLanes(resources, events).eventLane.get('event-1')).toBe(0);
    });

    it('handles many simultaneous events', () => {
        const events = Array.from({ length: 250 }, (_, index) =>
            makeEvent(index, { startsAt: at(5, 9), endsAt: at(6, 9) }),
        );
        const { eventLane, resourceLanes } = packLanes(resources, events);

        expect(resourceLanes.get('resource-1')).toBe(250);
        expect(new Set(eventLane.values()).size).toBe(250);
    });
});

describe('computeResourceOffsets', () => {
    it('accumulates row heights in resource order', () => {
        const lanes = new Map([
            ['resource-1', 3],
            ['resource-2', 1],
        ]);
        const offsets = computeResourceOffsets(resources, lanes, 50);

        expect(offsets.map.get('resource-1')).toBe(0);
        expect(offsets.map.get('resource-2')).toBe(150);
        expect(offsets.total).toBe(200);
    });

    it('defaults missing resources to one lane', () => {
        const offsets = computeResourceOffsets(resources, new Map(), 40);

        expect(offsets.total).toBe(80);
    });

    it('is empty without resources', () => {
        const offsets = computeResourceOffsets([], new Map(), 40);

        expect(offsets.map.size).toBe(0);
        expect(offsets.total).toBe(0);
    });
});

describe('useCalendarLanes', () => {
    it('recomputes when inputs change', () => {
        const resourceList = ref<CalendarResource[]>([makeResource(1)]);
        const eventList = ref<CalendarEvent[]>([]);
        const rowHeight = ref(40);
        const { laneAssignment, resourceTopOffsets } = useCalendarLanes(
            resourceList,
            eventList,
            rowHeight,
        );

        expect(resourceTopOffsets.value.total).toBe(40);

        eventList.value = [
            makeEvent(1, { startsAt: at(5, 9), endsAt: at(5, 18) }),
            makeEvent(2, { startsAt: at(5, 10), endsAt: at(5, 11) }),
        ];

        expect(laneAssignment.value.resourceLanes.get('resource-1')).toBe(2);
        expect(resourceTopOffsets.value.total).toBe(80);

        rowHeight.value = 30;

        expect(resourceTopOffsets.value.total).toBe(60);

        resourceList.value = [makeResource(1), makeResource(2)];

        expect(resourceTopOffsets.value.map.get('resource-2')).toBe(60);
        expect(resourceTopOffsets.value.total).toBe(90);
    });

    it('accepts getters', () => {
        const { resourceTopOffsets } = useCalendarLanes(
            () => resources,
            () => [],
            () => 10,
        );

        expect(resourceTopOffsets.value.total).toBe(20);
    });
});
