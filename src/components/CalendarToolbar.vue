<script setup lang="ts">
import { computed } from 'vue';
import { DEFAULT_LABELS, DEFAULT_SHIFT_DAYS } from '../constants';
import type { CalendarFilters, CalendarLabels } from '../types';

const props = withDefaults(
    defineProps<{
        /** Current range. */
        filters: CalendarFilters;
        /** Overrides for the toolbar strings. */
        labels?: Partial<CalendarLabels>;
        /** Days moved by the previous/next buttons. */
        shiftDays?: number;
    }>(),
    {
        labels: () => ({}),
        shiftDays: DEFAULT_SHIFT_DAYS,
    },
);

const emit = defineEmits<{
    /** A date input changed; carries the full next range. */
    'update:filters': [filters: CalendarFilters];
    /** The range should be committed (fired right after `update:filters`). */
    apply: [];
    /** Previous/next pressed; carries the signed number of days. */
    shift: [days: number];
    /** "Today" pressed. */
    today: [];
}>();

defineSlots<{
    /** Content on the leading side of the toolbar (title, filters, ...). */
    default?: () => unknown;
}>();

const text = computed<CalendarLabels>(() => ({
    ...DEFAULT_LABELS,
    ...props.labels,
}));

function onDateChange(field: keyof CalendarFilters, event: Event): void {
    const value = (event.target as HTMLInputElement).value;

    if (value === '') {
        return;
    }

    emit('update:filters', { ...props.filters, [field]: value });
    emit('apply');
}
</script>

<template>
    <div class="vrc-toolbar">
        <div class="vrc-toolbar__start">
            <slot />
        </div>
        <div class="vrc-toolbar__controls">
            <button
                type="button"
                class="vrc-button vrc-button--icon"
                :aria-label="text.previous"
                :title="text.previous"
                data-vrc="previous"
                @click="emit('shift', -shiftDays)"
            >
                <svg
                    class="vrc-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                >
                    <path d="m15 18-6-6 6-6" />
                </svg>
            </button>
            <input
                type="date"
                class="vrc-input"
                :value="filters.start"
                :max="filters.end"
                :aria-label="text.startDate"
                data-vrc="start"
                @change="onDateChange('start', $event)"
            />
            <input
                type="date"
                class="vrc-input"
                :value="filters.end"
                :min="filters.start"
                :aria-label="text.endDate"
                data-vrc="end"
                @change="onDateChange('end', $event)"
            />
            <button
                type="button"
                class="vrc-button"
                data-vrc="today"
                @click="emit('today')"
            >
                <svg
                    class="vrc-icon vrc-icon--accent"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18m-12 6 2 2 4-4" />
                </svg>
                {{ text.today }}
            </button>
            <button
                type="button"
                class="vrc-button vrc-button--icon"
                :aria-label="text.next"
                :title="text.next"
                data-vrc="next"
                @click="emit('shift', shiftDays)"
            >
                <svg
                    class="vrc-icon"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                >
                    <path d="m9 18 6-6-6-6" />
                </svg>
            </button>
        </div>
    </div>
</template>
