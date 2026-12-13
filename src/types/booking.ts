export type VillaSlug =
  | 'the-vista-at-taberg-falls'
  | 'the-cascade-at-taberg-falls'
  | 'the-overlook-at-taberg-falls'
  | 'the-perch-at-taberg-falls'
  | 'the-canopy-at-taberg-falls'
  | 'the-bluff-at-taberg-falls';

export type AddonId =
  | 'firewood-bundle'
  | 'late-checkout'
  | 'celebration-champagne'
  | 'adirondack-breakfast'
  | 'private-stargazing-kit'
  | 'early-checkin';

export interface Villa {
  slug: VillaSlug;
  name: string;
  shortName: string;
  vantageLabel: string;
  description: string;
  capacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  basePrice: number;
  cleaningFee: number;
  minNights: number;
  city: string;
  state: string;
  checkInTime: number;
  checkOutTime: number;
  hasHotTub: boolean;
  isTreehouse: boolean;
  hasFirePit: boolean;
  hasEvCharger: boolean;
  featuredAmenities: string[];
  amenities: string[];
  highlights: string[];
  images: string[];
}

export interface StayAddon {
  id: AddonId;
  name: string;
  price: number;
  description: string;
}

export interface AvailabilityBlock {
  id: string;
  reservationId: string;
  guestUid: string;
  villaSlug: VillaSlug;
  checkIn: string;
  checkOut: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  source?: 'guest_booking' | 'manual_hold';
  note?: string;
}

export type PaymentMethod = 'card' | 'apple_pay' | 'google_pay' | 'bank_transfer';

export type PaymentPlan = 'full' | 'split_50_50';

export type ReservationStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled';

export interface Reservation {
  id: string;
  guestUid: string;
  confirmationCode: string;
  villaSlug: VillaSlug;
  villaName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  addons: AddonId[];
  nightlyRate: number;
  addonsTotal: number;
  taxAmount: number;
  securityDeposit: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentPlan: PaymentPlan;
  paymentSummary: string;
  amountPaidNow: number;
  balanceDue: number;
  status: ReservationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type VillaFilterCategory = 'all' | VillaSlug;
