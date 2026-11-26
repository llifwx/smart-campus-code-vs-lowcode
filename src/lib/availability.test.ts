import { describe, it, expect } from 'vitest';
import { checkAvailability, type Booking } from './availability';
import { isStrictInteger, parseStrictInteger, getStartFieldError, getEndFieldError } from './availability';
import { DEFAULT_BOOKINGS, DEFAULT_CURRENT_TIME } from '@/lib/defaults';

const DEFAULT_BLOCKED = false;

function makeBookings(): Booking[] {
  return DEFAULT_BOOKINGS.map((b) => ({ start: b.start, end: b.end }));
}

describe('checkAvailability — AC1: valid intervals and future start times', () => {
  it('T02: 540-570 starts at current time -> unavailable', () => {
    const result = checkAvailability(540, 570, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/current time/i);
    }
  });

  it('T41: 480-510 starts before current time (540) -> unavailable', () => {
    const result = checkAvailability(480, 510, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason).toMatch(/current time/i);
    }
  });

  it('T03: 720-720 zero duration -> unavailable', () => {
    const result = checkAvailability(720, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/before/i);
    }
  });

  it('T04: 750-720 reversed interval -> unavailable', () => {
    const result = checkAvailability(750, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/before/i);
    }
  });

  it('T05: 1380-1441 beyond day boundary -> unavailable', () => {
    const result = checkAvailability(1380, 1441, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/within/i);
    }
  });

  it('T16: 541-542 one-minute booking immediately after current time -> available', () => {
    const result = checkAvailability(541, 542, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('available');
  });

  it('T17: 1320-1440 exactly 120 minutes ending at day boundary -> available', () => {
    const result = checkAvailability(1320, 1440, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('available');
  });
});

describe('checkAvailability — AC2: maximum booking duration of 120 minutes', () => {
  it('T06: 720-840 exactly 120 minutes -> available', () => {
    const result = checkAvailability(720, 840, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('available');
  });

  it('T07: 720-841 121 minutes -> unavailable', () => {
    const result = checkAvailability(720, 841, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/duration|120/i);
    }
  });
});

describe('checkAvailability — AC3: blocked rooms cannot be booked', () => {
  it('T13: 660-720 with blocked=true -> unavailable', () => {
    const result = checkAvailability(660, 720, DEFAULT_CURRENT_TIME, true, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/blocked/i);
    }
  });
});

describe('checkAvailability — AC4: overlapping bookings rejected, touching endpoints allowed', () => {
  it('T01: 660-720 touching after existing booking -> available', () => {
    const result = checkAvailability(660, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('available');
  });

  it('T08: 570-600 touching before existing booking -> available', () => {
    const result = checkAvailability(570, 600, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('available');
  });

  it('T09: 630-690 partial overlap -> unavailable', () => {
    const result = checkAvailability(630, 690, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/overlap/i);
    }
  });

  it('T10: 570-690 contains existing booking -> unavailable', () => {
    const result = checkAvailability(570, 690, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/overlap/i);
    }
  });

  it('T11: 615-645 inside existing booking -> unavailable', () => {
    const result = checkAvailability(615, 645, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/overlap/i);
    }
  });

  it('T12: 600-660 identical interval -> unavailable', () => {
    const result = checkAvailability(600, 660, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/overlap/i);
    }
  });

  it('T14: 630-690 with empty bookings array -> available', () => {
    const result = checkAvailability(630, 690, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, []);
    expect(result.status).toBe('available');
  });
});

describe('checkAvailability — AC5: checking availability does not modify booking data', () => {
  it('T15: bookings array and contents remain unchanged after checking', () => {
    const bookings = makeBookings();
    const snapshot = bookings.map((b) => ({ start: b.start, end: b.end }));

    checkAvailability(660, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, bookings);
    checkAvailability(540, 570, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, bookings);
    checkAvailability(630, 690, DEFAULT_CURRENT_TIME, true, bookings);

    expect(bookings.length).toBe(snapshot.length);
    expect(bookings).toEqual(snapshot);
    bookings.forEach((b, i) => {
      expect(b.start).toBe(snapshot[i].start);
      expect(b.end).toBe(snapshot[i].end);
    });
  });
});

describe('checkAvailability — AC1: invalid input rejection', () => {
  it('T18: NaN start -> unavailable with validation message', () => {
    const result = checkAvailability(NaN, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/valid/i);
    }
  });

  it('T19: negative start time -> unavailable with range message', () => {
    const result = checkAvailability(-1, 60, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/within/i);
    }
  });
});

describe('checkAvailability — AC4: overlap detection with multiple bookings', () => {
  it('T20: 630-690 overlaps second booking in a multi-booking array -> unavailable', () => {
    const bookings: Booking[] = [
      { start: 570, end: 600 },
      { start: 600, end: 660 },
    ];
    const result = checkAvailability(630, 690, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, bookings);
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/overlap/i);
    }
  });
});

