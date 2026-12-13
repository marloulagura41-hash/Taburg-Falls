import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AvailabilityBlock, VillaSlug } from '../types/booking';
import {
  formatCurrency,
  getMinStayForDate,
  getMonthDaysGrid,
  getNightlyRateForDate,
  getNightsBetween,
  isDateBookedForVilla,
  isVillaAvailable,
  toDateString,
} from '../utils/dates';

interface AvailabilityCalendarProps {
  villaSlug: VillaSlug;
  nightlyRate: number;
  minNights: number;
  checkIn: string;
  checkOut: string;
  blocks: AvailabilityBlock[];
  onChangeDates: (checkIn: string, checkOut: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
  villaSlug,
  nightlyRate,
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

  const activeMinNights = useMemo(
    () => (checkIn ? getMinStayForDate(villaSlug, checkIn, minNights) : minNights),
    [villaSlug, checkIn, minNights]
  );

  const secondMonth = useMemo(() => {
    if (viewMonth === 11) {
      return { year: viewYear + 1, month: 0 };
    }
    return { year: viewYear, month: viewMonth + 1 };
  }, [viewYear, viewMonth]);

  const month1Label = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const month2Label = new Date(
    secondMonth.year,
    secondMonth.month,
    1
  ).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const monthsToRender = useMemo(
    () => [
      {
        key: `${viewYear}-${viewMonth}`,
        label: month1Label,
        grid: getMonthDaysGrid(viewYear, viewMonth),
      },
      {
        key: `${secondMonth.year}-${secondMonth.month}`,
        label: month2Label,
        grid: getMonthDaysGrid(secondMonth.year, secondMonth.month),
      },
    ],
    [viewYear, viewMonth, secondMonth.year, secondMonth.month, month1Label, month2Label]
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
    const isBooked = isDateBookedForVilla(villaSlug, dateStr, blocks);
    const canBeCheckoutOnBookedDay =
      Boolean(checkIn && !checkOut && dateStr > checkIn) &&
      isVillaAvailable(villaSlug, checkIn, dateStr, blocks);

    if (isBooked && !canBeCheckoutOnBookedDay) return;
    setSelectionNotice('');

    if (!checkIn || (checkIn && checkOut) || dateStr <= checkIn) {
      if (isBooked) return;
      onChangeDates(dateStr, '');
      return;
    }

    const nights = getNightsBetween(checkIn, dateStr);
    const reqMin = getMinStayForDate(villaSlug, checkIn, minNights);
    if (nights < reqMin) {
      setSelectionNotice(
        `Minimum stay from this check-in is ${reqMin} nights. Select a later departure date.`
      );
      return;
    }

    if (!isVillaAvailable(villaSlug, checkIn, dateStr, blocks)) {
      setSelectionNotice(
        'Selected range includes already reserved nights. Choose open dates.'
      );
      return;
    }

    onChangeDates(checkIn, dateStr);
  };

  const now = new Date();
  const isAtCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  return (
    <div className="bg-white text-[#151A14] border border-[#DDE1DA] p-2 sm:p-4 space-y-3 shadow-sm">
      {/* Top Two-Month Navigation Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EAECE7]">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={isAtCurrentMonth}
          aria-label="Previous month"
          className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center border border-[#D8DCD4] bg-[#F5F6F3] text-[#151A14] disabled:opacity-35 hover:bg-[#EAECE7] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-[11px] sm:text-sm font-semibold text-[#151A14] tracking-wide text-center leading-tight">
          {month1Label} — {month2Label}
        </span>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Next month"
          className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center border border-[#D8DCD4] bg-[#F5F6F3] text-[#151A14] hover:bg-[#EAECE7] transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Custom Two-Month Grid: Always 2 columns side-by-side on phone, tablet, and desktop */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        {monthsToRender.map((m) => (
          <div key={m.key} className="min-w-0">
            <div className="text-center text-[11px] sm:text-xs font-semibold text-[#151A14] mb-1.5 sm:mb-2 truncate">
              {m.label}
            </div>
            <div className="grid grid-cols-7 gap-[2px] sm:gap-1 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={`${m.key}-${wd}`}
                  className="text-center text-[9px] sm:text-[10px] font-medium text-[#6C7469] py-0.5"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-[2px] sm:gap-1">
              {m.grid.map((dateStr, idx) => {
                if (!dateStr) {
                  return <div key={`${m.key}-empty-${idx}`} className="h-9 sm:h-11" />;
                }
                const isPast = dateStr < todayStr;
                const isBooked = isDateBookedForVilla(villaSlug, dateStr, blocks);
                const isCheckIn = dateStr === checkIn;
                const isCheckOut = dateStr === checkOut;
                const isInRange =
                  Boolean(checkIn && checkOut) &&
                  dateStr > checkIn &&
                  dateStr < checkOut;
                const dayNum = Number(dateStr.split('-')[2]);
                const dayPrice = getNightlyRateForDate(
                  villaSlug,
                  dateStr,
                  nightlyRate
                );
                const formattedDayPrice = formatCurrency(dayPrice);
                const compactCellPrice = `$${Math.round(dayPrice)}`;

                const canBeCheckoutOnBookedDay =
                  Boolean(checkIn && !checkOut && dateStr > checkIn) &&
                  isVillaAvailable(villaSlug, checkIn, dateStr, blocks);

                const disabled = isPast || (isBooked && !canBeCheckoutOnBookedDay);

                let cellStyle =
                  'bg-[#F7F8F5] text-[#151A14] hover:bg-[#F5EADC] border border-[#E6E9E2] hover:border-[#B8894F]';
                let rateColor = 'text-[#855A22] font-medium';

                if (isPast) {
                  cellStyle = 'bg-transparent text-[#C2C7BE] cursor-not-allowed';
                } else if (isCheckIn || isCheckOut) {
                  cellStyle =
                    'bg-[#151A14] text-white font-semibold border border-[#151A14]';
                  rateColor = 'text-[#E3BC86] font-semibold';
                } else if (isInRange) {
                  cellStyle =
                    'bg-[#F3E6D3] border border-[#D3A976] text-[#151A14] font-medium';
                  rateColor = 'text-[#734C1B] font-medium';
                } else if (isBooked && canBeCheckoutOnBookedDay) {
                  cellStyle =
                    'bg-[#FAF3EB] border border-[#D3A976] text-[#151A14] hover:bg-[#F3E6D3]';
                } else if (isBooked) {
                  cellStyle =
                    'bg-[#FDF1EE] border border-[#E7B5AA] text-[#B84132] font-medium cursor-not-allowed';
                }

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleDayClick(dateStr)}
                    title={
                      isBooked && canBeCheckoutOnBookedDay
                        ? 'Available for 10:00 AM check-out'
                        : isBooked
                        ? 'Reserved date'
                        : isPast
                        ? undefined
                        : `${formattedDayPrice} / night`
                    }
                    aria-label={`${dateStr}${
                      isBooked && !canBeCheckoutOnBookedDay
                        ? ' reserved'
                        : isPast
                        ? ''
                        : ` ${formattedDayPrice} per night`
                    }`}
                    className={`h-9 sm:h-11 px-0 flex flex-col items-center justify-center transition-colors overflow-hidden ${cellStyle} ${
                      !disabled ? 'cursor-pointer' : ''
                    }`}
                  >
                    <span
                      className={`text-[10px] sm:text-[11px] font-mono-tabular leading-none ${
                        isBooked && !isCheckOut && !canBeCheckoutOnBookedDay
                          ? 'line-through decoration-[#C94C3D]'
                          : ''
                      }`}
                    >
                      {dayNum}
                    </span>
                    {!isPast && (!isBooked || isCheckOut) && (
                      <span
                        className={`text-[7.5px] sm:text-[9px] tabular-nums tracking-[-0.04em] leading-none mt-0.5 sm:mt-1 ${rateColor}`}
                      >
                        {isCheckOut ? 'Out' : compactCellPrice}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2.5 border-t border-[#EAECE7] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6358]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#F7F8F5] border border-[#D8DCD4] inline-block" />
            Open
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#151A14] font-medium">
            <span className="w-2.5 h-2.5 bg-[#151A14] inline-block" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#B84132] font-medium">
            <span className="w-2.5 h-2.5 bg-[#FDF1EE] border border-[#E7B5AA] inline-block" />
            Reserved
          </span>
        </div>

        <div className="flex items-center gap-3">
          {(checkIn || checkOut) && (
            <button
              type="button"
              onClick={() => {
                setSelectionNotice('');
                onChangeDates('', '');
              }}
              className="text-[#855A22] hover:text-[#151A14] font-medium underline underline-offset-2 cursor-pointer"
            >
              Clear dates
            </button>
          )}
          <span className="font-medium text-[#5B6358]">Min {activeMinNights} nights</span>
        </div>
      </div>

      {selectionNotice && (
        <p className="text-xs text-[#B84132] font-medium">{selectionNotice}</p>
      )}
    </div>
  );
};
