import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { DRIVE_TIMES } from '../data/siteContent';
import { SECURITY_DEPOSIT_HOLD, VILLAS } from '../data/villas';
import { AvailabilityBlock, Villa } from '../types/booking';
import {
  calculateStayCharges,
  calculateStayPricing,
  formatCurrency,
  formatCurrencyExact,
  formatDisplayDate,
  getMinStayForDate,
  isVillaAvailable,
  parseDateString,
  toDateString,
} from '../utils/dates';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { FaqSection } from './FaqSection';
import { GuestReviewsSection } from './GuestReviewsSection';
import { InstagramFeedSection } from './InstagramFeedSection';
import { TabergLocationMap } from './TabergLocationMap';
import { ThankYouSection } from './ThankYouSection';
import { VillaAmenitiesSection } from './VillaAmenitiesSection';
import { VillaCard } from './VillaCard';
import { VillaImage } from './VillaImage';

interface VistaLandingPageProps {
  checkIn: string;
  checkOut: string;
  guests: number;
  availabilityBlocks: AvailabilityBlock[];
  onChangeDates: (checkIn: string, checkOut: string) => void;
  onGuestsChange: (guests: number) => void;
  onReserveVista: (vista: Villa) => void;
  onSelectVilla: (villa: Villa) => void;
  onBrowseAllStays: () => void;
}

const VISTA_PILLARS = [
  {
    index: '01.',
    title: 'Elevated Waterfall & Garden Vantage',
    detail:
      'Set above East Branch Fish Creek with clear sightlines across the landscaped gardens, cascade, and treeline—private from every angle.',
  },
  {
    index: '02.',
    title: 'Private Outdoor Cedar Hot Tub',
    detail:
      'Reserved exclusively for your stay, positioned on the river-facing terrace so evening soaks unfold beside the sound of the falls.',
  },
  {
    index: '03.',
    title: 'Floor-to-Ceiling One-Way Mirrored Glass',
    detail:
      'Reflects the surrounding forest from outside while opening panoramic floor-to-ceiling views from the king bed and lounge inside.',
  },
  {
    index: '04.',
    title: 'Private Firepit & Chef-Ready Kitchenette',
    detail:
      'Includes an outdoor firepit, dining patio, outdoor grill, rain shower, espresso/tea bar, and zero shared walls with other villas.',
  },
];

