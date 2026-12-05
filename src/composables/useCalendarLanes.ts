import { computed, toValue } from 'vue';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import type {
    CalendarEvent,
    CalendarResource,
    LaneAssignment,
    ResourceOffsets,
} from '../types';
import { toTimestamp } from '../utils';

interface TimedEvent {
    id: string;
    start: number;
    end: number;
}

/**
 * Packs each resource's events into the fewest lanes such that events in the
 * same lane never overlap (greedy interval colouring, optimal when events are
 * visited by start time). Events with an unknown resource or an unparsable
 * date are ignored; zero-length events occupy 1 ms so they never stack.
 */
export function packLanes(
    resources: readonly Pick<CalendarResource, 'id'>[],
    events: readonly Pick<
        CalendarEvent,
        'id' | 'resourceId' | 'startsAt' | 'endsAt'
    >[],
): LaneAssignment {
    const eventLane = new Map<string, number>();
    const resourceLanes = new Map<string, number>();
    const grouped = new Map<string, TimedEvent[]>();

    for (const resource of resources) {
        resourceLanes.set(resource.id, 1);
        grouped.set(resource.id, []);
    }

    for (const event of events) {
        const bucket = grouped.get(event.resourceId);
        const start = toTimestamp(event.startsAt);
        const end = toTimestamp(event.endsAt);

        if (bucket === undefined || Number.isNaN(start) || Number.isNaN(end)) {
            continue;
        }

        bucket.push({ id: event.id, start, end: Math.max(end, start + 1) });
    }

    for (const [resourceId, bucket] of grouped) {
        bucket.sort((a, b) => a.start - b.start || a.end - b.end);
        const laneEnds: number[] = [];

        for (const event of bucket) {
            let lane = laneEnds.findIndex((laneEnd) => laneEnd <= event.start);

            if (lane === -1) {
                lane = laneEnds.length;
            }

            laneEnds[lane] = event.end;
            eventLane.set(event.id, lane);
        }

        resourceLanes.set(resourceId, Math.max(1, laneEnds.length));
    }

    return { eventLane, resourceLanes };
}

/** Cumulative top offset of each resource row, given its lane count. */
export function computeResourceOffsets(
    resources: readonly Pick<CalendarResource, 'id'>[],
    resourceLanes: ReadonlyMap<string, number>,
    rowHeight: number,
): ResourceOffsets {
    const map = new Map<string, number>();
    let total = 0;

    for (const resource of resources) {
        map.set(resource.id, total);
        total += (resourceLanes.get(resource.id) ?? 1) * rowHeight;
    }

    return { map, total };
}

export interface UseCalendarLanesReturn {
    laneAssignment: ComputedRef<LaneAssignment>;
    resourceTopOffsets: ComputedRef<ResourceOffsets>;
}

/** Reactive wrapper around {@link packLanes} and {@link computeResourceOffsets}. */
export function useCalendarLanes(
    resources: MaybeRefOrGetter<readonly CalendarResource[]>,
    events: MaybeRefOrGetter<readonly CalendarEvent[]>,
    rowHeight: MaybeRefOrGetter<number>,
): UseCalendarLanesReturn {
    const laneAssignment = computed(() =>
        packLanes(toValue(resources), toValue(events)),
    );

    const resourceTopOffsets = computed(() =>
        computeResourceOffsets(
            toValue(resources),
            laneAssignment.value.resourceLanes,
            toValue(rowHeight),
        ),
    );

    return { laneAssignment, resourceTopOffsets };
}
