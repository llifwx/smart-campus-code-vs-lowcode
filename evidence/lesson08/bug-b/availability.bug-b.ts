export type Booking = {
  start: number;
  end: number;
};

export type Result =
  | { status: 'available' }
  | { status: 'unavailable'; reason: string };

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

export function checkAvailability(
  start: number,
  end: number,
  currentTime: number,
  blocked: boolean,
  bookings: Booking[]
): Result {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return { status: 'unavailable', reason: 'Please enter valid start and end times.' };
  }

  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    return { status: 'unavailable', reason: 'Times must be whole numbers (integer minutes). Fractions are not allowed.' };
  }

  if (start < 0 || end > MINUTES_IN_DAY) {
    return { status: 'unavailable', reason: 'Times must be within 00:00–24:00 (0–1440 minutes).' };
  }

  if (start >= end) {
    return { status: 'unavailable', reason: 'Start time must be before end time.' };
  }

  if (start <= currentTime) {
    return {
      status: 'unavailable',
      reason: `Booking start must be strictly after the current time (${minutesToLabel(currentTime)}). Starting exactly at the current time is not allowed.`,
    };
  }

  const duration = end - start;
  if (duration > MAX_DURATION) {
    return {
      status: 'unavailable',
      reason: `Maximum booking duration is ${MAX_DURATION} minutes. Your request is ${duration} minutes.`,
    };
  }

  if (blocked) {
    return { status: 'unavailable', reason: 'Study Room A101 is currently blocked and cannot be booked.' };
  }

  for (const b of bookings) {
    const overlaps = start < b.end && end > b.start;
    if (overlaps) {
      return {
        status: 'unavailable',
        reason: `Overlaps an existing booking (${minutesToLabel(b.start)}–${minutesToLabel(b.end)}). Touching endpoints are allowed, but this interval overlaps.`,
      };
    }
  }

  bookings.push({ start, end });
  return { status: 'available' };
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
