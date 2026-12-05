import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CalendarLegend from '../src/components/CalendarLegend.vue';

const items = [
    { label: 'Confirmed', color: '#2563eb' },
    { label: 'Pending', color: '#d97706' },
];

describe('CalendarLegend', () => {
    it('renders a swatch per item', () => {
        const wrapper = mount(CalendarLegend, { props: { items } });
        const entries = wrapper.findAll('.vrc-legend__item');

        expect(entries).toHaveLength(2);
        expect(entries[0]?.text()).toBe('Confirmed');
        expect(
            entries[1]?.get('.vrc-legend__swatch').attributes('style'),
        ).toContain('background-color');
    });

    it('uses the default and custom titles', () => {
        expect(
            mount(CalendarLegend, { props: { items } })
                .get('.vrc-legend__title')
                .text(),
        ).toBe('Legend');
        expect(
            mount(CalendarLegend, { props: { items, title: 'Key' } })
                .get('.vrc-legend__title')
                .text(),
        ).toBe('Key');
    });

    it('renders an empty list without errors', () => {
        const wrapper = mount(CalendarLegend, { props: { items: [] } });

        expect(wrapper.findAll('.vrc-legend__item')).toHaveLength(0);
    });

    it('supports a custom item slot', () => {
        const wrapper = mount(CalendarLegend, {
            props: { items },
            slots: {
                item: `<template #item="{ item }"><em>{{ item.label }}!</em></template>`,
            },
        });

        expect(wrapper.findAll('em').map((node) => node.text())).toEqual([
            'Confirmed!',
            'Pending!',
        ]);
        expect(wrapper.find('.vrc-legend__swatch').exists()).toBe(false);
    });
});
