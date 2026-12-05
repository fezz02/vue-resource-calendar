<script
    setup
    lang="ts"
    generic="TResource extends CalendarResource, TEvent extends CalendarEvent"
>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useCalendarFilters } from '../composables/useCalendarFilters';
import { useCalendarLanes } from '../composables/useCalendarLanes';
import { useCalendarTimeline } from '../composables/useCalendarTimeline';
import { useEventStyling } from '../composables/useEventStyling';
import {
    DEFAULT_LABELS,
    DEFAULT_LAYOUT,
    DEFAULT_SHIFT_DAYS,
    NOW_TICK_MS,
} from '../constants';
import type {
    CalendarDaySlotProps,
    CalendarEvent,
    CalendarEventBox,
    CalendarEventSlotProps,
    CalendarFilters,
    CalendarFormatters,
    CalendarLabels,
    CalendarLayout,
    CalendarLegendItem,
    CalendarResource,
    CalendarResourceSlotProps,
    CalendarToolbarSlotProps,
    DateClosedResolver,
    EventColorResolver,
} from '../types';
import {
    createFormatters,
    dayFraction,
    eventLabel,
    isWeekend,
    overlapsInterval,
    resolveRange,
    textColor,
    toTimestamp,
} from '../utils';
import CalendarLegend from './CalendarLegend.vue';
import CalendarToolbar from './CalendarToolbar.vue';

const props = withDefaults(
    defineProps<{
        /** First visible day, `YYYY-MM-DD`. */
        start: string;
        /** Last visible day (inclusive), `YYYY-MM-DD`. */
        end: string;
        /** Rows of the timeline, rendered in order. */
        resources: TResource[];
        /** Events; those on unknown resources or outside the range are skipped. */
        events: TEvent[];
        /** Grid dimension overrides. */
        layout?: Partial<CalendarLayout>;
        /** User-facing string overrides. */
        labels?: Partial<CalendarLabels>;
        /** BCP 47 locale for the built-in formatters. Defaults to the runtime locale. */
        locale?: string;
        /** Formatter overrides; take precedence over `locale`. */
        formatters?: Partial<CalendarFormatters>;
        /** Custom event colour lookup. */
        eventColor?: EventColorResolver<TEvent>;
        /** Marks days as closed (hatched), e.g. weekly closures or holidays. */
        isDateClosed?: DateClosedResolver;
        /** Legend swatches; the legend is hidden when empty. */
        legendItems?: CalendarLegendItem[];
        showToolbar?: boolean;
        showLegend?: boolean;
        showNowIndicator?: boolean;
        /** Days moved by the toolbar's previous/next buttons. */
        shiftDays?: number;
        /** Length in days of the range picked by "Today". */
        todaySpan?: number;
        /** Days shown before today when "Today" is pressed. */
        todayLeadDays?: number;
    }>(),
    {
        layout: () => ({}),
        labels: () => ({}),
        formatters: () => ({}),
        legendItems: () => [],
        showToolbar: true,
        showLegend: true,
        showNowIndicator: true,
        shiftDays: DEFAULT_SHIFT_DAYS,
    },
);

const emit = defineEmits<{
    /** The visible range was committed (toolbar navigation or date input). */
    apply: [filters: CalendarFilters];
    /** An event box was clicked. */
    select: [event: TEvent];
}>();

defineSlots<{
    /** Replaces the whole toolbar. */
    toolbar?: (props: CalendarToolbarSlotProps) => unknown;
    /** Leading content of the default toolbar. */
    'toolbar-start'?: () => unknown;
    /** Top-left corner above the resource column. */
    'resource-header'?: () => unknown;
    /** Content of a resource cell. */
    resource?: (props: CalendarResourceSlotProps<TResource>) => unknown;
    /** Content of a day header. */
    'day-header'?: (props: CalendarDaySlotProps) => unknown;
    /** Content of an event box. */
    event?: (props: CalendarEventSlotProps<TEvent>) => unknown;
    /** Shown instead of the rows when there are no resources. */
    empty?: () => unknown;
    /** Replaces the legend. */
    legend?: (props: { items: CalendarLegendItem[] }) => unknown;
}>();

const layout = computed<CalendarLayout>(() => ({
    ...DEFAULT_LAYOUT,
    ...props.layout,
}));

const text = computed<CalendarLabels>(() => ({
    ...DEFAULT_LABELS,
    ...props.labels,
}));

const format = computed<CalendarFormatters>(() => ({
    ...createFormatters(props.locale),
    ...props.formatters,
}));

const { filters, apply, setRange, shiftRange, jumpToToday } =
    useCalendarFilters({
        start: () => props.start,
        end: () => props.end,
        onApply: (next) => {
            emit('apply', next);
        },
        todaySpan: props.todaySpan,
        todayLeadDays: props.todayLeadDays,
    });

const now = ref(new Date());
let nowTimer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
    nowTimer = setInterval(() => {
        now.value = new Date();
    }, NOW_TICK_MS);
});

