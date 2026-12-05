import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import CalendarLegend from '../src/components/CalendarLegend.vue';
import CalendarToolbar from '../src/components/CalendarToolbar.vue';
import ResourceCalendar from '../src/components/ResourceCalendar.vue';
import { NOW_TICK_MS } from '../src/constants';
import type {
    CalendarEvent,
    CalendarEventSlotProps,
    CalendarResource,
} from '../src/types';
import { makeEvent, makeResource } from './fixtures';

const resources: CalendarResource[] = [
    makeResource(1, { description: 'Group A', color: '#16a34a' }),
    makeResource(2),
];

function local(day: number, hour = 0): string {
    return new Date(2026, 0, day, hour).toISOString();
}

type CalendarProps = Parameters<
    typeof ResourceCalendar<CalendarResource, CalendarEvent>
>[0];

interface MountOptions {
    props?: Partial<CalendarProps>;
    slots?: Record<string, unknown>;
}

function mountCalendar(options: MountOptions = {}) {
    return mount(ResourceCalendar, {
        props: {
            start: '2026-01-05',
            end: '2026-01-11',
            resources,
            events: [] as CalendarEvent[],
            locale: 'en-GB',
            ...options.props,
        },
        slots: options.slots,
    });
}

describe('ResourceCalendar', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 0, 7, 12, 0));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('grid', () => {
        it('renders one header and one cell per day', () => {
            const wrapper = mountCalendar();

            expect(wrapper.findAll('.vrc-day-header')).toHaveLength(7);
            expect(wrapper.findAll('tbody tr')).toHaveLength(2);
            expect(wrapper.findAll('tbody tr')[0]?.findAll('td')).toHaveLength(
                7,
            );
        });

        it('formats day headers with the locale', () => {
            const header = mountCalendar().findAll('.vrc-day-header')[0];

            expect(header?.get('.vrc-day-header__weekday').text()).toBe('Mon');
            expect(header?.get('.vrc-day-header__date').text()).toBe('05 Jan');
        });

        it('marks today and weekends', () => {
            const headers = mountCalendar().findAll('.vrc-day-header');

            expect(headers[2]?.classes()).toContain('vrc-day--today');
            expect(headers[5]?.classes()).toContain('vrc-day--weekend');
            expect(headers[6]?.classes()).toContain('vrc-day--weekend');
            expect(headers[0]?.classes()).not.toContain('vrc-day--weekend');
        });

        it('renders resource name, description and colour stripe', () => {
            const cells = mountCalendar().findAll('th.vrc-resource');

            expect(cells[0]?.get('.vrc-resource__name').text()).toBe(
                'Resource 1',
            );
            expect(cells[0]?.get('.vrc-resource__description').text()).toBe(
                'Group A',
            );
            expect(cells[0]?.find('.vrc-resource__stripe').exists()).toBe(true);
            expect(cells[1]?.find('.vrc-resource__description').exists()).toBe(
                false,
            );
            expect(cells[1]?.find('.vrc-resource__stripe').exists()).toBe(
                false,
            );
        });

        it('applies layout overrides', () => {
            const wrapper = mountCalendar({
                props: { layout: { dayColumnWidth: 50, rowHeight: 30 } },
            });
            const track = wrapper.get('.vrc-body__track');

            expect(track.attributes('style')).toContain(
                `width: ${156 + 7 * 50}px`,
            );
            expect(
                wrapper.get('th.vrc-resource').attributes('style'),
            ).toContain('height: 30px');
        });

        it('shows the default resource header label or a custom one', () => {
            expect(mountCalendar().get('.vrc-header__corner').text()).toBe(
                'Resources',
            );
            expect(
                mountCalendar({ props: { labels: { resources: 'Rooms' } } })
                    .get('.vrc-header__corner')
                    .text(),
            ).toBe('Rooms');
        });

        it('hatches closed days', () => {
            const wrapper = mountCalendar({
                props: {
                    isDateClosed: (date: Date) => date.getDay() === 0,
                    labels: { closed: 'Shut' },
                },
            });
            const closed = wrapper.findAll('.vrc-cell__closed');

            expect(closed).toHaveLength(2);
            expect(closed[0]?.attributes('title')).toBe('Shut');
            expect(wrapper.findAll('.vrc-day-header')[6]?.classes()).toContain(
                'vrc-day--closed',
            );
        });

        it('syncs the header with horizontal scrolling', async () => {
            const wrapper = mountCalendar();
            const body = wrapper.get('[data-vrc="body"]');

            (body.element as HTMLElement).scrollLeft = 120;
            await body.trigger('scroll');

            expect(
                wrapper.get('.vrc-header__track').attributes('style'),
            ).toContain('translateX(-120px)');
        });
    });

    describe('empty states', () => {
        it('shows the empty label without resources', () => {
            const wrapper = mountCalendar({ props: { resources: [] } });

            expect(wrapper.get('[data-vrc="empty"]').text()).toBe(
                'No resources to display.',
            );
            expect(
                wrapper.get('[data-vrc="empty"]').attributes('colspan'),
            ).toBe('8');
            expect(wrapper.find('.vrc-events').exists()).toBe(false);
        });

        it('supports a custom empty slot', () => {
            const wrapper = mountCalendar({
                props: { resources: [] },
                slots: { empty: () => h('p', { class: 'custom' }, 'Nothing') },
            });

            expect(wrapper.get('.custom').text()).toBe('Nothing');
        });

        it('renders rows but no events without events', () => {
            const wrapper = mountCalendar();

            expect(wrapper.findAll('.vrc-event')).toHaveLength(0);
            expect(wrapper.find('[data-vrc="empty"]').exists()).toBe(false);
        });

        it('renders nothing for an inverted range', () => {
            const wrapper = mountCalendar({
                props: {
                    start: '2026-01-11',
                    end: '2026-01-05',
                    events: [
                        makeEvent(1, { startsAt: local(6), endsAt: local(7) }),
                    ],
                },
            });

            expect(wrapper.findAll('.vrc-day-header')).toHaveLength(0);
            expect(wrapper.findAll('.vrc-event')).toHaveLength(0);
        });
    });

    describe('events', () => {
        it('renders visible events with times and label', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, {
                            subtitle: 'Ref 1',
                            startsAt: local(6, 9),
                            endsAt: local(6, 17),
                        }),
                    ],
                },
            });
            const event = wrapper.get('.vrc-event');

            expect(event.get('.vrc-event__label').text()).toBe(
                'Event 1 · Ref 1',
            );
            expect(event.get('.vrc-event__start').text()).toBe('09:00');
            expect(event.get('.vrc-event__end').text()).toBe('17:00');
            expect(event.attributes('title')).toBe('Event 1 · Ref 1');
            expect(event.attributes('data-event-id')).toBe('event-1');
            expect(event.attributes('aria-pressed')).toBe('false');
        });

        it('skips events on unknown resources or outside the range', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, { startsAt: local(6), endsAt: local(7) }),
                        makeEvent(2, {
                            resourceId: 'missing',
                            startsAt: local(6),
                            endsAt: local(7),
                        }),
                        makeEvent(3, {
                            startsAt: local(20),
                            endsAt: local(21),
                        }),
                        makeEvent(4, { startsAt: 'nope', endsAt: local(7) }),
                    ],
                },
            });

            expect(
                wrapper
                    .findAll('.vrc-event')
                    .map((node) => node.attributes('data-event-id')),
            ).toEqual(['event-1']);
        });

        it('stacks overlapping events and grows the row', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(2, {
                            startsAt: local(6, 12),
                            endsAt: local(8),
                        }),
                        makeEvent(1, {
                            startsAt: local(6, 9),
                            endsAt: local(7),
                        }),
                    ],
                },
            });
            const boxes = wrapper.findAll('.vrc-event');

            expect(boxes.map((box) => box.attributes('data-event-id'))).toEqual(
                ['event-1', 'event-2'],
            );
            expect(boxes[0]?.attributes('style')).toContain('top: 2px');
            expect(boxes[1]?.attributes('style')).toContain('top: 54px');
            expect(
                wrapper.get('th.vrc-resource').attributes('style'),
            ).toContain('height: 104px');
        });

        it('marks events clipped by the range', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, { startsAt: local(1), endsAt: local(20) }),
                    ],
                },
            });
            const classes = wrapper.get('.vrc-event').classes();

            expect(classes).toContain('vrc-event--clipped-start');
            expect(classes).toContain('vrc-event--clipped-end');
        });

        it('spans multiple days', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, { startsAt: local(5), endsAt: local(8) }),
                    ],
                },
            });

            expect(wrapper.get('.vrc-event').attributes('style')).toContain(
                'width: 360px',
            );
        });

        it('colours events with the resolver and readable text', () => {
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, { startsAt: local(6), endsAt: local(7) }),
                        makeEvent(2, {
                            resourceId: 'resource-2',
                            color: '#fde68a',
                            startsAt: local(6),
                            endsAt: local(7),
                        }),
                    ],
                    eventColor: (event: CalendarEvent) =>
                        event.id === 'event-1' ? '#000000' : null,
                },
            });
            const [first, second] = wrapper.findAll('.vrc-event');

            expect(first?.attributes('style')).toContain(
                'background-color: #000000',
            );
            expect(first?.attributes('style')).toContain('color: #ffffff');
            expect(second?.attributes('style')).toContain(
                'background-color: #fde68a',
            );
        });

        it('emits select and marks the selection', async () => {
            const event = makeEvent(1, {
                startsAt: local(6),
                endsAt: local(7),
            });
            const wrapper = mountCalendar({ props: { events: [event] } });

            await wrapper.get('.vrc-event').trigger('click');

            expect(wrapper.emitted('select')).toEqual([[event]]);
            expect(wrapper.get('.vrc-event').classes()).toContain(
                'vrc-event--selected',
            );
            expect(wrapper.get('.vrc-event').attributes('aria-pressed')).toBe(
                'true',
            );
        });

        it('passes rich props to the event slot', () => {
            const seen: CalendarEventSlotProps<CalendarEvent>[] = [];
            const wrapper = mountCalendar({
                props: {
                    events: [
                        makeEvent(1, {
                            color: '#111111',
                            startsAt: local(6, 8),
                            endsAt: local(6, 10),
                        }),
                    ],
                },
                slots: {
                    event: (props: CalendarEventSlotProps<CalendarEvent>) => {
                        seen.push(props);

                        return h('i', props.event.id);
                    },
                },
            });

            expect(wrapper.get('.vrc-event i').text()).toBe('event-1');
            expect(seen[0]).toMatchObject({
                label: 'Event 1',
                color: '#111111',
                textColor: '#ffffff',
                startTime: '08:00',
                endTime: '10:00',
                selected: false,
            });
        });

        it('lays out a large number of overlapping events', () => {
            const events = Array.from({ length: 60 }, (_, index) =>
                makeEvent(index, { startsAt: local(6), endsAt: local(7) }),
            );
            const wrapper = mountCalendar({ props: { events } });

            expect(wrapper.findAll('.vrc-event')).toHaveLength(60);
            expect(
                wrapper.get('th.vrc-resource').attributes('style'),
            ).toContain(`height: ${60 * 52}px`);
        });
    });

    describe('slots', () => {
        it('replaces resource cells and day headers', () => {
            const wrapper = mountCalendar({
                slots: {
                    resource: ({
                        resource,
                        lanes,
                    }: {
                        resource: CalendarResource;
                        lanes: number;
                    }) => h('b', `${resource.id}:${lanes}`),
                    'day-header': ({
                        index,
                        isToday,
                    }: {
                        index: number;
                        isToday: boolean;
                    }) => h('u', `${index}${isToday ? '*' : ''}`),
                    'resource-header': () => 'Rows',
                },
            });

            expect(wrapper.findAll('th b').map((node) => node.text())).toEqual([
                'resource-1:1',
                'resource-2:1',
            ]);
            expect(wrapper.findAll('.vrc-day-header u')[2]?.text()).toBe('2*');
            expect(wrapper.get('.vrc-header__corner').text()).toBe('Rows');
        });

        it('renders toolbar-start inside the default toolbar', () => {
            const wrapper = mountCalendar({
                slots: { 'toolbar-start': () => h('h2', 'Board') },
            });

            expect(wrapper.get('.vrc-toolbar__start h2').text()).toBe('Board');
        });

        it('replaces the toolbar with scoped controls', async () => {
            const wrapper = mountCalendar({
                slots: {
                    toolbar: (scope: {
                        rangeLabel: string;
                        shiftRange: (days: number) => void;
                    }) =>
                        h(
                            'button',
                            {
                                class: 'custom-next',
                                onClick: () => {
                                    scope.shiftRange(1);
                                },
                            },
                            scope.rangeLabel,
                        ),
                },
            });

            expect(wrapper.findComponent(CalendarToolbar).exists()).toBe(false);
            expect(wrapper.get('.custom-next').text()).toBe('05 Jan – 11 Jan');

            await wrapper.get('.custom-next').trigger('click');

            expect(wrapper.emitted('apply')).toEqual([
                [{ start: '2026-01-06', end: '2026-01-12' }],
            ]);
        });

        it('supports a custom legend slot', () => {
            const wrapper = mountCalendar({
                props: { legendItems: [{ label: 'A', color: '#000' }] },
                slots: {
                    legend: ({ items }: { items: { label: string }[] }) =>
                        h('footer', items.map((item) => item.label).join()),
                },
            });

            expect(wrapper.get('footer').text()).toBe('A');
        });
    });

    describe('toolbar integration', () => {
        it('shifts the range and emits apply', async () => {
            const wrapper = mountCalendar({ props: { shiftDays: 2 } });

            await wrapper.get('[data-vrc="next"]').trigger('click');

            expect(wrapper.emitted('apply')).toEqual([
                [{ start: '2026-01-07', end: '2026-01-13' }],
            ]);
            expect(wrapper.findAll('.vrc-day-header')[0]?.text()).toContain(
                '07 Jan',
            );
        });

        it('applies a typed date', async () => {
            const wrapper = mountCalendar();

            await wrapper.get('[data-vrc="end"]').setValue('2026-01-08');

            expect(wrapper.emitted('apply')).toEqual([
                [{ start: '2026-01-05', end: '2026-01-08' }],
            ]);
            expect(wrapper.findAll('.vrc-day-header')).toHaveLength(4);
        });

        it('jumps to today with custom span and lead', async () => {
            const wrapper = mountCalendar({
                props: { todaySpan: 4, todayLeadDays: 1 },
            });

            await wrapper.get('[data-vrc="today"]').trigger('click');

            expect(wrapper.emitted('apply')).toEqual([
                [{ start: '2026-01-06', end: '2026-01-10' }],
            ]);
        });

        it('hides the toolbar on request', () => {
            const wrapper = mountCalendar({ props: { showToolbar: false } });

            expect(wrapper.findComponent(CalendarToolbar).exists()).toBe(false);
            expect(wrapper.classes()).not.toContain('vrc--with-toolbar');
        });

        it('follows start/end prop changes', async () => {
            const wrapper = mountCalendar();

            await wrapper.setProps({ start: '2026-02-01', end: '2026-02-03' });

            expect(wrapper.findAll('.vrc-day-header')).toHaveLength(3);
        });

        it('exposes the navigation API', async () => {
            const wrapper = mountCalendar();
            const api = wrapper.vm;

            api.shiftRange(-7);
            await nextTick();

            expect(api.filters).toEqual({
                start: '2025-12-29',
                end: '2026-01-04',
            });
        });
    });

    describe('legend', () => {
        it('is hidden without items', () => {
            expect(mountCalendar().findComponent(CalendarLegend).exists()).toBe(
                false,
            );
        });

        it('renders items with the legend label', () => {
            const wrapper = mountCalendar({
                props: {
                    legendItems: [{ label: 'Busy', color: '#000' }],
                    labels: { legend: 'Key' },
                },
            });

            expect(wrapper.get('.vrc-legend__title').text()).toBe('Key');
            expect(wrapper.get('.vrc-legend__item').text()).toBe('Busy');
        });

        it('can be turned off', () => {
            const wrapper = mountCalendar({
                props: {
                    legendItems: [{ label: 'Busy', color: '#000' }],
                    showLegend: false,
                },
            });

            expect(wrapper.find('.vrc-legend').exists()).toBe(false);
        });
    });

    describe('now indicator', () => {
        it('marks the current time inside today', () => {
            const marker = mountCalendar().get('[data-vrc="now"]');

            expect(marker.attributes('style')).toContain(
                `left: ${156 + 2.5 * 120}px`,
            );
            expect(marker.text()).toBe('12:00');
        });

        it('moves every minute and stops after unmount', async () => {
            const clear = vi.spyOn(globalThis, 'clearInterval');
            const wrapper = mountCalendar();

            vi.advanceTimersByTime(NOW_TICK_MS * 6);
            await nextTick();

            expect(wrapper.get('[data-vrc="now"]').text()).toBe('12:06');

            wrapper.unmount();

            expect(clear).toHaveBeenCalled();
        });

        it('is hidden when today is out of range or disabled', () => {
            expect(
                mountCalendar({
                    props: { start: '2026-02-01', end: '2026-02-07' },
                })
                    .find('[data-vrc="now"]')
                    .exists(),
            ).toBe(false);
            expect(
                mountCalendar({ props: { showNowIndicator: false } })
                    .find('[data-vrc="now"]')
                    .exists(),
            ).toBe(false);
        });
    });

    describe('formatting', () => {
        it('accepts formatter overrides', () => {
            const wrapper = mountCalendar({
                props: {
                    formatters: { weekday: () => 'W', time: () => 'T' },
                    events: [
                        makeEvent(1, { startsAt: local(6), endsAt: local(7) }),
                    ],
                },
            });

            expect(wrapper.get('.vrc-day-header__weekday').text()).toBe('W');
            expect(wrapper.get('.vrc-day-header__date').text()).toBe('05 Jan');
            expect(wrapper.get('.vrc-event__start').text()).toBe('T');
        });
    });

    describe('daylight saving time', () => {
        it('aligns an all-day event on the spring-forward day', () => {
            vi.setSystemTime(new Date(2026, 1, 1));
            const wrapper = mountCalendar({
                props: {
                    start: '2026-03-07',
                    end: '2026-03-10',
                    events: [
                        makeEvent(1, {
                            startsAt: new Date(2026, 2, 8).toISOString(),
                            endsAt: new Date(2026, 2, 9).toISOString(),
                        }),
                    ],
                },
            });
            const style = wrapper.get('.vrc-event').attributes('style');

            expect(style).toContain(`left: ${156 + 120}px`);
            expect(style).toContain('width: 120px');
        });
    });
});
