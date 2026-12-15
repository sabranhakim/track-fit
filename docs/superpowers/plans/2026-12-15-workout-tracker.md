# Workout Tracker v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bangun web app satu halaman buat nyatet sesi latihan (gerakan, set, rep) dan melihat progres mingguan/bulanan, PR, dan delta.

**Architecture:** React + TypeScript + Vite, tanpa backend. Seluruh data disimpan di `localStorage` (`trackfit.v1`); semua angka turunan dihitung dari data mentah di `src/stats.ts` saat render. UI tiga tab: Latihan, Progres, Gerakan.

**Tech Stack:** TypeScript, React 18, Vite, Vitest + jsdom + @testing-library/react, CSS biasa (tanpa UI framework).

**Spec:** `docs/superpowers/specs/2026-12-15-workout-tracker-design.md`

## Global Constraints

- Kunci penyimpanan: `trackfit.v1`; `Store.version = 1`.
- Format `date`: `YYYY-MM-DD`; `createdAt`: ISO string.
- Urutan sesi: `date` lalu `createdAt` (terbaru lebih dulu).
- Minggu dimulai **Senin** (ISO); tanggal lokal perangkat dipakai untuk "hari ini".
- Format tanggal tampilan: `id-ID` (contoh `15 Des 2026`).
- `reps` harus bilangan bulat positif; sesi tanpa set tidak bisa disimpan.
- Satu sesi boleh berisi beberapa gerakan.
- `weightKg` dan `durationMin` disimpan opsional tetapi **tidak ditampilkan** di UI v1.
- Tidak ada login/akun/backend/sinkronisasi; tidak ada UI kalori atau makan di v1.
- Export data hanya JSON.

## Review Focus

- **Data pertama kali / kosong:** grafik, PR, dan delta tidak boleh crash saat `Store` masih kosong → Task 6 test `renders empty state without derived data`.
- **`localStorage` berisi sampah atau versi salah:** `loadStore` harus jatuh ke `emptyStore()` → Task 4 test `returns empty store for corrupt JSON`.
- **`reps` 0, negatif, atau desimal diketik:** tidak boleh masuk data; tombol simpan nonaktif → Task 5 test `rejects invalid reps and empty session`.
- **Gerakan yang sudah dipakai dihapus:** harus ditolak, riwayat tetap utuh → Task 7 test `blocks deleting exercise with history`; Task 4 test guard.
- **Sesi di-backdate / dua sesi tanggal sama:** urutan delta & tren mengikuti `date` lalu `createdAt` → Task 3 test `orders by date then createdAt`.

---

### Task 1: Scaffold proyek, tipe data, dan generator ID

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `tests/setup.ts`
- Create: `src/main.tsx`, `src/App.tsx` (placeholder sementara), `src/types.ts`, `src/utils/id.ts`
- Test: `tests/id.test.ts`

**Interfaces:**
- Consumes: tidak ada.
- Produces: tipe `Exercise`, `WorkoutSet`, `WorkoutSession`, `Store` persis seperti di spec; `createId(): string`.

- [ ] **Step 1: Tulis test yang gagal untuk `createId`**

```ts
import { describe, it, expect } from 'vitest';
import { createId } from '../src/utils/id';

describe('createId', () => {
  it('returns unique non-empty strings', () => {
    const a = createId();
    const b = createId();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test`
Expected: FAIL (modul `src/utils/id` belum ada).

- [ ] **Step 3: Pasang dependencies dan konfigurasi scaffold**

