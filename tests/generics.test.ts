import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import TypedUsage from './components/TypedUsage.vue';

describe('generic resource and event types', () => {
    it('passes extended objects through props, slots and emits', async () => {
        const wrapper = mount(TypedUsage);

        expect(wrapper.get('.floor').text()).toBe('Floor 3');
        expect(wrapper.get('.priority').text()).toBe('high');
        expect(wrapper.get('.vrc-event').attributes('style')).toContain(
            'background-color: #b91c1c',
        );

        await wrapper.get('.vrc-event').trigger('click');

        expect(wrapper.get('output').text()).toBe('high');
    });
});
