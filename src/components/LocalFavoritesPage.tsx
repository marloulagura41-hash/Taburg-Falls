import React, { useState } from 'react';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { LOCAL_FAVORITES } from '../data/siteContent';
import { VillaImage } from './VillaImage';

interface LocalFavoritesPageProps {
  onGoToStays: () => void;
}

export const LocalFavoritesPage: React.FC<LocalFavoritesPageProps> = ({
  onGoToStays,
}) => {
  const [filter, setFilter] = useState<'all' | 'activity' | 'restaurant'>('all');

  const items = LOCAL_FAVORITES.filter((item) =>
    filter === 'all' ? true : item.category === filter
  );

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20 sm:pb-24">
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <div className="flex items-center justify-center gap-4 text-xs tracking-[0.22em] text-[#D4B787] mb-4">
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
          <span>Explore</span>
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
        </div>
        <h1
          className="font-display font-normal text-[#F5F1E8] leading-[1.2] tracking-tight"
          style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.15rem)', textWrap: 'balance' }}
        >
          Local Favorites
        </h1>
        <p className="text-base font-light text-[#F5F1E8]/75 mt-3">
          Waterfalls, lakes, and quiet tables across the Adirondack foothills and Mohawk Valley.
        </p>
      </div>

      {/* Interactive Filter */}
      <div className="flex justify-center mb-8 sm:mb-10">
        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-[#151A14]/75 border border-white/15 w-full sm:w-auto">
          {(
            [
              { id: 'all', label: 'All Experiences' },
              { id: 'activity', label: 'Parks & Waterfalls' },
              { id: 'restaurant', label: 'Dining' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2 py-2 sm:px-4 text-[11px] sm:text-xs font-medium transition-colors text-center cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'text-[#D0D5CE] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
        {items.map((place) => (
          <article
            key={place.id}
            className="bg-[#1F2A1F] border border-white/10 flex flex-col shadow-[0_14px_36px_rgba(0,0,0,0.25)]"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-[#121712]">
              <VillaImage
                src={place.image}
                alt={place.name}
                title={place.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-5 sm:p-6 flex flex-col flex-1">
              <div className="text-xs font-medium text-[#D3A976] mb-1.5">
                {place.category === 'restaurant' ? 'Local Dining' : 'Outdoor Activity'}
              </div>
              <h2 className="font-display text-2xl font-normal text-[#F5F1E8] mb-2">
                {place.name}
              </h2>
              <p className="text-sm font-light text-[#D0D5CE] leading-relaxed mb-5">
                {place.description}
              </p>

              <div className="mt-auto pt-4 border-t border-white/10 space-y-1.5 text-xs text-[#A9B0A6]">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#D3A976] shrink-0 mt-0.5" />
                  <span>{place.address}</span>
                </div>
                {place.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#D3A976] shrink-0" />
                    <span className="font-mono-tabular">{place.phone}</span>
                  </div>
                )}
                {place.website && (
                  <div className="pt-1">
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#F5F1E8] hover:text-[#D3A976] transition-colors"
                    >
                      <span>Visit website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-16 text-center">
        <button
          type="button"
          onClick={onGoToStays}
          className="px-8 py-3 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
        >
          Check Villa Availability
        </button>
      </div>
    </div>
  );
};
