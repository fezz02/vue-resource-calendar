<script setup lang="ts">
/**
 * Consumer-style usage with extended resource/event types. `vue-tsc` checks
 * that the generics flow into props, emits and slot scopes; the spec mounts it.
 */
import { ref } from 'vue';
import ResourceCalendar from '../../src/components/ResourceCalendar.vue';
import type { CalendarEvent, CalendarResource } from '../../src/types';

interface Room extends CalendarResource {
    floor: number;
}

interface Booking extends CalendarEvent {
    priority: 'low' | 'high';
}

const rooms: Room[] = [{ id: 'room-1', name: 'Room 1', floor: 3 }];

const bookings: Booking[] = [
    {
        id: 'booking-1',
        resourceId: 'room-1',
        title: 'Booking 1',
        startsAt: new Date(2026, 0, 6, 9),
        endsAt: new Date(2026, 0, 6, 11),
        priority: 'high',
    },
];

const selectedPriority = ref<Booking['priority'] | null>(null);

function colourFor(booking: Booking): string {
    return booking.priority === 'high' ? '#b91c1c' : '#64748b';
}

function onSelect(booking: Booking): void {
    selectedPriority.value = booking.priority;
}
</script>

<template>
    <div>
        <ResourceCalendar
            start="2026-01-05"
            end="2026-01-11"
            locale="en-GB"
            :resources="rooms"
            :events="bookings"
            :event-color="colourFor"
            @select="onSelect"
        >
            <template #resource="{ resource }">
                <span class="floor">Floor {{ resource.floor }}</span>
            </template>
            <template #event="{ event }">
                <span class="priority">{{ event.priority }}</span>
            </template>
        </ResourceCalendar>
        <output>{{ selectedPriority }}</output>
    </div>
</template>
