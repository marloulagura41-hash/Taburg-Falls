import React, { useMemo, useState } from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { VILLAS } from '../data/villas';
import { AvailabilityBlock, Villa, VillaFilterCategory } from '../types/booking';
import { formatDisplayDate, isVillaAvailable } from '../utils/dates';
import { trackFunnelEvent } from '../utils/tracking';
import { FaqSection } from './FaqSection';
import { SearchDateBar } from './SearchDateBar';
import { VillaCard } from './VillaCard';

interface StaysPageProps {
  todayStr: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  hasValidRange: boolean;
  availabilityBlocks: AvailabilityBlock[];
  availabilityLoading: boolean;
  availabilityError: string;
  onCheckInChange: (val: string) => void;
  onCheckOutChange: (val: string) => void;
  onGuestsChange: (val: number) => void;
  onStartOver: () => void;
  onSelectVilla: (villa: Villa) => void;
  onOpenMyBookings: () => void;
  onExploreVista: () => void;
}

export const StaysPage: React.FC<StaysPageProps> = ({
  todayStr,
  checkIn,
  checkOut,
  guests,
  nights,
  hasValidRange,
  availabilityBlocks,
  availabilityLoading,
  availabilityError,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onStartOver,
  onSelectVilla,
  onOpenMyBookings,
  onExploreVista,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<VillaFilterCategory>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);

  const filteredVillas = useMemo(() => {
    let list = VILLAS.filter((villa) => {
      if (categoryFilter !== 'all' && villa.slug !== categoryFilter) return false;
      if (onlyAvailable && hasValidRange) {
        return isVillaAvailable(villa.slug, checkIn, checkOut, availabilityBlocks);
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    }

    return list;
  }, [categoryFilter, onlyAvailable, hasValidRange, checkIn, checkOut, availabilityBlocks, sortBy]);

  const openVillaCount = useMemo(() => {
    if (!hasValidRange) return VILLAS.length;
    return VILLAS.filter((v) =>
      isVillaAvailable(v.slug, checkIn, checkOut, availabilityBlocks)
    ).length;
  }, [hasValidRange, checkIn, checkOut, availabilityBlocks]);

  const handleReset = () => {
    setCategoryFilter('all');
    setSortBy('featured');
    setOnlyAvailable(false);
    onStartOver();
  };

  return (
    <div className="max-w-[1120px] mx-auto px-6 pt-16 sm:pt-20 pb-24">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="flex items-center justify-center gap-4 text-xs tracking-[0.22em] text-[#D4B787] mb-4">
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
          <span>Find Your Stays</span>
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
        </div>
        <h1
          className="font-display font-normal text-[#F5F1E8] leading-[1.25] tracking-tight"
          style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.15rem)', textWrap: 'balance' }}
        >
          All Listings
        </h1>
        <p className="text-base font-light text-[#F5F1E8]/75 mt-3">
          Pause. Reconnect. Restore.
        </p>
      </div>

      {/* Direct Availability Booking Bar with Reserved Date Highlights */}
      <section id="availability" className="max-w-3xl mx-auto mb-4">
        <SearchDateBar
          todayStr={todayStr}
          checkIn={checkIn}
          checkOut={checkOut}
          guests={guests}
          availabilityBlocks={availabilityBlocks}
          searchLabel="Search"
          onCheckInChange={onCheckInChange}
          onCheckOutChange={onCheckOutChange}
          onGuestsChange={onGuestsChange}
          onSearch={() => {
            trackFunnelEvent('search', 'Stays page date search', {
              check_in: checkIn,
              check_out: checkOut,
              guests,
            });
            document.getElementById('stays-grid')?.scrollIntoView({ behavior: 'smooth' });
          }}
          variant="stays"
        />
      </section>

      {/* Toolbar */}
      <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-4 px-2 mb-10 text-xs">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 text-[#F5F1E8]/75 hover:text-white border-b border-transparent hover:border-[#DECBA9]/50 pb-0.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Start Over</span>
        </button>

        <div className="flex items-center gap-2 text-[#F5F1E8]/90">
          <Calendar className="w-3.5 h-3.5 text-[#D3A976]" />
          <span>
            {availabilityLoading
              ? 'Syncing live calendar...'
              : hasValidRange
              ? `Showing ${openVillaCount} of ${VILLAS.length} available · ${formatDisplayDate(
                  checkIn
                )} – ${formatDisplayDate(checkOut)} (${nights} nights)`
              : `Showing ${filteredVillas.length} of ${VILLAS.length} stays`}
          </span>
        </div>
      </div>

      {availabilityError && (
        <p className="text-center text-xs text-[#E8A899] mb-6">{availabilityError}</p>
      )}

      {/* 6-Villa Filter Tabs & Sort Bar */}
      <div
        id="stays-grid"
        className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-4 border-b border-white/10"
      >
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#151A14]/75 border border-white/15">
          {[
            { id: 'all' as const, label: 'All Stays' },
            ...VILLAS.map((v) => ({ id: v.slug, label: v.shortName })),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === tab.id
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'text-[#D0D5CE] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 text-[#D0D5CE] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-[#D3A976]"
            />
            <span>Available only</span>
          </label>

          <select
            aria-label="Sort stays"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
            }
            className="px-3 py-1.5 bg-[#1F2A1F] text-[#F5F1E8] border border-white/15 text-xs focus:outline-none cursor-pointer"
          >
            <option value="featured">Curated Order</option>
            <option value="price-asc">Rate: Low to High</option>
            <option value="price-desc">Rate: High to Low</option>
          </select>

          <button
            type="button"
            onClick={onExploreVista}
            className="text-xs font-medium text-[#D3A976] border-b border-[#D3A976]/50 pb-0.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Vista Spotlight
          </button>

          <button
            type="button"
            onClick={onOpenMyBookings}
            className="md:hidden inline-flex items-center gap-1.5 text-[#D3A976] underline underline-offset-4 cursor-pointer"
          >
            My Bookings
          </button>
        </div>
      </div>

      {/* Villa Grid */}
      {filteredVillas.length === 0 ? (
        <div className="text-center py-20 bg-[#1F2A1F]/70 border border-white/10 px-6">
          <h2 className="font-display text-2xl text-[#F5F1E8] mb-2">
            No stays match these dates
          </h2>
          <p className="text-sm text-[#D0D5CE] mb-6">
            Try selecting different dates or resetting your filters to view all six mirror villas.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="px-6 py-2.5 bg-[#D3A976] text-[#151A14] text-sm font-medium hover:bg-[#E0BC8E] transition-colors cursor-pointer"
          >
            Show All Stays
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredVillas.map((villa) => {
            const available = hasValidRange
              ? isVillaAvailable(villa.slug, checkIn, checkOut, availabilityBlocks)
              : true;
            return (
              <VillaCard
                key={villa.slug}
                villa={villa}
                nights={nights}
                hasSelectedDates={hasValidRange}
                isAvailable={available}
                onSelect={onSelectVilla}
              />
            );
          })}
        </div>
      )}

      <FaqSection />
    </div>
  );
};
