import { useState } from 'react';
import type { Store } from '../types';
import { canDeleteExercise } from '../store';

type Props = {
  store: Store;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
};

export function ExercisesScreen({ store, onAdd, onRename, onDelete, onExport }: Props) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');

  const saveRename = (id: string) => {
    onRename(id, draft);
    setEditingId(null);
    setDraft('');
  };

  return (
    <section>
      <h1>Gerakan</h1>

      <div className="card">
        <label htmlFor="new-exercise-name">Nama gerakan baru</label>
        <input
          id="new-exercise-name"
          aria-label="Nama gerakan baru"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
        />
        <button
          type="button"
          className="btn-primary"
          disabled={!newName.trim()}
          onClick={() => {
            onAdd(newName);
            setNewName('');
          }}
        >
          Tambah gerakan
        </button>
      </div>

      {notice && <p className="notice" role="status">{notice}</p>}

      <div className="exercise-list">
        {store.exercises.length === 0 && <p>Belum ada gerakan.</p>}
        {store.exercises.map((exercise) => (
          <article className="card exercise-item" key={exercise.id}>
            {editingId === exercise.id ? (
              <div className="rename-row">
                <input
                  aria-label="Ubah nama gerakan"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') saveRename(exercise.id);
                  }}
                />
                <button type="button" onClick={() => saveRename(exercise.id)}>Simpan</button>
                <button type="button" onClick={() => setEditingId(null)}>Batal</button>
              </div>
            ) : (
              <>
                <strong>{exercise.name}</strong>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(exercise.id);
                    setDraft(exercise.name);
                  }}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!canDeleteExercise(store, exercise.id)) {
                      setNotice('Gerakan ini punya riwayat dan tidak bisa dihapus.');
                      return;
                    }
                    setNotice('');
                    onDelete(exercise.id);
                  }}
                >
                  Hapus
                </button>
              </>
            )}
          </article>
        ))}
      </div>

      <div className="card">
        <h2>Data</h2>
        <button type="button" onClick={onExport}>Unduh data</button>
      </div>
    </section>
  );
}
