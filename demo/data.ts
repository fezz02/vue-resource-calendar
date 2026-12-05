import { addDays, startOfDay } from '../src';
import type { CalendarEvent, CalendarResource } from '../src';

export type DemoStatus = 'confirmed' | 'pending' | 'active' | 'maintenance';

export interface DemoResource extends CalendarResource {
    group: string;
}

export interface DemoEvent extends CalendarEvent {
    status: DemoStatus;
    guests: number;
}

export const STATUS_COLORS: Record<DemoStatus, string> = {
    confirmed: '#2563eb',
    pending: '#f59e0b',
    active: '#16a34a',
    maintenance: '#64748b',
};

export const RESOURCES: DemoResource[] = [
    {
        id: 'room-aurora',
        name: 'Aurora',
        description: 'Meeting room · 8 seats',
        color: '#8b5cf6',
        group: 'rooms',
    },
    {
        id: 'room-borealis',
        name: 'Borealis',
        description: 'Meeting room · 14 seats',
        color: '#8b5cf6',
        group: 'rooms',
    },
    {
        id: 'studio',
        name: 'Studio',
        description: 'Photo & video set',
        color: '#ec4899',
        group: 'rooms',
    },
    {
        id: 'van-1',
        name: 'Van 01',
        description: 'Cargo van · 9 m³',
        color: '#0ea5e9',
        group: 'vehicles',
    },
    {
        id: 'van-2',
        name: 'Van 02',
        description: 'Cargo van · 12 m³',
        color: '#0ea5e9',
        group: 'vehicles',
    },
    {
        id: 'ebike-1',
        name: 'E-bike 01',
        description: 'City e-bike',
        color: '#14b8a6',
        group: 'vehicles',
    },
    {
        id: 'ebike-2',
        name: 'E-bike 02',
        description: 'Trekking e-bike',
        color: '#14b8a6',
        group: 'vehicles',
    },
    {
        id: 'kayak',
        name: 'Kayak',
        description: 'Two-seater',
        color: '#f97316',
        group: 'outdoor',
    },
    {
        id: 'camera',
        name: 'Camera kit',
        description: 'Body, 3 lenses, tripod',
        color: '#eab308',
        group: 'equipment',
    },
    {
        id: 'projector',
        name: 'Projector',
        description: '4K, portable screen',
        color: '#eab308',
        group: 'equipment',
    },
];

const TITLES = [
    'Northwind',
    'Blue Harbor',
    'Atlas Group',
    'Lumen Lab',
    'Pine & Co',
    'Riverside',
    'Kite Studio',
    'Orbit',
    'Maple Works',
    'Solace',
];
const STATUSES: DemoStatus[] = [
    'confirmed',
    'confirmed',
    'confirmed',
    'pending',
    'active',
    'maintenance',
];

/** Small deterministic PRNG, so the same range always yields the same bookings. */
function seeded(seed: number): () => number {
    let state = seed >>> 0;

    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function dayNumber(date: Date): number {
    return Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
            86_400_000,
    );
}

function pick<T>(items: readonly T[], random: () => number): T {
    const item = items[Math.floor(random() * items.length)];

    if (item === undefined) {
        throw new Error('pick() needs a non-empty list');
    }

    return item;
}

/**
 * Bookings for every resource between `start` and `end` (inclusive), generated
 * per day so overlapping and multi-day events appear naturally. Stands in for
 * the API call a real app would make on `apply`.
 */
export function generateEvents(start: Date, end: Date): DemoEvent[] {
    const events: DemoEvent[] = [];
    const from = addDays(startOfDay(start), -3);
    const to = startOfDay(end);

    RESOURCES.forEach((resource, resourceIndex) => {
        for (let date = from; date <= to; date = addDays(date, 1)) {
            const day = dayNumber(date);
            const random = seeded(day * 97 + resourceIndex * 7919);

            if (random() > 0.32) {
                continue;
            }

            const startsAt = new Date(date);
            startsAt.setHours(
                8 + Math.floor(random() * 9),
                random() < 0.5 ? 0 : 30,
                0,
                0,
            );

            const isMultiDay = resource.group !== 'rooms' && random() < 0.55;
            const endsAt = new Date(startsAt);

            if (isMultiDay) {
                endsAt.setDate(endsAt.getDate() + 1 + Math.floor(random() * 4));
                endsAt.setHours(9 + Math.floor(random() * 9), 0, 0, 0);
            } else {
                endsAt.setHours(
                    startsAt.getHours() + 1 + Math.floor(random() * 4),
                );
            }

            const status = pick(STATUSES, random);
            const title =
                status === 'maintenance' ? 'Maintenance' : pick(TITLES, random);

            events.push({
                id: `${resource.id}-${String(day)}`,
                resourceId: resource.id,
                title,
                subtitle:
                    status === 'maintenance'
                        ? 'Out of service'
                        : `#${String(1000 + ((day * 13 + resourceIndex * 31) % 9000))}`,
                startsAt,
                endsAt,
                status,
                guests: 1 + Math.floor(random() * 6),
            });
        }
    });

    return events;
}
