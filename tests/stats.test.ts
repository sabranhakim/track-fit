import { describe, it, expect } from 'vitest';
import { emptyFixture } from './fixtures';
import { perExerciseTotal, personalRecords, delta, periodTotals, exerciseTrend } from '../src/stats';

describe('stats', () => {
  it('totals reps per session and exercise', () => {
    const store = emptyFixture();
    expect(perExerciseTotal(store, 's2', 'pull')).toBe(27);
  });
  it('computes PRs', () => {
    expect(personalRecords(emptyFixture(), 'pull')).toEqual({ maxRepsPerSet: 12, maxSessionTotal: 30 });
  });
  it('computes delta from two latest sessions', () => {
    expect(delta(emptyFixture(), 'pull')).toBe(3);
  });
  it('orders by date then createdAt', () => {
    const store = emptyFixture();
    store.sessions.push({ id: 's4', date: '2026-12-14', createdAt: '2026-12-14T20:00:00Z' });
    store.sets.push(
      { id: 't1', sessionId: 's4', exerciseId: 'pull', index: 1, reps: 5 },
      { id: 't2', sessionId: 's4', exerciseId: 'pull', index: 2, reps: 5 },
    );
    expect(delta(store, 'pull')).toBe(10 - 30);
  });
  it('returns weekly and monthly totals', () => {
    const store = emptyFixture();
    expect(periodTotals(store, 'week', 3, '2026-12-15').map((p) => [p.key, p.total]))
      .toEqual([['2026-12-14', 30], ['2026-12-07', 27], ['2026-11-30', 25]]);
    expect(periodTotals(store, 'month', 2, '2026-12-15').map((p) => [p.key, p.total]))
      .toEqual([['2026-12-01', 57], ['2026-11-01', 25]]);
  });
  it('handles empty store and single session', () => {
    const empty = { version: 1 as const, exercises: [], sessions: [], sets: [] };
    expect(personalRecords(empty, 'pull')).toEqual({ maxRepsPerSet: 0, maxSessionTotal: 0 });
    expect(delta(empty, 'pull')).toBeNull();
    expect(periodTotals(empty, 'week', 2, '2026-12-15').every((p) => p.total === 0)).toBe(true);
  });
  it('trend is oldest first', () => {
    expect(exerciseTrend(emptyFixture(), 'pull').map((t) => t.total)).toEqual([25, 27, 30]);
  });
});
