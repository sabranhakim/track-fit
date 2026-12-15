import { useEffect, useState } from 'react';
import { ExercisesScreen } from './screens/ExercisesScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { TrainingScreen } from './screens/TrainingScreen';
import {
  addExercise,
  deleteExercise,
  deleteSession,
  exportStoreJson,
  loadStoreWithStatus,
  renameExercise,
  saveSession,
  saveStore,
} from './store';
import type { WorkoutSession, WorkoutSet } from './types';

type Tab = 'latihan' | 'progres' | 'gerakan';

const TABS: { id: Tab; label: string }[] = [
  { id: 'latihan', label: 'Latihan' },
  { id: 'progres', label: 'Progres' },
  { id: 'gerakan', label: 'Gerakan' },
];

export function App() {
  const [initial] = useState(loadStoreWithStatus);
  const [store, setStore] = useState(initial.store);
  const [tab, setTab] = useState<Tab>('latihan');
  const [notice, setNotice] = useState(
    initial.recovered ? 'Data lama tidak bisa dibaca; mulai dari kosong.' : '',
  );

  useEffect(() => {
    if (!saveStore(store)) {
      setNotice('Penyimpanan gagal: data mungkin tidak tersimpan.');
    }
  }, [store]);

  const handleExport = () => {
    const blob = new Blob([exportStoreJson(store)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trackfit.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <main className="app-content">
        {notice && <p className="notice" role="status">{notice}</p>}
        {tab === 'latihan' && (
          <TrainingScreen
            store={store}
            onSaveSession={(session: WorkoutSession, sets: WorkoutSet[]) =>
              setStore((previous) => saveSession(previous, session, sets))}
            onDeleteSession={(id) => setStore((previous) => deleteSession(previous, id))}
            onAddExercise={(name) => setStore((previous) => addExercise(previous, name))}
          />
        )}
        {tab === 'progres' && <ProgressScreen store={store} />}
        {tab === 'gerakan' && (
          <ExercisesScreen
            store={store}
            onAdd={(name) => setStore((previous) => addExercise(previous, name))}
            onRename={(id, name) => setStore((previous) => renameExercise(previous, id, name))}
            onDelete={(id) => setStore((previous) => deleteExercise(previous, id))}
            onExport={handleExport}
          />
        )}
      </main>

      <nav className="tab-bar" aria-label="Navigasi utama">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={tab === item.id ? 'page' : undefined}
            className={tab === item.id ? 'tab active' : 'tab'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
