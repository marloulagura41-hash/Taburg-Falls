import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { VILLAS } from '../data/villas';
import { AvailabilityBlock } from '../types/booking';
import {
  formatDisplayDate,
  getMonthDaysGrid,
  getNightsBetween,
  isDateBookedForVilla,
  toDateString,
} from '../utils/dates';

interface SearchDateBarProps {
  todayStr: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  availabilityBlocks: AvailabilityBlock[];
  searchLabel?: string;
  onCheckInChange: (val: string) => void;
  onCheckOutChange: (val: string) => void;
  onGuestsChange: (val: number) => void;
  onSearch: () => void;
  variant?: 'hero' | 'stays';
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const SearchDateBar: React.FC<SearchDateBarProps> = ({
  todayStr,
  checkIn,
  checkOut,
  guests,
  availabilityBlocks,
  searchLabel = 'Search Stays',
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onSearch,
  variant = 'hero',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeField, setActiveField] = useState<'checkIn' | 'checkOut' | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>('');

  const initialMonth = useMemo(() => {
    if (checkIn) {
      const [y, m] = checkIn.split('-').map(Number);
      return new Date(y, m - 1, 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [checkIn]);

  const [viewYear, setViewYear] = useState(initialMonth.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialMonth.getMonth());

  useEffect(() => {
    if (!activeField) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveField(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveField(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [activeField]);

  const openPicker = (field: 'checkIn' | 'checkOut') => {
    setNotice('');
    const target = field === 'checkOut' && checkOut ? checkOut : checkIn;
    if (target) {
      const [y, m] = target.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setActiveField((prev) => (prev === field ? null : field));
  };

  // Precompute how many of the 6 villas are reserved per date
  const getReservedCount = (dateStr: string): number => {
    let count = 0;
    for (const villa of VILLAS) {
      if (isDateBookedForVilla(villa.slug, dateStr, availabilityBlocks)) {
        count += 1;
      }
    }
    return count;
  };

  const getDateStatusText = (dateStr: string): string => {
    const reserved = getReservedCount(dateStr);
    if (reserved === 0) return `${formatDisplayDate(dateStr)} · All ${VILLAS.length} villas open`;
    if (reserved >= VILLAS.length) {
      return `${formatDisplayDate(dateStr)} · All ${VILLAS.length} villas reserved`;
    }
    const open = VILLAS.length - reserved;
    return `${formatDisplayDate(dateStr)} · ${reserved} of ${VILLAS.length} reserved (${open} open)`;
  };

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
    const reserved = getReservedCount(dateStr);
    if (reserved >= VILLAS.length) {
      setNotice('All 6 villas are reserved on that date. Please pick another date.');
      return;
    }
    setNotice('');

    if (activeField === 'checkIn' || !checkIn || dateStr <= checkIn) {
      onCheckInChange(dateStr);
      setActiveField('checkOut');
      return;
    }

    const nights = getNightsBetween(checkIn, dateStr);
    if (nights < 2) {
      setNotice('Minimum stay is 2 nights. Please select a later check-out date.');
      return;
    }

    onCheckOutChange(dateStr);
    setActiveField(null);
  };

  const secondMonth = useMemo(() => {
    if (viewMonth === 11) return { year: viewYear + 1, month: 0 };
    return { year: viewYear, month: viewMonth + 1 };
  }, [viewYear, viewMonth]);

  const now = new Date();
  const todayIso = toDateString(now);
  const isAtCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const renderMonth = (year: number, monthIndex: number) => {
    const label = new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
    const grid = getMonthDaysGrid(year, monthIndex);

    return (
      <div>
        <div className="text-center text-xs font-semibold text-[#151A14] mb-2.5">
          {label}
        </div>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="text-center text-[11px] font-medium text-[#6B7069] py-0.5"
            >
              {wd}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {grid.map((dateStr, idx) => {
            if (!dateStr) return <div key={`empty-${idx}`} className="h-9" />;

            const isPast = dateStr < todayIso;
            const reservedCount = getReservedCount(dateStr);
            const isFullyReserved = reservedCount >= VILLAS.length;
            const isPartiallyReserved = reservedCount > 0 && !isFullyReserved;
            const isCheckIn = dateStr === checkIn;
            const isCheckOut = dateStr === checkOut;
            const isInRange =
              Boolean(checkIn && checkOut) && dateStr > checkIn && dateStr < checkOut;
            const dayNum = Number(dateStr.split('-')[2]);

            let cellClass =
              'bg-white text-[#151A14] hover:bg-[#F3EFE6] border border-transparent';
            if (isPast) {
              cellClass = 'bg-transparent text-[#B8BCB4] cursor-not-allowed';
            } else if (isFullyReserved) {
              cellClass =
                'bg-[#FCE4E1] text-[#9E2A2B] border border-[#E6A49E] line-through cursor-not-allowed font-medium';
            } else if (isCheckIn || isCheckOut) {
              cellClass =
                'bg-[#1F2A1F] text-[#F5F1E8] border border-[#1F2A1F] font-semibold';
            } else if (isInRange) {
              cellClass =
                isPartiallyReserved
                  ? 'bg-[#F5E0D3] text-[#7D2E20] border border-[#E5B8A6] font-medium'
                  : 'bg-[#EDE6D6] text-[#151A14] font-medium';
            } else if (isPartiallyReserved) {
              cellClass =
                'bg-[#FDF0EA] text-[#8E3524] border border-[#E9BFB3] hover:bg-[#FAE2D8] font-medium';
            }

            return (
              <button
                key={dateStr}
                type="button"
                disabled={isPast || isFullyReserved}
                onClick={() => handleDayClick(dateStr)}
                onMouseEnter={() => setHoveredDate(dateStr)}
                onMouseLeave={() => setHoveredDate(null)}
                title={isPast ? undefined : getDateStatusText(dateStr)}
                aria-label={getDateStatusText(dateStr)}
                className={`relative h-9 rounded-md text-xs font-mono-tabular flex flex-col items-center justify-center transition-colors ${cellClass} ${
                  !isPast && !isFullyReserved ? 'cursor-pointer' : ''
                }`}
              >
                <span>{dayNum}</span>
                {!isPast && isPartiallyReserved && !isCheckIn && !isCheckOut && (
                  <span
                    className="w-1 h-1 rounded-full bg-[#B84A39] mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-3xl mx-auto">
      <div
        className={
          variant === 'hero'
            ? 'bg-white/95 backdrop-blur-sm text-[#151A14] rounded-2xl sm:rounded-full p-2 sm:pl-6 shadow-[0_18px_42px_rgba(0,0,0,0.48)] border border-white/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 text-left'
            : 'bg-white text-[#151A14] rounded-2xl sm:rounded-full p-2 sm:pl-6 shadow-[0_14px_32px_rgba(0,0,0,0.3)] border border-[#1F2A1F]/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 text-left'
        }
      >
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 items-center">
          <button
            type="button"
            onClick={() => openPicker('checkIn')}
            aria-expanded={activeField === 'checkIn'}
            className={`px-3 py-1.5 rounded-xl sm:rounded-full text-left transition-colors cursor-pointer ${
              activeField === 'checkIn' ? 'bg-[#F3EFE6]' : 'hover:bg-[#F7F5F0]'
            }`}
          >
            <span className="block text-[11px] font-medium text-[#565B54]">
              Check-in
            </span>
            <span className="mt-0.5 flex items-center justify-between gap-2 text-xs font-mono-tabular font-medium text-[#151A14]">
              <span>{checkIn ? formatDisplayDate(checkIn) : 'Select date'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#565B54] shrink-0" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => openPicker('checkOut')}
            aria-expanded={activeField === 'checkOut'}
            className={`px-3 py-1.5 rounded-xl sm:rounded-l-none sm:rounded-r-full sm:border-l sm:border-[#E2E0D8] sm:pl-4 text-left transition-colors cursor-pointer ${
              activeField === 'checkOut' ? 'bg-[#F3EFE6]' : 'hover:bg-[#F7F5F0]'
            }`}
          >
            <span className="block text-[11px] font-medium text-[#565B54]">
              Check-out
            </span>
            <span className="mt-0.5 flex items-center justify-between gap-2 text-xs font-mono-tabular font-medium text-[#151A14]">
              <span>{checkOut ? formatDisplayDate(checkOut) : 'Select date'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#565B54] shrink-0" />
            </span>
          </button>

          <div className="px-3 py-1.5 sm:border-l sm:border-[#E2E0D8] sm:pl-4">
            <label
              htmlFor={`guests-select-${variant}`}
              className="block text-[11px] font-medium text-[#565B54]"
            >
              Guests (18+)
            </label>
            <select
              id={`guests-select-${variant}`}
              value={guests}
              onChange={(e) => onGuestsChange(Number(e.target.value))}
              className="w-full text-xs font-medium text-[#151A14] bg-transparent focus:outline-none cursor-pointer mt-0.5"
            >
              <option value={2}>2 Adults</option>
              <option value={1}>1 Adult</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveField(null);
            onSearch();
          }}
          className="h-12 px-7 bg-[#1F2A1F] text-[#F5F1E8] rounded-xl sm:rounded-full text-sm font-medium hover:bg-[#2E3D2E] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>{searchLabel}</span>
        </button>
      </div>

      {/* Floating Availability Calendar Popover */}
      {activeField && (
        <div
          className="absolute left-0 right-0 top-full mt-3 z-40 bg-white text-[#151A14] rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-[#E2E0D8] p-5 text-left"
          role="dialog"
          aria-label="Select check-in and check-out dates"
        >
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={handlePrevMonth}
              disabled={isAtCurrentMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full border border-[#E2E0D8] flex items-center justify-center text-[#151A14] hover:bg-[#F3EFE6] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-xs font-medium text-[#565B54]">
              {activeField === 'checkIn'
                ? 'Choose check-in date'
                : 'Choose check-out date (2+ nights)'}
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-full border border-[#E2E0D8] flex items-center justify-center text-[#151A14] hover:bg-[#F3EFE6] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderMonth(viewYear, viewMonth)}
            <div className="hidden md:block">
              {renderMonth(secondMonth.year, secondMonth.month)}
            </div>
          </div>

          {/* Highlight Legend & Live Date Availability Status */}
          <div className="mt-4 pt-3 border-t border-[#E6E3DB] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#565B54]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#1F2A1F] inline-block" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FDF0EA] border border-[#E9BFB3] inline-flex items-center justify-center">
                  <span className="w-1 h-1 rounded-full bg-[#B84A39]" />
                </span>
                Some Villas Reserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#FCE4E1] border border-[#E6A49E] inline-block" />
                All Reserved
              </span>
            </div>

            <div className="font-mono-tabular text-[#151A14] font-medium">
              {hoveredDate && hoveredDate >= todayIso
                ? getDateStatusText(hoveredDate)
                : checkIn && checkOut
                ? `${getNightsBetween(checkIn, checkOut)} nights selected`
                : 'Hover any date for villa count'}
            </div>
          </div>

          {notice && (
            <p className="mt-2.5 text-xs font-medium text-[#9E2A2B]">{notice}</p>
          )}
        </div>
      )}
    </div>
  );
};
