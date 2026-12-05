import { afterEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useCalendarTimeline } from '../src/composables/useCalendarTimeline';
import type { CalendarFilters } from '../src/types';
import { toDateInput } from '../src/utils';

describe('useCalendarTimeline', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('lists the days of the range', () => {
        const { timelineDates } = useCalendarTimeline({
            start: '2026-01-01',
            end: '2026-01-03',
        });

        expect(timelineDates.value.map(toDateInput)).toEqual([
            '2026-01-01',
            '2026-01-02',
            '2026-01-03',
        ]);
    });

    it('locates today with an explicit clock', () => {
        const now = ref(new Date(2026, 0, 2, 23, 59));
        const { todayColumnIndex } = useCalendarTimeline(
            { start: '2026-01-01', end: '2026-01-03' },
            now,
        );

        expect(todayColumnIndex.value).toBe(1);

        now.value = new Date(2026, 0, 3, 0, 1);

        expect(todayColumnIndex.value).toBe(2);

        now.value = new Date(2026, 0, 9);

        expect(todayColumnIndex.value).toBe(-1);
    });

    it('defaults to the system clock', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 0, 1, 8));

        const { todayColumnIndex } = useCalendarTimeline({
            start: '2025-12-31',
            end: '2026-01-03',
        });

        expect(todayColumnIndex.value).toBe(1);
    });

    it('reacts to range changes', () => {
        const filters = ref<CalendarFilters>({
            start: '2026-01-01',
            end: '2026-01-02',
        });
        const { timelineDates } = useCalendarTimeline(filters);

        expect(timelineDates.value).toHaveLength(2);

        filters.value = { start: '2026-01-01', end: '2026-01-31' };

        expect(timelineDates.value).toHaveLength(31);
    });

    it('is empty for an inverted range', () => {
        const { timelineDates, todayColumnIndex } = useCalendarTimeline(
            { start: '2026-01-05', end: '2026-01-01' },
            new Date(2026, 0, 3),
        );

        expect(timelineDates.value).toEqual([]);
        expect(todayColumnIndex.value).toBe(-1);
    });
});
