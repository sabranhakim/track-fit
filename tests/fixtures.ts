import type { Store } from '../src/types';

export function emptyFixture(): Store {
  return {
    version: 1,
    exercises: [{ id: 'pull', name: 'Pull Up', createdAt: '2026-11-30T07:00:00Z' }],
    sessions: [
      { id: 's1', date: '2026-11-30', createdAt: '2026-11-30T08:00:00Z' },
      { id: 's2', date: '2026-12-07', createdAt: '2026-12-07T09:00:00Z' },
      { id: 's3', date: '2026-12-14', createdAt: '2026-12-14T10:00:00Z' },
    ],
    sets: [
      { id: 'a1', sessionId: 's1', exerciseId: 'pull', index: 1, reps: 10 },
      { id: 'a2', sessionId: 's1', exerciseId: 'pull', index: 2, reps: 8 },
      { id: 'a3', sessionId: 's1', exerciseId: 'pull', index: 3, reps: 7 },
      { id: 'b1', sessionId: 's2', exerciseId: 'pull', index: 1, reps: 11 },
      { id: 'b2', sessionId: 's2', exerciseId: 'pull', index: 2, reps: 9 },
      { id: 'b3', sessionId: 's2', exerciseId: 'pull', index: 3, reps: 7 },
      { id: 'c1', sessionId: 's3', exerciseId: 'pull', index: 1, reps: 12 },
      { id: 'c2', sessionId: 's3', exerciseId: 'pull', index: 2, reps: 10 },
      { id: 'c3', sessionId: 's3', exerciseId: 'pull', index: 3, reps: 8 },
    ],
  };
}
