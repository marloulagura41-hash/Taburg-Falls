import { AvailabilityBlock, VillaSlug } from '../types/booking';

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateString(str: string): Date {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseDateString(dateStr);
  dt.setDate(dt.getDate() + days);
  return toDateString(dt);
}

export function getNightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = parseDateString(checkIn).getTime();
  const end = parseDateString(checkOut).getTime();
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const dt = parseDateString(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const dt = parseDateString(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyExact(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  // Standard hotel stay overlap: [checkIn, checkOut) half-open intervals
  return startA < endB && startB < endA;
}

export function isVillaAvailable(
  villaSlug: VillaSlug,
  checkIn: string,
  checkOut: string,
  blocks: AvailabilityBlock[]
): boolean {
  if (!checkIn || !checkOut || checkIn >= checkOut) return false;
  return !blocks.some(
    (b) =>
      (b.status === 'confirmed' || b.status === 'pending') &&
      b.villaSlug === villaSlug &&
      rangesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
  );
}

export function isDateBookedForVilla(
  villaSlug: VillaSlug,
  dateStr: string,
  blocks: AvailabilityBlock[]
): boolean {
  // A night is occupied if dateStr >= checkIn && dateStr < checkOut
  return blocks.some(
    (b) =>
      (b.status === 'confirmed' || b.status === 'pending') &&
      b.villaSlug === villaSlug &&
      dateStr >= b.checkIn &&
      dateStr < b.checkOut
  );
}

export function generateConfirmationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TF-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function getMonthDaysGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(toDateString(new Date(year, monthIndex, d)));
  }
  return cells;
}
