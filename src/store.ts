import type { Store, WorkoutSession, WorkoutSet } from './types';
import { createId } from './utils/id';

export const STORAGE_KEY = 'trackfit.v1';

export function emptyStore(): Store {
  return { version: 1, exercises: [], sessions: [], sets: [] };
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object'
      && parsed !== null
      && 'version' in parsed
      && parsed.version === 1
      && 'exercises' in parsed
      && Array.isArray(parsed.exercises)
      && 'sessions' in parsed
      && Array.isArray(parsed.sessions)
      && 'sets' in parsed
      && Array.isArray(parsed.sets)
    ) {
      return parsed as Store;
    }
  } catch {
    // corrupt or unavailable storage is treated as a fresh store
  }
  return emptyStore();
}

export function saveStore(store: Store): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // storage full or blocked: keep the in-memory session usable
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
