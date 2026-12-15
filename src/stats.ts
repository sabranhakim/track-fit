import type { Store, WorkoutSession } from './types';
import { compareSessions, formatDate, startOfMonth, startOfWeek, todayISO } from './utils/date';

export function totalReps(store: Store, sessionId: string): number {
  return store.sets
    .filter((set) => set.sessionId === sessionId)
    .reduce((sum, set) => sum + set.reps, 0);
}

export function perExerciseTotal(store: Store, sessionId: string, exerciseId: string): number {
  return store.sets
    .filter((set) => set.sessionId === sessionId && set.exerciseId === exerciseId)
    .reduce((sum, set) => sum + set.reps, 0);
}

export function sessionsForExercise(store: Store, exerciseId: string): WorkoutSession[] {
  const used = new Set(
    store.sets.filter((set) => set.exerciseId === exerciseId).map((set) => set.sessionId),
  );
  return store.sessions
    .filter((session) => used.has(session.id))
    .sort(compareSessions);
}

export function exerciseTrend(
  store: Store,
  exerciseId: string,
): { session: WorkoutSession; total: number }[] {
  return sessionsForExercise(store, exerciseId)
    .reverse()
    .map((session) => ({ session, total: perExerciseTotal(store, session.id, exerciseId) }));
}

export function personalRecords(
  store: Store,
  exerciseId: string,
): { maxRepsPerSet: number; maxSessionTotal: number } {
  const relevant = store.sets.filter((set) => set.exerciseId === exerciseId);
  const totals = sessionsForExercise(store, exerciseId)
    .map((session) => perExerciseTotal(store, session.id, exerciseId));
  return {
    maxRepsPerSet: relevant.reduce((max, set) => Math.max(max, set.reps), 0),
    maxSessionTotal: totals.reduce((max, total) => Math.max(max, total), 0),
  };
}

export function delta(store: Store, exerciseId: string): number | null {
  const sessions = sessionsForExercise(store, exerciseId);
  if (sessions.length < 2) return null;
  return perExerciseTotal(store, sessions[0].id, exerciseId)
    - perExerciseTotal(store, sessions[1].id, exerciseId);
}

type PeriodMode = 'week' | 'month';

function shiftKey(key: string, mode: PeriodMode, steps: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const date = mode === 'month'
    ? new Date(year, month - 1, 1)
    : new Date(year, month - 1, day);
  if (mode === 'month') date.setMonth(date.getMonth() - steps);
  else date.setDate(date.getDate() - steps * 7);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function periodTotals(
  store: Store,
  mode: PeriodMode,
  count: number,
  today: string = todayISO(),
): { key: string; label: string; total: number }[] {
  const baseKey = mode === 'week' ? startOfWeek(today) : startOfMonth(today);
  const keys = Array.from({ length: count }, (_, index) => shiftKey(baseKey, mode, index));
  const indexByKey = new Map(keys.map((key, index) => [key, index]));
  const totals = keys.map(() => 0);

  for (const set of store.sets) {
    const session = store.sessions.find((item) => item.id === set.sessionId);
    if (!session) continue;
    const key = mode === 'week' ? startOfWeek(session.date) : startOfMonth(session.date);
    const index = indexByKey.get(key);
    if (index !== undefined) totals[index] += set.reps;
  }

  return keys.map((key, index) => ({ key, label: formatDate(key), total: totals[index] }));
}
