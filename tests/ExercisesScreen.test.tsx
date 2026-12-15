import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExercisesScreen } from '../src/screens/ExercisesScreen';
import { emptyStore, addExercise } from '../src/store';

describe('ExercisesScreen', () => {
  it('adds and renames exercises', () => {
    const onAdd = vi.fn();
    const onRename = vi.fn();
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
