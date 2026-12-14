import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
  Smartphone,
} from './Icons';
import { SECURITY_DEPOSIT_HOLD } from '../data/villas';
import { PaymentMethod, PaymentPlan, Villa } from '../types/booking';
import {
  formatCurrencyExact,
  formatDisplayDate,
} from '../utils/dates';

const HEAR_ABOUT_OPTIONS = [
  'Social media',
  'Google, ChatGPT or Gemini',
  'Airbnb, Vrbo or Booking.com',
  'Friend or family',
  'Press, podcast or an event',
  'Other',
];

const COUNTRY_OPTIONS = [
  'United States',
  'Philippines',
  'Canada',
  'United Kingdom',
  'Australia',
  'Germany',
  'France',
  'Singapore',
];

interface CheckoutViewProps {
  villa: Villa;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  averageNightlyRate: number;
  accommodationSubtotal: number;
  otherFees: number;
  occupancyTax: number;
  salesTax: number;
  totalAmount: number;
  amountPaidNow: number;
  balanceDue: number;
  balanceDueDate: string;
  splitEligible: boolean;
  effectivePaymentPlan: PaymentPlan;
  onChangePaymentPlan: (plan: PaymentPlan) => void;
  firstName: string;
  lastName: string;
  onFirstNameChange: (val: string) => void;
  onLastNameChange: (val: string) => void;
  guestEmail: string;
  onGuestEmailChange: (val: string) => void;
  guestPhone: string;
  onGuestPhoneChange: (val: string) => void;
  smsUpdatesOptIn: boolean;
  onSmsUpdatesOptInChange: (val: boolean) => void;
  specialRequests: string;
  onSpecialRequestsChange: (val: string) => void;
  hearAboutUs: string;
  onHearAboutUsChange: (val: string) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cardNumber: string;
  onCardNumberChange: (val: string) => void;
  cardExpiry: string;
  onCardExpiryChange: (val: string) => void;
  cardCvc: string;
  onCardCvcChange: (val: string) => void;
  billingCountry: string;
  onBillingCountryChange: (val: string) => void;
  billingZip: string;
  onBillingZipChange: (val: string) => void;
  walletCard: string;
  onWalletCardChange: (val: string) => void;
  bankName: string;
  onBankNameChange: (val: string) => void;
  promoCodeInput: string;
  onPromoCodeInputChange: (val: string) => void;
  promoMessage: string;
  promoAppliedDiscount: number;
  onApplyPromoCode: () => void;
  onFillTestCard: () => void;
  isUserSignedIn: boolean;
  authLoading: boolean;
  googleSignInError: string;
  onGoogleSignIn: () => void;
  submitting: boolean;
  errorMessage: string;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const CardBrandBadges: React.FC = () => (
  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
    {/* Mastercard */}
    <span className="inline-flex items-center justify-center w-7 h-[18px] rounded-[3px] bg-[#1A1F24] px-0.5">
      <span className="w-2.5 h-2.5 rounded-full bg-[#EB001B] -mr-1 opacity-95" />
      <span className="w-2.5 h-2.5 rounded-full bg-[#F79E1B] opacity-90" />
    </span>
    {/* Visa */}
    <span className="inline-flex items-center justify-center w-7 h-[18px] rounded-[3px] bg-[#1A1F71] text-white text-[8px] font-bold tracking-tighter">
      VISA
    </span>
    {/* Amex */}
    <span className="inline-flex items-center justify-center w-7 h-[18px] rounded-[3px] bg-[#2E77BC] text-white text-[7px] font-bold tracking-tighter">
      AMEX
    </span>
    {/* Discover */}
    <span className="inline-flex items-center justify-center px-1 h-[18px] rounded-[3px] border border-[#DCD6CC] bg-white text-[#1A1F24] text-[6.5px] font-bold tracking-tight">
      DISCOVER
    </span>
  </div>
);

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  villa,
  checkIn,
  checkOut,
  nights,
  guests,
  averageNightlyRate,
  accommodationSubtotal,
  otherFees,
  occupancyTax,
  salesTax,
  totalAmount,
  amountPaidNow,
  balanceDue,
  balanceDueDate,
  splitEligible,
  effectivePaymentPlan,
  onChangePaymentPlan,
  firstName,
  lastName,
  onFirstNameChange,
  onLastNameChange,
  guestEmail,
  onGuestEmailChange,
  guestPhone,
  onGuestPhoneChange,
  smsUpdatesOptIn,
  onSmsUpdatesOptInChange,
  specialRequests,
  onSpecialRequestsChange,
  hearAboutUs,
  onHearAboutUsChange,
  paymentMethod,
  onPaymentMethodChange,
  cardNumber,
  onCardNumberChange,
  cardExpiry,
  onCardExpiryChange,
  cardCvc,
  onCardCvcChange,
  billingCountry,
  onBillingCountryChange,
  billingZip,
  onBillingZipChange,
  walletCard,
  onWalletCardChange,
  bankName,
  onBankNameChange,
  promoCodeInput,
  onPromoCodeInputChange,
  promoMessage,
  promoAppliedDiscount,
  onApplyPromoCode,
  onFillTestCard,
  isUserSignedIn,
  authLoading,
  googleSignInError,
  onGoogleSignIn,
  submitting,
  errorMessage,
  onBack,
  onSubmit,
}) => {
  const [saveWithLink, setSaveWithLink] = useState<boolean>(true);
  const [linkEmail, setLinkEmail] = useState<string>('');
  const [linkPhone, setLinkPhone] = useState<string>('');
  const [linkName, setLinkName] = useState<string>('');

  const finalTotal = Math.max(0, Number((totalAmount - promoAppliedDiscount).toFixed(2)));
  const finalAmountDueToday =
    effectivePaymentPlan === 'split_50_50'
      ? Number((finalTotal * 0.5).toFixed(2))
      : finalTotal;

  return (
    <div className="bg-[#FAF8F5] text-[#1D241C] min-h-full">
      {/* Top Minimal Checkout Header matching tabergfalls.com/checkout */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8E2D9]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm text-[#4A5048] hover:text-[#1D241C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full border border-[#1D241C]/20 bg-[#151A14] flex items-center justify-center p-1">
              <img
                src="/photos/taberg-falls-logo.svg"
                alt="Tàberg Falls"
                className="w-full h-full object-contain"
              />
            </span>
            <span className="font-display text-sm sm:text-base tracking-[0.2em] uppercase text-[#1D241C]">
              TÀBERG FALLS
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#6B7068]">
            <Lock className="w-3.5 h-3.5" />
            <span>Secure</span>
          </div>
        </div>
      </header>

      {/* Main 2-Column Checkout Container */}
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <form
          onSubmit={onSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
        >
          {/* RIGHT SUMMARY CARD (Appears at top on mobile, sticky right column on lg+) */}
          <aside className="lg:col-span-5 lg:order-2 lg:sticky lg:top-24">
            <div className="bg-white border border-[#E6E0D6] rounded-2xl shadow-sm overflow-hidden">
              {/* Villa Thumbnail + Title */}
              <div className="p-5 flex items-center gap-3.5">
                <img
                  src={villa.images[0]}
                  alt={villa.name}
                  className="w-14 h-14 rounded-lg object-cover shrink-0 bg-[#E6E0D6]"
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7A756C]">
                    Villa
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-normal text-[#1D241C] leading-snug truncate">
                    {villa.name}
                  </h2>
                  <div className="text-xs text-[#6B665E]">
                    {villa.city}, {villa.state}
                  </div>
                </div>
              </div>

              {/* Tinted 3-Column Trip Bar */}
              <div className="bg-[#F7F4EC] border-y border-[#EAE4D9] px-4 py-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A756C]">
                    Check-in
                  </div>
                  <div className="text-xs sm:text-[13px] font-medium text-[#1D241C] mt-0.5 tabular-nums">
                    {formatDisplayDate(checkIn)}
                  </div>
                </div>
                <div className="border-x border-[#E4DDD0]">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A756C]">
                    Check-out
                  </div>
                  <div className="text-xs sm:text-[13px] font-medium text-[#1D241C] mt-0.5 tabular-nums">
                    {formatDisplayDate(checkOut)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A756C]">
                    Guests
                  </div>
                  <div className="text-xs sm:text-[13px] font-medium text-[#1D241C] mt-0.5 tabular-nums">
                    {guests}
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Price Breakdown */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C5850]">
                    Price Breakdown
                  </div>
                  <div className="space-y-2 text-sm text-[#4A4E48]">
                    <div className="flex justify-between">
                      <span>
                        {formatCurrencyExact(averageNightlyRate)} × {nights} nights
                      </span>
                      <span className="tabular-nums text-[#1D241C]">
                        {formatCurrencyExact(accommodationSubtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Other fees</span>
                      <span className="tabular-nums text-[#1D241C]">
                        {formatCurrencyExact(otherFees)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Occupancy tax</span>
                      <span className="tabular-nums text-[#1D241C]">
                        {formatCurrencyExact(occupancyTax)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Sales tax</span>
                      <span className="tabular-nums text-[#1D241C]">
                        {formatCurrencyExact(salesTax)}
                      </span>
                    </div>
                    {promoAppliedDiscount > 0 && (
                      <div className="flex justify-between text-[#3E6B48]">
                        <span>Promo discount</span>
                        <span className="tabular-nums">
                          -{formatCurrencyExact(promoAppliedDiscount)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#ECE7DE] flex justify-between items-baseline text-base font-semibold text-[#1D241C]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatCurrencyExact(finalTotal)}</span>
                  </div>
                </div>

                {/* Promo Code Input */}
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCodeInput}
                      onChange={(e) => onPromoCodeInputChange(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onApplyPromoCode();
                        }
                      }}
                      placeholder="Promo code"
                      aria-label="Promo code"
                      autoCapitalize="characters"
                      spellCheck={false}
                      className="flex-1 min-w-0 px-3.5 py-2 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#9A948A]"
                    />
                    <button
                      type="button"
                      onClick={onApplyPromoCode}
                      className="px-4 py-2 border border-[#DCD6CC] rounded-lg text-sm font-medium text-[#5C5850] bg-white hover:bg-[#F7F4EC] transition-colors shrink-0 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && (
                    <p
                      className={`mt-1.5 text-xs ${
                        promoAppliedDiscount > 0 ? 'text-[#3E6B48]' : 'text-[#A64838]'
                      }`}
                    >
                      {promoMessage}
                    </p>
                  )}
                </div>

                {/* Payment Schedule Summary */}
                <div className="pt-4 border-t border-[#ECE7DE] space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C5850]">
                    Payment Schedule
                  </div>
                  <div className="flex justify-between text-sm font-medium text-[#1D241C]">
                    <span>
                      {effectivePaymentPlan === 'split_50_50'
                        ? 'Due today (50% deposit)'
                        : 'Due today (full amount)'}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {formatCurrencyExact(finalAmountDueToday)}
                    </span>
                  </div>
                  {effectivePaymentPlan === 'split_50_50' && balanceDue > 0 && balanceDueDate ? (
                    <p className="text-xs text-[#6B665E] leading-relaxed">
                      Remaining{' '}
                      <span className="font-medium text-[#1D241C] tabular-nums">
                        {formatCurrencyExact(finalTotal - finalAmountDueToday)}
                      </span>{' '}
                      automatically billed on {formatDisplayDate(balanceDueDate)} (30 days before check-in).
                    </p>
                  ) : (
                    <p className="text-xs text-[#6B665E] leading-relaxed">
                      {splitEligible
                        ? 'Full reservation balance paid today.'
                        : 'Check-in is within 30 days, so the full amount is due at booking.'}
                    </p>
                  )}

                  <div className="pt-3 border-t border-[#ECE7DE] text-xs text-[#6B665E] leading-relaxed">
                    Plus a refundable ${SECURITY_DEPOSIT_HOLD} security deposit, requested separately before arrival (not included in the total above). Released 5–7 business days after checkout.
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* LEFT CHECKOUT FORM COLUMN */}
          <div className="lg:col-span-7 lg:order-1 space-y-8">
            {/* 1. Contact Information */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-normal text-[#1D241C]">
                  Contact information
                </h2>
                {!isUserSignedIn && (
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={authLoading || submitting}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F7F8FA] text-[#1F1F1F] border border-[#747775] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
                  >
                    <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
                  </button>
                )}
              </div>
              {!isUserSignedIn && googleSignInError && (
                <p role="alert" className="text-xs font-medium text-[#8C2B1D] bg-[#FCECE9] border border-[#E4A99F] rounded-xl p-3.5">
                  {googleSignInError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                    First name <span className="text-[#A64838]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={1}
                    maxLength={50}
                    value={firstName}
                    onChange={(e) => onFirstNameChange(e.target.value)}
                    placeholder="Jane"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                    Last name <span className="text-[#A64838]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={1}
                    maxLength={50}
                    value={lastName}
                    onChange={(e) => onLastNameChange(e.target.value)}
                    placeholder="Smith"
                    className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                  Email address <span className="text-[#A64838]">*</span>
                </label>
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={guestEmail}
                  onChange={(e) => onGuestEmailChange(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                  Phone number <span className="text-[#A64838]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  minLength={7}
                  maxLength={30}
                  value={guestPhone}
                  onChange={(e) => onGuestPhoneChange(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                />
              </div>

              <label className="flex items-start gap-3 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsUpdatesOptIn}
                  onChange={(e) => onSmsUpdatesOptInChange(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#CFC8BC] accent-[#5B6D55] shrink-0"
                />
                <span className="text-xs text-[#6B665E] leading-relaxed">
                  I would like to receive updates by text message from Tàberg Falls. We will be sending booking reminders and service related updates. Message frequency varies. Message and data rates may apply. Text HELP for help. You can opt out at any time by replying STOP.
                </span>
              </label>
            </section>

            {/* 2. Trip Details */}
            <section className="pt-7 border-t border-[#E6E0D6] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-normal text-[#1D241C]">
                  Trip details
                </h2>
                <button
                  type="button"
                  onClick={onBack}
                  className="text-xs font-medium text-[#5B6D55] underline underline-offset-4 hover:text-[#1D241C] cursor-pointer"
                >
                  Edit dates
                </button>
              </div>
              <div className="bg-white border border-[#DCD6CC] rounded-xl divide-y divide-[#ECE7DE] text-sm">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6B665E]">Check-in</span>
                  <span className="font-medium text-[#1D241C] tabular-nums">
                    {formatDisplayDate(checkIn)}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6B665E]">Check-out</span>
                  <span className="font-medium text-[#1D241C] tabular-nums">
                    {formatDisplayDate(checkOut)}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6B665E]">Guests</span>
                  <span className="font-medium text-[#1D241C]">
                    {guests} {guests === 1 ? 'Adult' : 'Adults'}
                  </span>
                </div>
              </div>
            </section>

            {/* 3. Special Requests */}
            <section className="pt-7 border-t border-[#E6E0D6] space-y-3">
              <div>
                <h2 className="font-display text-2xl font-normal text-[#1D241C]">
                  Special requests
                </h2>
                <p className="text-xs text-[#6B665E] mt-1">
                  Optional: early check-in, celebrations, dietary needs...
                </p>
              </div>
              <textarea
                rows={3}
                maxLength={420}
                value={specialRequests}
                onChange={(e) => onSpecialRequestsChange(e.target.value)}
                placeholder="Let us know anything that would make your stay special"
                className="w-full px-3.5 py-3 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-xl focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94] resize-y"
              />
            </section>

            {/* 4. How Did You Hear About Us? */}
            <section className="pt-7 border-t border-[#E6E0D6] space-y-3.5">
              <div>
                <h2 className="font-display text-2xl font-normal text-[#1D241C]">
                  How did you hear about us?
                </h2>
                <p className="text-xs text-[#6B665E] mt-1">
                  Optional — it helps us know where to say hello.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {HEAR_ABOUT_OPTIONS.map((opt) => {
                  const selected = hearAboutUs === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onHearAboutUsChange(selected ? '' : opt)}
                      className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#5B6D55] text-white border-[#5B6D55]'
                          : 'bg-white text-[#2C332B] border-[#CFC8BC] hover:border-[#5B6D55]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 5. Payment Details */}
            <section className="pt-7 border-t border-[#E6E0D6] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-normal text-[#1D241C] inline-flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#4A5048]" />
                  <span>Payment details</span>
                </h2>
                {splitEligible && (
                  <div className="inline-flex items-center gap-1 bg-[#EFEAE0] p-1 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => onChangePaymentPlan('full')}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        effectivePaymentPlan === 'full'
                          ? 'bg-white text-[#1D241C] font-medium shadow-xs'
                          : 'text-[#6B665E] hover:text-[#1D241C]'
                      }`}
                    >
                      Pay Full
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangePaymentPlan('split_50_50')}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        effectivePaymentPlan === 'split_50_50'
                          ? 'bg-white text-[#1D241C] font-medium shadow-xs'
                          : 'text-[#6B665E] hover:text-[#1D241C]'
                      }`}
                    >
                      50% Deposit
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#DCD6CC] rounded-2xl p-4 sm:p-6 space-y-5">
                {/* Due Today Box */}
                <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[#1D241C]">
                      {effectivePaymentPlan === 'split_50_50'
                        ? 'Due today: 50% deposit'
                        : 'Due today: full amount'}
                    </div>
                    <div className="text-xs text-[#6B665E] mt-0.5">
                      {effectivePaymentPlan === 'split_50_50' && balanceDueDate
                        ? `Remaining balance scheduled ${formatDisplayDate(balanceDueDate)}.`
                        : splitEligible
                        ? 'Your full stay balance is paid today.'
                        : 'Check-in is within 30 days, so your stay is paid in full today.'}
                    </div>
                  </div>
                  <div className="text-base sm:text-lg font-semibold text-[#1D241C] tabular-nums shrink-0">
                    {formatCurrencyExact(finalAmountDueToday)}
                  </div>
                </div>

                {/* Method Selector Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'card' as const, label: 'Card', icon: CreditCard },
                    { id: 'apple_pay' as const, label: 'Apple Pay', icon: Smartphone },
                    { id: 'google_pay' as const, label: 'Google Pay', icon: Smartphone },
                    { id: 'bank_transfer' as const, label: 'Bank (ACH)', icon: Landmark },
                  ].map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onPaymentMethodChange(m.id)}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'border-[#5B6D55] bg-[#F2F5F0] text-[#1D241C]'
                            : 'border-[#E2DDD4] bg-white text-[#5C5850] hover:bg-[#FAF8F4]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Card Checkout Form (Link Styled) */}
                {paymentMethod === 'card' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D241C]">
                        <Lock className="w-3.5 h-3.5 text-[#00A859]" />
                        <span>Secure, fast checkout with Link</span>
                        <ChevronDown className="w-3.5 h-3.5 text-[#6B665E]" />
                      </div>
                      <button
                        type="button"
                        onClick={onFillTestCard}
                        className="text-xs font-medium text-[#5B6D55] hover:text-[#1D241C] underline underline-offset-2 cursor-pointer"
                      >
                        Use Test Card
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                        Card number
                      </label>
                      <div className="flex items-center gap-2 px-3.5 py-2.5 bg-white border border-[#DCD6CC] rounded-lg focus-within:border-[#5B6D55]">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={cardNumber}
                          onChange={(e) => onCardNumberChange(e.target.value)}
                          placeholder="1234 1234 1234 1234"
                          className="flex-1 min-w-0 text-sm text-[#1D241C] tabular-nums focus:outline-none placeholder:text-[#A39E94]"
                        />
                        <CardBrandBadges />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                          Expiration date
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          value={cardExpiry}
                          onChange={(e) => onCardExpiryChange(e.target.value)}
                          placeholder="MM / YY"
                          className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                          Security code
                        </label>
                        <div className="flex items-center px-3.5 py-2.5 bg-white border border-[#DCD6CC] rounded-lg focus-within:border-[#5B6D55]">
                          <input
                            type="password"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvc}
                            onChange={(e) => onCardCvcChange(e.target.value)}
                            placeholder="CVC"
                            className="flex-1 min-w-0 text-sm tabular-nums text-[#1D241C] focus:outline-none placeholder:text-[#A39E94]"
                          />
                          <CreditCard className="w-4 h-4 text-[#9A948A] shrink-0" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                          Country
                        </label>
                        <select
                          value={billingCountry}
                          onChange={(e) => onBillingCountryChange(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] cursor-pointer"
                        >
                          {COUNTRY_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#3A3F38] mb-1.5">
                          ZIP / Postal code
                        </label>
                        <input
                          type="text"
                          autoComplete="postal-code"
                          maxLength={12}
                          value={billingZip}
                          onChange={(e) => onBillingZipChange(e.target.value)}
                          placeholder="13471"
                          className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-[#6B665E] leading-relaxed">
                      By confirming your payment, you allow Tàberg Falls to charge you for this payment and future payments in accordance with their terms.
                    </p>

                    {/* Optional Link Save Info Card matching Screenshot */}
                    <div className="border border-[#E5DFD5] rounded-xl p-4 space-y-3 bg-[#FCFBF9]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded bg-[#EFEAE0] text-[#5C5850] mb-1">
                            Optional
                          </span>
                          <div className="text-sm font-medium text-[#1D241C]">
                            Save my information for faster checkout
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSaveWithLink((prev) => !prev)}
                          aria-pressed={saveWithLink}
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            saveWithLink
                              ? 'bg-[#00A859] border-[#00A859] text-white'
                              : 'bg-white border-[#CFC8BC]'
                          }`}
                        >
                          {saveWithLink && <Check className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {saveWithLink && (
                        <div className="space-y-3 pt-1">
                          <div>
                            <label className="block text-xs font-medium text-[#3A3F38] mb-1">
                              Email
                            </label>
                            <input
                              type="email"
                              value={linkEmail || guestEmail}
                              onChange={(e) => setLinkEmail(e.target.value)}
                              placeholder="you@example.com"
                              className="w-full px-3.5 py-2 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#3A3F38] mb-1">
                              Mobile number
                            </label>
                            <input
                              type="tel"
                              value={linkPhone || guestPhone}
                              onChange={(e) => setLinkPhone(e.target.value)}
                              placeholder="(201) 555-0123"
                              className="w-full px-3.5 py-2 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-[#3A3F38] mb-1">
                              Full name
                            </label>
                            <input
                              type="text"
                              value={
                                linkName ||
                                [firstName, lastName].filter(Boolean).join(' ')
                              }
                              onChange={(e) => setLinkName(e.target.value)}
                              placeholder="First and last name"
                              className="w-full px-3.5 py-2 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55] placeholder:text-[#A39E94]"
                            />
                          </div>
                        </div>
                      )}

                      <p className="text-[11px] text-[#6B665E] leading-relaxed">
                        <span className="font-semibold text-[#1D241C]">link</span> · By providing phone number and email, you agree to create an account subject to Link&apos;s Terms and Privacy Policy.
                      </p>
                    </div>
                  </div>
                )}

                {/* Wallet Methods (Apple Pay / Google Pay) */}
                {(paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') && (
                  <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1D241C]">
                        {paymentMethod === 'apple_pay' ? 'Apple Pay Wallet' : 'Google Pay Wallet'}
                      </span>
                      <span className="text-[#008A48] font-medium">Ready to authorize</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {['Visa •••• 4821', 'Mastercard •••• 9014'].map((cardOpt) => (
                        <button
                          key={cardOpt}
                          type="button"
                          onClick={() => onWalletCardChange(cardOpt)}
                          className={`px-3 py-2.5 rounded-lg border text-xs tabular-nums text-left transition-colors cursor-pointer ${
                            walletCard === cardOpt
                              ? 'border-[#5B6D55] bg-white text-[#1D241C] font-medium'
                              : 'border-[#E2DDD4] bg-white/60 text-[#6B665E]'
                          }`}
                        >
                          {cardOpt}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#6B665E]">
                      {paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'} will authorize{' '}
                      <span className="font-semibold text-[#1D241C] tabular-nums">
                        {formatCurrencyExact(finalAmountDueToday)}
                      </span>{' '}
                      using {walletCard} when you submit below.
                    </p>
                  </div>
                )}

                {/* Bank ACH Method */}
                {paymentMethod === 'bank_transfer' && (
                  <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-xl p-4 space-y-3">
                    <label className="block text-xs font-medium text-[#3A3F38]">
                      Select or enter your bank institution
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Chase', 'Bank of America', 'Wells Fargo', 'Citi'].map((bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => onBankNameChange(bank)}
                          className={`px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            bankName === bank
                              ? 'border-[#5B6D55] bg-white text-[#1D241C] font-medium'
                              : 'border-[#E2DDD4] bg-white text-[#5C5850]'
                          }`}
                        >
                          {bank}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      maxLength={42}
                      value={bankName}
                      onChange={(e) => onBankNameChange(e.target.value)}
                      placeholder="e.g. Chase, Bank of America, Citi"
                      className="w-full px-3.5 py-2.5 text-sm bg-white text-[#1D241C] border border-[#DCD6CC] rounded-lg focus:outline-none focus:border-[#5B6D55]"
                    />
                    <p className="text-xs text-[#6B665E]">
                      Direct ACH bank authorization with zero card surcharges.
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* 6. Policy Information Cards */}
            <section className="space-y-3">
              <div className="bg-[#F4EFE6] border border-[#E6DFD2] rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-[#4A5048] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-[#1D241C]">Cancellation policy</div>
                  <p className="text-xs text-[#5C5850] leading-relaxed mt-1">
                    Cancel 30 or more days before check-in for a full refund, or 14 to 29 days before for 50% of the total stay price. Within 14 days of check-in the booking is non-refundable.
                  </p>
                </div>
              </div>

              <div className="bg-[#F4EFE6] border border-[#E6DFD2] rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#4A5048] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-[#1D241C]">Security deposit</div>
                  <p className="text-xs text-[#5C5850] leading-relaxed mt-1">
                    A refundable security deposit of ${SECURITY_DEPOSIT_HOLD} will be requested prior to your arrival. It is released within 5–7 business days of checkout, pending a standard post-stay property check.
                  </p>
                </div>
              </div>

              <div className="bg-[#F4EFE6] border border-[#E6DFD2] rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-[#4A5048] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-[#1D241C]">House rules</div>
                  <p className="text-xs text-[#5C5850] leading-relaxed mt-1">
                    2 guests maximum · Adults only (18+) · No pets
                  </p>
                </div>
              </div>
            </section>

            {errorMessage && (
              <p className="text-xs text-[#8C2B1D] font-medium bg-[#FCECE9] border border-[#E4A99F] rounded-xl p-3.5">
                {errorMessage}
              </p>
            )}

            {/* 7. Primary Pay CTA */}
            <div className="space-y-3 pt-1">
              <button
                type="submit"
                disabled={submitting || authLoading}
                className="w-full py-3.5 px-6 rounded-full bg-[#61735B] hover:bg-[#50604A] text-white text-sm sm:text-base font-medium transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Authorizing & Securing Dates...'
                    : !isUserSignedIn
                    ? `Sign In with Google & Pay ${formatCurrencyExact(finalAmountDueToday)}`
                    : paymentMethod === 'apple_pay'
                    ? `Pay ${formatCurrencyExact(finalAmountDueToday)} with Apple Pay`
                    : paymentMethod === 'google_pay'
                    ? `Pay ${formatCurrencyExact(finalAmountDueToday)} with Google Pay`
                    : paymentMethod === 'bank_transfer'
                    ? `Authorize ${formatCurrencyExact(finalAmountDueToday)} via ACH`
                    : `Pay ${formatCurrencyExact(finalAmountDueToday)}`}
                </span>
              </button>

              <p className="text-[11px] text-center text-[#6B665E] leading-relaxed">
                {effectivePaymentPlan === 'split_50_50'
                  ? '50% deposit charged today; remaining balance billed 30 days before arrival.'
                  : 'Full amount charged today (check-in is within 30 days).'}{' '}
                Your card is securely saved for any add-ons you approve.
                <br />
                By continuing you agree to our{' '}
                <span className="underline underline-offset-2">terms of service</span>.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
