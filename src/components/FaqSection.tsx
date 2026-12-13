import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_CATEGORIES } from '../data/faqs';

export const FaqSection: React.FC = () => {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(FAQ_CATEGORIES[0].id);
  const [openKey, setOpenKey] = useState<string>(
    `${FAQ_CATEGORIES[0].id}-0`
  );

  const activeCategory =
    FAQ_CATEGORIES.find((c) => c.id === activeCategoryId) || FAQ_CATEGORIES[0];

  const handleSelectCategory = (id: string) => {
    setActiveCategoryId(id);
    setOpenKey(`${id}-0`);
  };

  return (
    <section
      id="faq"
      className="mt-14 sm:mt-20 pt-12 sm:pt-16 border-t border-white/15"
      aria-labelledby="faq-heading"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
        {/* Left: Editorial Header & Category Selector */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-3">
              Frequently Asked Questions
            </div>
            <h2
              id="faq-heading"
              className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8] leading-tight"
            >
              Everything to know before you arrive.
            </h2>
            <p className="text-sm font-light text-[#D0D5CE] leading-relaxed mt-3">
              Clear answers on direct reservations, mirrored glass privacy, check-in timing, and life along East Branch Fish Creek.
            </p>
          </div>

          <div className="space-y-1.5" role="tablist" aria-label="FAQ categories">
            {FAQ_CATEGORIES.map((cat) => {
              const isSelected = cat.id === activeCategory.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 text-left text-sm transition-colors border cursor-pointer ${
                    isSelected
                      ? 'bg-[#1F2A1F] border-[#D3A976] text-[#F5F1E8]'
                      : 'bg-[#151A14]/60 border-white/10 text-[#A9B0A6] hover:text-[#F5F1E8] hover:border-white/20'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono-tabular text-xs text-[#D3A976]">
                      {cat.index}
                    </span>
                    <span className="font-medium">{cat.title}</span>
                  </span>
                  <span className="font-mono-tabular text-xs opacity-70">
                    {cat.items.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Accordion Disclosures */}
        <div className="lg:col-span-7 space-y-3" role="tabpanel">
          {activeCategory.items.map((item, idx) => {
            const key = `${activeCategory.id}-${idx}`;
            const isOpen = openKey === key;
            return (
              <div
                key={key}
                className="bg-[#1F2A1F] border border-white/15 transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? '' : key)}
                  className="w-full px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-lg sm:text-xl font-normal text-[#F5F1E8] leading-snug">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#D3A976] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-5 pt-2 text-sm font-light text-[#D5DAD2] leading-relaxed border-t border-white/10">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
