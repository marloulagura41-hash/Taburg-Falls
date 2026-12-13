import React, { useMemo, useState } from 'react';
import { VILLAS } from '../data/villas';
import { Villa, VillaFilterCategory } from '../types/booking';
import { FaqSection } from './FaqSection';
import { VillaCard } from './VillaCard';

interface StaysPageProps {
  availabilityLoading: boolean;
  availabilityError: string;
  onSelectVilla: (villa: Villa) => void;
  onExploreVista: () => void;
}

export const StaysPage: React.FC<StaysPageProps> = ({
  availabilityLoading,
  availabilityError,
  onSelectVilla,
  onExploreVista,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<VillaFilterCategory>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const filteredVillas = useMemo(() => {
    let list = VILLAS.filter((villa) => {
      if (categoryFilter !== 'all' && villa.slug !== categoryFilter) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    }

    return list;
  }, [categoryFilter, sortBy]);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20 sm:pb-24">
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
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
        {availabilityLoading && (
          <p className="text-xs font-light text-[#A9B0A6] mt-2">
            Syncing live villa calendars...
          </p>
        )}
      </div>

      {availabilityError && (
        <p className="text-center text-xs text-[#E8A899] mb-6">{availabilityError}</p>
      )}

      {/* 6-Villa Filter Tabs & Sort Bar */}
      <div
        id="stays-grid"
        className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8 pb-4 border-b border-white/10"
      >
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-[#151A14]/75 border border-white/15 w-full xl:w-auto sm:justify-between xl:justify-start">
          {[
            { id: 'all' as const, label: 'All Stays' },
            ...VILLAS.map((v) => ({ id: v.slug, label: v.shortName })),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-2 sm:px-3.5 sm:py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-center ${
                tab.id === 'all' ? 'col-span-2 sm:col-span-1' : ''
              } ${
                categoryFilter === tab.id
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'text-[#D0D5CE] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between xl:justify-start gap-3 sm:gap-4 text-xs w-full xl:w-auto">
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

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExploreVista}
              className="text-xs font-medium text-[#D3A976] border-b border-[#D3A976]/50 pb-0.5 hover:text-[#F5F1E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              The Vista Spotlight
            </button>
          </div>
        </div>
      </div>

      {/* Villa Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filteredVillas.map((villa) => (
          <VillaCard
            key={villa.slug}
            villa={villa}
            nights={0}
            hasSelectedDates={false}
            isAvailable={true}
            onSelect={onSelectVilla}
          />
        ))}
      </div>

      <FaqSection />
    </div>
  );
};
