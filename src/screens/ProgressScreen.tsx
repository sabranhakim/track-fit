import { useState } from 'react';
import type { Store } from '../types';
import { delta, exerciseTrend, periodTotals, personalRecords } from '../stats';
import { formatDate } from '../utils/date';

type Props = { store: Store };

export function ProgressScreen({ store }: Props) {
  const [mode, setMode] = useState<'week' | 'month'>('week');
  const [selectedExercise, setSelectedExercise] = useState(store.exercises[0]?.id ?? '');

  if (store.sessions.length === 0) {
    return (
      <section>
        <h1>Progres</h1>
        <p>Belum ada data latihan.</p>
      </section>
    );
  }

  const activeExercise = store.exercises.some((exercise) => exercise.id === selectedExercise)
    ? selectedExercise
    : store.exercises[0]?.id ?? '';
  const periods = periodTotals(store, mode, 4);
  const maxTotal = Math.max(1, ...periods.map((period) => period.total));
  const pr = personalRecords(store, activeExercise);
  const change = delta(store, activeExercise);
  const trend = exerciseTrend(store, activeExercise);
  const deltaLabel = change === null
    ? '—'
    : change > 0
      ? `+${change}`
      : change < 0
        ? `−${Math.abs(change)}`
        : '0';

  return (
    <section>
      <h1>Progres</h1>

      <div className="card chart-card">
        <div className="chart-header">
          <h2>Total rep</h2>
          <div className="segmented">
            <button
              type="button"
              aria-pressed={mode === 'week'}
              onClick={() => setMode('week')}
            >
              Minggu
            </button>
            <button
              type="button"
              aria-pressed={mode === 'month'}
              onClick={() => setMode('month')}
            >
              Bulan
            </button>
          </div>
        </div>
        <div className="bar-chart" role="img" aria-label={`Total rep per ${mode}`}>
          {periods.map((period) => (
            <div className="bar-column" key={period.key}>
              <span className="bar-value">{period.total}</span>
              <div
                className="bar"
                style={{ height: `${Math.max(4, (period.total / maxTotal) * 100)}%` }}
              />
              <span className="bar-label">{period.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card stat-cards">
        <div className="stat">
          <span className="stat-label">Rep terbanyak / set</span>
          <strong>{pr.maxRepsPerSet}</strong>
        </div>
        <div className="stat">
          <span className="stat-label">Total rep terbanyak / sesi</span>
          <strong>{pr.maxSessionTotal}</strong>
        </div>
        <div className="stat">
          <span className="stat-label">Perubahan dari sesi sebelumnya</span>
          <strong>{deltaLabel}</strong>
        </div>
      </div>

      <div className="card trend-card">
        <label htmlFor="progress-exercise">Pilih gerakan</label>
        <select
          id="progress-exercise"
          aria-label="Pilih gerakan"
          value={activeExercise}
          onChange={(event) => setSelectedExercise(event.target.value)}
        >
          {store.exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
          ))}
        </select>
        <table>
          <thead>
            <tr><th>Tanggal</th><th>Total rep</th></tr>
          </thead>
          <tbody>
            {trend.map((item) => (
              <tr key={item.session.id}>
                <td>{formatDate(item.session.date)}</td>
                <td>{item.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
