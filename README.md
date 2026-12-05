# vue-resource-calendar

[![CI](https://github.com/fezz02/vue-resource-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/fezz02/vue-resource-calendar/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@fezz02/vue-resource-calendar.svg)](https://www.npmjs.com/package/@fezz02/vue-resource-calendar)
[![license](https://img.shields.io/npm/l/@fezz02/vue-resource-calendar.svg)](./LICENSE)

**[Live demo →](https://fezz02.github.io/vue-resource-calendar/)**

A Vue 3 resource-timeline calendar: one row per resource (room, machine, desk,
person, ...), one column per day, events packed into lanes so overlaps never
hide each other.

- Overlap-aware lane packing per resource
- Sticky toolbar, day header and resource column; synced horizontal scroll
- DST-safe positioning (23- and 25-hour days stay aligned)
- "Now" marker, closed-day hatching, optional legend
- Fully typed generics: your own resource/event shapes flow into slots and emits
- Slots for every visual part; labels, locale and formatters for i18n
- Headless composables if you want to render it yourself
- Zero runtime dependencies besides `vue`; plain CSS themed with custom properties

## Install

```bash
npm install @fezz02/vue-resource-calendar
```

Requires `vue` 3.4 or newer.

## Usage

```vue
<script setup lang="ts">
import { ResourceCalendar } from '@fezz02/vue-resource-calendar';
import type {
    CalendarEvent,
    CalendarFilters,
    CalendarResource,
} from '@fezz02/vue-resource-calendar';
import '@fezz02/vue-resource-calendar/style.css';

const resources: CalendarResource[] = [
    { id: 'a', name: 'Resource A', description: 'Group 1', color: '#16a34a' },
    { id: 'b', name: 'Resource B' },
];

const events: CalendarEvent[] = [
    {
        id: '1',
        resourceId: 'a',
        title: 'Event 1',
        subtitle: 'Ref 001',
        startsAt: '2026-05-04T09:00:00',
        endsAt: '2026-05-06T17:00:00',
        color: '#2563eb',
    },
];

function onApply(range: CalendarFilters): void {
    // Fetch events for range.start .. range.end
}

function onSelect(event: CalendarEvent): void {
    // Open a detail view
}
</script>

<template>
    <ResourceCalendar
        start="2026-05-01"
        end="2026-05-31"
        :resources="resources"
        :events="events"
        @apply="onApply"
        @select="onSelect"
    />
</template>
```

Prefer global registration? `app.use(ResourceCalendarPlugin)` (the default
export) registers `ResourceCalendar`, `CalendarToolbar` and `CalendarLegend`;
pass `{ componentPrefix: 'Vrc' }` to prefix the names.

### Data shapes

```ts
interface CalendarResource {
    id: string;
    name: string;
    description?: string | null; // second line in the resource cell
    color?: string | null; // accent stripe
}

interface CalendarEvent {
    id: string;
    resourceId: string;
    title: string;
    subtitle?: string | null;
    startsAt: string | Date; // ISO-8601 string or Date
    endsAt: string | Date; // exclusive
    color?: string | null;
}
```

Extra fields are welcome: the component is generic, so a `Booking extends
CalendarEvent` you pass in is what you get back in `@select` and slot scopes.

Days are local calendar days of the viewer. Events outside the visible range or
on an unknown resource are skipped; events crossing the range edges are clipped
and flagged (`vrc-event--clipped-start` / `--clipped-end`).

## API

### `ResourceCalendar` props

| Prop               | Type                                | Default          | Description                                                        |
| ------------------ | ----------------------------------- | ---------------- | ------------------------------------------------------------------ |
| `start`            | `string`                            | required         | First visible day, `YYYY-MM-DD`.                                   |
| `end`              | `string`                            | required         | Last visible day (inclusive), `YYYY-MM-DD`.                        |
| `resources`        | `TResource[]`                       | required         | Rows, rendered in order.                                           |
| `events`           | `TEvent[]`                          | required         | Events to place.                                                   |
| `layout`           | `Partial<CalendarLayout>`           | `DEFAULT_LAYOUT` | Column widths, row and header heights, event gap, min event width. |
| `labels`           | `Partial<CalendarLabels>`           | `DEFAULT_LABELS` | Every user-facing string.                                          |
| `locale`           | `string`                            | runtime locale   | BCP 47 locale for the built-in formatters.                         |
| `formatters`       | `Partial<CalendarFormatters>`       | `Intl`-based     | Override `day`, `weekday` and `time` formatting.                   |
| `eventColor`       | `(event: TEvent) => string \| null` | -                | Colour resolver; falls back to `event.color`, then a neutral grey. |
| `isDateClosed`     | `(date: Date) => boolean`           | -                | Hatches closed days (weekly closures, holidays, ...).              |
| `legendItems`      | `CalendarLegendItem[]`              | `[]`             | Legend swatches; the legend is hidden when empty.                  |
| `showToolbar`      | `boolean`                           | `true`           | Render the built-in toolbar.                                       |
| `showLegend`       | `boolean`                           | `true`           | Render the legend (when it has items).                             |
| `showNowIndicator` | `boolean`                           | `true`           | Render the current-time marker when today is visible.              |
| `shiftDays`        | `number`                            | `7`              | Days moved by the previous/next buttons.                           |
| `todaySpan`        | `number`                            | `45`             | Length of the range picked by "Today".                             |
| `todayLeadDays`    | `number`                            | `3`              | Days shown before today when "Today" is pressed.                   |

### Events

| Event    | Payload                          | When                                                  |
| -------- | -------------------------------- | ----------------------------------------------------- |
| `apply`  | `{ start: string; end: string }` | The range changed through the toolbar or exposed API. |
| `select` | `TEvent`                         | An event box was clicked.                             |

The component keeps its own working range and re-syncs it when `start` / `end`
change, so you can either treat it as uncontrolled or feed the range back.

### Slots

| Slot              | Scope                                                                      |
| ----------------- | -------------------------------------------------------------------------- |
| `toolbar`         | `{ filters, rangeLabel, apply, setRange, shiftRange, jumpToToday }`        |
| `toolbar-start`   | -                                                                          |
| `resource-header` | -                                                                          |
| `resource`        | `{ resource: TResource, lanes: number }`                                   |
| `day-header`      | `{ date, index, isToday, isWeekend, isClosed }`                            |
| `event`           | `{ event: TEvent, label, color, textColor, startTime, endTime, selected }` |
| `empty`           | -                                                                          |
| `legend`          | `{ items: CalendarLegendItem[] }`                                          |

### Exposed instance API

Via a template ref: `filters`, `apply()`, `setRange(range)`,
`shiftRange(days)`, `jumpToToday()`.

### Building blocks

- `CalendarToolbar` - props `filters`, `labels?`, `shiftDays?`; emits
  `update:filters`, `apply`, `shift(days)`, `today`; default slot for leading
  content.
- `CalendarLegend` - props `items`, `title?`; `item` slot.

### Composables and helpers

| Export                                                                                  | Purpose                                                            |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `useCalendarFilters({ start, end, onApply?, todaySpan?, todayLeadDays? })`              | Range state with `apply`, `setRange`, `shiftRange`, `jumpToToday`. |
| `useCalendarTimeline(filters, now?)`                                                    | `timelineDates` and `todayColumnIndex`.                            |
| `useCalendarLanes(resources, events, rowHeight)`                                        | `laneAssignment` and `resourceTopOffsets`.                         |
| `useEventStyling({ filters, layout, laneAssignment, resourceTopOffsets, eventColor? })` | `eventColor`, `eventBox`, `eventStyle`.                            |
| `packLanes`, `computeResourceOffsets`                                                   | Pure lane packing and row offsets.                                 |
| `buildTimeline`, `resolveRange`, `dayOffset`, `dayFraction`, `overlapsDay`, ...         | DST-safe date helpers.                                             |
| `isDark`, `textColor`, `parseHexColor`                                                  | Colour helpers.                                                    |
| `createFormatters(locale?)`                                                             | The default `Intl` formatters.                                     |

All composable inputs accept plain values, refs or getters.

## Examples

### Localised labels and dates

```vue
<ResourceCalendar
    v-bind="calendar"
    locale="de-DE"
    :labels="{ today: 'Heute', resources: 'Räume', empty: 'Keine Einträge' }"
/>
```

### Colour by status

```ts
interface Booking extends CalendarEvent {
    status: 'confirmed' | 'pending';
}

const statusColors: Record<Booking['status'], string> = {
    confirmed: '#2563eb',
    pending: '#d97706',
};

const eventColor = (booking: Booking) => statusColors[booking.status];
```

```vue
<ResourceCalendar
    :events="bookings"
    :event-color="eventColor"
    :legend-items="[
        { label: 'Confirmed', color: '#2563eb' },
        { label: 'Pending', color: '#d97706' },
    ]"
/>
```

### Closed days

```vue
<ResourceCalendar :is-date-closed="(date) => date.getDay() === 0" />
```

### Custom event content

```vue
<ResourceCalendar :resources="resources" :events="bookings">
    <template #event="{ event, startTime }">
        <strong>{{ event.title }}</strong> <small>{{ startTime }}</small>
    </template>
</ResourceCalendar>
```

## Theming

The stylesheet uses plain CSS with low-specificity `vrc-*` classes. Every
colour and offset is a custom property, so theming is a matter of overriding
variables on any ancestor:

```css
.my-planner {
    --vrc-accent: #7c3aed;
    --vrc-bg: #ffffff;
    --vrc-border: #e5e7eb;
    --vrc-font-family: 'Inter', sans-serif;
    /* Height of a fixed app header the sticky parts should stop below. */
    --vrc-sticky-top: 4rem;
}
```

Available tokens: `--vrc-bg`, `--vrc-surface`, `--vrc-surface-strong`,
`--vrc-border`, `--vrc-border-strong`, `--vrc-text`, `--vrc-text-soft`,
`--vrc-text-muted`, `--vrc-accent`, `--vrc-now`, `--vrc-radius`,
`--vrc-event-shadow`, `--vrc-event-border`, `--vrc-closed-stripe`,
`--vrc-font-family`, `--vrc-mono-font-family`, `--vrc-sticky-top`,
`--vrc-toolbar-height`, plus the optional tints `--vrc-today-bg`,
`--vrc-today-header-bg`, `--vrc-weekend-bg`, `--vrc-weekend-header-bg`,
`--vrc-closed-bg` and `--vrc-closed-header-bg`.

## License

[MIT](./LICENSE)