onBeforeUnmount(() => {
    clearInterval(nowTimer);
});

const { timelineDates, todayColumnIndex } = useCalendarTimeline(filters, now);

const visibleEvents = computed<TEvent[]>(() => {
    const range = resolveRange(filters.value.start, filters.value.end);

    if (range === null) {
        return [];
    }

    const known = new Set(props.resources.map((resource) => resource.id));

    return props.events
        .filter(
            (event) =>
                known.has(event.resourceId) &&
                overlapsInterval(event, range.start, range.endExclusive),
        )
        .sort((a, b) => toTimestamp(a.startsAt) - toTimestamp(b.startsAt));
});

const { laneAssignment, resourceTopOffsets } = useCalendarLanes(
    () => props.resources,
    visibleEvents,
    () => layout.value.rowHeight,
);

const { eventColor, eventBox } = useEventStyling<TEvent>({
    filters,
    layout,
    laneAssignment,
    resourceTopOffsets,
    eventColor: (event) => props.eventColor?.(event),
});

const selectedEventId = ref<string | null>(null);

const positionedEvents = computed(() =>
    visibleEvents.value
        .map((event) => ({ event, box: eventBox(event) }))
        .filter(
            (entry): entry is { event: TEvent; box: CalendarEventBox } =>
                entry.box !== null,
        )
        .map(({ event, box }) => {
            const background = eventColor(event);
            const foreground = textColor(background);
            const slot: CalendarEventSlotProps<TEvent> = {
                event,
                label: eventLabel(event),
                color: background,
                textColor: foreground,
                startTime: format.value.time(new Date(event.startsAt)),
                endTime: format.value.time(new Date(event.endsAt)),
                selected: selectedEventId.value === event.id,
            };

            return {
                event,
                box,
                slot,
                style: {
                    left: `${box.left}px`,
                    top: `${box.top}px`,
                    width: `${box.width}px`,
                    height: `${box.height}px`,
                    backgroundColor: background,
                    color: foreground,
                },
            };
        }),
);

const days = computed(() =>
    timelineDates.value.map((date, index) => ({
        date,
        index,
        key: date.toISOString(),
        isToday: index === todayColumnIndex.value,
        isWeekend: isWeekend(date),
        isClosed: props.isDateClosed?.(date) ?? false,
    })),
);

const tableWidth = computed(
    () =>
        layout.value.resourceColumnWidth +
        timelineDates.value.length * layout.value.dayColumnWidth,
);

const rangeLabel = computed(() => {
    const dates = timelineDates.value;
    const first = dates[0];
    const last = dates[dates.length - 1];

    if (first === undefined || last === undefined) {
        return '';
    }

    return `${format.value.day(first)} – ${format.value.day(last)}`;
});

const nowIndicator = computed(() => {
    if (!props.showNowIndicator || todayColumnIndex.value < 0) {
        return null;
    }

    const column = todayColumnIndex.value + dayFraction(now.value);

    return {
        left:
            layout.value.resourceColumnWidth +
            column * layout.value.dayColumnWidth,
        time: format.value.time(now.value),
    };
});

function rowHeight(resource: TResource): number {
    return lanesOf(resource) * layout.value.rowHeight;
}

function lanesOf(resource: TResource): number {
    return laneAssignment.value.resourceLanes.get(resource.id) ?? 1;
}

const bodyScrollLeft = ref(0);

function onBodyScroll(event: Event): void {
    bodyScrollLeft.value = (event.target as HTMLElement).scrollLeft;
}

function onUpdateFilters(next: CalendarFilters): void {
    setRange(next);
}

function selectEvent(event: TEvent): void {
    selectedEventId.value = event.id;
    emit('select', event);
}

defineExpose({ filters, apply, setRange, shiftRange, jumpToToday });
</script>

