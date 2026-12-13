export interface Testimonial {
  name: string;
  initial: string;
  stayLabel: string;
  quote: string;
}

export interface InstagramPost {
  id: string;
  daysAgo: string;
  image: string;
  alt: string;
  mediaType: 'reel' | 'carousel';
  likes: number;
  comments: number;
  caption: string;
  overlayTitle?: string;
  overlaySubtitle?: string;
  overlayLocation?: string;
  url: string;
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

export const INSTAGRAM_PROFILE = {
  name: 'Tàberg Falls',
  handle: '@tabergfalls',
  username: 'tabergfalls',
  url: 'https://www.instagram.com/tabergfalls/',
  avatar: '/photos/taberg-falls-logo.svg',
};

export const INSTAGRAM_POSTS: InstagramPost[] = [
  {
    id: 'ig-1',
    daysAgo: '1 DAYS AGO',
    image: '/photos/site/cta-listing-1.webp',
    alt: 'Floor-to-ceiling mirrored villa windows overlooking the river and forest at Tàberg Falls',
    mediaType: 'reel',
    likes: 16,
    comments: 2,
    caption:
      '👇 Booking Details 📍 Taberg, NY ✨ Six private mirror villas. A river, a creek, and waterfalls right outside your door. We offer: 🪞',
    url: 'https://www.instagram.com/tabergfalls/',
  },
  {
    id: 'ig-2',
    daysAgo: '3 DAYS AGO',
    image: '/photos/the-perch-at-taberg-falls/1.jpg',
    alt: 'Spiral staircase illuminated at dusk leading up to a private rooftop deck at The Perch',
    mediaType: 'reel',
    likes: 53,
    comments: 7,
    caption:
      '👇 Booking Details 📍 Taberg, NY ✨ Six private mirror villas. A river, a creek, and waterfalls right outside your door. We offer: 🪞',
    url: 'https://www.instagram.com/tabergfalls/',
  },
  {
    id: 'ig-3',
    daysAgo: '5 DAYS AGO',
    image: '/photos/the-vista-at-taberg-falls/5.jpg',
    alt: 'Modern wood-lined kitchenette and living sanctuary inside a Tàberg Falls villa',
    mediaType: 'reel',
    likes: 148,
    comments: 32,
    caption:
      '👇 Booking Details 📍 Taberg, NY ✨ Six private mirror villas. A river, a creek, and waterfalls right outside your door. We offer: 🪞',
    url: 'https://www.instagram.com/tabergfalls/',
  },
  {
    id: 'ig-4',
    daysAgo: '6 DAYS AGO',
    image: '/photos/the-cascade-at-taberg-falls/4.jpg',
    alt: 'Mirrored Couples Villa surrounded by trees and glowing warm exterior lighting at Tàberg Falls',
    mediaType: 'carousel',
    likes: 248,
    comments: 21,
    overlayTitle: 'Mirrored Couples Villa',
    overlaySubtitle: 'Waterfalls | River Views | Hot Tub',
    overlayLocation: '2 hrs from Rochester, NY',
    caption:
      '📍 Taberg, NY ✨ Six private mirror villas. A river, a creek, and waterfalls right outside your door. We offer: 🪞 Mirrored glass villa —',
    url: 'https://www.instagram.com/tabergfalls/',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Esterina Spena',
    initial: 'E',
    stayLabel: 'Verified Review',
    quote:
      'This place is by far the most magnificent place to stay .\nYou had a vision that came to fruition.\nJob well done! Absolutely beautiful...\nThe views and every fine detail on the property and in the Villa.\nMy wife and I were especially surprised at the roses and such that were left for us upon arrival for our anniversary.\nI thank you , again for everything!\nVery clean , and well kept.\nGorgeous place, so peaceful and serene.\nTotally worth the drive.',
  },
  {
    name: 'Kathleen Shotwell',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'We had such an amazing time! My husband and I have traveled the world and this experience is definitely in our top three most magical places we have ever been too.\nThe little details made everything even sweeter. Plus it was super clean! The property is very well taken care of too.\nWe will absolutely be back!\n10/10',
  },
  {
    name: 'Mohammad Kasem',
    initial: 'M',
    stayLabel: 'Verified Review',
    quote: '',
  },
  {
    name: 'Jonathan Sherry',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'If you are looking for a fabulous get-a-way, look no further. This property captures serenity in the most extraordinary ways. The hosts are incredible and responsive, and the property itself is built on immaculate attention to detail. My wife and I found Tàberg Falls to be both restorative, and inspiring. There is real beauty in the quiet space of this property. Bring a book, or discover an artistic adventure, and know that a visit here is unlike anything else.',
  },
  {
    name: 'Jessica Johnson',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'My boyfriend and I were in search of a place to get a break from work and we came across Taberg Falls. The location was so beautiful and the room had everything we needed. The team made sure we were satisfied the entire stay. This was a perfect getaway that we needed and was full of peace and tranquility, wouldn’t change a thing. Thank you so much!',
  },
  {
    name: 'Yiming Liu',
    initial: 'Y',
    stayLabel: 'Verified Review',
    quote:
      'Such a great experience! We had fun during our stay, the views were great, and the house welcomed us with great aroma and nice structure. The bedding was comfortable, and the windows were huge and clean. We can walk around and enjoy the nature easily. Definitely will come back if we have time!',
  },
  {
    name: 'Katherine Bolikova',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'Our stay was spectacular start to finish. We felt truly welcomed. The space both indoors and outdoors is designed with the latest technology, thought and love. You can simply feel it anywhere you turn. Between the sound of the mountain river behind the property and the mirror villas that the trees reflected in, the experience was indeed nature immersive. We were lucky to meet the owner Matt, while he was watering the plants on the premises. Even though it was such an advanced getaway experience, you could feel the personal touch in everything. The villas are not large, but the space is designed so well, it has everything you could possibly need.\nIt felt really luxurious. My husband and I kept saying how it could be a perfect spot for a proposal. The space was quiet, serene and so pretty.',
  },
  {
    name: 'Jose Neto',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'We had an amazing stay! The cabin is beautiful, peaceful and the perfect place to disconnect. Everything was spotless, comfortable and thoughtfully prepared.\nIt was so special to be the very first guests. Thank you for such a wonderful experience.. we can’t wait to come back!',
  },
  {
    name: 'Álvaro Figueiró',
    initial: 'Á',
    stayLabel: 'Verified Review',
    quote:
      'Such a beautiful and peaceful place. We were amazed by the property, the views, and all the little details. The photos online are nice, but they honestly don’t do it justice. I’m so glad we got to be one of the first to experience it. You can feel how much care was put into everything. We had an amazing stay and would definitely come back.',
  },
  {
    name: 'Makayla Montes',
    initial: 'M',
    stayLabel: 'Verified Review',
    quote:
      'This was one of the best experiences my boyfriend and I have gotten to experience completely alone. It gave us so much time to just enjoy each others company with no distractions. They even provide a super cute and fun couples game as well that we loved! All of these photos were taken with my camera so we definitely took the time away from our phones but could not pass up on all of the perfect moments to take a picture here!\nThe best romantic and relaxing getaway with your favorite person\n\nSome of my favorite things about the place specifically is the swing by the creek, all of the fireplaces, the beautiful scenery and flowers, the walk path and creek, the hot tub, the beautiful and clean rooms that provide you with a mini stocked fridge (and they even gave my flowers and cupcakes because my birthday was just a few days before!), all of the bathroom necessities you could need and the MOST COMFORTABLE bed I have ever laid on!\n\n10/10 experiences and we can’t wait to go back! Such a special place❤️',
  },
  {
    name: 'Jennyffer Dayane',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'Álvaro and I had an incredible experience at this place! We were warmly welcomed by the owner. Waking up in the morning, opening the door, and hearing the sound of the waterfall and the water was unique. Making coffee, smelling that aroma, and walking around the area while hearing the ocean was another unforgettable experience. Sitting on the rocks, dipping our feet in the water, and simply feeling grateful for life made everything worth it. We had two perfect days in a beautiful, unforgettable place with amazing hospitality. I highly recommend it!',
  },
  {
    name: 'Danna Balan',
    initial: 'D',
    stayLabel: 'Verified Review',
    quote:
      'My husband and I chose Tàberg Falls for our anniversary weekend, and it was the perfect place to celebrate. The scenery is absolutely breathtaking, peaceful, and so relaxing. We loved walking together, enjoying the beautiful waterfalls, and taking in the beauty of nature. It was a memorable experience that made our special weekend even more meaningful. We highly recommend visiting if you’re looking for a quiet, romantic escape. We can’t wait to come back! ❤️',
  },
  {
    name: 'artichokes13',
    initial: 'a',
    stayLabel: 'Verified Review',
    quote:
      "We rented the villa named The Perch with the rooftop deck for 3 nights in celebration of our 26th wedding anniversary! Upon entry, we were greeted with Frank Sinatra♡ playing on the speaker, a beautiful bouquet of roses and a happy anniversary note. (I must say that the villa smelled amazing as well.)\nThis place is remarkably serene. We never left the premises.\nThe grounds are impeccably cared for. We loved all the seating areas and fire pits at our disposal around the water's edge.\nWe loved hearing the river water rolling from our villa inside and out. We spent a lot of our time on the rooftop deck. The outdoor furniture was comfortable. The amenities inside the villa were top tier. The shower felt amazing, and looking out all the windows adds an element of serenity you don't get at home. (I loved the complimentary shower steamers too!)\nI'm a big fan of coffee, and giving us 2 choices of making coffee was great! I used both the pour-over and the Nespresso maker.\nAll of the kitchen items were of excellent quality. We made bacon/egg/cheese bagels for breakfast our first morning, grilled steaks & asparagus and baked potatoes for dinner.\nThe bed was super comfortable with wonderful linens and TONS of pillows! The throw blanket was AH-MAZING, and I looked it up to buy one for my house! The counter stools were comfortable as well, as we sat and ate watching the river.\nIm probably missing something, but if you are reading this far, you won't be disappointed in booking a villa here and go celebrate life!!!",
  },
  {
    name: 'Lindsey Sampo',
    initial: 'L',
    stayLabel: 'Verified Review',
    quote:
      'Our experience at Taberg Falls was absolutely incredible! Every little detail was thought out perfectly—they truly didn’t miss a beat. From the hot tub and shower steam tabs to the Frank Sinatra playing when we arrived, every touch made the experience feel so special and intentional.\nWe weren’t sure if the projector with Netflix was meant to stream onto the ceiling, but that’s exactly what we did, and it was SO cool! The card deck game was another favorite little touch that we really enjoyed.\nAs a couple who has both kids and a dog, we actually really appreciated the adults-only, no-pet policy. It truly allowed us to disconnect from everyday life and focus on each other as a couple, which made the stay feel even more special.\nWe are already talking about coming back in the near future and will absolutely be recommending to our family and friends. Thank you for creating such a beautiful, thoughtful, and unique experience—we can’t wait to come back!',
  },
  {
    name: 'Kevin Baker',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'Lovely experience at this beautiful property. Mirror villas, surrounded by curated, detailed landscaping, waterfalls and river. Pictures will not do justice to Taberg Falls, its spectacular ❤️',
  },
  {
    name: 'ODell Gordon',
    initial: 'O',
    stayLabel: 'Verified Review',
    quote:
      'Amazing experience. We loved this place. Modern Cabin, with secluded views and feeling. All the amenities you could want and need. Grill and fire pit available. Short scenic walk along the river. If grilling prepare your meat, vegetables to reduce carrying seasoning. Pots, pans, utensils available. If you have an electric vehicle, 2 fast charging stations available. Outside the cabin at night, the lights, trees are beautiful!!! We will definitely be back during winter time.',
  },
  {
    name: 'Sherry Zastawny',
    initial: 'S',
    stayLabel: 'Verified Review',
    quote:
      "This was such a beautiful place to enjoy nature...relax..and reset. Everything from the Overlook room we stayed at down to the water was amazing. I can't say enough...but I know I will be a frequent flyer! Just what the soul needed. Thank you for making it so beautiful!!!",
  },
  {
    name: 'Rebecca Moore',
    initial: 'R',
    stayLabel: 'Verified Review',
    quote:
      'We stayed at The Bluff villa which had a private hot tub and private fire pit and felt more secluded from the other villas. In general, this place is top notch! The cabin villas are so luxurious, well-stocked, clean and cozy, and the grounds are beautiful! They really paid attention to every detail with stocking the mini fridge with essentials, having plenty of cookware for us to prepare a meal, plus providing toiletries in our bathroom, just in case! Any additional requests we had were fulfilled within the hour of emailing them. It felt like our own private oasis. When we arrived, we walked in to Frank Sinatra playing on the radio - such a great welcome experience. The grounds have common gathering areas with so many other firepits and a little 2-person egg swing as well as paths to walk along the river. There are some great hikes in the area too. We did Pixley state park with the waterfall. Would highly recommend the 30 minute drive there through the countryside.\nMany thanks! We are definitely recommending this place to our friends and family, and would love to come back again!',
  },
  {
    name: 'Jeanne Sedgwick',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'Taberg falls was magical! There was nothing missing, every detail was spot on! Peaceful and relaxing stay!',
  },
  {
    name: 'Sophia Levasseur',
    initial: 'S',
    stayLabel: 'Verified Review',
    quote:
      'A great place for anyone who is looking to spend some quiet time, get away from the business of life. I had a great time and looking forward to visiting soon.',
  },
  {
    name: 'Angie Champion',
    initial: 'A',
    stayLabel: 'Verified Review',
    quote:
      'Amazing venue with extra special touches that made it more enjoyable. Highly recommend for a wonderful romantic weekend getaway!',
  },
  {
    name: 'Rich K',
    initial: 'R',
    stayLabel: 'Verified Review',
    quote:
      'A beautiful property with a peaceful river passing through. Each mirrored cabin has their own characteristics - we stayed at the Vista, with a nice view of the river and a hot tub.\nCheck in was smooth with all of the lockbox details and wifi info provided on the day of the check in. Prior to our visit, we were given upgrade options including early check in, late check out, and a guidebook for the local area.\nFully stocked bathroom and kitchen with so many thoughtful amenities. Excellent communication with hosts in any questions or requests.\nWe were greeted by Frank Sinatra playing on the speakers as entered the cabin for the first time. We fully enjoyed our stay and time at Taberg Falls and can’t wait to come back again!\nThank you so much for having us!',
  },
  {
    name: 'Chelsea Bolmer',
    initial: 'C',
    stayLabel: 'Verified Review',
    quote:
      'Tàberg Falls is a wonderful escape from reality. The villa was super clean and cozy, making it extremely hard to leave. The attention to detail starting at their website to the thoughtful reminders leading up to the experience to the villa itself made everything so easy. The hot tub o relooking the river was also a nice perk. We will definitely be back!',
  },
  {
    name: 'Daniel Frisina',
    initial: 'D',
    stayLabel: 'Verified Review',
    quote:
      'We stayed at The Cascade villa at Tàberg Falls for a couple days immediately following our wedding. It served, more or less, as a “mini moon” for us. It allowed us the alone time to continue the “high” from the wedding and allowed us a time of reflection. From the moment we arrived, until the day we left, we have nothing but gratitude for the staff there. They went above and beyond to make sure our stay was nothing but first class. I purchased the “romantic package” and it proved to be a great decision. Everything that was described was as advertised. We already have discussed booking another weekend there again (possibly for our anniversary!)',
  },
  {
    name: 'Joe C',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'Surprised my wife with a secret getaway to the Taberg Falls Villas. We stayed in The Bluff. We were both blown away. You would not expect this little gem tucked away here. Its an absolutely beautiful, peaceful escape. The villa was immaculate, with all the comforts you need for a quiet getaway. The communication with the team was prompt and attentive. We definitely want to come back in the future, and would highly recommend it to all!',
  },
  {
    name: 'John Fago',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote:
      'Wonderful stay, peaceful setting. The mirrored cabin was very modern and comfortable. The attention to detail was fantastic inside the cabin (room scent, coffee and tea, mints, music) as well as outside (hot tub, camp fire, grill). The setting was peaceful and intentional on the bank of the water and under a beautiful canopy of trees - just perfect for relaxing and reflecting. The grounds were well manicured and included plenty of areas to sit and enjoy a fire and cup of coffee.',
  },
  {
    name: 'Laura Villanti',
    initial: 'L',
    stayLabel: 'Verified Review',
    quote:
      'We absolutely loved our weekend at Taberg Falls. Beyond our expectations. A perfect retreat and reset in nature. Check it out!! ⭐️⭐️⭐️⭐️⭐️',
  },
  {
    name: 'Chris Gouveia',
    initial: 'C',
    stayLabel: 'Verified Review',
    quote:
      'My husband and I and we chose Taberg Falls to celebrate our wedding anniversary. It turned out to be such a special and memorable experience for us.\nFrom the very beginning, the team was incredibly helpful throughout the booking process and with all the questions we had before our stay.\nWhen we arrived at the cabin, we were welcomed with such a wonderful and unexpected surprise. I won’t share the details because I think everyone deserves to experience that special moment for themselves, just go and enjoy the surprise! You won’t regret it.\nWe stayed in the Vista cabin, and it was absolutely beautiful, cozy, and romantic, the perfect setting for our anniversary. Falling asleep to the sound of the waterfall was definitely one of the highlights of our stay.\nThank you to the entire Taberg Falls team for making our anniversary getaway so special. We truly loved our stay and are already looking forward to coming back!',
  },
  {
    name: 'Troy Yates',
    initial: 'T',
    stayLabel: 'Verified Review',
    quote:
      'We spent 2 nights at Taberg Falls. Everything about the stay was outstanding.\nBooking through the website Tabergfalls.com is no problem. The sight is informative and easy to navigate. Once booked the Team will be in contact with you and provide coordinating instructions for your stay. If you want privacy and quiet, book a stay at TabergFalls.\nEach villa has amazing views and access to the river via a private, well maintained foot path. The property is beautifully landscaped and accented with lighting.\nThe attention to detail from check in, the property, appliances, firewood, etc means all you need to do is book a stay and show up and enjoy.\nI’m would recommend this to anyone looking for peaceful, quiet experience in a beautiful natural setting.',
  },
  {
    name: 'Rich Bennett',
    initial: 'R',
    stayLabel: 'Verified Review',
    quote:
      'Every bit the pause, reconnect, and restore opportunity as advertised. As if waking up in a treehouse with the East Branch Fish Creek offering the soundtrack. Excellent amenities with a wonderful welcome. Stretched out on the rooftop sitting area sweeps your own world into place.',
  },
  {
    name: 'Christine Jonkoski',
    initial: 'C',
    stayLabel: 'Verified Review',
    quote:
      'Taberg falls is an amazing couples getaway, the team here has thought of everything and are extremely accessible for any needs. The cabins all sit facing the water. There is a walking path with seating areas and fire pits to view the falls. It’s a great place to get away and absolutely relax! Highly recommend',
  },
  {
    name: 'Ashley Cramer',
    initial: 'A',
    stayLabel: 'Verified Review',
    quote:
      'This place is a perfect getaway to get away from the loud noise of our world. Everything about the area, the villa, the accommodations they provide and the beautiful views of the nature surrounding the villa is pure perfection. This is a masterpiece!',
  },
  {
    name: 'Kristin',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'Such a beautiful place!!!! Great to just unwind and relax. Loved listening to the water. Cabin is adorable cozy. Loved my flowers, note and music playing on arrival. Will definitely be back!',
  },
  {
    name: 'Kathleen C. Anderson',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'This place is a little slice of heaven! We stayed in the Vista. Every is so thoughtfully curated. The accomodatuons are not spacious but they never felt small either. The amenities are thoughtfully curated. There is a beautiful row of fire pits along a creek bed that offer both gas and wood options depending on your preference. (I found it to be the perfect spot for an early morning cup of coffee.) The villas are located in Taberg but remarkably once you arrive you feel like you are in a secluded enclave. It is the perfect spot for a romantic getaway.',
  },
  {
    name: 'Kaitlin Patullo',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'This exceeded all expectations!! Absolutely wonderful stay! From the set up of the interior to the surrounding area, everything was so well thought out and created so you can truly feel at peace and relaxed. We will add this to our list to come back to again!',
  },
  {
    name: 'Vállery Gomes',
    initial: 'V',
    stayLabel: 'Verified Review',
    quote:
      'Absolutely one of the most beautiful and memorable stays I’ve ever had! 🤍\nI’ve stayed at many cabins and unique properties before, but Taberg Falls was truly a different experience. From the moment we arrived, every little detail made the stay feel so special and thoughtfully prepared.\nThe property is absolutely beautiful, peaceful, cozy, and surrounded by nature. It was the perfect place to disconnect, slow down, and enjoy every moment. We came to celebrate a special occasion, and I honestly couldn’t have chosen a better place.\nThank you so much for the hospitality and for creating such a unique experience. We left with the most beautiful memories and are already looking forward to coming back!\n100% recommend Taberg Falls to anyone looking for a peaceful and unforgettable getaway. ✨🤍',
  },
  {
    name: 'K Al',
    initial: 'K',
    stayLabel: 'Verified Review',
    quote:
      'I had a wonderful time. The villa and surrounding area was beautiful and peaceful. Everything was so clean and the amenities and service provided was top notch. I will definitely return to Taberg Falls.',
  },
  {
    name: 'Laurie Ferguson',
    initial: 'L',
    stayLabel: 'Verified Review',
    quote:
      'We stayed at “The Bluff”. We walked in and it was so inviting. Every detail was carefully thought of! Beautifully decorated and cozy! Out two night stay here was relaxing and quiet! Everything we were hoping for to get away from our hectic every day life! We will definitely go there again and would highly recommend Taberg Falls to any couple that just needs to take a little time together!\nKudos to the team!',
  },
  {
    name: 'Rochell Hudson',
    initial: 'R',
    stayLabel: 'Verified Review',
    quote:
      'Absolutely enjoyed our weekend getaway here. The villas are perfect for relaxation and coziness. The water falls give it that perfect nature touch. It was worth our 4hr commute and we did not regret a second. In addition, the host kept in communication from start to finish. Looking for a week or weekend relaxing getaway this is your place.',
  },
  {
    name: 'Jeff',
    initial: 'J',
    stayLabel: 'Verified Review',
    quote: '',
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
