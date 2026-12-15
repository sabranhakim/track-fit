import { describe, it, expect } from 'vitest';
import { startOfWeek, startOfMonth, compareSessions, formatDate, isValidDate } from '../src/utils/date';
import type { WorkoutSession } from '../src/types';

const s = (date: string, createdAt: string): WorkoutSession =>
  ({ id: 'x', date, createdAt, note: '' });

describe('date utils', () => {
  it('startOfWeek returns Monday', () => {
    expect(startOfWeek('2026-12-17')).toBe('2026-12-14');
  });
  it('startOfMonth returns first day', () => {
    expect(startOfMonth('2026-12-17')).toBe('2026-12-01');
  });
  it('orders by date before createdAt', () => {
    const olderDate = s('2026-12-10', '2026-12-10T23:00:00Z');
    const newerDate = s('2026-12-11', '2026-12-11T00:00:00Z');
    expect(compareSessions(newerDate, olderDate)).toBeLessThan(0);
    const sameDayA = s('2026-12-11', '2026-12-11T08:00:00Z');
    const sameDayB = s('2026-12-11', '2026-12-11T09:00:00Z');
    expect(compareSessions(sameDayB, sameDayA)).toBeLessThan(0);
  });
  it('formats date in Indonesian', () => {
    expect(formatDate('2026-12-15')).toBe('15 Des 2026');
  });
  it('validates calendar dates', () => {
    expect(isValidDate('2026-12-15')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('garbage-date')).toBe(false);
    expect(isValidDate('')).toBe(false);
  });
  it('does not throw when formatting an invalid date', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('garbage-date')).toBe('garbage-date');
  });
});
