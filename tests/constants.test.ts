import { describe, expect, it } from 'vitest';
import {
    DEFAULT_EVENT_COLOR,
    DEFAULT_LABELS,
    DEFAULT_LAYOUT,
    DEFAULT_SHIFT_DAYS,
    DEFAULT_TODAY_LEAD_DAYS,
    DEFAULT_TODAY_SPAN,
    MAX_TIMELINE_DAYS,
    MS_PER_DAY,
    NOW_TICK_MS,
} from '../src/constants';
import { parseHexColor } from '../src/utils';

describe('constants', () => {
    it('ships positive layout dimensions', () => {
        for (const value of Object.values(DEFAULT_LAYOUT)) {
            expect(value).toBeGreaterThan(0);
        }

        expect(DEFAULT_LAYOUT.rowHeight).toBeGreaterThan(
            DEFAULT_LAYOUT.eventGap * 2,
        );
    });

    it('freezes the shared defaults', () => {
        expect(Object.isFrozen(DEFAULT_LAYOUT)).toBe(true);
        expect(Object.isFrozen(DEFAULT_LABELS)).toBe(true);
    });

    it('provides a non-empty label for every key', () => {
        for (const value of Object.values(DEFAULT_LABELS)) {
            expect(value.length).toBeGreaterThan(0);
        }
    });

    it('uses a valid hex default event colour', () => {
        expect(parseHexColor(DEFAULT_EVENT_COLOR)).not.toBeNull();
    });

    it('keeps navigation defaults sensible', () => {
        expect(DEFAULT_SHIFT_DAYS).toBe(7);
        expect(DEFAULT_TODAY_SPAN).toBeGreaterThan(DEFAULT_TODAY_LEAD_DAYS);
        expect(MAX_TIMELINE_DAYS).toBeGreaterThan(366);
        expect(NOW_TICK_MS).toBe(60_000);
        expect(MS_PER_DAY).toBe(24 * 60 * 60 * 1000);
    });
});
