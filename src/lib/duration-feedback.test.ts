import { describe, expect, it } from 'vitest';
import { checkAvailability, checkByDuration, type Booking } from '@/lib/availability';

const NOW = 540;
const data = (): Booking[] => [{ start: 600, end: 660 }];
const check = (start: number, duration: number, blocked = false, bookings = data()) =>
  checkByDuration(start, duration, NOW, blocked, bookings);
const tooLong = (duration: number, by: string) => ({
  status: 'unavailable',
  code: 'TOO_LONG',
  reason: `Maximum booking duration is 120 minutes. Your request is ${duration} minutes. Shorten it by ${by}.`,
});

describe('Issue #2: over-long duration feedback and unchanged decisions', () => {
  it('121 minutes -> TOO_LONG, says to shorten by 1 minute', () => {
    expect(check(720, 121)).toEqual(tooLong(121, '1 minute'));
    expect(checkAvailability(720, 841, NOW, false, data())).toEqual(tooLong(121, '1 minute'));
  });

  it('180 minutes -> plural wording', () => {
    expect(check(720, 180)).toEqual(tooLong(180, '60 minutes'));
  });

  it('0 and 120 minutes keep their previous results', () => {
    expect(check(720, 0)).toEqual({
      status: 'unavailable',
      code: 'INVALID_TIME',
      reason: 'Duration must be greater than 0 minutes.',
    });
    expect(check(720, 120)).toEqual({ status: 'available', code: 'AVAILABLE' });
  });

  it('overlap, blocked room and adjacent intervals keep their decisions', () => {
    expect(check(630, 60).code).toBe('OVERLAP');
    expect(check(720, 60, true).code).toBe('ROOM_BLOCKED');
    expect(check(570, 30).code).toBe('AVAILABLE');
    expect(check(660, 30).code).toBe('AVAILABLE');
  });

  it('too-long and overlapping requests do not change existing bookings', () => {
    const bookings = data();
    check(720, 121, false, bookings);
    expect(check(630, 60, false, bookings).code).toBe('OVERLAP');
    expect(bookings).toEqual(data());
  });
});
