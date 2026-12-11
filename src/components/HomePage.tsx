import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Search } from 'lucide-react';
import { DRIVE_TIMES, LOCAL_FAVORITES, TESTIMONIALS } from '../data/siteContent';
import { VILLAS } from '../data/villas';
import { AvailabilityBlock, Villa } from '../types/booking';
import { addDays, isVillaAvailable } from '../utils/dates';
import { FaqSection } from './FaqSection';
import { VillaCard } from './VillaCard';
import { VillaImage } from './VillaImage';

interface HeroSlide {
  src: string;
  alt: string;
  villaSlug: string;
  caption: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/photos/the-perch-at-taberg-falls/1.jpg',
    alt: 'The Perch twilight treehouse mirror villa with illuminated spiral staircase beside the river rapids',
    villaSlug: 'the-perch-at-taberg-falls',
    caption: 'The Perch · Twilight Treehouse & Rooftop Deck',
  },
  {
    src: '/photos/the-cascade-at-taberg-falls/1.jpg',
    alt: 'The Cascade one-way mirrored glass villa reflecting tall Adirondack trees behind a glowing firepit',
    villaSlug: 'the-cascade-at-taberg-falls',
    caption: 'The Cascade · Mirrored Glass & Creekside Firepit',
  },
  {
    src: '/photos/the-overlook-at-taberg-falls/1.jpg',
    alt: 'The Overlook elevated cedar sky deck glowing warmly above East Branch Fish Creek',
    villaSlug: 'the-overlook-at-taberg-falls',
    caption: 'The Overlook · Suspended Sky Deck Over the Creek',
  },
  {
    src: '/photos/the-vista-at-taberg-falls/4.jpg',
    alt: 'The Vista private outdoor hot tub overlooking mirrored villa glass and riverfront trees',
    villaSlug: 'the-vista-at-taberg-falls',
    caption: 'The Vista · Private Hot Tub & Waterfall Vantage',
  },
  {
    src: '/photos/the-canopy-at-taberg-falls/1.jpg',
    alt: 'The Canopy rooftop lounge lit at dusk overlooking river rapids through the forest trees',
    villaSlug: 'the-canopy-at-taberg-falls',
    caption: 'The Canopy · Rooftop Lounge Above the Rapids',
  },
];

