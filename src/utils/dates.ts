import {
  LIVE_PROPERTY_CALENDARS,
  LiveVillaCalendarData,
} from '../data/livePropertyCalendars';
import { AvailabilityBlock, VillaSlug } from '../types/booking';

export const RESERVATION_RESET_CUTOFF_MS = Date.parse('2026-12-14T08:58:35.000Z');

export function isBeforeReservationResetCutoff(createdAt: unknown): boolean {
  if (!createdAt || typeof createdAt !== 'object') return false;
  const ts = createdAt as { toMillis?: () => number; seconds?: number };
  if (typeof ts.toMillis === 'function') {
    return ts.toMillis() < RESERVATION_RESET_CUTOFF_MS;
  }
  if (typeof ts.seconds === 'number') {
    return ts.seconds * 1000 < RESERVATION_RESET_CUTOFF_MS;
  }
  return false;
}

let activeCalendars: Record<VillaSlug, LiveVillaCalendarData> = {
  ...LIVE_PROPERTY_CALENDARS,
};
let BOOKED_DATE_SETS: Partial<Record<VillaSlug, Set<string>>> = {};

export function applyLivePropertyCalendars(
  calendars: Partial<Record<VillaSlug, LiveVillaCalendarData>>
): void {
  activeCalendars = {
    ...activeCalendars,
    ...calendars,
  };
  BOOKED_DATE_SETS = {};
}

function getBookedSet(villaSlug: VillaSlug): Set<string> {
  if (!BOOKED_DATE_SETS[villaSlug]) {
    BOOKED_DATE_SETS[villaSlug] = new Set(activeCalendars[villaSlug]?.booked || []);
  }
  return BOOKED_DATE_SETS[villaSlug]!;
}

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

export function getNightlyRateForDate(
  villaSlug: VillaSlug,
  dateStr: string,
  fallbackRate: number
): number {
  const price = activeCalendars[villaSlug]?.prices[dateStr];
  return typeof price === 'number' ? price : fallbackRate;
}

export function getMinStayForDate(
  villaSlug: VillaSlug,
  dateStr: string,
  fallbackMinNights: number
): number {
  const min = activeCalendars[villaSlug]?.minStays[dateStr];
  return typeof min === 'number' && min > fallbackMinNights ? min : fallbackMinNights;
}

export function calculateStayPricing(
  villaSlug: VillaSlug,
  checkIn: string,
  checkOut: string,
  fallbackRate: number
): { nights: number; subtotal: number; averageNightlyRate: number; hasVariableRates: boolean } {
  const nights = getNightsBetween(checkIn, checkOut);
  if (nights <= 0) {
    return {
      nights: 0,
      subtotal: 0,
      averageNightlyRate: fallbackRate,
      hasVariableRates: false,
    };
  }
  let subtotal = 0;
  let firstNightRate: number | null = null;
  let hasVariableRates = false;
  let cursor = checkIn;
  for (let i = 0; i < nights; i++) {
    const rate = getNightlyRateForDate(villaSlug, cursor, fallbackRate);
    if (firstNightRate === null) firstNightRate = rate;
    else if (rate !== firstNightRate) hasVariableRates = true;
    subtotal += rate;
    cursor = addDays(cursor, 1);
  }
  return {
    nights,
    subtotal,
    averageNightlyRate: Math.round(subtotal / nights),
    hasVariableRates,
  };
}

export function calculateStayCharges(taxableSubtotal: number): {
  otherFees: number;
  occupancyTax: number;
  salesTax: number;
  taxAmount: number;
  totalAmount: number;
} {
  if (taxableSubtotal <= 0) {
    return {
      otherFees: 0,
      occupancyTax: 0,
      salesTax: 0,
      taxAmount: 0,
      totalAmount: 0,
    };
  }
  const otherFees = 1;
  const taxableBase = taxableSubtotal + otherFees;
  const occupancyTax = Number((taxableBase * 0.05).toFixed(2));
  const salesTax = Number((taxableBase * 0.0875).toFixed(2));
  const taxAmount = Number((occupancyTax + salesTax).toFixed(2));
  const totalAmount = Number((taxableSubtotal + otherFees + taxAmount).toFixed(2));
  return {
    otherFees,
    occupancyTax,
    salesTax,
    taxAmount,
    totalAmount,
  };
}

export function isDateBookedForVilla(
  villaSlug: VillaSlug,
  dateStr: string,
  blocks: AvailabilityBlock[]
): boolean {
  if (getBookedSet(villaSlug).has(dateStr)) {
    return true;
  }
  // A night is occupied if dateStr >= checkIn && dateStr < checkOut
  return blocks.some(
    (b) =>
      (b.status === 'confirmed' || b.status === 'pending') &&
      b.villaSlug === villaSlug &&
      dateStr >= b.checkIn &&
      dateStr < b.checkOut
  );
}

export function isVillaAvailable(
  villaSlug: VillaSlug,
  checkIn: string,
  checkOut: string,
  blocks: AvailabilityBlock[]
): boolean {
  if (!checkIn || !checkOut || checkIn >= checkOut) return false;

  const hasFirestoreOverlap = blocks.some(
    (b) =>
      (b.status === 'confirmed' || b.status === 'pending') &&
      b.villaSlug === villaSlug &&
      rangesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
  );
  if (hasFirestoreOverlap) return false;

  const bookedSet = getBookedSet(villaSlug);
  const nights = getNightsBetween(checkIn, checkOut);
  let cursor = checkIn;
  for (let i = 0; i < nights; i++) {
    if (bookedSet.has(cursor)) return false;
    cursor = addDays(cursor, 1);
  }
  return true;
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
