import { computed, toValue } from 'vue';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import type { CalendarFilters } from '../types';
import { buildTimeline, isSameDay } from '../utils';

export interface UseCalendarTimelineReturn {
    /** Local midnight of every visible day, in order. */
    timelineDates: ComputedRef<Date[]>;
    /** Index of today's column, or `-1` when today is outside the range. */
    todayColumnIndex: ComputedRef<number>;
}

/**
 * Day columns for a range. Pass a reactive `now` (e.g. a ref updated every
 * minute) so the today highlight follows midnight; it defaults to the
 * current time when the computed re-evaluates.
 */
export function useCalendarTimeline(
    filters: MaybeRefOrGetter<CalendarFilters>,
    now: MaybeRefOrGetter<Date> = () => new Date(),
): UseCalendarTimelineReturn {
    const timelineDates = computed(() => {
        const range = toValue(filters);

        return buildTimeline(range.start, range.end);
    });

    const todayColumnIndex = computed(() => {
        const today = toValue(now);

        return timelineDates.value.findIndex((date) => isSameDay(date, today));
    });

    return { timelineDates, todayColumnIndex };
}
