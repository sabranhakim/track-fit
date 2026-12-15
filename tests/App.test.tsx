import { describe, it, expect, vi } from 'vitest';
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
  it('shows a notice when old data could not be read', () => {
    localStorage.setItem('trackfit.v1', '{broken');
    render(<App />);
    expect(screen.getByText(/data lama tidak bisa dibaca/i)).toBeInTheDocument();
  });
  it('shows a notice when saving fails', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    try {
      render(<App />);
      expect(screen.getByText(/penyimpanan gagal/i)).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });
});
