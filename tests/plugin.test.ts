import { describe, expect, it } from 'vitest';
import { createApp } from 'vue';
import * as entry from '../src/main';
import ResourceCalendarPlugin, {
    CalendarLegend,
    CalendarToolbar,
    ResourceCalendar,
} from '../src/index';

describe('ResourceCalendarPlugin', () => {
    it('registers every component globally', () => {
        const app = createApp({});

        app.use(ResourceCalendarPlugin);

        expect(app.component('ResourceCalendar')).toBe(ResourceCalendar);
        expect(app.component('CalendarToolbar')).toBe(CalendarToolbar);
        expect(app.component('CalendarLegend')).toBe(CalendarLegend);
    });

    it('supports a name prefix', () => {
        const app = createApp({});

        app.use(ResourceCalendarPlugin, { componentPrefix: 'Vrc' });

        expect(app.component('VrcResourceCalendar')).toBe(ResourceCalendar);
        expect(app.component('ResourceCalendar')).toBeUndefined();
    });
});

describe('build entry', () => {
    it('re-exports the public API and the plugin as default', () => {
        expect(entry.default).toBe(ResourceCalendarPlugin);
        expect(entry.ResourceCalendar).toBe(ResourceCalendar);
        expect(typeof entry.useCalendarLanes).toBe('function');
        expect(typeof entry.packLanes).toBe('function');
        expect(entry.DEFAULT_LAYOUT.rowHeight).toBeGreaterThan(0);
    });
});
