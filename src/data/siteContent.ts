export interface Testimonial {
  name: string;
  initial: string;
  quote: string;
  stayLabel: string;
}

export interface LocalFavorite {
  id: string;
  category: 'restaurant' | 'activity';
  name: string;
  description: string;
  address: string;
  phone?: string;
  website?: string;
  image: string;
}

export const DRIVE_TIMES = [
  { label: 'From New York City', value: '~4.5 hrs' },
  { label: 'From Boston', value: '~4.5 hrs' },
  { label: 'From Albany', value: '~2 hrs' },
  { label: 'From Syracuse', value: '~1 hr' },
  { label: 'Nearest Airport', value: 'SYR' },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Jonathan Sherry',
    initial: 'J',
    stayLabel: 'Verified Guest',
    quote:
      'If you are looking for a fabulous getaway, look no further. This property captures serenity in the most extraordinary ways. The hosts are incredible and responsive, and the property itself is built on immaculate attention to detail. My wife and I found Tàberg Falls to be both restorative and inspiring. There is real beauty in the quiet space of this property.',
  },
  {
    name: 'Jessica Johnson',
    initial: 'J',
    stayLabel: 'Verified Guest',
    quote:
      'My boyfriend and I were in search of a place to get a break from work and we came across Tàberg Falls. The location was so beautiful and the room had everything we needed. The team made sure we were satisfied the entire stay. This was a perfect getaway full of peace and tranquility—wouldn’t change a thing.',
  },
  {
    name: 'Yiming Liu',
    initial: 'Y',
    stayLabel: 'Verified Guest',
    quote:
      'Such a great experience! We had fun during our stay, the views were great, and the house welcomed us with great aroma and thoughtful structure. The bedding was comfortable, and the windows were huge and clean. We could walk around and enjoy the nature easily. Definitely will come back.',
  },
];

export const LOCAL_FAVORITES: LocalFavorite[] = [
  {
    id: 'tailor-and-cook',
    category: 'restaurant',
    name: 'The Tailor and the Cook',
    description:
      'A charming, upscale restaurant serving seasonal, locally sourced Italian-inspired cuisine.',
    address: '94 Genesee St, Utica, NY 13502',
    phone: '(315) 624-3663',
    website: 'https://tailorandthecook.com',
    image: '/photos/site/the-tailor-and-the-cook.webp',
  },
  {
    id: 'tailwater-lodge',
    category: 'restaurant',
    name: 'Tailwater Lodge',
    description:
      'A rustic lodge-style spot along the Salmon River featuring hearty comfort food.',
    address: '52 Pulaski St, Altmar, NY 13302',
    phone: '(315) 298-3434',
    website: 'https://tailwaterlodge.com',
    image: '/photos/site/tailwater-lodge.webp',
  },
  {
    id: 'delmonicos',
    category: 'restaurant',
    name: 'Delmonico’s Steakhouse',
    description:
      'A traditional Italian steakhouse known for prime cuts and classic hospitality.',
    address: '147 N Genesee St, Utica, NY 13502',
    phone: '(315) 732-2300',
    website: 'https://delmonicositaliansteakhouse.com',
    image: '/photos/site/delmonicos-steakhouse.webp',
  },
  {
    id: 'adirondack-park',
    category: 'activity',
    name: 'Adirondack Park',
    description:
      'Six million acres of protected forest, mountain trailheads, and glacial lakes just beyond our gate.',
    address: '1133 NY-86, Ray Brook, NY 12977',
    phone: '(518) 897-1200',
    image: '/photos/site/adirondack-park.webp',
  },
  {
    id: 'chittenango-falls',
    category: 'activity',
    name: 'Chittenango Falls State Park',
    description:
      'Home to a dramatic 167-foot waterfall framed by gorge trails and scenic footbridges.',
    address: '2300 Rathbun Rd, Cazenovia, NY 13035',
    phone: '(315) 423-3744',
    image: '/photos/site/chittenango-falls.webp',
  },
  {
    id: 'pixley-falls',
    category: 'activity',
    name: 'Pixley Falls State Park',
    description:
      'A peaceful natural park featuring a picturesque 50-foot cascade and quiet forest paths.',
    address: '11401 NY-46, Boonville, NY 13309',
    phone: '(315) 337-4670',
    image: '/photos/site/pixley-falls.webp',
  },
  {
    id: 'delta-lake',
    category: 'activity',
    name: 'Delta Lake State Park',
    description:
      'A scenic lakeside peninsula ideal for swimming, kayaking, and golden-hour walks.',
    address: '8797 NY-46, Rome, NY 13440',
    phone: '(315) 337-4670',
    image: '/photos/site/delta-lake.webp',
  },
  {
    id: 'green-lakes',
    category: 'activity',
    name: 'Green Lakes State Park',
    description:
      'Known for its striking turquoise glacial meromictic lakes and old-growth forest loops.',
    address: '7900 Green Lakes Rd, Fayetteville, NY 13066',
    image: '/photos/site/green-lakes.webp',
  },
];
