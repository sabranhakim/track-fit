import { useState } from 'react';
import type { Store, WorkoutSession, WorkoutSet } from '../types';
import { perExerciseTotal } from '../stats';
import { compareSessions, formatDate, todayISO } from '../utils/date';
import { createId } from '../utils/id';

type Block = { exerciseId: string; sets: string[] };

type Props = {
  store: Store;
  onSaveSession: (session: WorkoutSession, sets: WorkoutSet[]) => void;
  onDeleteSession: (id: string) => void;
  onAddExercise: (name: string) => void;
};

export function TrainingScreen({ store, onSaveSession, onDeleteSession, onAddExercise }: Props) {
  const firstId = store.exercises[0]?.id ?? '';
  const [date, setDate] = useState(todayISO);
  const [blocks, setBlocks] = useState<Block[]>(
    firstId ? [{ exerciseId: firstId, sets: [''] }] : [],
  );
  const [newExercise, setNewExercise] = useState('');

  const addSet = () => {
    setBlocks((previous) => {
      if (previous.length === 0) {
        return firstId ? [{ exerciseId: firstId, sets: ['', ''] }] : [];
      }
      const last = previous[previous.length - 1];
      return [...previous.slice(0, -1), { ...last, sets: [...last.sets, ''] }];
    });
  };

  const addBlock = () => {
    const unused = store.exercises.find(
      (exercise) => !blocks.some((block) => block.exerciseId === exercise.id),
    );
    if (unused) setBlocks((previous) => [...previous, { exerciseId: unused.id, sets: [''] }]);
  };

  const updateSet = (blockIndex: number, setIndex: number, value: string) => {
    setBlocks((previous) => previous.map((block, bIndex) => bIndex === blockIndex
      ? {
          ...block,
          sets: block.sets.map((set, sIndex) => (sIndex === setIndex ? value : set)),
        }
      : block));
  };

  const updateExercise = (blockIndex: number, exerciseId: string) => {
    setBlocks((previous) => previous.map((block, index) =>
      index === blockIndex ? { ...block, exerciseId } : block));
  };

  const isValid = blocks.length > 0
    && blocks.every((block) => block.sets.length > 0
      && block.sets.every((value) => /^\d+$/.test(value) && Number(value) > 0));

  const save = () => {
    if (!isValid) return;
    const session: WorkoutSession = {
      id: createId(),
      date,
      createdAt: new Date().toISOString(),
    };
    const sets: WorkoutSet[] = blocks.flatMap((block) => block.sets.map((value, index) => ({
      id: createId(),
      sessionId: session.id,
      exerciseId: block.exerciseId,
      index: index + 1,
      reps: Number(value),
    })));
    onSaveSession(session, sets);
    setBlocks(firstId ? [{ exerciseId: firstId, sets: [''] }] : []);
  };

  const sortedSessions = [...store.sessions].sort(compareSessions);

  return (
    <section>
      <h1>Latihan</h1>

      <div className="card session-form">
        <label htmlFor="session-date">Tanggal</label>
        <input
          id="session-date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />

        {blocks.map((block, blockIndex) => (
          <div className="exercise-block" key={`${blockIndex}-${block.exerciseId}`}>
            <select
              aria-label={`Gerakan ${blockIndex + 1}`}
              value={block.exerciseId}
              onChange={(event) => updateExercise(blockIndex, event.target.value)}
            >
              {store.exercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
              ))}
            </select>

            {block.sets.map((value, setIndex) => (
              <div className="set-row" key={setIndex}>
                <span className="set-index">{setIndex + 1}</span>
                <input
                  aria-label={`Rep set ${setIndex + 1}`}
                  inputMode="numeric"
                  value={value}
                  onChange={(event) => updateSet(blockIndex, setIndex, event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setBlocks((previous) => previous.map((item, index) => index === blockIndex
                    ? { ...item, sets: item.sets.filter((_, sIndex) => sIndex !== setIndex) }
                    : item))}
                >
                  Hapus set
                </button>
              </div>
            ))}
            <button type="button" onClick={addSet}>+ Set</button>
          </div>
        ))}

        <div className="form-actions">
          <button type="button" onClick={addBlock} disabled={blocks.length >= store.exercises.length}>
            + Gerakan
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={!isValid}>
            Simpan sesi
          </button>
        </div>
      </div>

      <div className="card quick-add">
        <label htmlFor="training-new-exercise">Gerakan baru</label>
        <input
          id="training-new-exercise"
          value={newExercise}
          onChange={(event) => setNewExercise(event.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            onAddExercise(newExercise);
            setNewExercise('');
          }}
          disabled={!newExercise.trim()}
        >
          Tambah gerakan
        </button>
      </div>

      <div className="history">
        <h2>Riwayat</h2>
        {sortedSessions.length === 0 && <p>Belum ada sesi.</p>}
        {sortedSessions.map((session) => {
          const usedExercises = store.exercises.filter((exercise) =>
            store.sets.some((set) => set.sessionId === session.id && set.exerciseId === exercise.id));
          return (
            <article className="card history-item" key={session.id}>
              <strong>{formatDate(session.date)}</strong>
              <ul>
                {usedExercises.map((exercise) => (
                  <li key={exercise.id}>
                    {exercise.name}: {perExerciseTotal(store, session.id, exercise.id)} rep
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => onDeleteSession(session.id)}>Hapus</button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
