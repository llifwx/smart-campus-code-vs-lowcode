export type Booking = {
  start: number;
  end: number;
};

/** Machine-readable reason for the decision. Added in Practice #11 for the explanation feature; rules are unchanged. */
export type ReasonCode =
  | 'AVAILABLE'
  | 'INVALID_CURRENT_TIME'
  | 'INVALID_TIME'
  | 'OUT_OF_RANGE'
  | 'END_BEFORE_START'
  | 'PAST_TIME'
  | 'TOO_LONG'
  | 'ROOM_BLOCKED'
  | 'OVERLAP';

export type Result =
  | { status: 'available'; code: 'AVAILABLE' }
  | { status: 'unavailable'; code: Exclude<ReasonCode, 'AVAILABLE'>; reason: string };

export const MAX_DURATION = 120;
export const MINUTES_IN_DAY = 1440;

export function isStrictInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value);
}

export function parseStrictInteger(raw: string): number | null {
  if (raw.trim() === '') return null;
  const num = Number(raw);
  if (!isStrictInteger(num)) return null;
  return num;
}

export function minutesToLabel(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function tooLongReason(duration: number): string {
  const excess = duration - MAX_DURATION;
  return `Maximum booking duration is ${MAX_DURATION} minutes. Your request is ${duration} minutes. Shorten it by ${excess} ${excess === 1 ? 'minute' : 'minutes'}.`;
}

export function checkAvailability(
  start: number,
  end: number,
  currentTime: number,
  blocked: boolean,
  bookings: Booking[]
): Result {
  if (!isStrictInteger(currentTime) || currentTime < 0 || currentTime > MINUTES_IN_DAY) {
    return { status: 'unavailable', code: 'INVALID_CURRENT_TIME', reason: 'Current time must be a whole number of minutes between 0 and 1440.' };
  }

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Please enter valid start and end times.' };
  }

  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Times must be whole numbers (integer minutes). Fractions are not allowed.' };
  }

  if (start < 0 || end > MINUTES_IN_DAY) {
    return { status: 'unavailable', code: 'OUT_OF_RANGE', reason: 'Times must be within 00:00–24:00 (0–1440 minutes).' };
  }

  if (start >= end) {
    return { status: 'unavailable', code: 'END_BEFORE_START', reason: 'Start time must be before end time.' };
  }

  if (start <= currentTime) {
    return {
      status: 'unavailable',
      code: 'PAST_TIME',
      reason: `Booking start must be strictly after the current time (${minutesToLabel(currentTime)}). Starting exactly at the current time is not allowed.`,
    };
  }

  const duration = end - start;
  if (duration > MAX_DURATION) {
    return {
      status: 'unavailable',
      code: 'TOO_LONG',
      reason: tooLongReason(duration),
    };
  }

  if (blocked) {
    return { status: 'unavailable', code: 'ROOM_BLOCKED', reason: 'Study Room A101 is currently blocked and cannot be booked.' };
  }

  for (const b of bookings) {
    const overlaps = start < b.end && end > b.start;
    if (overlaps) {
      return {
        status: 'unavailable',
        code: 'OVERLAP',
        reason: `Overlaps an existing booking (${minutesToLabel(b.start)}–${minutesToLabel(b.end)}). Touching endpoints are allowed, but this interval overlaps.`,
      };
    }
  }

  return { status: 'available', code: 'AVAILABLE' };
}

/**
 * Practice #12 shared contract: start time + duration (minutes).
 * Validates the duration, then reuses checkAvailability unchanged (end = start + duration).
 */
export function checkByDuration(
  start: number,
  duration: number,
  currentTime: number,
  blocked: boolean,
  bookings: Booking[]
): Result {
  if (!isStrictInteger(duration)) {
    return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Duration must be a whole number of minutes.' };
  }
  if (duration <= 0) {
    return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Duration must be greater than 0 minutes.' };
  }
  if (duration > MAX_DURATION) {
    return {
      status: 'unavailable',
      code: 'TOO_LONG',
      reason: tooLongReason(duration),
    };
  }
  return checkAvailability(start, start + duration, currentTime, blocked, bookings);
}

/**
 * Assignment #06 fix F1: the UI passes raw field text. Empty fields are reported as required
 * instead of becoming 0 through Number('') (which produced a misleading PAST_TIME decision).
 */
export function checkRequest(
  startRaw: string,
  durationRaw: string,
  currentTime: number,
  blocked: boolean,
  bookings: Booking[]
): Result {
  if (startRaw.trim() === '') return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Start time is required.' };
  if (durationRaw.trim() === '') return { status: 'unavailable', code: 'INVALID_TIME', reason: 'Duration is required.' };
  return checkByDuration(Number(startRaw), Number(durationRaw), currentTime, blocked, bookings);
}

/**
 * Assignment #06 fix F4/F5: one inline duration check (was duplicated in App.tsx), including the
 * end-of-day limit, so the UI never shows a "24:30" slot that the engine then rejects.
 */
export function getDurationFieldError(value: string, startValue: string): string | null {
  if (value === '') return null;
  const d = Number(value);
  if (isNaN(d)) return 'Enter a valid number.';
  if (!isStrictInteger(d)) return 'Duration must be a whole number of minutes.';
  if (d <= 0) return 'Duration must be greater than 0 minutes.';
  if (d > MAX_DURATION) return `Duration must be at most ${MAX_DURATION} minutes.`;
  const s = parseStrictInteger(startValue);
  if (s !== null && s + d > MINUTES_IN_DAY) return 'The booking must end by 24:00 (1440 minutes).';
  return null;
}

export function getFieldError(value: string, parsed: number, label: string): string | null {
  if (value === '') return null;
  if (isNaN(parsed)) return 'Enter a valid number.';
  if (!isStrictInteger(parsed)) return `${label} must be a whole number (integer minutes).`;
  if (parsed < 0) return `${label} must be at least 0.`;
  if (parsed > MINUTES_IN_DAY) return `${label} must be at most 1440.`;
  return null;
}

export function getStartFieldError(value: string, parsed: number): string | null {
  return getFieldError(value, parsed, 'Start');
}

export function getEndFieldError(startValue: string, endValue: string, startParsed: number, endParsed: number): string | null {
  const rangeError = getFieldError(endValue, endParsed, 'End');
  if (rangeError) return rangeError;
  if (startValue !== '' && !isNaN(startParsed) && endParsed <= startParsed) {
    return 'End must be later than the start time.';
  }
  return null;
}
