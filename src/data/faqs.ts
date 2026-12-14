export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: string;
  index: string;
  title: string;
  items: FaqItem[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'booking-payments',
    index: '01.',
    title: 'Booking & Payments',
    items: [
      {
        question: 'How does the 50/50 payment plan work?',
        answer:
          'You pay a 50% deposit when you book. The remaining balance is charged automatically to the same card 30 days before check-in. Nothing to remember, no surprise emails. If your stay begins within 30 days, the full amount is due at booking.',
      },
      {
        question: 'What is the cancellation policy?',
        answer:
          'Plans change. Cancel 30 or more days before check-in for a full refund, or 14 to 29 days before for a 50% refund of the total stay price. Within 14 days of check-in the booking is non-refundable. To request or confirm any cancellation, please contact Tàberg Falls directly at info@tabergfalls.com with your confirmation code, and eligible refunds will be returned to your original payment method.',
      },
      {
        question: 'Why should I book direct instead of through Airbnb?',
        answer:
          'Booking direct means no online-travel-agency service fees, $0 cleaning fees, our best rate guaranteed, and a direct line to us before, during, and after your stay.',
      },
      {
        question: 'Is my payment information secure?',
        answer:
          'Yes. Payments are processed by Stripe, trusted by millions of businesses. Your card details are encrypted end-to-end and never touch our servers.',
      },
    ],
  },
  {
    id: 'your-stay',
    index: '02.',
    title: 'Your Stay',
    items: [
      {
        question: 'What are the check-in and check-out times?',
        answer:
          'Check-in opens at 4:00 PM and check-out is by 10:00 AM. Self check-in instructions arrive before your arrival, so you can slip straight into the quiet.',
      },
      {
        question: 'Can I request an early check-in or something special?',
        answer:
          'Tell us in the special-requests field at checkout or add Early Arrival / Extended Departure to your stay. We read every note and do our best to make it happen.',
      },
      {
        question: 'How many guests can stay?',
        answer:
          'Our villas are designed exclusively for couples (1 to 2 adults, ages 18+). Each listing shows its exact capacity, beds, and baths, and availability on this page is live.',
      },
      {
        question: 'Is there WiFi in the villas?',
        answer:
          'Yes—fast WiFi (100+ Mbps) is included in every villa. Perfect for a film by the fire, and easy to ignore when the river is calling.',
      },
    ],
  },
  {
    id: 'the-villas',
    index: '03.',
    title: 'The Villas',
    items: [
      {
        question: 'Do the villas have private hot tubs?',
        answer:
          'Three of our villas—The Vista, The Overlook, and The Bluff—feature private outdoor hot tubs overlooking the water or forest. The Perch and The Canopy feature 25-foot elevated rooftop decks, while The Cascade sits directly at the head of the waterfall.',
      },
      {
        question: 'What makes a mirror villa special?',
        answer:
          'Mirrored glass walls reflect the forest by day and disappear into it by night. Inside, floor-to-ceiling views; outside, near-invisibility. It is the closest thing to sleeping in the trees with a great king mattress.',
      },
      {
        question: 'How private are the villas?',
        answer:
          'Very. Each villa is set apart on its own stretch of forest or waterfront. No shared walls, no neighbors in view, just you and the Adirondack quiet.',
      },
    ],
  },
  {
    id: 'getting-here',
    index: '04.',
    title: 'Getting Here',
    items: [
      {
        question: 'Where is Tàberg Falls located?',
        answer:
          'We are in Annsville & Tàberg, New York, where the foothills of the Adirondacks meet East Branch Fish Creek—about 30 minutes from Rome, an easy drive from Syracuse and Utica, and roughly 4.5 hours from New York City. Your exact address and directions arrive with your booking confirmation.',
      },
      {
        question: 'What is there to do nearby?',
        answer:
          'Waterfalls, Adirondack trailheads, local breweries, freshwater fishing along Fish Creek, and small-town dining worth planning a day around.',
      },
    ],
  },
];
