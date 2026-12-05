# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-05

### Added

- `ResourceCalendar` component: resource rows by day columns, sticky toolbar,
  day header and resource column, overlap-aware lane packing, "now" marker,
  closed-day hatching and an optional legend.
- Generic `TResource` / `TEvent` typing that flows into props, emits and slots.
- Slots: `toolbar`, `toolbar-start`, `resource-header`, `resource`,
  `day-header`, `event`, `empty`, `legend`.
- `CalendarToolbar` and `CalendarLegend` building blocks.
- Headless composables: `useCalendarFilters`, `useCalendarTimeline`,
  `useCalendarLanes`, `useEventStyling`, plus the pure `packLanes` and
  `computeResourceOffsets` helpers.
- DST-safe date utilities (`dayOffset`, `dayFraction`, `buildTimeline`, ...).
- Labels, locale and formatter overrides for internationalisation.
- Standalone stylesheet (`@fezz02/vue-resource-calendar/style.css`) themed
  through `--vrc-*` custom properties; no CSS framework or icon library
  required. Event boxes are size containers, so short bookings hide their
  times (and then their label) instead of overlapping text.
- Interactive demo on GitHub Pages (`npm run demo:dev`, `demo:build`).

[0.1.0]: https://github.com/fezz02/vue-resource-calendar/releases/tag/v0.1.0
