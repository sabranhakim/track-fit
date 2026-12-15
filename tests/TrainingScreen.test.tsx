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
