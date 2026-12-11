import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AvailabilityBlock, VillaSlug } from '../types/booking';
import {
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
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  villaSlug,
  minNights,
  checkIn,
  checkOut,
  blocks,
  onChangeDates,
}) => {
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const initialDate = useMemo(() => {
    if (checkIn) {
      const [y, m] = checkIn.split('-').map(Number);
      return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [checkIn]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectionNotice, setSelectionNotice] = useState<string>('');

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const daysGrid = useMemo(
    () => getMonthDaysGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const handlePrevMonth = () => {
    const now = new Date();
    const minYear = now.getFullYear();
    const minMonth = now.getMonth();
    if (viewYear < minYear || (viewYear === minYear && viewMonth <= minMonth)) {
      return;
    }
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateStr: string) => {
    if (dateStr < todayStr) return;
    if (isDateBookedForVilla(villaSlug, dateStr, blocks)) return;
    setSelectionNotice('');

    if (!checkIn || (checkIn && checkOut) || dateStr <= checkIn) {
      onChangeDates(dateStr, '');
      return;
    }

    const nights = getNightsBetween(checkIn, dateStr);
    if (nights < minNights) {
      setSelectionNotice(`Minimum stay is ${minNights} nights. Select a later departure date.`);
      return;
    }

    if (!isVillaAvailable(villaSlug, checkIn, dateStr, blocks)) {
      setSelectionNotice('Selected range includes already reserved nights. Choose open dates.');
      return;
    }

    onChangeDates(checkIn, dateStr);
  };

  const now = new Date();
  const isAtCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  return (
    <div className="border border-white/15 bg-[#151A14] p-4">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={isAtCurrentMonth}
          aria-label="Previous month"
          className="w-8 h-8 flex items-center justify-center border border-white/15 bg-[#1F2A1F] text-[#F5F1E8] disabled:opacity-30 hover:bg-[#2A382A] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-medium text-[#F5F1E8] tracking-wide">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Next month"
          className="w-8 h-8 flex items-center justify-center border border-white/15 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2A382A] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[11px] font-medium text-[#9CA399] py-1"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {daysGrid.map((dateStr, idx) => {
          if (!dateStr) {
            return <div key={`empty-${idx}`} className="h-9" />;
          }
          const isPast = dateStr < todayStr;
          const isBooked = isDateBookedForVilla(villaSlug, dateStr, blocks);
          const isCheckIn = dateStr === checkIn;
          const isCheckOut = dateStr === checkOut;
          const isInRange =
            Boolean(checkIn && checkOut) && dateStr > checkIn && dateStr < checkOut;
          const dayNum = Number(dateStr.split('-')[2]);

          const disabled = isPast || isBooked;

          let cellStyle =
            'bg-[#1B231B] text-[#F5F1E8] hover:bg-[#2B372B] border border-transparent';
          if (isPast) {
            cellStyle = 'bg-transparent text-[#555B53] cursor-not-allowed';
          } else if (isBooked) {
            cellStyle =
              'bg-[#4D221C]/85 border border-[#C96B5A]/55 text-[#F4B8AC] line-through cursor-not-allowed';
          } else if (isCheckIn || isCheckOut) {
            cellStyle = 'bg-[#D3A976] text-[#151A14] font-semibold';
          } else if (isInRange) {
            cellStyle = 'bg-[#D3A976]/25 text-[#F5F1E8] font-medium';
          }

          return (
            <button
              key={dateStr}
              type="button"
              disabled={disabled}
              onClick={() => handleDayClick(dateStr)}
              aria-label={`${dateStr}${isBooked ? ' unavailable' : ''}`}
              className={`h-9 text-xs font-mono-tabular flex items-center justify-center transition-colors ${cellStyle} ${
                !disabled ? 'cursor-pointer' : ''
              }`}
            >
              {dayNum}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#A9B0A6]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#D3A976] inline-block" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#4D221C]/85 border border-[#C96B5A]/55 inline-block" />
            Reserved
          </span>
        </div>
        <span>Min {minNights} nights</span>
      </div>

      {selectionNotice && (
        <p className="mt-2 text-xs text-[#E8A899] font-medium">{selectionNotice}</p>
      )}
    </div>
  );
};
