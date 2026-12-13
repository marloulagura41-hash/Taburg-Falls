import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DRIVE_TIMES } from '../data/siteContent';
import { TabergLocationMap } from './TabergLocationMap';
import { VillaImage } from './VillaImage';

interface AboutPageProps {
  onGoToStays: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onGoToStays }) => {
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20 sm:pb-24 space-y-14 sm:space-y-20">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="flex items-center justify-center gap-4 text-xs tracking-[0.22em] text-[#D4B787] mb-4">
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
          <span>Our Story</span>
          <span className="w-10 h-px bg-[#D4B787]/45" aria-hidden="true" />
        </div>
        <h1
          className="font-display font-normal text-[#F5F1E8] leading-[1.2] tracking-tight"
          style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.15rem)', textWrap: 'balance' }}
        >
          About Us
        </h1>
        <p className="text-base font-light text-[#F5F1E8]/75 mt-3">
          Pause. Reconnect. Restore.
        </p>
      </div>

      {/* Story Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-stretch">
        <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto min-h-[240px] sm:min-h-[360px] overflow-hidden bg-[#121712] border border-white/10">
          <VillaImage
            src="/photos/site/story-firepit-dusk.webp"
            alt="Evening firepit glow outside a mirrored villa at Tàberg Falls"
            title="Tàberg Falls at Dusk"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center space-y-6 bg-[#1F2A1F]/80 border border-white/10 p-6 sm:p-10">
          <div>
            <p className="text-xs tracking-wide text-[#D4B787] mb-2">
              Six Villas. A Waterfall. A River.
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8] leading-tight">
              Built for two. Built to restore.
            </h2>
          </div>

          <div className="space-y-4 text-[15px] font-light text-[#D5DAD2] leading-relaxed">
            <p>
              We started with an extraordinary piece of land—a waterfall, a river, and more stillness than most people get in a lifetime. The longer we sat with it, the clearer the purpose became.
            </p>
            <p>
              Tàberg Falls exists for couples. For the ones who need space to slow down, to reconnect, and to remember why they chose each other. That purpose shaped every decision we made—the placement of each villa above the water, the glass walls that bring the land inside, and the details that make a stay feel considered rather than assembled.
            </p>
            <p>
              We poured everything we had into this place—the design, the craft, the hospitality. Not to impress, but to create something worth coming back to: a property where the land carries most of the weight, and the two of you can simply be present in it.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onGoToStays}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#D3A976] border-b border-[#D3A976]/60 pb-1 hover:text-[#F5F1E8] hover:border-[#F5F1E8] transition-colors cursor-pointer"
            >
              <span>Explore the villas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Location & Interactive Google Map */}
      <section className="pt-12 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-4">
          <div className="text-xs tracking-[0.18em] text-[#D4B787]">
            Location &amp; Directions
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
            Located in Tàberg &amp; Annsville, NY
          </h2>
          <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
            Perched above East Branch Fish Creek in Oneida County—right at the edge of the Adirondack foothills, minutes from Delta Lake and Pixley Falls.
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

      {/* Plan Your Stay Banner */}
      <div className="relative overflow-hidden border border-white/15 bg-[#1F2A1F]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-12 flex flex-col justify-center space-y-5">
            <div className="text-xs tracking-wide text-[#D4B787]">
              Direct Reservations
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
              Plan Your Stay With Us Today
            </h2>
            <p className="text-sm font-light text-[#D0D5CE] leading-relaxed max-w-lg">
              Reserve directly to unlock $0 cleaning fees, instant live calendar confirmation, and personalized arrival notes for your celebration or quiet weekend away.
            </p>
            <div>
              <button
                type="button"
                onClick={onGoToStays}
                className="px-7 py-3 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
              >
                Book Now
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto min-h-[220px] sm:min-h-[260px] bg-[#121712]">
            <VillaImage
              src="/photos/site/cta-listing-1.webp"
              alt="Mirrored glass villa nestled in Tàberg Falls forest"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