`package.json`: scripts `dev: vite`, `build: tsc -b && vite build`, `test: vitest run`, `test:watch: vitest`. Dependencies `react`, `react-dom`. Dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@types/react`, `@types/react-dom`.

`vite.config.ts`: pakai `defineConfig` dari `vitest/config`, plugin React, `test: { environment: 'jsdom', setupFiles: ['./tests/setup.ts'] }`.

`tests/setup.ts`: `import { beforeEach } from 'vitest'`, `import '@testing-library/jest-dom/vitest'`, dan `beforeEach(() => localStorage.clear())`.

`tsconfig.json`: include `src`, `tests`, `vite.config.ts`; `strict: true`, `jsx: react-jsx`, `moduleResolution: bundler`, `types: ['vite/client']`.

`src/types.ts`: salin empat tipe dari spec (sertakan `weightKg?: number` dan `durationMin?: number`).

`src/utils/id.ts`: `createId(): string` memakai `crypto.randomUUID()` dengan fallback berbasis `Date.now()` + `Math.random()` untuk jsdom lama.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit (inisialisasi git kalau belum ada)**

```bash
git init
git add .
git commit -m "chore: scaffold vite react ts project with vitest"
```

---

### Task 2: Utilitas tanggal & urutan sesi

**Files:**
- Create: `src/utils/date.ts`, `tests/date.test.ts`

**Interfaces:**
- Consumes: `WorkoutSession` dari Task 1.
- Produces:
  - `todayISO(): string`
  - `startOfWeek(date: string): string` — Senin
  - `startOfMonth(date: string): string`
  - `compareSessions(a: WorkoutSession, b: WorkoutSession): number` — negatif kalau `a` lebih baru
  - `formatDate(date: string): string` — `id-ID`, contoh `15 Des 2026`

- [ ] **Step 1: Tulis test yang gagal**

```ts
import { describe, it, expect } from 'vitest';
import { startOfWeek, startOfMonth, compareSessions, formatDate } from '../src/utils/date';
import type { WorkoutSession } from '../src/types';

const s = (date: string, createdAt: string): WorkoutSession =>
  ({ id: 'x', date, createdAt, note: '' });

