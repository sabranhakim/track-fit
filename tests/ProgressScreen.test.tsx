import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { ProgressScreen } from '../src/screens/ProgressScreen';
import { emptyFixture } from './fixtures';
import { formatDate } from '../src/utils/date';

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
    const table = within(screen.getByRole('table'));
    expect(table.getByText(formatDate('2026-11-30'))).toBeInTheDocument();
    expect(table.getByText(formatDate('2026-12-14'))).toBeInTheDocument();
  });
  it('renders empty state without derived data', () => {
    const empty = { version: 1 as const, exercises: [], sessions: [], sets: [] };
    render(<ProgressScreen store={empty} />);
    expect(screen.getByText('Belum ada data latihan.')).toBeInTheDocument();
  });
});
