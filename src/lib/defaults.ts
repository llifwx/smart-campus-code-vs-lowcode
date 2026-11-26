import type { Booking } from '@/lib/availability';

export const ROOM_NAME = 'Study Room A101';

export const DEFAULT_CURRENT_TIME = 540;

export const DEFAULT_BOOKINGS: readonly Booking[] = Object.freeze([
  Object.freeze({ start: 600, end: 660 }),
]);
