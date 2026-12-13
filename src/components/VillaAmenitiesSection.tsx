import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface VillaAmenitiesSectionProps {
  villaName: string;
  featuredAmenities: string[];
  amenities: string[];
}

interface AmenityCategoryGroup {
  title: string;
  items: string[];
}

const CATEGORY_RULES: { title: string; keywords: string[] }[] = [
  {
    title: 'Outdoor & Waterfront',
    keywords: [
      'hot tub',
      'waterfront',
      'water view',
      'river',
      'fire pit',
      'firepit',
      'deck',
      'balcony',
      'garden',
      'backyard',
      'outdoor',
      'fishing',
      'hiking',
    ],
  },
  {
    title: 'Kitchen & Dining',
    keywords: [
      'kitchen',
      'dining',
      'fridge',
      'coffee',
      'kettle',
      'cooking',
      'utensils',
      'wine',
    ],
  },
  {
    title: 'Bathroom & Spa',
    keywords: [
      'shower',
      'hair dryer',
      'shampoo',
      'conditioner',
      'soap',
      'towels',
      'toilet',
      'hot water',
      'essentials',
    ],
  },
  {
    title: 'Bedroom & Comfort',
    keywords: [
      'air conditioning',
      'heating',
      'linens',
      'pillows',
      'hangers',
      'clothing',
      'darkening',
      'living room',
      'romantic',
    ],
  },
  {
    title: 'Connectivity & Entertainment',
    keywords: ['wifi', 'internet', 'wireless', 'games'],
  },
  {
    title: 'Parking, Access & Safety',
    keywords: [
      'parking',
      'entrance',
      'electric vehicle',
      'contactless',
      'detector',
      'first aid',
      'extinguisher',
      'security',
      'lock',
      'emergency',
    ],
  },
];

function groupAmenitiesByCategory(amenities: string[]): AmenityCategoryGroup[] {
  const buckets = new Map<string, string[]>();
  CATEGORY_RULES.forEach((r) => buckets.set(r.title, []));
  const other: string[] = [];

  for (const item of amenities) {
    const lower = item.toLowerCase();
    const matched = CATEGORY_RULES.find((rule) =>
      rule.keywords.some((kw) => lower.includes(kw))
    );
    if (matched) {
      buckets.get(matched.title)!.push(item);
    } else {
      other.push(item);
    }
  }

  const groups: AmenityCategoryGroup[] = [];
  for (const rule of CATEGORY_RULES) {
    const list = buckets.get(rule.title) || [];
    if (list.length > 0) {
      groups.push({ title: rule.title, items: list });
    }
  }
  if (other.length > 0) {
    groups.push({ title: 'Additional Amenities', items: other });
  }
  return groups;
}

export const VillaAmenitiesSection: React.FC<VillaAmenitiesSectionProps> = ({
  villaName,
  featuredAmenities,
  amenities,
}) => {
  const [modalOpen, setModalOpen] = useState(false);

  const groupedAmenities = useMemo(
    () => groupAmenitiesByCategory(amenities),
    [amenities]
  );

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen]);

  return (
    <section className="pt-6 border-t border-white/10">
      <h3 className="font-display text-2xl font-normal text-[#F5F1E8] mb-5">
        What this place offers
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3.5 gap-x-8">
        {featuredAmenities.map((item) => (
          <div
            key={item}
            className="flex items-center gap-3 text-sm font-light text-[#E6EAE3]"
          >
            <CheckCircle2
              className="w-4 h-4 text-[#D3A976] shrink-0 stroke-[1.75]"
              aria-hidden="true"
            />
            <span>{item}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="mt-6 px-6 py-2.5 rounded-full border border-white/30 bg-transparent text-sm font-medium text-[#F5F1E8] hover:border-[#D3A976] hover:text-[#D3A976] transition-colors cursor-pointer"
      >
        Show All {amenities.length} Amenities
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-[#0A0D09]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`All amenities at ${villaName}`}
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#151A14] text-[#F5F1E8] w-full max-w-2xl max-h-[88vh] flex flex-col border border-white/20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 border-b border-white/15 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="text-xs text-[#D3A976] tracking-wide truncate">
                  {villaName} · {amenities.length} Included Features
                </div>
                <h4 className="font-display text-2xl font-normal text-[#F5F1E8]">
                  What this place offers
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close amenities list"
                className="w-9 h-9 flex items-center justify-center border border-white/20 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2B392B] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
              {groupedAmenities.map((group) => (
                <div
                  key={group.title}
                  className="pb-5 border-b border-white/10 last:border-b-0 last:pb-0"
                >
                  <h5 className="font-display text-lg font-normal text-[#D3A976] mb-3.5">
                    {group.title}
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                    {group.items.map((am) => (
                      <div
                        key={am}
                        className="flex items-center gap-2.5 text-sm font-light text-[#E6EAE3]"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-[#D3A976] shrink-0 stroke-[1.75]"
                          aria-hidden="true"
                        />
                        <span>{am}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
