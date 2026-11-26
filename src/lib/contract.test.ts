import { describe, it, expect } from 'vitest';
import { checkByDuration, type Booking } from '@/lib/availability';
import { DEFAULT_BOOKINGS, DEFAULT_CURRENT_TIME } from '@/lib/defaults';

// Practice #12 shared test set (identical inputs for the code-based and low-code versions).
// Current time 540 (09:00), one fictional booking 600–660 (10:00–11:00).
const NOW = DEFAULT_CURRENT_TIME;
const data = (): Booking[] => DEFAULT_BOOKINGS.map((b) => ({ ...b }));
const check = (start: number, duration: number, blocked = false, bookings = data()) =>
  checkByDuration(start, duration, NOW, blocked, bookings);

describe('Practice #12 shared contract T1–T8', () => {
  it('T1: valid free interval 720 + 60 -> Available', () => {
    expect(check(720, 60)).toEqual({ status: 'available', code: 'AVAILABLE' });
  });
  it('T2: overlap 630 + 60 -> Unavailable (OVERLAP)', () => {
    expect(check(630, 60)).toMatchObject({ status: 'unavailable', code: 'OVERLAP' });
  });
  it('T3: blocked room 720 + 60 -> Unavailable (ROOM_BLOCKED)', () => {
    expect(check(720, 60, true)).toMatchObject({ status: 'unavailable', code: 'ROOM_BLOCKED' });
  });
  it('T4: duration 0 -> validation error', () => {
    const r = check(720, 0);
    expect(r).toMatchObject({ status: 'unavailable', code: 'INVALID_TIME' });
    if (r.status === 'unavailable') expect(r.reason).toMatch(/greater than 0/);
  });
  it('T5: duration 121 -> validation error (TOO_LONG)', () => {
    expect(check(720, 121)).toMatchObject({ status: 'unavailable', code: 'TOO_LONG' });
    expect(check(720, 120).status).toBe('available');
  });
  it('T6: past start 480 + 30 -> validation error (PAST_TIME)', () => {
    expect(check(480, 30)).toMatchObject({ status: 'unavailable', code: 'PAST_TIME' });
  });
  it('T7: adjacent intervals 660 + 30 and 570 + 30 -> Available', () => {
    expect(check(660, 30).status).toBe('available');
    expect(check(570, 30).status).toBe('available');
  });
  it('T8: booking data unchanged after all checks', () => {
    const bookings = data();
    const snapshot = structuredClone(bookings);
    for (const [s, d, b] of [[720, 60, false], [630, 60, false], [720, 60, true], [720, 0, false], [720, 121, false], [480, 30, false], [660, 30, false]] as const) {
      check(s, d, b, bookings);
    }
    expect(bookings).toEqual(snapshot);
  });
});
