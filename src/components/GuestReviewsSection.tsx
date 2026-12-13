import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { TESTIMONIALS, Testimonial } from '../data/siteContent';

const GoogleMark: React.FC = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 48 48"
    aria-label="Google"
    className="shrink-0"
  >
    <path
      fill="#FFC107"
      d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.2 6 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
    />
    <path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.2 6 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C41.4 34.9 44 30 44 24c0-1.3-.1-2.6-.4-3.9z"
    />
  </svg>
);

const LaurelAccent: React.FC<{ flipped?: boolean }> = ({ flipped = false }) => (
  <svg
    width="42"
    height="84"
    viewBox="0 0 46 92"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    aria-hidden="true"
    className={`hidden sm:block shrink-0 h-14 md:h-20 w-auto text-[#55614F] ${
      flipped ? '-scale-x-100' : ''
    }`}
  >
    <path d="M38 4C22 22 16 44 20 88" />
    <path
      d="M20 88c-8-3-13-9-14-17 8 1 13 6 14 17z"
      fill="currentColor"
      fillOpacity="0.35"
    />
    <path
      d="M18 68c-8-2-13-7-15-15 8 0 14 5 15 15z"
      fill="currentColor"
      fillOpacity="0.35"
    />
    <path
      d="M17 49c-7-2-12-7-13-15 8 1 12 6 13 15z"
      fill="currentColor"
      fillOpacity="0.35"
    />
    <path
      d="M19 31c-6-3-9-8-9-16 7 2 10 8 9 16z"
      fill="currentColor"
      fillOpacity="0.35"
    />
    <path
      d="M24 16c-3-5-3-10 0-15 4 4 4 10 0 15z"
      fill="currentColor"
      fillOpacity="0.35"
    />
  </svg>
);

interface ReviewCardProps {
  review: Testimonial;
  expanded: boolean;
  onToggleExpand: () => void;
}

const ReviewCard: React.FC<ReviewCardProps> = ({
  review,
  expanded,
  onToggleExpand,
}) => {
  const hasQuote = review.quote.trim().length > 0;
  const needsMoreToggle =
    review.quote.length > 180 || review.quote.split('\n').length >= 4;

  return (
    <article className="bg-[#171E16]/95 border border-[#D3A976]/45 rounded-[20px] p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div
          className="flex items-center gap-1 text-[#D3A976] mb-4"
          role="img"
          aria-label="Rated 5 out of 5 stars"
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className="w-4 h-4 fill-[#D3A976] text-[#D3A976]"
              aria-hidden="true"
            />
          ))}
        </div>

        {hasQuote && (
          <div>
            <p
              className={`text-[14px] sm:text-[15px] font-light text-[#F4F6F3]/90 leading-[1.72] whitespace-pre-line ${
                expanded ? '' : 'line-clamp-6'
              }`}
            >
              “{review.quote}”
            </p>
            {needsMoreToggle && (
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={expanded}
                className="mt-3 text-xs font-medium tracking-[0.2em] uppercase text-[#D3A976] underline underline-offset-4 hover:text-[#F5F1E8] transition-colors cursor-pointer"
              >
                {expanded ? 'Read less' : 'Read more'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3.5 mt-5 pt-1">
        <div
          className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center font-display text-lg font-medium text-[#2F2415]"
          style={{
            background: 'linear-gradient(145deg, #E2C9A5, #C89057)',
          }}
          aria-hidden="true"
        >
          {review.initial}
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#F5F1E8] truncate">
            {review.name}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#A9B0A6]">
            <span>{review.stayLabel}</span>
            <GoogleMark />
          </div>
        </div>
      </div>
    </article>
  );
};

export const GuestReviewsSection: React.FC = () => {
  const [cardsPerView, setCardsPerView] = useState<number>(3);
  const [page, setPage] = useState<number>(0);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const updateViewCount = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setCardsPerView(1);
      } else if (width < 1024) {
        setCardsPerView(2);
      } else {
        setCardsPerView(3);
      }
    };

    updateViewCount();
    window.addEventListener('resize', updateViewCount);
    return () => window.removeEventListener('resize', updateViewCount);
  }, []);

  const totalPages = Math.max(1, Math.ceil(TESTIMONIALS.length / cardsPerView));

  useEffect(() => {
    setPage((prev) => Math.min(prev, totalPages - 1));
  }, [totalPages]);

  const visibleReviews = useMemo(() => {
    const start = page * cardsPerView;
    return TESTIMONIALS.slice(start, start + cardsPerView);
  }, [page, cardsPerView]);

  const goPrev = () => {
    setPage((prev) => (prev <= 0 ? totalPages - 1 : prev - 1));
  };

  const goNext = () => {
    setPage((prev) => (prev >= totalPages - 1 ? 0 : prev + 1));
  };

  const toggleExpand = (name: string) => {
    setExpandedKeys((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <section
      id="guest-reviews"
      className="pt-16 pb-4 border-t border-white/15"
      aria-labelledby="guest-reviews-heading"
    >
      <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
        <div className="text-[11px] font-medium tracking-[0.34em] uppercase text-[#D3A976] mb-3">
          Testimonials
        </div>
        <div className="flex items-center justify-center gap-4 sm:gap-7">
          <LaurelAccent />
          <h2
            id="guest-reviews-heading"
            className="font-display text-3xl sm:text-5xl font-normal text-[#F5F1E8] leading-[1.12] text-balance"
          >
            What Our Guests Are <em className="italic">Saying</em>
          </h2>
          <LaurelAccent flipped />
        </div>
        <p className="mt-3.5 text-sm sm:text-base font-light text-[#F4F6F3]/75">
          Real reviews from the people who’ve made Tàberg Falls part of their story.
        </p>
      </div>

      <div className="relative sm:px-14">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous reviews"
          className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full border border-white/25 bg-[#1B231A]/90 text-[#F5F1E8] hover:border-[#D3A976] hover:text-[#D3A976] transition-colors cursor-pointer absolute left-0 top-1/2 -translate-y-1/2 z-10"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {visibleReviews.map((review) => (
            <ReviewCard
              key={review.name}
              review={review}
              expanded={!!expandedKeys[review.name]}
              onToggleExpand={() => toggleExpand(review.name)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next reviews"
          className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full border border-white/25 bg-[#1B231A]/90 text-[#F5F1E8] hover:border-[#D3A976] hover:text-[#D3A976] transition-colors cursor-pointer absolute right-0 top-1/2 -translate-y-1/2 z-10"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-7 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous reviews"
          className="sm:hidden flex items-center justify-center w-10 h-10 rounded-full border border-white/25 bg-[#1B231A]/90 text-[#F5F1E8] hover:border-[#D3A976] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <p
          aria-live="polite"
          className="text-xs tracking-[0.22em] text-[#A9B0A6] tabular-nums"
        >
          {page + 1} / {totalPages}
        </p>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next reviews"
          className="sm:hidden flex items-center justify-center w-10 h-10 rounded-full border border-white/25 bg-[#1B231A]/90 text-[#F5F1E8] hover:border-[#D3A976] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