interface HomePageProps {
  todayStr: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  hasValidRange: boolean;
  availabilityBlocks: AvailabilityBlock[];
  onCheckInChange: (val: string) => void;
  onCheckOutChange: (val: string) => void;
  onGuestsChange: (val: number) => void;
  onSelectVilla: (villa: Villa) => void;
  onNavigate: (page: 'home' | 'stays' | 'experiences' | 'about') => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  todayStr,
  checkIn,
  checkOut,
  guests,
  nights,
  hasValidRange,
  availabilityBlocks,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onSelectVilla,
  onNavigate,
}) => {
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);

  useEffect(() => {
    if (heroPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const activeSlide = HERO_SLIDES[heroIndex];
  const activeSlideVilla = VILLAS.find((v) => v.slug === activeSlide.villaSlug);

  const handlePrevSlide = () => {
    setHeroIndex((prev) => (prev === 0 ? HERO_SLIDES.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const featuredVillas = VILLAS.slice(0, 3);
  const previewPlaces = [
    LOCAL_FAVORITES.find((p) => p.id === 'chittenango-falls')!,
    LOCAL_FAVORITES.find((p) => p.id === 'tailor-and-cook')!,
  ];

  return (
    <div>
      {/* 1. Full-Width Hero Showcase with Real Taberg Falls Villa & Riverfront Photography */}
      <section
        className="relative min-h-[82vh] flex items-center justify-center overflow-hidden bg-[#151A14]"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        <div className="absolute inset-0">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === heroIndex;
            return (
              <img
                key={slide.src}
                src={slide.src}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                loading={idx === 0 ? 'eager' : 'lazy'}
                className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-out ${
                  isActive ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
                }`}
              />
            );
          })}
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#0E120D]/55 via-[#151A14]/35 to-[#151A14]/90"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(14,18,13,0.52)_0%,rgba(14,18,13,0.12)_72%)]"
            aria-hidden="true"
          />
        </div>

        {/* Hero Slide Arrows */}
        <button
          type="button"
          onClick={handlePrevSlide}
          aria-label="Previous hero villa photo"
          className="hidden sm:flex absolute left-4 lg:left-7 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#151A14]/65 backdrop-blur-xs border border-white/20 text-[#F5F1E8] items-center justify-center hover:bg-[#151A14]/90 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={handleNextSlide}
          aria-label="Next hero villa photo"
          className="hidden sm:flex absolute right-4 lg:right-7 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#151A14]/65 backdrop-blur-xs border border-white/20 text-[#F5F1E8] items-center justify-center hover:bg-[#151A14]/90 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="relative z-10 max-w-[1120px] w-full mx-auto px-6 pt-20 pb-24 text-center flex flex-col items-center">
          <img
            src="/photos/hero-lockup-v2.svg"
            alt="Tàberg Falls Private Villas"
            className="w-64 sm:w-80 h-auto mb-5 drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
          />
          <h1
            className="font-display font-normal text-[#F5F1E8] tracking-tight mb-4 drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)]"
            style={{
              fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)',
              textWrap: 'balance',
            }}
          >
            Pause. Reconnect. Restore.
          </h1>
          <p className="text-base font-light text-[#F5F1E8]/90 max-w-xl mb-9 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
            Private mirror villas perched above East Branch Fish Creek in the Adirondack foothills. Floor-to-ceiling glass, private hot tubs, and forest quiet.
          </p>

          {/* Direct Availability Booking Bar */}
          <div className="w-full max-w-3xl bg-white/95 backdrop-blur-sm text-[#151A14] rounded-2xl sm:rounded-full p-2 sm:pl-6 shadow-[0_18px_42px_rgba(0,0,0,0.48)] border border-white/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 text-left">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 items-center">
              <div className="px-2 py-1">
                <label
                  htmlFor="home-checkin"
                  className="block text-[11px] font-medium text-[#565B54]"
                >
                  Check-in
                </label>
                <input
                  id="home-checkin"
                  type="date"
                  min={todayStr}
                  value={checkIn}
                  onChange={(e) => onCheckInChange(e.target.value)}
                  className="w-full text-xs font-mono-tabular font-medium text-[#151A14] bg-transparent focus:outline-none"
                />
              </div>

              <div className="px-2 py-1 sm:border-l sm:border-[#E2E0D8] sm:pl-4">
                <label
                  htmlFor="home-checkout"
                  className="block text-[11px] font-medium text-[#565B54]"
                >
                  Check-out
                </label>
                <input
                  id="home-checkout"
                  type="date"
                  min={checkIn ? addDays(checkIn, 2) : addDays(todayStr, 2)}
                  value={checkOut}
                  onChange={(e) => onCheckOutChange(e.target.value)}
                  className="w-full text-xs font-mono-tabular font-medium text-[#151A14] bg-transparent focus:outline-none"
                />
              </div>

              <div className="px-2 py-1 sm:border-l sm:border-[#E2E0D8] sm:pl-4">
                <label
                  htmlFor="home-guests"
                  className="block text-[11px] font-medium text-[#565B54]"
                >
                  Guests (18+)
                </label>
                <select
                  id="home-guests"
                  value={guests}
                  onChange={(e) => onGuestsChange(Number(e.target.value))}
                  className="w-full text-xs font-medium text-[#151A14] bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value={2}>2 Adults</option>
                  <option value={1}>1 Adult</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('stays')}
              className="h-12 px-7 bg-[#1F2A1F] text-[#F5F1E8] rounded-xl sm:rounded-full text-sm font-medium hover:bg-[#2E3D2E] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Search Stays</span>
            </button>
          </div>
        </div>

        {/* Bottom Featured Villa Bar & Slide Selector */}
        <div className="absolute bottom-5 inset-x-0 z-20 max-w-[1120px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Featured villa photos">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                role="tab"
                aria-selected={idx === heroIndex}
                aria-label={`Show ${slide.caption}`}
                onClick={() => setHeroIndex(idx)}
                className={`h-1 rounded-full transition-all cursor-pointer ${
                  idx === heroIndex
                    ? 'w-8 bg-[#D3A976]'
                    : 'w-4 bg-white/35 hover:bg-white/65'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            {activeSlideVilla && (
              <button
                type="button"
                onClick={() => onSelectVilla(activeSlideVilla)}
                className="group inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#151A14]/70 backdrop-blur-xs border border-white/15 text-xs text-[#F5F1E8] hover:border-[#D3A976]/60 transition-colors cursor-pointer"
              >
                <span className="text-[#D4B787]">{activeSlide.caption}</span>
                <span className="text-white/40">·</span>
                <span className="font-mono-tabular">${activeSlideVilla.basePrice}/nt</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D3A976] group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
            <div className="flex sm:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevSlide}
                aria-label="Previous hero villa photo"
                className="w-8 h-8 rounded-full bg-[#151A14]/70 border border-white/20 text-[#F5F1E8] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextSlide}
                aria-label="Next hero villa photo"
                className="w-8 h-8 rounded-full bg-[#151A14]/70 border border-white/20 text-[#F5F1E8] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Forest Canvas */}
      <div className="tf-forest-canvas">
        <div className="max-w-[1120px] mx-auto px-6 py-20 space-y-24">
          {/* 2. Built for Two Story Split */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto min-h-[340px] overflow-hidden bg-[#121712] border border-white/10">
              <VillaImage
                src="/photos/site/story-firepit-dusk.webp"
                alt="Evening firepit at dusk beside a Tàberg Falls villa"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="text-xs tracking-[0.18em] text-[#D4B787]">
                Built for Two · Tàberg, NY
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8] leading-tight">
                Some trips are about seeing new places. This one is about coming back to each other.
              </h2>
              <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
                Tàberg Falls Private Villas is a collection of six luxury mirror villas for two, perched above a river in the Adirondack foothills of upstate New York. Floor-to-ceiling glass puts the water directly in front of you: the river, the creek, the waterfall.
              </p>
              <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
                This is where you come to reconnect. This is where you come to restore.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-1 hover:text-[#F5F1E8] hover:border-[#F5F1E8] transition-colors cursor-pointer"
                >
                  <span>Learn our story</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* 3. Featured Villas */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
                  Featured Villas
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                  Choose your villa. Each designed for two.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('stays')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-1 hover:text-[#F5F1E8] hover:border-[#F5F1E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <span>See all 6 Villas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {featuredVillas.map((villa) => {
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
          </section>

          {/* 4. Where We Are (Topographic Map + Drive Times) */}
          <section className="pt-16 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="text-xs tracking-[0.18em] text-[#D4B787]">
                Where We Are
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                In the heart of Tàberg.
              </h2>
              <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
                Nestled at the gateway to the Adirondacks in Oneida County, New York, Tàberg Falls feels like the rest of the world simply forgot to follow you here. Close enough to drive to. Far enough to finally breathe.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                {DRIVE_TIMES.map((item) => (
                  <div key={item.label}>
                    <div className="text-xs text-[#A9B0A6]">{item.label}</div>
                    <div className="font-mono-tabular text-lg font-medium text-[#D3A976] mt-0.5">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 overflow-hidden border border-white/15 bg-[#121712]">
              <VillaImage
                src="/photos/site/topo-map.webp"
                alt="Topographic map of Tàberg Falls in the Adirondack foothills, New York"
                className="w-full h-auto object-cover"
              />
            </div>
          </section>

          {/* 5. Local Favorites Preview */}
          <section className="pt-16 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs tracking-[0.18em] text-[#D4B787]">
                Explore
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                Local Favorites
              </h2>
              <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
                Spend the morning chasing waterfalls at Pixley or Chittenango Falls, the afternoon swimming at Delta Lake, and the evening at The Tailor and the Cook for seasonal Italian.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('experiences')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-1 hover:text-[#F5F1E8] hover:border-[#F5F1E8] transition-colors cursor-pointer"
              >
                <span>Explore Local Favorites</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {previewPlaces.map((place) => (
                <div
                  key={place.id}
                  onClick={() => onNavigate('experiences')}
                  className="bg-[#1F2A1F] border border-white/10 overflow-hidden cursor-pointer hover:-translate-y-1 transition-transform"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#121712]">
                    <VillaImage
                      src={place.image}
                      alt={place.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-xl text-[#F5F1E8] mb-1">
                      {place.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-[#A9B0A6]">
                      <MapPin className="w-3.5 h-3.5 text-[#D3A976] shrink-0" />
                      <span className="truncate">{place.address}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 6. Real Guest Testimonials */}
          <section className="pt-16 border-t border-white/15">
            <div className="max-w-xl mb-10">
              <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
                Testimonials
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                What Our Guests Are Saying
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {TESTIMONIALS.map((t) => (
                <blockquote
                  key={t.name}
                  className="bg-[#1F2A1F] border border-white/10 p-7 flex flex-col justify-between space-y-6"
                >
                  <p className="text-sm font-light text-[#D5DAD2] leading-relaxed">
                    “{t.quote}”
                  </p>
                  <footer className="pt-4 border-t border-white/10 flex items-center gap-3">
                    <div className="w-9 h-9 bg-[#D3A976] text-[#151A14] font-display font-semibold flex items-center justify-center shrink-0">
                      {t.initial}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#F5F1E8]">{t.name}</div>
                      <div className="text-xs text-[#A9B0A6]">{t.stayLabel}</div>
                    </div>
                  </footer>
                </blockquote>
              ))}
            </div>
          </section>

          {/* 7. FAQ Section */}
          <FaqSection />
        </div>
      </div>
    </div>
  );
};
