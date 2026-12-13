import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Villa } from '../types/booking';
import { formatCurrency } from '../utils/dates';
import { VillaImage } from './VillaImage';

interface VillaCardProps {
  villa: Villa;
  nights: number;
  hasSelectedDates: boolean;
  isAvailable: boolean;
  onSelect: (villa: Villa) => void;
}

export const VillaCard: React.FC<VillaCardProps> = ({
  villa,
  nights,
  hasSelectedDates,
  isAvailable,
  onSelect,
}) => {
  const [photoIdx, setPhotoIdx] = useState(0);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotoIdx((prev) => (prev === 0 ? villa.images.length - 1 : prev - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotoIdx((prev) => (prev === villa.images.length - 1 ? 0 : prev + 1));
  };

  const staySubtotal = nights > 0 ? villa.basePrice * nights : villa.basePrice;

  return (
    <article
      onClick={() => onSelect(villa)}
      className={`group bg-[#1F2A1F] flex flex-col cursor-pointer shadow-[0_14px_36px_rgba(0,0,0,0.25)] transition-all duration-300 ${
        hasSelectedDates && !isAvailable
          ? 'opacity-65'
          : 'hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(0,0,0,0.38)]'
      }`}
    >
      {/* Real Photography Frame matching tabergfalls.com/stays 1:0.95 aspect */}
      <div className="relative aspect-[1/0.95] w-full overflow-hidden bg-[#121712]">
        <VillaImage
          src={villa.images[photoIdx]}
          alt={`${villa.name} — real property photograph ${photoIdx + 1}`}
          title={villa.shortName}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Subtle bottom scrim for photo counter legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent"
          aria-hidden="true"
        />

        {/* Always-visible photo navigation arrows */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label={`Previous photo of ${villa.shortName}`}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label={`Next photo of ${villa.shortName}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <div className="absolute inset-x-4 bottom-3 flex items-center justify-between text-xs text-[#F5F1E8]">
          <span className="truncate pr-2 font-light tracking-wide">
            {hasSelectedDates && !isAvailable ? 'Reserved for selected dates' : villa.vantageLabel}
          </span>
          <span className="font-mono-tabular shrink-0 opacity-90">
            {photoIdx + 1}/{villa.images.length}
          </span>
        </div>
      </div>

      {/* Card Body matching .st-card-body */}
      <div className="p-5 sm:px-7 sm:py-6 flex flex-col flex-1">
        <h2 className="font-display text-[1.35rem] sm:text-[1.45rem] font-normal text-[#F5F1E8] leading-[1.25] mb-2">
          {villa.name}
        </h2>

        {/* Unboxed clean metadata in warm sand #d3a976 */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#D3A976] mb-3.5">
          <span>{villa.capacity} Guests</span>
          <span aria-hidden="true">·</span>
          <span>{villa.beds} Bed</span>
          <span aria-hidden="true">·</span>
          <span>{villa.bathrooms} Bath</span>
          <span aria-hidden="true">·</span>
          <span>{villa.hasHotTub ? 'Private Hot Tub' : villa.isTreehouse ? 'Rooftop Deck' : 'Creekfront'}</span>
        </div>

        {/* Description Excerpt */}
        <p className="text-[0.82rem] font-light leading-[1.75] text-[#D0D5CE] line-clamp-3 mb-5">
          {villa.description}
        </p>

        {/* Footer: Clear Nightly Rate & Action Link */}
        <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-4">
          <div>
            {hasSelectedDates && nights >= villa.minNights ? (
              <>
                <div className="text-base font-semibold text-[#D3A976] font-mono-tabular">
                  {formatCurrency(staySubtotal)}{' '}
                  <span className="text-xs font-normal text-[#D0D5CE]">
                    · {nights} nights
                  </span>
                </div>
                <div className="text-[11px] text-[#A9B0A6] mt-0.5">
                  From {formatCurrency(villa.basePrice)}/night · $0 cleaning fee
                </div>
              </>
            ) : (
              <>
                <div className="font-mono-tabular text-[#D3A976]">
                  <span className="text-lg font-semibold">
                    From {formatCurrency(villa.basePrice)}
                  </span>
                  <span className="text-xs font-normal text-[#A9B0A6]"> / night</span>
                </div>
                <div className="text-[11px] text-[#A9B0A6] mt-0.5">
                  {villa.minNights}-night minimum · $0 cleaning fee
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(villa);
            }}
            className="text-xs font-semibold tracking-wider text-[#F5F1E8] border-b border-[#D3A976]/60 pb-1 hover:text-[#D3A976] hover:border-[#D3A976] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasSelectedDates && !isAvailable ? 'View Calendar' : 'Reserve Stay'}
          </button>
        </div>
      </div>
    </article>
  );
};
