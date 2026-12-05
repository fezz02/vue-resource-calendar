<script setup lang="ts">
import { computed, ref, shallowRef, watchEffect } from 'vue';
import { ResourceCalendar, addDays, parseDateInput, toDateInput } from '../src';
import type {
    CalendarFilters,
    CalendarLabels,
    CalendarLegendItem,
} from '../src';
import { RESOURCES, STATUS_COLORS, generateEvents } from './data';
import type { DemoEvent, DemoStatus } from './data';

type Locale = 'en' | 'it';
type Theme = 'light' | 'dark';

const REPOSITORY_URL = 'https://github.com/fezz02/vue-resource-calendar';
const NPM_URL = 'https://www.npmjs.com/package/@fezz02/vue-resource-calendar';
const INSTALL_COMMAND = 'npm install @fezz02/vue-resource-calendar';

const LABELS: Record<Locale, Partial<CalendarLabels>> = {
    en: {},
    it: {
        resources: 'Risorse',
        legend: 'Legenda',
        today: 'Oggi',
        previous: 'Periodo precedente',
        next: 'Periodo successivo',
        startDate: 'Data inizio',
        endDate: 'Data fine',
        empty: 'Nessuna risorsa',
        closed: 'Chiuso',
    },
};

const STATUS_NAMES: Record<Locale, Record<DemoStatus, string>> = {
    en: {
        confirmed: 'Confirmed',
        pending: 'Pending',
        active: 'In progress',
        maintenance: 'Maintenance',
    },
    it: {
        confirmed: 'Confermata',
        pending: 'In attesa',
        active: 'In corso',
        maintenance: 'Manutenzione',
    },
};

const today = new Date();
const start = ref(toDateInput(addDays(today, -2)));
const end = ref(toDateInput(addDays(today, 18)));
const events = shallowRef<DemoEvent[]>(
    generateEvents(addDays(today, -2), addDays(today, 18)),
);
const selected = ref<DemoEvent | null>(null);

const locale = ref<Locale>('en');
const theme = ref<Theme>(
    window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light',
);

watchEffect(() => {
    document.documentElement.dataset.theme = theme.value;
});
const dayColumnWidth = ref(120);
const showLegend = ref(true);
const showNowIndicator = ref(true);
const closeSundays = ref(true);
const copied = ref(false);

const legendItems = computed<CalendarLegendItem[]>(() =>
    (Object.keys(STATUS_COLORS) as DemoStatus[]).map((status) => ({
        label: STATUS_NAMES[locale.value][status],
        color: STATUS_COLORS[status],
    })),
);

const selectedResource = computed(
    () =>
        RESOURCES.find(
            (resource) => resource.id === selected.value?.resourceId,
        ) ?? null,
);

const dateTimeFormat = computed(
    () =>
        new Intl.DateTimeFormat(locale.value, {
            weekday: 'short',
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
        }),
);

function eventColor(event: DemoEvent): string {
    return STATUS_COLORS[event.status];
}

function isSunday(date: Date): boolean {
    return closeSundays.value && date.getDay() === 0;
}

function onApply(filters: CalendarFilters): void {
    const from = parseDateInput(filters.start);
    const to = parseDateInput(filters.end);

    if (from === null || to === null) {
        return;
    }

    start.value = filters.start;
    end.value = filters.end;
    events.value = generateEvents(from, to);
    selected.value = null;
}

function formatDate(value: Date | string): string {
    return dateTimeFormat.value.format(new Date(value));
}

async function copyInstall(): Promise<void> {
    await navigator.clipboard.writeText(INSTALL_COMMAND);
    copied.value = true;
    window.setTimeout(() => {
        copied.value = false;
    }, 1500);
}
</script>

<template>
    <div class="demo" :class="`demo--${theme}`">
        <header class="demo__hero">
            <div>
                <h1 class="demo__title">vue-resource-calendar</h1>
                <p class="demo__tagline">
                    A Vue 3 resource-timeline calendar. One row per resource,
                    one column per day, overlapping bookings packed into lanes.
                    Typed generics, slots for every part, zero dependencies
                    besides Vue.
                </p>
            </div>
            <nav class="demo__links">
                <a :href="REPOSITORY_URL" target="_blank" rel="noopener"
                    >GitHub</a
                >
                <a :href="NPM_URL" target="_blank" rel="noopener">npm</a>
                <button
                    type="button"
                    class="demo__install"
                    @click="copyInstall"
                >
                    <code>{{ INSTALL_COMMAND }}</code>
                    <span>{{ copied ? 'Copied' : 'Copy' }}</span>
                </button>
            </nav>
        </header>

        <section class="demo__controls" aria-label="Demo settings">
            <label>
                Theme
                <select v-model="theme">
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                </select>
            </label>
            <label>
                Language
                <select v-model="locale">
                    <option value="en">English</option>
                    <option value="it">Italiano</option>
                </select>
            </label>
            <label>
                Day width
                <input
                    v-model.number="dayColumnWidth"
                    type="range"
                    min="60"
                    max="220"
                    step="10"
                />
                <output>{{ dayColumnWidth }}px</output>
            </label>
            <label class="demo__check"
                ><input v-model="showLegend" type="checkbox" /> Legend</label
            >
            <label class="demo__check"
                ><input v-model="showNowIndicator" type="checkbox" /> Now
                marker</label
            >
            <label class="demo__check"
                ><input v-model="closeSundays" type="checkbox" /> Closed on
                Sundays</label
            >
        </section>

        <main class="demo__calendar">
            <ResourceCalendar
                :start="start"
                :end="end"
                :resources="RESOURCES"
                :events="events"
                :locale="locale"
                :labels="LABELS[locale]"
                :layout="{ dayColumnWidth }"
                :event-color="eventColor"
                :is-date-closed="isSunday"
                :legend-items="legendItems"
                :show-legend="showLegend"
                :show-now-indicator="showNowIndicator"
                @apply="onApply"
                @select="selected = $event"
            />
        </main>

        <aside v-if="selected" class="demo__details" aria-live="polite">
            <span
                class="demo__swatch"
                :style="{ background: eventColor(selected) }"
            />
            <div>
                <strong>{{ selected.title }}</strong>
                <span class="demo__muted"> · {{ selected.subtitle }}</span>
                <p class="demo__muted">
                    {{ selectedResource?.name }} ·
                    {{ STATUS_NAMES[locale][selected.status] }} ·
                    {{ formatDate(selected.startsAt) }} →
                    {{ formatDate(selected.endsAt) }}
                </p>
            </div>
            <button
                type="button"
                class="demo__close"
                aria-label="Close"
                @click="selected = null"
            >
                ×
            </button>
        </aside>
        <p v-else class="demo__hint">
            Click a booking to see the <code>select</code> event. Move the range
            with the toolbar to fire <code>apply</code>.
        </p>

        <footer class="demo__footer">
            MIT licensed · data on this page is generated in the browser
        </footer>
    </div>
</template>