describe('date utils', () => {
  it('startOfWeek returns Monday', () => {
    expect(startOfWeek('2026-12-17')).toBe('2026-12-14');
  });
  it('startOfMonth returns first day', () => {
    expect(startOfMonth('2026-12-17')).toBe('2026-12-01');
  });
  it('orders by date before createdAt', () => {
    const olderDate = s('2026-12-10', '2026-12-10T23:00:00Z');
    const newerDate = s('2026-12-11', '2026-12-11T00:00:00Z');
    expect(compareSessions(newerDate, olderDate)).toBeLessThan(0);
    const sameDayA = s('2026-12-11', '2026-12-11T08:00:00Z');
    const sameDayB = s('2026-12-11', '2026-12-11T09:00:00Z');
    expect(compareSessions(sameDayB, sameDayA)).toBeLessThan(0);
  });
  it('formats date in Indonesian', () => {
    expect(formatDate('2026-12-15')).toBe('15 Des 2026');
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/date.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/utils/date.ts`**

`startOfWeek`: ubah string ke `Date` lokal (`new Date(y, m-1, d)`), kurangi `(getDay()+6)%7` hari, kembalikan `YYYY-MM-DD`. `formatDate`: `Intl.DateTimeFormat('id-ID', { day:'numeric', month:'short', year:'numeric' })` dengan `new Date(y, m-1, d)`. `compareSessions`: bandingkan `b.date.localeCompare(a.date)`, jika sama `b.createdAt.localeCompare(a.createdAt)`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/date.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/date.ts tests/date.test.ts
git commit -m "feat: add date and session ordering utilities"
```

---

### Task 3: Hitungan turunan (PR, delta, grafik, tren)

**Files:**
- Create: `src/stats.ts`, `tests/stats.test.ts`

**Interfaces:**
- Consumes: `Store`, `WorkoutSession` (Task 1); `compareSessions`, `startOfWeek`, `startOfMonth`, `formatDate` (Task 2).
- Produces:
  - `totalReps(store, sessionId): number`
  - `perExerciseTotal(store, sessionId, exerciseId): number`
  - `sessionsForExercise(store, exerciseId): WorkoutSession[]` (terbaru dulu)
  - `exerciseTrend(store, exerciseId): { session: WorkoutSession; total: number }[]` (terlama dulu)
  - `personalRecords(store, exerciseId): { maxRepsPerSet: number; maxSessionTotal: number }`
  - `delta(store, exerciseId): number | null` (null kalau < 2 sesi)
  - `periodTotals(store, mode: 'week'|'month', count: number, today?: string): { key: string; label: string; total: number }[]`
    - `key`: `startOfWeek(date)` untuk week, `YYYY-MM-01` untuk month
    - `label`: `formatDate(key)` untuk week, `formatDate(key)` untuk month
    - array urut dari periode **terbaru ke terlama**, panjang tepat `count`, isi 0 untuk periode kosong
    - `today` default `todayISO()`

- [ ] **Step 1: Tulis test yang gagal (fixture 3 sesi pull up)**

```ts
import { describe, it, expect } from 'vitest';
import { emptyFixture } from './fixtures';
import { perExerciseTotal, personalRecords, delta, periodTotals, exerciseTrend } from '../src/stats';

// fixture: exercise 'pull'; sesi 2026-11-30 [10,8,7]=25,
// 2026-12-07 [11,9,7]=27, 2026-12-14 [12,10,8]=30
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
    expect(delta(store, 'pull')).toBe(10 - 30); // s4 mengalahkan s3 (createdAt lebih baru)
  });
  it('returns weekly and monthly totals', () => {
    const store = emptyFixture();
    expect(periodTotals(store, 'week', 3, '2026-12-15').map(p => [p.key, p.total]))
      .toEqual([['2026-12-14', 30], ['2026-12-07', 27], ['2026-11-30', 25]]);
    expect(periodTotals(store, 'month', 2, '2026-12-15').map(p => [p.key, p.total]))
      .toEqual([['2026-12-01', 57], ['2026-11-01', 25]]);
  });
  it('handles empty store and single session', () => {
    const empty = { version: 1 as const, exercises: [], sessions: [], sets: [] };
    expect(personalRecords(empty, 'pull')).toEqual({ maxRepsPerSet: 0, maxSessionTotal: 0 });
    expect(delta(empty, 'pull')).toBeNull();
    expect(periodTotals(empty, 'week', 2, '2026-12-15').every(p => p.total === 0)).toBe(true);
  });
  it('trend is oldest first', () => {
    expect(exerciseTrend(emptyFixture(), 'pull').map(t => t.total)).toEqual([25, 27, 30]);
  });
});
```

Buat `tests/fixtures.ts` berisi `emptyFixture(): Store` dengan exercise `pull`, tiga sesi `s1/s2/s3` (`createdAt` urut 08:00, 09:00, 10:00), dan set seperti komentar di atas.

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/stats.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/stats.ts`**

Semua fungsi murni, tidak mengubah `store`. `sessionsForExercise` filter sesi yang punya minimal satu set untuk exercise itu, lalu `.sort(compareSessions)`. `delta` ambil indeks 0 dan 1 dari `sessionsForExercise`, kembalikan `null` kalau kurang dari dua. `periodTotals` buat daftar `count` bucket dari `today` mundur per minggu/bulan, lalu untuk tiap set tentukan bucket dari `session.date` dan akumulasikan `reps`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/stats.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/stats.ts tests/stats.test.ts tests/fixtures.ts
git commit -m "feat: add derived stats (PR, delta, period totals, trend)"
```

---

### Task 4: Penyimpanan localStorage & aksi data

**Files:**
- Create: `src/store.ts`, `tests/store.test.ts`

**Interfaces:**
- Consumes: `Store`, `Exercise`, `WorkoutSession`, `WorkoutSet` (Task 1); `createId` (Task 1).
- Produces (semuanya di `src/store.ts`):
  - `STORAGE_KEY = 'trackfit.v1'`
  - `emptyStore(): Store`
  - `loadStore(): Store`
  - `saveStore(store: Store): void`
  - `exportStoreJson(store: Store): string`
  - `canDeleteExercise(store: Store, exerciseId: string): boolean`
  - `addExercise(store: Store, name: string): Store`
  - `renameExercise(store: Store, exerciseId: string, name: string): Store`
  - `deleteExercise(store: Store, exerciseId: string): Store`
  - `saveSession(store: Store, session: WorkoutSession, sets: WorkoutSet[]): Store`
  - `deleteSession(store: Store, sessionId: string): Store`

Semua aksi mengembalikan `Store` baru (immutable). `addExercise`/`renameExercise` memotong spasi; nama kosong atau duplikat (case-insensitive) → kembalikan `store` apa adanya. `deleteExercise` mengembalikan `store` apa adanya kalau masih ada set yang merujuknya. `saveSession` mengganti sesi dengan id sama **dan** seluruh setnya; `deleteSession` menghapus sesi + set terkait.

- [ ] **Step 1: Tulis test yang gagal**

```ts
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
    let store = addExercise(emptyStore(), '  Pull Up  ');
    expect(store.exercises[0].name).toBe('Pull Up');
    expect(addExercise(store, 'pull up').exercises).toHaveLength(1);
    expect(addExercise(store, '   ').exercises).toHaveLength(1);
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
    expect(store.sets.map(s => s.reps)).toEqual([12]);
    expect(deleteSession(store, 's1').sets).toEqual([]);
  });
  it('exports readable JSON', () => {
    expect(JSON.parse(exportStoreJson(emptyStore())).version).toBe(1);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/store.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/store.ts`**

`loadStore`: baca `localStorage.getItem(STORAGE_KEY)`, `try/catch` parse, validasi `version === 1` dan array `exercises/sessions/sets` ada; kalau gagal kembalikan `emptyStore()`. `saveStore`: `setItem(..., JSON.stringify(store))` di dalam `try/catch` (jangan throw; pesan gagal ditangani UI di Task 8). `exportStoreJson`: `JSON.stringify(store, null, 2)`. Aksi data immutabel dengan `filter`/`map` dan `createId()`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/store.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/store.ts tests/store.test.ts
git commit -m "feat: add localStorage store and data actions"
```

---

### Task 5: Layar Latihan (input sesi + riwayat)

**Files:**
- Create: `src/screens/TrainingScreen.tsx`, `tests/TrainingScreen.test.tsx`

**Interfaces:**
- Consumes: `Store`, `WorkoutSession`, `WorkoutSet` (Task 1); `todayISO`, `formatDate` (Task 2); `createId` (Task 1).
- Produces: komponen
  `TrainingScreen({ store, onSaveSession, onDeleteSession, onAddExercise }: {
    store: Store;
    onSaveSession: (session: WorkoutSession, sets: WorkoutSet[]) => void;
    onDeleteSession: (id: string) => void;
    onAddExercise: (name: string) => void;
  })`

- [ ] **Step 1: Tulis test yang gagal**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TrainingScreen } from '../src/screens/TrainingScreen';
import { emptyStore, addExercise } from '../src/store';
import { todayISO } from '../src/utils/date';

const setup = () => {
  const store = addExercise(emptyStore(), 'Pull Up');
  const onSave = vi.fn();
  render(<TrainingScreen store={store} onSaveSession={onSave}
    onDeleteSession={vi.fn()} onAddExercise={vi.fn()} />);
  return { store, onSave };
};

describe('TrainingScreen', () => {
  it('saves a session with multiple sets', () => {
    const { store, onSave } = setup();
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '10' } });
    fireEvent.click(screen.getByText('+ Set'));
    fireEvent.change(screen.getByLabelText('Rep set 2'), { target: { value: '8' } });
    fireEvent.click(screen.getByText('Simpan sesi'));
    expect(onSave).toHaveBeenCalledTimes(1);
    const [session, sets] = onSave.mock.calls[0];
    expect(session.date).toBe(todayISO());
    expect(sets.map((s: { reps: number }) => s.reps)).toEqual([10, 8]);
    expect(sets.every((s: { exerciseId: string }) => s.exerciseId === store.exercises[0].id)).toBe(true);
  });
  it('rejects invalid reps and empty session', () => {
    setup();
    const save = screen.getByText('Simpan sesi');
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '0' } });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '3.5' } });
    expect(save).toBeDisabled();
  });
  it('supports two exercises in one session', () => {
    const store = addExercise(addExercise(emptyStore(), 'Pull Up'), 'Dips');
    const onSave = vi.fn();
    render(<TrainingScreen store={store} onSaveSession={onSave}
      onDeleteSession={vi.fn()} onAddExercise={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '10' } });
    fireEvent.click(screen.getByText('+ Gerakan'));
    fireEvent.change(screen.getAllByLabelText('Rep set 1')[1], { target: { value: '12' } });
    fireEvent.click(screen.getByText('Simpan sesi'));
    const [, sets] = onSave.mock.calls[0];
    expect(new Set(sets.map((s: { exerciseId: string }) => s.exerciseId)).size).toBe(2);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/TrainingScreen.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/screens/TrainingScreen.tsx`**

State lokal: `date` (default `todayISO()`), `blocks: { exerciseId, sets: string[] }[]` mulai satu gerakan. `+ Set` menambah `''` pada blok terakhir; `+ Gerakan` menambah blok dengan exercise berikutnya yang belum dipakai. Tiap input pakai `aria-label={`Rep set ${i+1}`}` dan `inputMode="numeric"`. Tombol `Simpan sesi` hanya aktif kalau semua rep adalah integer > 0. Saat simpan, buat `WorkoutSession` + `WorkoutSet[]` dengan `createId()`, `index` mulai 1, lalu panggil `onSaveSession`. Riwayat: tampilkan sesi dari `store.sessions` (terbaru dulu), tiap sesi menampilkan `formatDate(date)` dan total rep per gerakan, dengan tombol hapus yang memanggil `onDeleteSession(id)`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/TrainingScreen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/TrainingScreen.tsx tests/TrainingScreen.test.tsx
git commit -m "feat: build training screen with set entry and history"
```

---

### Task 6: Layar Progres (grafik, PR, delta, tren gerakan)

**Files:**
- Create: `src/screens/ProgressScreen.tsx`, `tests/ProgressScreen.test.tsx`

**Interfaces:**
- Consumes: `Store` (Task 1); `personalRecords`, `delta`, `periodTotals`, `exerciseTrend` (Task 3); `formatDate` (Task 2).
- Produces: komponen `ProgressScreen({ store }: { store: Store })`.

- [ ] **Step 1: Tulis test yang gagal**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ProgressScreen } from '../src/screens/ProgressScreen';
import { emptyFixture } from './fixtures';

describe('ProgressScreen', () => {
  it('shows aggregate bars, PRs and delta', () => {
    render(<ProgressScreen store={emptyFixture()} />);
    expect(screen.getAllByText('30').length).toBeGreaterThan(0);
    expect(screen.getByText('+3')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Bulan'));
    expect(screen.getByText('57')).toBeInTheDocument();
  });
  it('drills down into one exercise trend', () => {
    render(<ProgressScreen store={emptyFixture()} />);
    fireEvent.change(screen.getByLabelText('Pilih gerakan'), { target: { value: 'pull' } });
    expect(screen.getAllByText(/2026-12-|2026-11-/).length).toBeGreaterThanOrEqual(3);
  });
  it('renders empty state without derived data', () => {
    const empty = { version: 1 as const, exercises: [], sessions: [], sets: [] };
    render(<ProgressScreen store={empty} />);
    expect(screen.getByText('Belum ada data latihan.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/ProgressScreen.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/screens/ProgressScreen.tsx`**

State: `mode: 'week'|'month'` default `'week'`, `selectedExercise: string` default exercise pertama. Grafik = deretan `<div>` bar dengan tinggi proporsional terhadap `total` dan label nilai di atasnya (tanpa library chart). Tombol `Minggu` / `Bulan` mengubah mode; `periodTotals(store, mode, 4)` jadi sumber bar. Kartu ringkasan: PR `maxRepsPerSet` dan `maxSessionTotal`, serta `delta` (`+N` / `−N`; `null` ditampilkan `—`). `<select aria-label="Pilih gerakan">` berisi semua exercise; tabel tren memakai `exerciseTrend` dengan `formatDate(session.date)` dan `total`. Kalau `store.sessions.length === 0`, tampilkan `Belum ada data latihan.` dan jangan render turunan.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/ProgressScreen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/ProgressScreen.tsx tests/ProgressScreen.test.tsx
git commit -m "feat: build progress screen with charts, PRs and exercise trend"
```

---

### Task 7: Layar Gerakan & export JSON

**Files:**
- Create: `src/screens/ExercisesScreen.tsx`, `tests/ExercisesScreen.test.tsx`

**Interfaces:**
- Consumes: `Store`, `Exercise` (Task 1); `canDeleteExercise` (Task 4); `exportStoreJson` (Task 4).
- Produces: komponen
  `ExercisesScreen({ store, onAdd, onRename, onDelete, onExport }: {
    store: Store;
    onAdd: (name: string) => void;
    onRename: (id: string, name: string) => void;
    onDelete: (id: string) => void;
    onExport: () => void;
  })`

- [ ] **Step 1: Tulis test yang gagal**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExercisesScreen } from '../src/screens/ExercisesScreen';
import { emptyStore, addExercise } from '../src/store';

describe('ExercisesScreen', () => {
  it('adds and renames exercises', () => {
    const onAdd = vi.fn(); const onRename = vi.fn();
    render(<ExercisesScreen store={emptyStore()} onAdd={onAdd} onRename={onRename}
      onDelete={vi.fn()} onExport={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Nama gerakan baru'), { target: { value: '  Dips  ' } });
    fireEvent.click(screen.getByText('Tambah gerakan'));
    expect(onAdd).toHaveBeenCalledWith('  Dips  ');
  });
  it('blocks deleting exercise with history', () => {
    let store = addExercise(emptyStore(), 'Pull Up');
    const id = store.exercises[0].id;
    store = {
      ...store,
      sessions: [{ id: 's1', date: '2026-12-15', createdAt: '2026-12-15T08:00:00Z' }],
      sets: [{ id: 'set1', sessionId: 's1', exerciseId: id, index: 1, reps: 10 }],
    };
    const onDelete = vi.fn();
    render(<ExercisesScreen store={store} onAdd={vi.fn()} onRename={vi.fn()}
      onDelete={onDelete} onExport={vi.fn()} />);
    fireEvent.click(screen.getByText('Hapus'));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText(/punya riwayat/)).toBeInTheDocument();
  });
  it('exports data', () => {
    const onExport = vi.fn();
    render(<ExercisesScreen store={emptyStore()} onAdd={vi.fn()} onRename={vi.fn()}
      onDelete={vi.fn()} onExport={onExport} />);
    fireEvent.click(screen.getByText('Unduh data'));
    expect(onExport).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/ExercisesScreen.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/screens/ExercisesScreen.tsx`**

Input `aria-label="Nama gerakan baru"`; tombol `Tambah gerakan` memanggil `onAdd` dengan nilai apa adanya (trim dilakukan di `addExercise` Task 4). Tiap exercise menampilkan nama, tombol `Ubah` (mengubah nama jadi input inline, Enter/`Simpan` memanggil `onRename`), dan tombol `Hapus`. Kalau `canDeleteExercise(store, id)` false, klik `Hapus` menampilkan pesan `Gerakan ini punya riwayat dan tidak bisa dihapus.` tanpa memanggil `onDelete`. Tombol `Unduh data` memanggil `onExport`.

- [ ] **Step 4: Jalankan test, pastikan lulus**

Run: `npm test -- tests/ExercisesScreen.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/ExercisesScreen.tsx tests/ExercisesScreen.test.tsx
git commit -m "feat: build exercises management screen with export"
```

---

### Task 8: Integrasi App, navigasi tab, styling, dan verifikasi akhir

**Files:**
- Modify: `src/App.tsx`, `src/main.tsx` (mount), Create: `src/styles.css`, `tests/App.test.tsx`

**Interfaces:**
- Consumes: `loadStore`, `saveStore`, `addExercise`, `renameExercise`, `deleteExercise`, `saveSession`, `deleteSession`, `exportStoreJson` (Task 4); tiga layar (Task 5–7).

- [ ] **Step 1: Tulis test integrasi yang gagal**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../src/App';

describe('App', () => {
  it('persists data across remount and switches tabs', () => {
    const first = render(<App />);
    fireEvent.click(screen.getByText('Gerakan'));
    fireEvent.change(screen.getByLabelText('Nama gerakan baru'), { target: { value: 'Pull Up' } });
    fireEvent.click(screen.getByText('Tambah gerakan'));
    fireEvent.click(screen.getByText('Latihan'));
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '10' } });
    fireEvent.click(screen.getByText('Simpan sesi'));
    first.unmount();
    render(<App />);
    fireEvent.click(screen.getByText('Progres'));
    expect(screen.getAllByText('10').length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Jalankan test, pastikan gagal**

Run: `npm test -- tests/App.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementasi `src/App.tsx` dan `src/styles.css`**

`App`: `const [store, setStore] = useState(loadStore)`, tab state `'latihan'|'progres'|'gerakan'`, `useEffect(() => saveStore(store), [store])`. Handler `add/rename/delete/saveSession/deleteSession` memanggil aksi dari `src/store.ts` lalu `setStore`. `onExport`: buat `Blob([exportStoreJson(store)], { type: 'application/json' })`, buat URL objek, elemen `<a download="trackfit.json">`, klik, lalu `revokeObjectURL`. Render tiga tombol tab + layar aktif. Kegagalan `saveStore` sudah ditangani di store; App tidak perlu pesan tambahan. `src/styles.css`: mobile-first, satu kolom, tab navigasi di bawah (fixed), kartu, input angka besar, tombol minimum 44px tinggi.

- [ ] **Step 4: Jalankan test & build, pastikan lulus**

Run: `npm test && npm run build`
Expected: semua test PASS; build sukses tanpa error TypeScript.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/main.tsx src/styles.css tests/App.test.tsx
git commit -m "feat: wire app tabs, persistence and mobile styling"
```

---

## Self-review checklist (diisi saat plan selesai)

- [x] Spec coverage: intent, goals, non-goals, data, turunan, alur, CRUD, export, tampilan HP — semua punya task.
- [x] Step scan: tiap langkah satu aksi yang bisa dicek; tidak ada `TBD`/`handle edge cases`.
- [x] Type consistency: nama fungsi & props konsisten antar Task 1–8.
- [x] Review Focus: kelima input ada test di task pemiliknya.
- [x] Proportion: plan lebih pendek dari kode yang dihasilkan; tidak ada transkrip implementasi.
