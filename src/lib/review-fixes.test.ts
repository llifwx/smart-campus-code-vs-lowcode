import { describe, it, expect } from 'vitest';
import { checkRequest, getDurationFieldError } from '@/lib/availability';
import { DEFAULT_BOOKINGS, DEFAULT_CURRENT_TIME } from '@/lib/defaults';

// Assignment #06 regression tests for confirmed review findings.
const data = () => DEFAULT_BOOKINGS.map((b) => ({ ...b }));
const req = (s: string, d: string, blocked = false) => checkRequest(s, d, DEFAULT_CURRENT_TIME, blocked, data());

describe('F1: empty fields are reported as required (not read as 0)', () => {
  it('empty start + duration 60 -> "Start time is required." (was PAST_TIME)', () => {
    expect(req('', '60')).toEqual({ status: 'unavailable', code: 'INVALID_TIME', reason: 'Start time is required.' });
  });
  it('start 700 + empty duration -> "Duration is required." (was "greater than 0")', () => {
    expect(req('700', '')).toEqual({ status: 'unavailable', code: 'INVALID_TIME', reason: 'Duration is required.' });
  });
  it('whitespace-only fields are treated as empty', () => {
    expect(req('  ', '60')).toMatchObject({ reason: 'Start time is required.' });
  });
  it('valid raw input still matches the shared contract (T1, T2)', () => {
    expect(req('720', '60')).toEqual({ status: 'available', code: 'AVAILABLE' });
    expect(req('630', '60')).toMatchObject({ code: 'OVERLAP' });
  });
});

describe('F4/F5: inline duration feedback includes the end-of-day limit', () => {
  it('1440 + 30 and 1430 + 30 show an inline error (hint "24:30" no longer shown)', () => {
    expect(getDurationFieldError('30', '1440')).toMatch(/end by 24:00/);
    expect(getDurationFieldError('30', '1430')).toMatch(/end by 24:00/);
  });
  it('ending exactly at 24:00 is allowed (1380 + 60)', () => {
    expect(getDurationFieldError('60', '1380')).toBeNull();
  });
  it('keeps the previous duration messages', () => {
    expect(getDurationFieldError('0', '720')).toBe('Duration must be greater than 0 minutes.');
    expect(getDurationFieldError('121', '720')).toBe('Duration must be at most 120 minutes.');
    expect(getDurationFieldError('30.5', '720')).toBe('Duration must be a whole number of minutes.');
    expect(getDurationFieldError('', '720')).toBeNull();
  });
  it('agrees with the engine: inline error <=> OUT_OF_RANGE decision', () => {
    expect(req('1440', '30')).toMatchObject({ code: 'OUT_OF_RANGE' });
    expect(req('1380', '60').status).toBe('available');
  });
});
