import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AvailabilityBlock, VillaSlug } from '../types/booking';
import {
  formatCurrency,
  formatShortDate,
  getMonthDaysGrid,
  getNightsBetween,
  isDateBookedForVilla,
  isVillaAvailable,
  toDateString,
} from '../utils/dates';

interface AvailabilityCalendarProps {
  villaSlug: VillaSlug;
  minNights: number;
  checkIn: string;
  checkOut: string;
  blocks: AvailabilityBlock[];
  onChangeDates: (checkIn: string, checkOut: string) => void;
  /** Nightly rate shown under each open date. */
  nightlyRate?: number;
}

function compactRate(n: number): string {
  return `$${Math.round(n)}`;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/**
 * Custom two-month availability calendar.
 * Months sit side by side when the container is wide enough and stack in
 * narrow columns (e.g. the booking modal sidebar), via a container query.
 */
export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  villaSlug,
  minNights,
  checkIn,
  checkOut,
  blocks,
  onChangeDates,
  nightlyRate,
}) => {
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const now = new Date();
  const minYear = now.getFullYear();
  const minMonth = now.getMonth();

  const [view, setView] = useState(() => {
    if (checkIn) {
      const [y, m] = checkIn.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    return { year: minYear, month: minMonth };
  });
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  // Jump to the selected check-in month when it changes from outside and is not visible.
  useEffect(() => {
    if (!checkIn) return;
    const [y, m] = checkIn.split('-').map(Number);
    const idx = y * 12 + (m - 1);
    const start = view.year * 12 + view.month;
    if (idx < start || idx > start + 1) setView({ year: y, month: m - 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkIn]);

  const second = shiftMonth(view.year, view.month, 1);
  const isAtCurrentMonth = view.year === minYear && view.month === minMonth;

  const selectingCheckOut = Boolean(checkIn && !checkOut);

  // When choosing a check-out, anything past the first reserved night is unreachable.
  const firstBlockedAfterCheckIn = useMemo(() => {
    if (!selectingCheckOut) return null;
    const candidates = blocks
      .filter(
        (b) =>
          (b.status === 'confirmed' || b.status === 'pending') &&
          b.villaSlug === villaSlug &&
          b.checkIn >= checkIn
      )
      .map((b) => b.checkIn)
      .sort();
    return candidates[0] ?? null;
  }, [blocks, villaSlug, checkIn, selectingCheckOut]);

  const previewEnd =
    selectingCheckOut && hoverDate && hoverDate > checkIn ? hoverDate : null;
  const rangeEnd = checkOut || previewEnd;

  const handleDayClick = (dateStr: string) => {
    if (dateStr < todayStr) return;
    setNotice('');

    if (selectingCheckOut && dateStr > checkIn) {
      const nights = getNightsBetween(checkIn, dateStr);
      if (nights < minNights) {
        setNotice(`Minimum stay is ${minNights} nights. Pick a later check-out date.`);
        return;
      }
      if (!isVillaAvailable(villaSlug, checkIn, dateStr, blocks)) {
        setNotice('That range includes reserved nights. Choose open dates.');
        return;
      }
      onChangeDates(checkIn, dateStr);
      return;
    }

    if (isDateBookedForVilla(villaSlug, dateStr, blocks)) return;
    onChangeDates(dateStr, '');
  };

  const renderMonth = (year: number, month: number) => {
    const label = new Date(year, month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const grid = getMonthDaysGrid(year, month);

    return (
      <div className="min-w-0">
        <div className="text-center text-sm font-medium text-[#F5F1E8] tracking-wide mb-3">
          {label}
        </div>
        <div className="grid grid-cols-7 mb-1">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="text-center text-[11px] font-medium text-[#9CA399] py-1">
              {wd}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1" onMouseLeave={() => setHoverDate(null)}>
          {grid.map((dateStr, idx) => {
            if (!dateStr) return <div key={`e-${idx}`} className="h-12" />;

            const dayNum = Number(dateStr.split('-')[2]);
            const isPast = dateStr < todayStr;
            const isBooked = isDateBookedForVilla(villaSlug, dateStr, blocks);
            const isStart = dateStr === checkIn;
            const isEnd = dateStr === rangeEnd;
            const inRange = Boolean(checkIn && rangeEnd) && dateStr > checkIn && dateStr < rangeEnd!;
            const isToday = dateStr === todayStr;

            // A reserved night can still be a valid check-out day (guests leave that morning).
            const canBeCheckOut =
              selectingCheckOut &&
              dateStr > checkIn &&
              (!firstBlockedAfterCheckIn || dateStr <= firstBlockedAfterCheckIn);
            const tooShort =
              canBeCheckOut && getNightsBetween(checkIn, dateStr) < minNights;
            const unreachable =
              selectingCheckOut && dateStr > checkIn && !canBeCheckOut;

            const disabled =
              isPast || (isBooked && !canBeCheckOut) || unreachable;

            // Booked nights that cannot be used as a check-out day.
            const showBooked = !isPast && isBooked && !canBeCheckOut && !isStart;
            const showRate =
              nightlyRate !== undefined &&
              !isPast &&
              !showBooked &&
              !unreachable &&
              !isBooked;

            let dayClass =
              'bg-[#1B231B] text-[#F5F1E8] border border-white/5 hover:border-[#D3A976]/70 hover:bg-[#243024]';
            if (isStart || isEnd) {
              dayClass =
                isEnd && !checkOut
                  ? 'bg-[#D3A976]/60 text-[#151A14] border border-[#D3A976] font-semibold'
                  : 'bg-[#D3A976] text-[#151A14] border border-[#D3A976] font-semibold shadow-[0_4px_14px_rgba(211,169,118,0.35)]';
            } else if (isPast) {
              dayClass = 'bg-transparent text-[#4F554D] border border-transparent';
            } else if (showBooked) {
              dayClass =
                'bg-[#5A2620] text-[#F4B8AC] border border-[#C96B5A]/70 bg-[repeating-linear-gradient(135deg,rgba(201,107,90,0.18)_0_4px,transparent_4px_8px)]';
            } else if (isBooked && canBeCheckOut) {
              // Reserved night that still works as a morning check-out
              dayClass =
                'bg-[#3A1F1B] text-[#F4B8AC] border border-dashed border-[#C96B5A]/70 hover:border-[#D3A976]';
            } else if (unreachable) {
              dayClass = 'bg-transparent text-[#5E655C] border border-white/5';
            } else if (tooShort) {
              dayClass = 'bg-[#1B231B]/60 text-[#8E958B] border border-white/5 hover:bg-[#243024]';
            } else if (inRange) {
              dayClass = 'bg-[#D3A976]/25 text-[#F5F1E8] border border-[#D3A976]/30 font-medium';
            }

            const label = [
              dateStr,
              showBooked ? 'booked' : '',
              isBooked && canBeCheckOut ? 'reserved night, available as check-out' : '',
              showRate ? `${formatCurrency(nightlyRate!)} per night` : '',
              isStart ? 'check-in' : '',
              dateStr === checkOut ? 'check-out' : '',
            ]
              .filter(Boolean)
              .join(', ');

            return (
              <button
                key={dateStr}
                type="button"
                disabled={disabled}
                onClick={() => handleDayClick(dateStr)}
                onMouseEnter={() => setHoverDate(dateStr)}
                aria-label={label}
                aria-pressed={isStart || dateStr === checkOut}
                title={showBooked ? 'Booked' : showRate ? `${formatCurrency(nightlyRate!)} / night` : undefined}
                className={`relative h-12 rounded-md flex flex-col items-center justify-center gap-0.5 transition-colors ${dayClass} ${
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <span className={`text-xs font-mono-tabular leading-none ${showBooked ? 'line-through decoration-[#F4B8AC]/70' : ''}`}>
                  {dayNum}
                </span>
                {showBooked ? (
                  <X className="w-3 h-3 text-[#E8857A]" strokeWidth={2.5} aria-hidden="true" />
                ) : showRate ? (
                  <span
                    className={`text-[9px] leading-none font-mono-tabular ${
                      isStart || isEnd ? 'text-[#151A14]/80' : 'text-[#B9C0B6]'
                    }`}
                  >
                    {compactRate(nightlyRate!)}
                  </span>
                ) : (
                  <span className="text-[9px] leading-none">&nbsp;</span>
                )}
                {isToday && !isStart && !isEnd && (
                  <span className="absolute top-1 right-1 w-1 h-1 rounded-full bg-[#D3A976]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const nights = getNightsBetween(checkIn, checkOut);

  return (
    <div className="@container border border-white/15 bg-[#151A14] p-4 sm:p-5">
      {/* Selected dates summary */}
      <div className="grid grid-cols-2 border border-white/15 divide-x divide-white/15 mb-4">
        <div className={`px-3 py-2 ${!checkIn || checkOut ? 'bg-[#1F2A1F]' : ''}`}>
          <div className="text-[10px] tracking-[0.14em] text-[#9CA399]">CHECK-IN</div>
          <div className="text-sm font-mono-tabular text-[#F5F1E8] mt-0.5">
            {checkIn ? formatShortDate(checkIn) : 'Add date'}
          </div>
        </div>
        <div className={`px-3 py-2 ${selectingCheckOut ? 'bg-[#1F2A1F] ring-1 ring-inset ring-[#D3A976]/60' : ''}`}>
          <div className="text-[10px] tracking-[0.14em] text-[#9CA399]">CHECK-OUT</div>
          <div className="text-sm font-mono-tabular text-[#F5F1E8] mt-0.5">
            {checkOut ? formatShortDate(checkOut) : 'Add date'}
          </div>
        </div>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => !isAtCurrentMonth && setView(shiftMonth(view.year, view.month, -1))}
          disabled={isAtCurrentMonth}
          aria-label="Previous months"
          className="absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center border border-white/15 bg-[#1F2A1F] text-[#F5F1E8] disabled:opacity-30 hover:bg-[#2A382A] transition-colors cursor-pointer disabled:cursor-not-allowed z-10"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setView(shiftMonth(view.year, view.month, 1))}
          aria-label="Next months"
          className="absolute right-0 top-0 w-8 h-8 rounded-full flex items-center justify-center border border-white/15 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2A382A] transition-colors cursor-pointer z-10"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-6 @xl:gap-8 pt-1">
          {renderMonth(view.year, view.month)}
          {renderMonth(second.year, second.month)}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#A9B0A6]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-sm bg-[#1B231B] border border-white/15 inline-flex items-center justify-center">
            <Check className="w-2.5 h-2.5 text-[#9FC79A]" strokeWidth={3} />
          </span>
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-sm bg-[#5A2620] border border-[#C96B5A]/70 inline-flex items-center justify-center">
            <X className="w-2.5 h-2.5 text-[#E8857A]" strokeWidth={3} />
          </span>
          Booked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-sm border border-white/10 inline-block" />
          Not available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-sm bg-[#D3A976] inline-block" />
          Selected
        </span>
        <span className="ml-auto">Min {minNights} nights</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 bg-[#1F2A1F] border border-white/10 px-3 py-2.5">
        <div className="text-xs text-[#D0D5CE]">
          {nightlyRate !== undefined && nights > 0 ? (
            <span className="font-mono-tabular">
              {formatCurrency(nightlyRate)} × {nights} night{nights === 1 ? '' : 's'} ={' '}
              <span className="text-[#D3A976] font-semibold">{formatCurrency(nightlyRate * nights)}</span>
            </span>
          ) : nightlyRate !== undefined ? (
            <span>
              Starting at <span className="font-mono-tabular text-[#D3A976] font-semibold">{formatCurrency(nightlyRate)}</span> / night
              <span className="text-[#8E958B]"> · $0 cleaning fee</span>
            </span>
          ) : (
            <span className="font-mono-tabular">
              {nights > 0 ? `${nights} night${nights === 1 ? '' : 's'}` : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          {nights === 0 && (
            <span className="text-[#A9B0A6]">
              {selectingCheckOut ? 'Select check-out' : 'Select check-in'}
            </span>
          )}
          {checkIn && (
            <button
              type="button"
              onClick={() => {
                setNotice('');
                onChangeDates('', '');
              }}
              className="inline-flex items-center gap-1 text-[#D3A976] hover:text-[#F5F1E8] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {notice && <p className="mt-2 text-xs text-[#E8A899] font-medium">{notice}</p>}
    </div>
  );
};
