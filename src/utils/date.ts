import type { WorkoutSession } from '../types';

function toDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split('-').map(Number);
  const parsed = toDate(date);
  return parsed.getFullYear() === year
    && parsed.getMonth() === month - 1
    && parsed.getDate() === day;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function startOfWeek(date: string): string {
  const value = toDate(date);
  value.setDate(value.getDate() - ((value.getDay() + 6) % 7));
  return toISO(value);
}

export function startOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function compareSessions(a: WorkoutSession, b: WorkoutSession): number {
  const byDate = b.date.localeCompare(a.date);
  if (byDate !== 0) return byDate;
  return b.createdAt.localeCompare(a.createdAt);
}

export function formatDate(date: string): string {
  if (!isValidDate(date)) return date;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(toDate(date));
}
