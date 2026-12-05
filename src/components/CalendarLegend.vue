<script setup lang="ts">
import { DEFAULT_LABELS } from '../constants';
import type { CalendarLegendItem } from '../types';

withDefaults(
    defineProps<{
        /** Swatches to show, in order. */
        items: CalendarLegendItem[];
        /** Heading shown before the swatches. */
        title?: string;
    }>(),
    {
        title: DEFAULT_LABELS.legend,
    },
);

defineSlots<{
    /** Custom rendering of a single swatch. */
    item?: (props: { item: CalendarLegendItem }) => unknown;
}>();
</script>

<template>
    <div class="vrc-legend">
        <span class="vrc-legend__title">{{ title }}</span>
        <ul class="vrc-legend__items">
            <li
                v-for="item in items"
                :key="`${item.label}-${item.color}`"
                class="vrc-legend__item"
            >
                <slot name="item" :item="item">
                    <span
                        class="vrc-legend__swatch"
                        :style="{ backgroundColor: item.color }"
                    />
                    <span>{{ item.label }}</span>
                </slot>
            </li>
        </ul>
    </div>
</template>
