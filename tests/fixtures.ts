import type { CalendarEvent, CalendarResource } from '../src/types';

export function makeResource(
    index: number,
    overrides: Partial<CalendarResource> = {},
): CalendarResource {
    return {
        id: `resource-${index}`,
        name: `Resource ${index}`,
        description: null,
        color: null,
        ...overrides,
    };
}

export function makeEvent(
    index: number,
    overrides: Partial<CalendarEvent> = {},
): CalendarEvent {
    return {
        id: `event-${index}`,
        resourceId: 'resource-1',
        title: `Event ${index}`,
        subtitle: null,
        startsAt: '2026-01-05T09:00:00',
        endsAt: '2026-01-05T17:00:00',
        color: null,
        ...overrides,
    };
}
