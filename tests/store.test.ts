import { describe, it, expect } from 'vitest';
import {
  emptyStore, loadStore, saveStore, exportStoreJson, canDeleteExercise,
  addExercise, renameExercise, deleteExercise, saveSession, deleteSession,
} from '../src/store';

describe('store', () => {
  it('round-trips through localStorage', () => {
    const store = addExercise(emptyStore(), 'Pull Up');
    saveStore(store);
    expect(loadStore()).toEqual(store);
  });
  it('returns empty store for corrupt JSON and wrong version', () => {
    localStorage.setItem('trackfit.v1', '{bukan json');
    expect(loadStore()).toEqual(emptyStore());
    localStorage.setItem('trackfit.v1', JSON.stringify({ version: 2 }));
    expect(loadStore()).toEqual(emptyStore());
  });
  it('trims and rejects duplicate exercise names', () => {
    const store = addExercise(emptyStore(), '  Pull Up  ');
    expect(store.exercises[0].name).toBe('Pull Up');
    expect(addExercise(store, 'pull up').exercises).toHaveLength(1);
    expect(addExercise(store, '   ').exercises).toHaveLength(1);
  });
  it('renames an exercise', () => {
    const store = addExercise(emptyStore(), 'Pull Up');
    const id = store.exercises[0].id;
    expect(renameExercise(store, id, '  Chin Up  ').exercises[0].name).toBe('Chin Up');
  });
  it('blocks deleting an exercise with history', () => {
    let store = addExercise(emptyStore(), 'Pull Up');
    const id = store.exercises[0].id;
    store = saveSession(store, { id: 's1', date: '2026-12-15', createdAt: '2026-12-15T08:00:00Z' },
      [{ id: 'set1', sessionId: 's1', exerciseId: id, index: 1, reps: 10 }]);
    expect(canDeleteExercise(store, id)).toBe(false);
    expect(deleteExercise(store, id)).toBe(store);
  });
  it('cascades session deletion and replaces sets on save', () => {
    let store = addExercise(emptyStore(), 'Pull Up');
    const id = store.exercises[0].id;
    store = saveSession(store, { id: 's1', date: '2026-12-15', createdAt: '2026-12-15T08:00:00Z' },
      [{ id: 'set1', sessionId: 's1', exerciseId: id, index: 1, reps: 10 }]);
    store = saveSession(store, { id: 's1', date: '2026-12-15', createdAt: '2026-12-15T08:00:00Z' },
      [{ id: 'set2', sessionId: 's1', exerciseId: id, index: 1, reps: 12 }]);
    expect(store.sessions).toHaveLength(1);
    expect(store.sets.map((s) => s.reps)).toEqual([12]);
    expect(deleteSession(store, 's1').sets).toEqual([]);
  });
  it('exports readable JSON', () => {
    expect(JSON.parse(exportStoreJson(emptyStore())).version).toBe(1);
  });
});