export const VistaLandingPage: React.FC<VistaLandingPageProps> = ({
  checkIn,
  checkOut,
  guests,
  availabilityBlocks,
  onChangeDates,
  onGuestsChange,
  onReserveVista,
  onSelectVilla,
  onBrowseAllStays,
}) => {
  const vista = useMemo(
    () =>
      VILLAS.find((v) => v.slug === 'the-vista-at-taberg-falls') || VILLAS[0],
    []
  );
  const sisterVillas = useMemo(
    () => VILLAS.filter((v) => v.slug !== vista.slug).slice(0, 3),
    [vista.slug]
  );
  const [heroIdx, setHeroIdx] = useState(0);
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
      setHeroIdx((prev) => (prev + 1) % vista.images.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [heroPaused, vista.images.length]);

  const stayPricing = useMemo(
    () => calculateStayPricing(vista.slug, checkIn, checkOut, vista.basePrice),
    [vista.slug, checkIn, checkOut, vista.basePrice]
  );
  const nights = stayPricing.nights;
  const requiredMinNights = useMemo(
    () => (checkIn ? getMinStayForDate(vista.slug, checkIn, vista.minNights) : vista.minNights),
    [vista.slug, checkIn, vista.minNights]
  );

  const datesValid = Boolean(checkIn && checkOut && nights >= requiredMinNights);
  const available = useMemo(() => {
    if (!datesValid) return false;
    return isVillaAvailable(vista.slug, checkIn, checkOut, availabilityBlocks);
  }, [datesValid, vista.slug, checkIn, checkOut, availabilityBlocks]);

  const staySubtotal = datesValid ? stayPricing.subtotal : vista.basePrice * 3;
  const displayNightlyRate = datesValid ? stayPricing.averageNightlyRate : vista.basePrice;
  const { otherFees, occupancyTax, salesTax, totalAmount: directTotal } = useMemo(
    () => calculateStayCharges(staySubtotal),
    [staySubtotal]
  );
  const estimatedOtaFeeSaved = Math.round(staySubtotal * 0.14);

  const daysUntilCheckIn = useMemo(() => {
    if (!checkIn) return 0;
    const today = toDateString(new Date());
    const diffMs =
      parseDateString(checkIn).getTime() - parseDateString(today).getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }, [checkIn]);

  const scrollToCalendar = () => {
    document
      .getElementById('vista-live-calendar')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* 1. Dedicated Signature Villa Hero */}
      <section
        className="relative min-h-[70vh] sm:min-h-[78vh] flex items-end bg-[#151A14] overflow-hidden"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
      >
        <div className="absolute inset-0">
          {vista.images.map((src, idx) => {
            const isActive = idx === heroIdx;
            return (
              <img
                key={src}
                src={src}
                alt={`${vista.name} — real view ${idx + 1}`}
                referrerPolicy="no-referrer"
                loading={idx === 0 ? 'eager' : 'lazy'}
                className={`absolute inset-0 w-full h-full object-cover object-center transition-[opacity,transform] duration-[5500ms] ease-out ${
                  isActive ? 'opacity-100 scale-105' : 'opacity-0 scale-100 duration-1000'
                }`}
              />
            );
          })}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#151A14] via-[#151A14]/55 to-[#0E120D]/45"
            aria-hidden="true"
          />
        </div>

        {/* Edge Photo Switcher Arrows (shown only on ultra-wide screens where they sit clear of text) */}
        <button
          type="button"
          onClick={() =>
            setHeroIdx((prev) =>
              prev === 0 ? vista.images.length - 1 : prev - 1
            )
          }
          aria-label="Previous photo of The Vista"
          className="hidden 2xl:flex absolute left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#151A14]/70 border border-white/20 text-[#F5F1E8] items-center justify-center hover:border-[#D3A976] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() =>
            setHeroIdx((prev) =>
              prev === vista.images.length - 1 ? 0 : prev + 1
            )
          }
          aria-label="Next photo of The Vista"
          className="hidden 2xl:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#151A14]/70 border border-white/20 text-[#F5F1E8] items-center justify-center hover:border-[#D3A976] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="relative z-10 max-w-[1120px] w-full mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-10 sm:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs tracking-[0.14em] text-[#D4B787]">
                <span>Signature Flagship Villa</span>
                <span aria-hidden="true">·</span>
                <span>Annsville &amp; Tàberg, NY</span>
                <span aria-hidden="true">·</span>
                <span>2 Adults Max</span>
              </div>

              <h1
                className="font-display font-normal text-[#F5F1E8] tracking-tight leading-[1.12]"
                style={{
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.75rem)',
                  textWrap: 'balance',
                }}
              >
                The Vista at Tàberg Falls
              </h1>

              <p className="text-sm sm:text-base font-light text-[#E4E7E1] max-w-2xl leading-relaxed">
                {vista.description}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onReserveVista(vista)}
                  className="px-7 py-3.5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Reserve The Vista</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={scrollToCalendar}
                  className="px-6 py-3.5 border border-white/25 bg-[#151A14]/70 text-[#F5F1E8] text-sm font-medium hover:border-[#D3A976] transition-colors whitespace-nowrap shrink-0 text-center cursor-pointer"
                >
                  Check Open Dates
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 bg-[#151A14]/85 backdrop-blur-sm border border-white/15 p-4 sm:p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#A9B0A6]">Direct Nightly Rate</span>
                <span className="font-mono-tabular text-2xl font-medium text-[#D3A976]">
                  From {formatCurrency(vista.basePrice)}
                  <span className="text-xs text-[#A9B0A6]"> / night</span>
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D5DAD2]">
                <div className="flex items-center gap-2">
                  <span>$0 cleaning fee</span>
                  <span aria-hidden="true">·</span>
                  <span>2-night min</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((prev) =>
                        prev === 0 ? vista.images.length - 1 : prev - 1
                      )
                    }
                    aria-label="Previous photo of The Vista"
                    className="w-6 h-6 border border-white/20 flex items-center justify-center text-[#F5F1E8] hover:border-[#D3A976] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-tabular px-1">
                    {heroIdx + 1}/{vista.images.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((prev) =>
                        prev === vista.images.length - 1 ? 0 : prev + 1
                      )
                    }
                    aria-label="Next photo of The Vista"
                    className="w-6 h-6 border border-white/20 flex items-center justify-center text-[#F5F1E8] hover:border-[#D3A976] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {vista.images.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    aria-label={`View photo ${idx + 1} of The Vista`}
                    className={`aspect-[4/3] overflow-hidden border cursor-pointer transition-opacity ${
                      idx === heroIdx
                        ? 'border-[#D3A976] opacity-100'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <VillaImage
                      src={src}
                      alt={`The Vista gallery ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Canvas */}
      <div className="tf-forest-canvas">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-14 sm:space-y-20">
          {/* 2. Signature Architecture & Sanctuary Mosaic */}
          <section className="space-y-8 sm:space-y-10">
            <div className="max-w-2xl">
              <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
                Inside The Vista
              </div>
              <h2
                className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8] leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Our most elevated glass sanctuary above the cascade.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
              <div className="lg:col-span-6 grid grid-cols-2 gap-3">
                <div className="relative col-span-2 aspect-[16/10] overflow-hidden bg-[#121712] border border-white/10 group">
                  {vista.images.map((src, idx) => {
                    const activeMosaic = idx === (heroIdx + 1) % vista.images.length;
                    return (
                      <img
                        key={`mosaic-main-${src}`}
                        src={src}
                        alt={`The Vista architectural view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[5500ms] ease-out ${
                          activeMosaic
                            ? 'opacity-100 scale-105 group-hover:scale-110'
                            : 'opacity-0 scale-100 duration-1000'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="relative aspect-[4/3] overflow-hidden bg-[#121712] border border-white/10 group">
                  {vista.images.map((src, idx) => {
                    const activeLeft = idx === (heroIdx + 2) % vista.images.length;
                    return (
                      <img
                        key={`mosaic-left-${src}`}
                        src={src}
                        alt={`The Vista outdoor & cedar tub view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[5500ms] ease-out ${
                          activeLeft
                            ? 'opacity-100 scale-105 group-hover:scale-110'
                            : 'opacity-0 scale-100 duration-1000'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="relative aspect-[4/3] overflow-hidden bg-[#121712] border border-white/10 group">
                  {vista.images.map((src, idx) => {
                    const activeRight = idx === (heroIdx + 3) % vista.images.length;
                    return (
                      <img
                        key={`mosaic-right-${src}`}
                        src={src}
                        alt={`The Vista sanctuary interior view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[5500ms] ease-out ${
                          activeRight
                            ? 'opacity-100 scale-105 group-hover:scale-110'
                            : 'opacity-0 scale-100 duration-1000'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-between bg-[#1F2A1F] border border-white/15 p-5 sm:p-9 space-y-6">
                <div className="space-y-6">
                  {VISTA_PILLARS.map((pillar) => (
                    <div
                      key={pillar.index}
                      className="pb-5 border-b border-white/10 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-baseline gap-2.5 mb-1.5">
                        <span className="font-mono-tabular text-xs text-[#D3A976]">
                          {pillar.index}
                        </span>
                        <h3 className="font-display text-xl font-normal text-[#F5F1E8]">
                          {pillar.title}
                        </h3>
                      </div>
                      <p className="text-sm font-light text-[#D0D5CE] leading-relaxed">
                        {pillar.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
                  <div className="text-xs text-[#A9B0A6]">
                    Check-in 4:00 PM · Check-out 10:00 AM · Adults 18+
                  </div>
                  <button
                    type="button"
                    onClick={() => onReserveVista(vista)}
                    className="text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-0.5 hover:text-[#F5F1E8] transition-colors cursor-pointer"
                  >
                    Reserve The Vista
                  </button>
                </div>
              </div>
            </div>

            <VillaAmenitiesSection
              villaName={vista.name}
              featuredAmenities={vista.featuredAmenities}
              amenities={vista.amenities}
            />
          </section>

          {/* 3. Live Availability & Direct Booking Savings */}
          <section
            id="vista-live-calendar"
            className="pt-16 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-7 space-y-5">
              <div>
                <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
                  Live Calendar · The Vista
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                  Pick your dates directly.
                </h2>
                <p className="text-sm font-light text-[#D0D5CE] mt-2">
                  Strikethrough dates are already reserved at The Vista. Select any open 2+ night window to calculate your instant direct rate.
                </p>
              </div>

              <div className="bg-[#1F2A1F] border border-white/15 p-3 sm:p-6">
                <AvailabilityCalendar
                  villaSlug={vista.slug}
                  nightlyRate={vista.basePrice}
                  minNights={vista.minNights}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  blocks={availabilityBlocks}
                  onChangeDates={onChangeDates}
                />
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#1F2A1F] border border-white/15 p-4 sm:p-7 space-y-5">
              <div className="flex items-baseline justify-between pb-3 border-b border-white/10 gap-3">
                <div>
                  <div className="text-xs text-[#D4B787]">Direct Rate Advantage</div>
                  <h3 className="font-display text-2xl font-normal text-[#F5F1E8] mt-0.5">
                    Why Book Direct Here
                  </h3>
                </div>
                <span className="font-mono-tabular text-lg font-medium text-[#D3A976] shrink-0">
                  From {formatCurrency(vista.basePrice)}/nt
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 border border-white/15 bg-[#151A14] text-xs">
                <div className="p-2.5 border-r border-white/15">
                  <div className="text-[11px] text-[#A9B0A6]">Check-in</div>
                  <div className="font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                    {checkIn ? formatDisplayDate(checkIn) : 'Select'}
                  </div>
                </div>
                <div className="p-2.5 sm:border-r border-white/15">
                  <div className="text-[11px] text-[#A9B0A6]">Check-out</div>
                  <div className="font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                    {checkOut ? formatDisplayDate(checkOut) : 'Select'}
                  </div>
                </div>
                <div className="p-2.5 col-span-2 sm:col-span-1 border-t sm:border-t-0 border-white/15">
                  <label
                    htmlFor="vista-landing-guests"
                    className="block text-[11px] text-[#A9B0A6]"
                  >
                    Guests
                  </label>
                  <select
                    id="vista-landing-guests"
                    value={guests}
                    onChange={(e) => onGuestsChange(Number(e.target.value))}
                    className="w-full font-medium text-[#F5F1E8] bg-[#151A14] focus:outline-none mt-0.5 cursor-pointer"
                  >
                    <option value={2}>2 Adults</option>
                    <option value={1}>1 Adult</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 text-sm pt-1">
                <div className="flex justify-between text-[#D0D5CE]">
                  <span>
                    {datesValid && stayPricing.hasVariableRates ? 'Avg ' : ''}
                    {formatCurrency(displayNightlyRate)} × {datesValid ? nights : 3} nights
                  </span>
                  <span className="font-mono-tabular">
                    {formatCurrencyExact(staySubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#D0D5CE]">
                  <span>Other fees</span>
                  <span className="font-mono-tabular">{formatCurrency(otherFees)}</span>
                </div>
                <div className="flex justify-between text-[#D0D5CE]">
                  <span>Occupancy tax</span>
                  <span className="font-mono-tabular">
                    {formatCurrencyExact(occupancyTax)}
                  </span>
                </div>
                <div className="flex justify-between text-[#D0D5CE]">
                  <span>Sales tax</span>
                  <span className="font-mono-tabular">
                    {formatCurrencyExact(salesTax)}
                  </span>
                </div>
                <div className="flex justify-between text-[#D0D5CE]">
                  <span>Third-Party Booking Platform Fees</span>
                  <span className="font-mono-tabular text-[#89C494]">
                    ~{formatCurrency(estimatedOtaFeeSaved)} saved
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-white/10 font-semibold text-[#F5F1E8]">
                  <span>Total</span>
                  <span className="font-mono-tabular text-[#D3A976]">
                    {formatCurrencyExact(directTotal)}
                  </span>
                </div>
              </div>

              <ul className="space-y-2 pt-2 border-t border-white/10 text-xs text-[#D5DAD2]">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#D3A976] shrink-0 mt-0.5" />
                  <span>
                    {daysUntilCheckIn >= 30
                      ? 'Eligible for 50% deposit today; remainder auto-billed 30 days before arrival.'
                      : 'Instant calendar hold and contactless smart-lock access.'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D3A976] shrink-0 mt-0.5" />
                  <span>
                    ${SECURITY_DEPOSIT_HOLD} refundable security hold prior to check-in.
                  </span>
                </li>
              </ul>

              {datesValid && !available && (
                <p className="text-xs text-[#F5C5B8] bg-[#47211B] border border-[#8C3B2B] p-2.5">
                  The Vista is already reserved for those selected dates. Pick another open date on the calendar or explore our 5 other mirror villas.
                </p>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onReserveVista(vista)}
                  className="w-full py-3.5 px-5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
                >
                  {datesValid && available
                    ? `Reserve The Vista · ${formatCurrencyExact(directTotal)}`
                    : 'Open The Vista Booking'}
                </button>
                <button
                  type="button"
                  onClick={onBrowseAllStays}
                  className="w-full py-2.5 px-4 border border-white/15 text-xs font-medium text-[#D0D5CE] hover:text-white hover:border-white/30 transition-colors cursor-pointer"
                >
                  Compare All 6 Mirror Villas
                </button>
              </div>
            </div>
          </section>

          {/* 4. Location Map & Verified Guest Proof */}
          <section className="pt-16 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="text-xs tracking-[0.18em] text-[#D4B787]">
                Location &amp; Arrival
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                Adirondack foothills, easy to reach.
              </h2>
              <p className="text-sm font-light text-[#D5DAD2] leading-relaxed">
                Positioned along East Branch Fish Creek in Annsville &amp; Tàberg, NY—one hour from Syracuse Airport and 4.5 hours from New York City or Boston.
              </p>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                {DRIVE_TIMES.map((item) => (
                  <div key={item.label}>
                    <div className="text-xs text-[#A9B0A6]">{item.label}</div>
                    <div className="font-mono-tabular text-base font-medium text-[#D3A976] mt-0.5">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-7">
              <TabergLocationMap compact />
            </div>
          </section>

          {/* Other Villas at Taberg Falls */}
          <section className="pt-16 border-t border-white/15">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
                  The Tàberg Falls Collection
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
                  Explore our other private mirror villas.
                </h2>
              </div>
              <button
                type="button"
                onClick={onBrowseAllStays}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-1 hover:text-[#F5F1E8] hover:border-[#F5F1E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                <span>Compare all 6 villas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-7">
              {sisterVillas.map((otherVilla) => {
                const otherAvail = datesValid
                  ? isVillaAvailable(otherVilla.slug, checkIn, checkOut, availabilityBlocks)
                  : true;
                return (
                  <VillaCard
                    key={otherVilla.slug}
                    villa={otherVilla}
                    nights={nights}
                    hasSelectedDates={datesValid}
                    isAvailable={otherAvail}
                    onSelect={onSelectVilla}
                  />
                );
              })}
            </div>
          </section>

          <GuestReviewsSection />
        </div>

        <InstagramFeedSection />

        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pb-16 sm:pb-20 [&>#faq]:mt-0 [&>#faq]:border-t-0 [&>#faq]:pt-14">
          <FaqSection />
        </div>

        <ThankYouSection />
      </div>
    </div>
  );
};
