import type { App, Plugin } from 'vue';
import CalendarLegend from './components/CalendarLegend.vue';
import CalendarToolbar from './components/CalendarToolbar.vue';
import ResourceCalendar from './components/ResourceCalendar.vue';

export { CalendarLegend, CalendarToolbar, ResourceCalendar };

export { useCalendarFilters } from './composables/useCalendarFilters';
export type {
    UseCalendarFiltersOptions,
    UseCalendarFiltersReturn,
} from './composables/useCalendarFilters';
export {
    computeResourceOffsets,
    packLanes,
    useCalendarLanes,
} from './composables/useCalendarLanes';
export type { UseCalendarLanesReturn } from './composables/useCalendarLanes';
export { useCalendarTimeline } from './composables/useCalendarTimeline';
export type { UseCalendarTimelineReturn } from './composables/useCalendarTimeline';
export { useEventStyling } from './composables/useEventStyling';
export type {
    CalendarEventStyle,
    UseEventStylingOptions,
    UseEventStylingReturn,
} from './composables/useEventStyling';

export {
    DEFAULT_EVENT_COLOR,
    DEFAULT_LABELS,
    DEFAULT_LAYOUT,
    DEFAULT_SHIFT_DAYS,
    DEFAULT_TODAY_LEAD_DAYS,
    DEFAULT_TODAY_SPAN,
    MAX_TIMELINE_DAYS,
    NOW_TICK_MS,
} from './constants';

export {
    addDays,
    buildTimeline,
    calendarDaysBetween,
    createFormatters,
    dayFraction,
    dayOffset,
    eventLabel,
    isDark,
    isSameDay,
    isWeekend,
    overlapsDay,
    overlapsInterval,
    parseDateInput,
    parseHexColor,
    resolveRange,
    shiftDateString,
    startOfDay,
    textColor,
    toDateInput,
    toTimestamp,
} from './utils';

export type {
    CalendarDateTime,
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
    LaneAssignment,
    ResourceOffsets,
} from './types';

export interface ResourceCalendarPluginOptions {
    /** Prefix for the globally registered component names, e.g. `"Vrc"`. */
    componentPrefix?: string;
}

/** Registers `ResourceCalendar`, `CalendarToolbar` and `CalendarLegend` globally. */
export const ResourceCalendarPlugin: Plugin<[ResourceCalendarPluginOptions?]> =
    {
        install(app: App, options: ResourceCalendarPluginOptions = {}): void {
            const prefix = options.componentPrefix ?? '';

            app.component(`${prefix}ResourceCalendar`, ResourceCalendar);
            app.component(`${prefix}CalendarToolbar`, CalendarToolbar);
            app.component(`${prefix}CalendarLegend`, CalendarLegend);
        },
    };

export default ResourceCalendarPlugin;
