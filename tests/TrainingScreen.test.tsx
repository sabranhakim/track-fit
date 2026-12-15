import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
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

const sessionStore = () => {
  const store = addExercise(emptyStore(), 'Pull Up');
  const id = store.exercises[0].id;
  return {
    ...store,
    sessions: [{ id: 's1', date: '2026-12-14', createdAt: '2026-12-14T08:00:00Z' }],
    sets: [{ id: 'set1', sessionId: 's1', exerciseId: id, index: 1, reps: 10 }],
  };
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
  it('disables save when the date is cleared', () => {
    setup();
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '10' } });
    expect(screen.getByText('Simpan sesi')).toBeDisabled();
  });
  it('adds a set to the clicked exercise block', () => {
    const store = addExercise(addExercise(emptyStore(), 'Pull Up'), 'Dips');
    const { container } = render(<TrainingScreen store={store} onSaveSession={vi.fn()}
      onDeleteSession={vi.fn()} onAddExercise={vi.fn()} />);
    fireEvent.click(screen.getByText('+ Gerakan'));
    const blocks = container.querySelectorAll('.exercise-block');
    fireEvent.click(within(blocks[0] as HTMLElement).getByText('+ Set'));
    expect(within(blocks[0] as HTMLElement).getAllByLabelText(/^Rep set/)).toHaveLength(2);
    expect(within(blocks[1] as HTMLElement).getAllByLabelText(/^Rep set/)).toHaveLength(1);
  });
  it('asks before deleting a session', () => {
    const onDelete = vi.fn();
    render(<TrainingScreen store={sessionStore()} onSaveSession={vi.fn()}
      onDeleteSession={onDelete} onAddExercise={vi.fn()} />);
    fireEvent.click(screen.getByText('Hapus'));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Ya, hapus'));
    expect(onDelete).toHaveBeenCalledWith('s1');
  });
  it('edits an existing session in place', () => {
    const onSave = vi.fn();
    render(<TrainingScreen store={sessionStore()} onSaveSession={onSave}
      onDeleteSession={vi.fn()} onAddExercise={vi.fn()} />);
    fireEvent.click(screen.getByText('Ubah'));
    fireEvent.change(screen.getByLabelText('Rep set 1'), { target: { value: '12' } });
    fireEvent.click(screen.getByText('Simpan sesi'));
    const [session, sets] = onSave.mock.calls[0];
    expect(session.id).toBe('s1');
    expect(sets[0].reps).toBe(12);
  });
});
