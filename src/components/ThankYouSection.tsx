import React from 'react';

export const ThankYouSection: React.FC = () => {
  return (
    <section
      aria-labelledby="thank-you-heading"
      className="relative bg-[#151D15] overflow-hidden border-t border-white/10"
    >
      {/* Background Split Artwork (Organic Dark Forest Curve + Golden-Hour Mirrored Villa) */}
      <img
        src="/photos/site/thank-you-villa.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-[72%_center] md:object-center pointer-events-none select-none"
      />

      {/* Mobile Scrim (High-Contrast Full Readability on Narrow Screens) */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(11, 16, 11, 0.90) 0%, rgba(11, 16, 11, 0.84) 55%, rgba(11, 16, 11, 0.92) 100%)',
        }}
      />

      {/* Tablet & Desktop Scrim (Preserves Bright Golden-Hour Villa on Right) */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to right, rgba(9, 13, 9, 0.70) 0%, rgba(9, 13, 9, 0.50) 48%, rgba(9, 13, 9, 0.18) 100%)',
        }}
      />

      {/* Letter Content Container */}
      <div className="relative z-10 max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-24 lg:py-28">
        <div className="max-w-[465px]">
          <div className="text-[11px] font-medium tracking-[0.28em] uppercase text-[#C6A16E] mb-4">
            The Tàberg Falls Team
          </div>

          <h2
            id="thank-you-heading"
            className="font-display text-4xl sm:text-5xl font-normal text-[#F5F1E8] leading-[1.08] mb-7"
          >
            Thank you!
          </h2>

          <div className="space-y-5 text-[15px] font-light leading-[1.72] text-[#DCDFD9]">
            <p>
              Thank you for choosing Taberg Falls.
              <br />
              We couldn’t be more grateful to welcome you here. Taberg Falls isn’t just a
              collection of villas. It’s the realization of a dream rooted in slowing down,
              in stillness, and in making space for the kind of moments that matter most.
            </p>

            <p>
              Every detail here, from the way the villas sit on the land to the quiet you’ll
              find at the water’s edge, reflects what we love most about this place. We put
              that same care into every stay, because we believe that what happens between
              two people matters, and every guest deserves to experience that.
            </p>

            <p>
              We hope you feel the same peace and connection that pulled us here, and that
              you leave restored.
            </p>

            <p>
              Enjoy the long mornings, the slow afternoons, and the stars you can actually
              see at night.
            </p>
          </div>

          <p className="font-display text-[21px] sm:text-[23px] font-light text-[#C6A16E] mt-8 mb-3.5">
            With love and gratitude,
          </p>

          <img
            src="/photos/site/signature-matt-script.png"
            alt="Matt"
            className="w-[74px] h-auto block opacity-95"
          />
        </div>
      </div>
    </section>
  );
};
