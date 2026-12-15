import type { Exercise, Store, WorkoutSession, WorkoutSet } from './types';
import { createId } from './utils/id';
import { isValidDate } from './utils/date';

export const STORAGE_KEY = 'trackfit.v1';

export function emptyStore(): Store {
  return { version: 1, exercises: [], sessions: [], sets: [] };
}

const isString = (value: unknown): value is string => typeof value === 'string';

function isExercise(value: unknown): value is Exercise {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return isString(item.id) && isString(item.name) && isString(item.createdAt);
}

function isSession(value: unknown): value is WorkoutSession {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return isString(item.id)
    && isString(item.date)
    && isValidDate(item.date)
    && isString(item.createdAt);
}

function isSet(value: unknown): value is WorkoutSet {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return isString(item.id)
    && isString(item.sessionId)
    && isString(item.exerciseId)
    && Number.isInteger(item.index)
    && (item.index as number) > 0
    && Number.isSafeInteger(item.reps)
    && (item.reps as number) > 0;
}

export function loadStoreWithStatus(): { store: Store; recovered: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { store: emptyStore(), recovered: false };
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object'
      && parsed !== null
      && 'version' in parsed
      && parsed.version === 1
      && 'exercises' in parsed
      && Array.isArray(parsed.exercises)
      && parsed.exercises.every(isExercise)
      && 'sessions' in parsed
      && Array.isArray(parsed.sessions)
      && parsed.sessions.every(isSession)
      && 'sets' in parsed
      && Array.isArray(parsed.sets)
      && parsed.sets.every(isSet)
    ) {
      return { store: parsed as unknown as Store, recovered: false };
    }
  } catch {
    // unreadable data is treated as a fresh store
  }
  return { store: emptyStore(), recovered: true };
}

export function loadStore(): Store {
  return loadStoreWithStatus().store;
}

export function saveStore(store: Store): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function exportStoreJson(store: Store): string {
  return JSON.stringify(store, null, 2);
}

export function canDeleteExercise(store: Store, exerciseId: string): boolean {
  return !store.sets.some((set) => set.exerciseId === exerciseId);
}

export function addExercise(store: Store, name: string): Store {
  const trimmed = name.trim();
  if (!trimmed) return store;
  if (store.exercises.some((exercise) => exercise.name.toLowerCase() === trimmed.toLowerCase())) {
    return store;
  }
  return {
    ...store,
    exercises: [
      ...store.exercises,
      { id: createId(), name: trimmed, createdAt: new Date().toISOString() },
    ],
  };
}

export function renameExercise(store: Store, exerciseId: string, name: string): Store {
  const trimmed = name.trim();
  if (!trimmed || !store.exercises.some((exercise) => exercise.id === exerciseId)) return store;
  if (store.exercises.some(
    (exercise) => exercise.id !== exerciseId
      && exercise.name.toLowerCase() === trimmed.toLowerCase(),
  )) return store;
  return {
    ...store,
    exercises: store.exercises.map((exercise) =>
      exercise.id === exerciseId ? { ...exercise, name: trimmed } : exercise),
  };
}

export function deleteExercise(store: Store, exerciseId: string): Store {
  if (!canDeleteExercise(store, exerciseId)) return store;
  return {
    ...store,
    exercises: store.exercises.filter((exercise) => exercise.id !== exerciseId),
  };
}

export function saveSession(
  store: Store,
  session: WorkoutSession,
  sets: WorkoutSet[],
): Store {
  return {
    ...store,
    sessions: [...store.sessions.filter((item) => item.id !== session.id), session],
    sets: [...store.sets.filter((set) => set.sessionId !== session.id), ...sets],
  };
}

export function deleteSession(store: Store, sessionId: string): Store {
  return {
    ...store,
    sessions: store.sessions.filter((session) => session.id !== sessionId),
    sets: store.sets.filter((set) => set.sessionId !== sessionId),
  };
}
