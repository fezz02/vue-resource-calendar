import { describe, expect, it } from 'vitest';
import { MAX_TIMELINE_DAYS } from '../src/constants';
import {
    addDays,
    buildTimeline,
    calendarDaysBetween,
    createFormatters,
    dayFraction,
    dayOffset,
    eventLabel,
    isDark,
    isSameDay,
    isWeekend,
    overlapsDay,
    overlapsInterval,
    parseDateInput,
    parseHexColor,
    resolveRange,
    shiftDateString,
    startOfDay,
    textColor,
    toDateInput,
    toTimestamp,
} from '../src/utils';

describe('test environment', () => {
    it('runs in a DST-observing time zone', () => {
        expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(
            'America/New_York',
        );
    });
});

describe('toDateInput / parseDateInput', () => {
    it('formats local dates with zero padding', () => {
        expect(toDateInput(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
        expect(toDateInput(new Date(2026, 10, 30))).toBe('2026-11-30');
    });

    it('parses to local midnight', () => {
        const date = parseDateInput('2026-03-08');

        expect(date).not.toBeNull();
        expect(date?.getFullYear()).toBe(2026);
        expect(date?.getMonth()).toBe(2);
        expect(date?.getDate()).toBe(8);
        expect(date?.getHours()).toBe(0);
    });

    it.each(['', '2026-1-5', '2026/01/05', 'yesterday', '2026-01-05T00:00'])(
        'rejects malformed input %j',
        (value) => {
            expect(parseDateInput(value)).toBeNull();
        },
    );

    it.each(['2026-02-30', '2026-13-01', '2026-00-10', '2025-02-29'])(
        'rejects impossible date %s',
        (value) => {
            expect(parseDateInput(value)).toBeNull();
        },
    );

    it('accepts leap days', () => {
        expect(parseDateInput('2028-02-29')).not.toBeNull();
    });

    it('round-trips', () => {
        const date = new Date(2026, 6, 31);

        expect(parseDateInput(toDateInput(date))?.getTime()).toBe(
            date.getTime(),
        );
    });
});

describe('day arithmetic', () => {
    it('startOfDay keeps the date and drops the time', () => {
        const source = new Date(2026, 4, 3, 15, 42, 10, 5);
        const start = startOfDay(source);

        expect(start.getTime()).toBe(new Date(2026, 4, 3).getTime());
        expect(source.getHours()).toBe(15);
    });

    it('addDays crosses month, year and DST boundaries by calendar day', () => {
        expect(toDateInput(addDays(new Date(2026, 0, 31), 1))).toBe(
            '2026-02-01',
        );
        expect(toDateInput(addDays(new Date(2026, 11, 31), 1))).toBe(
            '2027-01-01',
        );

        const beforeSpringForward = new Date(2026, 2, 7);
        const after = addDays(beforeSpringForward, 2);

        expect(toDateInput(after)).toBe('2026-03-09');
        expect(after.getHours()).toBe(0);
    });

    it('shiftDateString moves both ways and leaves malformed input alone', () => {
        expect(shiftDateString('2026-03-01', 7)).toBe('2026-03-08');
        expect(shiftDateString('2026-03-01', -1)).toBe('2026-02-28');
        expect(shiftDateString('not-a-date', 3)).toBe('not-a-date');
    });

    it('calendarDaysBetween ignores time of day and DST', () => {
        expect(
            calendarDaysBetween(
                new Date(2026, 2, 7, 23, 0),
                new Date(2026, 2, 9, 1, 0),
            ),
        ).toBe(2);
        expect(
            calendarDaysBetween(new Date(2026, 10, 2), new Date(2026, 9, 31)),
        ).toBe(-2);
    });

    it('isSameDay compares local calendar days', () => {
        expect(
            isSameDay(new Date(2026, 5, 1, 0, 0), new Date(2026, 5, 1, 23, 59)),
        ).toBe(true);
        expect(isSameDay(new Date(2026, 5, 1), new Date(2026, 5, 2))).toBe(
            false,
        );
    });

    it('isWeekend flags Saturday and Sunday only', () => {
        expect(isWeekend(new Date(2026, 0, 3))).toBe(true);
        expect(isWeekend(new Date(2026, 0, 4))).toBe(true);
        expect(isWeekend(new Date(2026, 0, 5))).toBe(false);
        expect(isWeekend(new Date(2026, 0, 9))).toBe(false);
    });

    it('toTimestamp accepts strings and dates', () => {
        const date = new Date(2026, 0, 1, 12);

        expect(toTimestamp(date)).toBe(date.getTime());
        expect(toTimestamp('2026-01-01T12:00:00')).toBe(date.getTime());
        expect(toTimestamp('garbage')).toBeNaN();
    });
});

describe('dayFraction / dayOffset', () => {
    it('measures a regular day in 24 hours', () => {
        expect(dayFraction(new Date(2026, 0, 5, 12))).toBe(0.5);
        expect(dayFraction(new Date(2026, 0, 5))).toBe(0);
    });

    it('uses the 23-hour length of the spring-forward day', () => {
        const noon = new Date(2026, 2, 8, 12);

        expect(dayFraction(noon)).toBeCloseTo(11 / 23, 10);
    });

    it('uses the 25-hour length of the fall-back day', () => {
        const noon = new Date(2026, 10, 1, 12);

        expect(dayFraction(noon)).toBeCloseTo(13 / 25, 10);
    });

    it('keeps midnights on whole columns across DST', () => {
        const rangeStart = new Date(2026, 2, 1);

        expect(dayOffset(new Date(2026, 2, 8), rangeStart)).toBe(7);
        expect(dayOffset(new Date(2026, 2, 9), rangeStart)).toBe(8);
        expect(dayOffset(new Date(2026, 2, 9, 6).getTime(), rangeStart)).toBe(
            8.25,
        );
    });

    it('is negative before the range start', () => {
        expect(dayOffset(new Date(2026, 0, 4, 12), new Date(2026, 0, 5))).toBe(
            -0.5,
        );
    });
});

describe('resolveRange', () => {
    it('returns an exclusive end at the next midnight', () => {
        const range = resolveRange('2026-01-01', '2026-01-31');

        expect(range?.start.getTime()).toBe(new Date(2026, 0, 1).getTime());
        expect(range?.endExclusive.getTime()).toBe(
            new Date(2026, 1, 1).getTime(),
        );
    });

    it('accepts a single-day range', () => {
        expect(resolveRange('2026-01-01', '2026-01-01')).not.toBeNull();
    });

    it.each([
        ['bad', '2026-01-01'],
        ['2026-01-01', 'bad'],
        ['2026-01-02', '2026-01-01'],
    ])('returns null for %s .. %s', (start, end) => {
        expect(resolveRange(start, end)).toBeNull();
    });
});

describe('buildTimeline', () => {
    it('lists every day inclusively', () => {
        const dates = buildTimeline('2026-01-30', '2026-02-02');

        expect(dates.map(toDateInput)).toEqual([
            '2026-01-30',
            '2026-01-31',
            '2026-02-01',
            '2026-02-02',
        ]);
    });

    it('produces local midnights across the DST change', () => {
        const dates = buildTimeline('2026-03-07', '2026-03-10');

        expect(dates).toHaveLength(4);
        expect(dates.every((date) => date.getHours() === 0)).toBe(true);
    });

    it('is empty for malformed or inverted ranges', () => {
        expect(buildTimeline('bad', '2026-01-01')).toEqual([]);
        expect(buildTimeline('2026-01-01', 'bad')).toEqual([]);
        expect(buildTimeline('2026-01-02', '2026-01-01')).toEqual([]);
    });

    it('caps the number of columns', () => {
        expect(buildTimeline('2026-01-01', '2026-12-31', 10)).toHaveLength(10);
        expect(buildTimeline('2000-01-01', '2099-12-31')).toHaveLength(
            MAX_TIMELINE_DAYS,
        );
    });
});

describe('overlapsInterval / overlapsDay', () => {
    const day = new Date(2026, 0, 5);
    const nextDay = new Date(2026, 0, 6);

    it('detects events inside, across and around the interval', () => {
        expect(
            overlapsInterval(
                {
                    startsAt: '2026-01-05T10:00:00',
                    endsAt: '2026-01-05T11:00:00',
                },
                day,
                nextDay,
            ),
        ).toBe(true);
        expect(
            overlapsInterval(
                {
                    startsAt: '2026-01-01T10:00:00',
                    endsAt: '2026-01-09T11:00:00',
                },
                day,
                nextDay,
            ),
        ).toBe(true);
    });

    it('treats the interval as half-open', () => {
        expect(
            overlapsInterval(
                {
                    startsAt: '2026-01-04T10:00:00',
                    endsAt: '2026-01-05T00:00:00',
                },
                day,
                nextDay,
            ),
        ).toBe(false);
        expect(
            overlapsInterval(
                {
                    startsAt: '2026-01-06T00:00:00',
                    endsAt: '2026-01-06T10:00:00',
                },
                day,
                nextDay,
            ),
        ).toBe(false);
    });

    it('keeps zero-length events visible at their instant', () => {
        expect(
            overlapsInterval(
                {
                    startsAt: '2026-01-05T00:00:00',
                    endsAt: '2026-01-05T00:00:00',
                },
                day,
                nextDay,
            ),
        ).toBe(true);
    });

    it('rejects unparsable dates', () => {
        expect(
            overlapsInterval(
                { startsAt: 'nope', endsAt: '2026-01-05T10:00:00' },
                day,
                nextDay,
            ),
        ).toBe(false);
        expect(
            overlapsInterval(
                { startsAt: '2026-01-05T10:00:00', endsAt: 'nope' },
                day,
                nextDay,
            ),
        ).toBe(false);
    });

    it('overlapsDay uses the whole local day of any instant', () => {
        const event = {
            startsAt: new Date(2026, 0, 5, 23, 30),
            endsAt: new Date(2026, 0, 6, 0, 30),
        };

        expect(overlapsDay(event, new Date(2026, 0, 5, 8))).toBe(true);
        expect(overlapsDay(event, new Date(2026, 0, 6, 20))).toBe(true);
        expect(overlapsDay(event, new Date(2026, 0, 7))).toBe(false);
    });
});

describe('eventLabel', () => {
    it('joins title and subtitle', () => {
        expect(eventLabel({ title: 'Event 1', subtitle: 'Ref 7' })).toBe(
            'Event 1 · Ref 7',
        );
    });

    it('skips empty parts', () => {
        expect(eventLabel({ title: 'Event 1', subtitle: null })).toBe(
            'Event 1',
        );
        expect(eventLabel({ title: 'Event 1', subtitle: '' })).toBe('Event 1');
        expect(eventLabel({ title: 'Event 1' })).toBe('Event 1');
    });
});

describe('colours', () => {
    it('parses 3- and 6-digit hex with or without hash', () => {
        expect(parseHexColor('#fff')).toEqual([255, 255, 255]);
        expect(parseHexColor('000000')).toEqual([0, 0, 0]);
        expect(parseHexColor(' #2563EB ')).toEqual([37, 99, 235]);
    });

    it.each(['', 'red', '#12345', '#ggg', 'rgb(0, 0, 0)'])(
        'rejects %j',
        (value) => {
            expect(parseHexColor(value)).toBeNull();
        },
    );

    it('classifies luminance', () => {
        expect(isDark('#000000')).toBe(true);
        expect(isDark('#2563eb')).toBe(true);
        expect(isDark('#ffffff')).toBe(false);
        expect(isDark('#fde68a')).toBe(false);
        expect(isDark('not-a-colour')).toBe(false);
    });

    it('picks a readable foreground', () => {
        expect(textColor('#111')).toBe('#ffffff');
        expect(textColor('#eee')).toBe('#0f172a');
    });
});

describe('createFormatters', () => {
    it('formats with the requested locale', () => {
        const format = createFormatters('en-GB');
        const date = new Date(2026, 2, 5, 9, 30);

        expect(format.day(date)).toBe('05 Mar');
        expect(format.weekday(date)).toBe('Thu');
        expect(format.time(date)).toBe('09:30');
    });

    it('follows another locale', () => {
        const format = createFormatters('de-DE');

        expect(format.weekday(new Date(2026, 2, 5))).toBe('Do');
    });

    it('falls back to the runtime locale', () => {
        const format = createFormatters();

        expect(format.time(new Date(2026, 2, 5, 9, 30))).toMatch(/30/);
    });
});