describe('checkAvailability — AC1 regression: fractional and non-integer inputs rejected', () => {
  it('T21: fractional start (660.5) -> unavailable with integer message', () => {
    const result = checkAvailability(660.5, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/whole number|integer/i);
    }
  });

  it('T22: fractional end (719.9) -> unavailable with integer message', () => {
    const result = checkAvailability(660, 719.9, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(result.reason.length).toBeGreaterThan(0);
      expect(result.reason).toMatch(/whole number|integer/i);
    }
  });

  it('T23: Infinity start -> unavailable', () => {
    const result = checkAvailability(Infinity, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
  });

  it('T24: -Infinity end -> unavailable', () => {
    const result = checkAvailability(660, -Infinity, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
  });

  it('T25: boolean true as start -> unavailable', () => {
    const result = checkAvailability(true as unknown as number, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
  });

  it('T26: boolean false as end -> unavailable', () => {
    const result = checkAvailability(660, false as unknown as number, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
  });
});

describe('isStrictInteger — input type guard', () => {
  it('T27: accepts positive integer', () => {
    expect(isStrictInteger(660)).toBe(true);
  });

  it('T28: rejects fractional number', () => {
    expect(isStrictInteger(660.5)).toBe(false);
  });

  it('T29: rejects Infinity', () => {
    expect(isStrictInteger(Infinity)).toBe(false);
  });

  it('T30: rejects NaN', () => {
    expect(isStrictInteger(NaN)).toBe(false);
  });

  it('T31: rejects boolean', () => {
    expect(isStrictInteger(true)).toBe(false);
  });

  it('T32: rejects string', () => {
    expect(isStrictInteger('660')).toBe(false);
  });
});

describe('parseStrictInteger — string parsing', () => {
  it('T33: parses valid integer string', () => {
    expect(parseStrictInteger('660')).toBe(660);
  });

  it('T34: rejects fractional string', () => {
    expect(parseStrictInteger('660.5')).toBeNull();
  });

  it('T35: rejects empty string', () => {
    expect(parseStrictInteger('')).toBeNull();
  });

  it('T36: rejects non-numeric string', () => {
    expect(parseStrictInteger('abc')).toBeNull();
  });
});

describe('getFieldError / getStartFieldError / getEndFieldError — non-integer rejection', () => {
  it('T37: getStartFieldError rejects fractional input', () => {
    expect(getStartFieldError('660.5', 660.5)).toMatch(/whole number|integer/i);
  });

  it('T38: getEndFieldError rejects fractional end', () => {
    expect(getEndFieldError('660', '720.5', 660, 720.5)).toMatch(/whole number|integer/i);
  });

  it('T39: getStartFieldError accepts valid integer', () => {
    expect(getStartFieldError('660', 660)).toBeNull();
  });

  it('T40: getEndFieldError accepts valid integer pair', () => {
    expect(getEndFieldError('660', '720', 660, 720)).toBeNull();
  });
});

describe('shared defaults — fixtures are not mutated by checks', () => {
  it('T42: checking against DEFAULT_BOOKINGS leaves the shared defaults unchanged', () => {
    const snapshot = DEFAULT_BOOKINGS.map((b) => ({ start: b.start, end: b.end }));
    const shared = DEFAULT_BOOKINGS as Booking[];

    checkAvailability(630, 690, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, shared);
    checkAvailability(660, 720, DEFAULT_CURRENT_TIME, DEFAULT_BLOCKED, shared);

    expect(shared).toEqual(snapshot);
    expect(Object.isFrozen(DEFAULT_BOOKINGS)).toBe(true);
  });
});

describe('checkAvailability - AC1 regression: invalid currentTime', () => {
  it('T43: currentTime NaN with start 660, end 720 -> unavailable', () => {
    const result = checkAvailability(660, 720, NaN, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(typeof result.reason).toBe('string');
      expect(result.reason.length).toBeGreaterThan(0);
    }
  });

  it('T44: currentTime -Infinity with start 660, end 720 -> unavailable', () => {
    const result = checkAvailability(660, 720, -Infinity, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(typeof result.reason).toBe('string');
      expect(result.reason.length).toBeGreaterThan(0);
    }
  });

  it('T45: currentTime 540.5 (fractional) with start 660, end 720 -> unavailable', () => {
    const result = checkAvailability(660, 720, 540.5, DEFAULT_BLOCKED, makeBookings());
    expect(result.status).toBe('unavailable');
    if (result.status === 'unavailable') {
      expect(typeof result.reason).toBe('string');
      expect(result.reason.length).toBeGreaterThan(0);
    }
  });
});
