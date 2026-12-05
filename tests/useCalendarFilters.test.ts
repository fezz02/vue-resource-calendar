import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useCalendarFilters } from '../src/composables/useCalendarFilters';
import type { CalendarFilters } from '../src/types';

describe('useCalendarFilters', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 5, 15, 14, 0));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('seeds the filters from plain values', () => {
        const { filters } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
        });

        expect(filters.value).toEqual({
            start: '2026-01-01',
            end: '2026-01-31',
        });
    });

    it('apply passes a copy to onApply', () => {
        const onApply = vi.fn<(filters: CalendarFilters) => void>();
        const { filters, apply } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
            onApply,
        });

        apply();

        expect(onApply).toHaveBeenCalledWith({
            start: '2026-01-01',
            end: '2026-01-31',
        });
        expect(onApply.mock.calls[0]?.[0]).not.toBe(filters.value);
    });

    it('apply without onApply is a no-op', () => {
        const { apply } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
        });

        expect(() => {
            apply();
        }).not.toThrow();
    });

    it('setRange replaces without committing', () => {
        const onApply = vi.fn();
        const { filters, setRange } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
            onApply,
        });

        setRange({ start: '2026-02-01', end: '2026-02-10' });

        expect(filters.value).toEqual({
            start: '2026-02-01',
            end: '2026-02-10',
        });
        expect(onApply).not.toHaveBeenCalled();
    });

    it('shiftRange moves both ends and commits', () => {
        const onApply = vi.fn();
        const { filters, shiftRange } = useCalendarFilters({
            start: '2026-02-25',
            end: '2026-03-03',
            onApply,
        });

        shiftRange(7);

        expect(filters.value).toEqual({
            start: '2026-03-04',
            end: '2026-03-10',
        });
        expect(onApply).toHaveBeenCalledTimes(1);

        shiftRange(-14);

        expect(filters.value).toEqual({
            start: '2026-02-18',
            end: '2026-02-24',
        });
    });

    it('jumpToToday uses the default span and lead', () => {
        const onApply = vi.fn();
        const { filters, jumpToToday } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
            onApply,
        });

        jumpToToday();

        expect(filters.value).toEqual({
            start: '2026-06-12',
            end: '2026-07-27',
        });
        expect(onApply).toHaveBeenCalledWith(filters.value);
    });

    it('jumpToToday honours custom span and lead', () => {
        const { filters, jumpToToday } = useCalendarFilters({
            start: '2026-01-01',
            end: '2026-01-31',
            todaySpan: 6,
            todayLeadDays: 0,
        });

        jumpToToday();

        expect(filters.value).toEqual({
            start: '2026-06-15',
            end: '2026-06-21',
        });
    });

    it('re-seeds when reactive sources change', async () => {
        const start = ref('2026-01-01');
        const end = ref('2026-01-31');
        const { filters } = useCalendarFilters({ start, end });

        start.value = '2026-04-01';
        end.value = '2026-04-30';
        await nextTick();

        expect(filters.value).toEqual({
            start: '2026-04-01',
            end: '2026-04-30',
        });
    });
});
