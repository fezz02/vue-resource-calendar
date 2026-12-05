import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CalendarToolbar from '../src/components/CalendarToolbar.vue';

const filters = { start: '2026-01-01', end: '2026-01-31' };

describe('CalendarToolbar', () => {
    it('renders date inputs bounded by each other', () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });
        const start = wrapper.get<HTMLInputElement>('[data-vrc="start"]');
        const end = wrapper.get<HTMLInputElement>('[data-vrc="end"]');

        expect(start.element.value).toBe('2026-01-01');
        expect(start.attributes('max')).toBe('2026-01-31');
        expect(end.element.value).toBe('2026-01-31');
        expect(end.attributes('min')).toBe('2026-01-01');
    });

    it('uses default English labels', () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });

        expect(wrapper.get('[data-vrc="today"]').text()).toBe('Today');
        expect(
            wrapper.get('[data-vrc="previous"]').attributes('aria-label'),
        ).toBe('Previous');
        expect(wrapper.get('[data-vrc="next"]').attributes('aria-label')).toBe(
            'Next',
        );
        expect(wrapper.get('[data-vrc="start"]').attributes('aria-label')).toBe(
            'Start date',
        );
        expect(wrapper.get('[data-vrc="end"]').attributes('aria-label')).toBe(
            'End date',
        );
    });

    it('merges custom labels', () => {
        const wrapper = mount(CalendarToolbar, {
            props: { filters, labels: { today: 'Oggi' } },
        });

        expect(wrapper.get('[data-vrc="today"]').text()).toBe('Oggi');
        expect(wrapper.get('[data-vrc="next"]').attributes('aria-label')).toBe(
            'Next',
        );
    });

    it('emits shift with the configured step', async () => {
        const wrapper = mount(CalendarToolbar, {
            props: { filters, shiftDays: 3 },
        });

        await wrapper.get('[data-vrc="previous"]').trigger('click');
        await wrapper.get('[data-vrc="next"]').trigger('click');

        expect(wrapper.emitted('shift')).toEqual([[-3], [3]]);
    });

    it('defaults to a one-week step', async () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });

        await wrapper.get('[data-vrc="next"]').trigger('click');

        expect(wrapper.emitted('shift')).toEqual([[7]]);
    });

    it('emits today', async () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });

        await wrapper.get('[data-vrc="today"]').trigger('click');

        expect(wrapper.emitted('today')).toHaveLength(1);
    });

    it('emits the updated range then apply on date change', async () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });

        await wrapper.get('[data-vrc="start"]').setValue('2026-01-10');
        await wrapper.get('[data-vrc="end"]').setValue('2026-02-10');

        expect(wrapper.emitted('update:filters')).toEqual([
            [{ start: '2026-01-10', end: '2026-01-31' }],
            [{ start: '2026-01-01', end: '2026-02-10' }],
        ]);
        expect(wrapper.emitted('apply')).toHaveLength(2);
    });

    it('ignores a cleared date input', async () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });

        await wrapper.get('[data-vrc="start"]').setValue('');

        expect(wrapper.emitted('update:filters')).toBeUndefined();
        expect(wrapper.emitted('apply')).toBeUndefined();
    });

    it('renders the default slot on the leading side', () => {
        const wrapper = mount(CalendarToolbar, {
            props: { filters },
            slots: { default: '<strong>Board</strong>' },
        });

        expect(wrapper.get('.vrc-toolbar__start').html()).toContain(
            '<strong>Board</strong>',
        );
    });

    it('hides decorative icons from assistive technology', () => {
        const wrapper = mount(CalendarToolbar, { props: { filters } });
        const icons = wrapper.findAll('svg');

        expect(icons).toHaveLength(3);

        for (const icon of icons) {
            expect(icon.attributes('aria-hidden')).toBe('true');
        }
    });
});