<template>
    <div class="vrc" :class="{ 'vrc--with-toolbar': showToolbar }">
        <template v-if="showToolbar">
            <slot
                name="toolbar"
                :filters="filters"
                :range-label="rangeLabel"
                :apply="apply"
                :set-range="setRange"
                :shift-range="shiftRange"
                :jump-to-today="jumpToToday"
            >
                <CalendarToolbar
                    :filters="filters"
                    :labels="labels"
                    :shift-days="shiftDays"
                    @update:filters="onUpdateFilters"
                    @apply="apply"
                    @shift="shiftRange"
                    @today="jumpToToday"
                >
                    <slot name="toolbar-start" />
                </CalendarToolbar>
            </slot>
        </template>

        <div class="vrc-header" :style="{ height: `${layout.headerHeight}px` }">
            <div
                class="vrc-header__track"
                :style="{
                    width: `${tableWidth}px`,
                    transform: `translateX(${-bodyScrollLeft}px)`,
                }"
            >
                <div
                    class="vrc-header__days"
                    :style="{ left: `${layout.resourceColumnWidth}px` }"
                >
                    <div
                        v-for="day in days"
                        :key="day.key"
                        class="vrc-day-header"
                        :class="{
                            'vrc-day--closed': day.isClosed,
                            'vrc-day--today': day.isToday,
                            'vrc-day--weekend': day.isWeekend,
                        }"
                        :style="{
                            width: `${layout.dayColumnWidth}px`,
                            minWidth: `${layout.dayColumnWidth}px`,
                        }"
                    >
                        <slot
                            name="day-header"
                            :date="day.date"
                            :index="day.index"
                            :is-today="day.isToday"
                            :is-weekend="day.isWeekend"
                            :is-closed="day.isClosed"
                        >
                            <span class="vrc-day-header__weekday">{{
                                format.weekday(day.date)
                            }}</span>
                            <span class="vrc-day-header__date">{{
                                format.day(day.date)
                            }}</span>
                        </slot>
                    </div>
                </div>
            </div>
            <div
                class="vrc-header__corner"
                :style="{ width: `${layout.resourceColumnWidth}px` }"
            >
                <slot name="resource-header">{{ text.resources }}</slot>
            </div>
        </div>

        <div class="vrc-body" data-vrc="body" @scroll="onBodyScroll">
            <div class="vrc-body__track" :style="{ width: `${tableWidth}px` }">
                <table class="vrc-grid">
                    <tbody>
                        <tr v-for="resource in resources" :key="resource.id">
                            <th
                                scope="row"
                                class="vrc-resource"
                                :style="{
                                    width: `${layout.resourceColumnWidth}px`,
                                    minWidth: `${layout.resourceColumnWidth}px`,
                                    maxWidth: `${layout.resourceColumnWidth}px`,
                                    height: `${rowHeight(resource)}px`,
                                }"
                            >
                                <slot
                                    name="resource"
                                    :resource="resource"
                                    :lanes="lanesOf(resource)"
                                >
                                    <div class="vrc-resource__name">
                                        {{ resource.name }}
                                    </div>
                                    <div
                                        v-if="resource.description"
                                        class="vrc-resource__description"
                                    >
                                        {{ resource.description }}
                                    </div>
                                    <span
                                        v-if="resource.color"
                                        class="vrc-resource__stripe"
                                        :style="{
                                            backgroundColor: resource.color,
                                        }"
                                    />
                                </slot>
                            </th>
                            <td
                                v-for="day in days"
                                :key="day.key"
                                class="vrc-cell"
                                :class="{
                                    'vrc-day--closed': day.isClosed,
                                    'vrc-day--today': day.isToday,
                                    'vrc-day--weekend': day.isWeekend,
                                }"
                                :style="{
                                    width: `${layout.dayColumnWidth}px`,
                                    minWidth: `${layout.dayColumnWidth}px`,
                                    maxWidth: `${layout.dayColumnWidth}px`,
                                    height: `${rowHeight(resource)}px`,
                                }"
                            >
                                <div
                                    v-if="day.isClosed"
                                    class="vrc-cell__closed"
                                    :title="text.closed"
                                    :aria-label="text.closed"
                                />
                            </td>
                        </tr>
                        <tr v-if="resources.length === 0">
                            <td
                                :colspan="days.length + 1"
                                class="vrc-empty"
                                data-vrc="empty"
                            >
                                <slot name="empty">{{ text.empty }}</slot>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <div
                    v-if="nowIndicator"
                    class="vrc-now"
                    data-vrc="now"
                    :style="{
                        left: `${nowIndicator.left}px`,
                        height: `${resourceTopOffsets.total}px`,
                    }"
                >
                    <span class="vrc-now__time">{{ nowIndicator.time }}</span>
                    <span class="vrc-now__line" />
                    <span class="vrc-now__dot" />
                </div>

                <div
                    v-if="resources.length > 0"
                    class="vrc-events"
                    :style="{
                        width: `${tableWidth}px`,
                        height: `${resourceTopOffsets.total}px`,
                    }"
                >
                    <button
                        v-for="entry in positionedEvents"
                        :key="entry.event.id"
                        type="button"
                        class="vrc-event"
                        :class="{
                            'vrc-event--selected': entry.slot.selected,
                            'vrc-event--clipped-start': entry.box.clippedStart,
                            'vrc-event--clipped-end': entry.box.clippedEnd,
                        }"
                        :style="entry.style"
                        :title="entry.slot.label"
                        :aria-pressed="entry.slot.selected"
                        :data-event-id="entry.event.id"
                        @click="selectEvent(entry.event)"
                    >
                        <slot name="event" v-bind="entry.slot">
                            <span class="vrc-event__start">{{
                                entry.slot.startTime
                            }}</span>
                            <span class="vrc-event__label">{{
                                entry.slot.label
                            }}</span>
                            <span class="vrc-event__end">{{
                                entry.slot.endTime
                            }}</span>
                        </slot>
                    </button>
                </div>
            </div>
        </div>

        <template v-if="showLegend">
            <slot name="legend" :items="legendItems">
                <CalendarLegend
                    v-if="legendItems.length > 0"
                    :items="legendItems"
                    :title="text.legend"
                />
            </slot>
        </template>
    </div>
</template>
