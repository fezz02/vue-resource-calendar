import { ref, toValue, watch } from 'vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import { DEFAULT_TODAY_LEAD_DAYS, DEFAULT_TODAY_SPAN } from '../constants';
import type { CalendarFilters } from '../types';
import { addDays, shiftDateString, startOfDay, toDateInput } from '../utils';

export interface UseCalendarFiltersOptions {
    /** Initial start date (`YYYY-MM-DD`). A ref or getter re-seeds the filters when it changes. */
    start: MaybeRefOrGetter<string>;
    /** Initial end date (`YYYY-MM-DD`). A ref or getter re-seeds the filters when it changes. */
    end: MaybeRefOrGetter<string>;
    /** Called with a copy of the filters whenever a range is committed. */
    onApply?: (filters: CalendarFilters) => void;
    /** Length in days of the range picked by `jumpToToday()`. */
    todaySpan?: number;
    /** Days shown before today by `jumpToToday()`. */
    todayLeadDays?: number;
}

export interface UseCalendarFiltersReturn {
    /** The working range. Mutate it freely, then call `apply()`. */
    filters: Ref<CalendarFilters>;
    /** Commits the current range through `onApply`. */
    apply: () => void;
    /** Replaces the range without committing it. */
    setRange: (next: CalendarFilters) => void;
    /** Moves both ends by `days` and commits. */
    shiftRange: (days: number) => void;
    /** Selects a range around today and commits. */
    jumpToToday: () => void;
}

/** Reactive date-range state for the calendar toolbar. */
export function useCalendarFilters(
    options: UseCalendarFiltersOptions,
): UseCalendarFiltersReturn {
    const filters = ref<CalendarFilters>({
        start: toValue(options.start),
        end: toValue(options.end),
    });

    watch(
        () => [toValue(options.start), toValue(options.end)] as const,
        ([start, end]) => {
            filters.value = { start, end };
        },
    );

    function apply(): void {
        options.onApply?.({ ...filters.value });
    }

    function setRange(next: CalendarFilters): void {
        filters.value = { start: next.start, end: next.end };
    }

    function shiftRange(days: number): void {
        setRange({
            start: shiftDateString(filters.value.start, days),
            end: shiftDateString(filters.value.end, days),
        });
        apply();
    }

    function jumpToToday(): void {
        const span = options.todaySpan ?? DEFAULT_TODAY_SPAN;
        const lead = options.todayLeadDays ?? DEFAULT_TODAY_LEAD_DAYS;
        const start = addDays(startOfDay(new Date()), -lead);

        setRange({
            start: toDateInput(start),
            end: toDateInput(addDays(start, span)),
        });
        apply();
    }

    return { filters, apply, setRange, shiftRange, jumpToToday };
}
