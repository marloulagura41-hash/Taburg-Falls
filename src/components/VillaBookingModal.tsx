import React, { useEffect, useMemo, useState } from 'react';
import { User, signInWithPopup } from 'firebase/auth';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { SECURITY_DEPOSIT_HOLD, STAY_ADDONS, TAX_RATE } from '../data/villas';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  AddonId,
  AvailabilityBlock,
  PaymentMethod,
  PaymentPlan,
  Reservation,
  Villa,
} from '../types/booking';
import {
  addDays,
  formatCurrency,
  formatCurrencyExact,
  formatDisplayDate,
  generateConfirmationCode,
  getNightsBetween,
  isVillaAvailable,
  parseDateString,
  toDateString,
} from '../utils/dates';
import { trackFunnelEvent } from '../utils/tracking';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { VillaImage } from './VillaImage';

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover';
  return 'Card';
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isValidExpiry(exp: string): boolean {
  const match = exp.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

interface VillaBookingModalProps {
  villa: Villa;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  blocks: AvailabilityBlock[];
  user: User | null;
  onClose: () => void;
  onReservationCreated: (reservation: Reservation) => void;
  onOpenMyBookings: () => void;
}

export const VillaBookingModal: React.FC<VillaBookingModalProps> = ({
  villa,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  blocks,
  user,
  onClose,
  onReservationCreated,
  onOpenMyBookings,
}) => {
  const [activePhoto, setActivePhoto] = useState(0);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState<number>(initialGuests === 1 ? 1 : 2);
  const [selectedAddons, setSelectedAddons] = useState<AddonId[]>([]);

  const [step, setStep] = useState<'configure' | 'checkout' | 'confirmed'>('configure');
  const [guestName, setGuestName] = useState(user?.displayName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('full');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [billingZip, setBillingZip] = useState('');
  const [walletCard, setWalletCard] = useState('Visa •••• 4821');
  const [bankName, setBankName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);

  useEffect(() => {
    trackFunnelEvent('view_item', `Viewed ${villa.shortName}`, {
      item_id: villa.slug,
      item_name: villa.name,
      value: villa.basePrice,
      currency: 'USD',
    });
  }, [villa.slug, villa.shortName, villa.name, villa.basePrice]);

  const nights = useMemo(() => getNightsBetween(checkIn, checkOut), [checkIn, checkOut]);

  const daysUntilCheckIn = useMemo(() => {
    if (!checkIn) return 0;
    const today = toDateString(new Date());
    const diffMs = parseDateString(checkIn).getTime() - parseDateString(today).getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }, [checkIn]);

  const splitEligible = daysUntilCheckIn >= 30;
  const effectivePaymentPlan: PaymentPlan = splitEligible ? paymentPlan : 'full';
  const balanceDueDate = useMemo(
    () => (checkIn ? addDays(checkIn, -30) : ''),
    [checkIn]
  );

  const datesAvailable = useMemo(() => {
    if (!checkIn || !checkOut || nights < villa.minNights) return false;
    return isVillaAvailable(villa.slug, checkIn, checkOut, blocks);
  }, [villa.slug, villa.minNights, checkIn, checkOut, nights, blocks]);

  const accommodationSubtotal = nights * villa.basePrice;
  const addonsTotal = useMemo(
    () =>
      selectedAddons.reduce((sum, id) => {
        const found = STAY_ADDONS.find((a) => a.id === id);
        return sum + (found ? found.price : 0);
      }, 0),
    [selectedAddons]
  );

  const taxableSubtotal = accommodationSubtotal + addonsTotal;
  const taxAmount = Number((taxableSubtotal * TAX_RATE).toFixed(2));
  const totalAmount = Number((taxableSubtotal + taxAmount).toFixed(2));

  const amountPaidNow = useMemo(() => {
    if (effectivePaymentPlan === 'split_50_50') {
      return Number((totalAmount * 0.5).toFixed(2));
    }
    return totalAmount;
  }, [effectivePaymentPlan, totalAmount]);

  const balanceDue = useMemo(
    () => Number((totalAmount - amountPaidNow).toFixed(2)),
    [totalAmount, amountPaidNow]
  );

  const toggleAddon = (id: AddonId) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!guestName && cred.user.displayName) setGuestName(cred.user.displayName);
      if (!guestEmail && cred.user.email) setGuestEmail(cred.user.email);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to sign in with Google.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProceedToCheckout = () => {
    setErrorMessage('');
    if (!checkIn || !checkOut) {
      setErrorMessage('Please select both check-in and check-out dates on the calendar.');
      return;
    }
    if (nights < villa.minNights) {
      setErrorMessage(`This villa requires a minimum ${villa.minNights}-night stay.`);
      return;
    }
    if (nights > 30) {
      setErrorMessage('Online reservations are limited to 30 nights maximum.');
      return;
    }
    if (!datesAvailable) {
      setErrorMessage('One or more selected dates are already reserved. Please select open dates.');
      return;
    }
    if (!guestName && user?.displayName) setGuestName(user.displayName);
    if (!guestEmail && user?.email) setGuestEmail(user.email);
    trackFunnelEvent('begin_checkout', `Started checkout for ${villa.shortName}`, {
      item_id: villa.slug,
      nights,
      value: totalAmount,
      currency: 'USD',
    });
    setStep('checkout');
  };

  const handleFillTestCard = () => {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/29');
    setCardCvc('424');
    setBillingZip('13471');
    setErrorMessage('');
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanName = guestName.trim();
    const cleanEmail = guestEmail.trim();
    const cleanPhone = guestPhone.trim();
    const cleanRequests = specialRequests.trim().slice(0, 500);

    if (cleanName.length < 2 || cleanName.length > 100) {
      setErrorMessage('Please enter your full name (2 to 100 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (cleanPhone.length < 7 || cleanPhone.length > 30) {
      setErrorMessage('Please enter a valid phone number (at least 7 characters).');
      return;
    }

    let safePaymentSummary = '';
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13 || digits.length > 19) {
        setErrorMessage('Please enter a valid 13–19 digit credit or debit card number (or click "Use Test Card").');
        return;
      }
      if (!isValidExpiry(cardExpiry)) {
        setErrorMessage('Please enter a valid card expiration date (MM/YY).');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setErrorMessage('Please enter a valid 3 or 4 digit security code (CVC).');
        return;
      }
      const cleanZip = billingZip.trim();
      if (cleanZip.length < 3 || cleanZip.length > 12) {
        setErrorMessage('Please enter your billing postal/ZIP code.');
        return;
      }
      const brand = detectCardBrand(digits);
      safePaymentSummary = `${brand} ending in ${digits.slice(-4)}`.slice(0, 60);
    } else if (paymentMethod === 'apple_pay') {
      safePaymentSummary = `Apple Pay (${walletCard})`.slice(0, 60);
    } else if (paymentMethod === 'google_pay') {
      safePaymentSummary = `Google Pay (${walletCard})`.slice(0, 60);
    } else {
      const cleanBank = bankName.trim().slice(0, 42);
      if (cleanBank.length < 2) {
        setErrorMessage('Please select or enter your bank institution name for ACH transfer.');
        return;
      }
      safePaymentSummary = `ACH · ${cleanBank}`.slice(0, 60);
    }

    if (!datesAvailable) {
      setErrorMessage('Selected dates are no longer available. Please choose new dates.');
      return;
    }

    setSubmitting(true);

    let activeUser = user;
    if (!activeUser) {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
      } catch (err) {
        setSubmitting(false);
        setErrorMessage(
          err instanceof Error
            ? `Google sign-in is required to complete booking (${err.message}).`
            : 'Please sign in with Google to confirm your reservation.'
        );
        return;
      }
    }

    const reservationRef = doc(collection(db, 'reservations'));
    const availabilityRef = doc(db, 'availability', reservationRef.id);
    const confirmationCode = generateConfirmationCode();

    const reservationPayload = {
      guestUid: activeUser.uid,
      confirmationCode,
      villaSlug: villa.slug,
      villaName: villa.name,
      checkIn,
      checkOut,
      nights,
      guests,
      guestName: cleanName,
      guestEmail: cleanEmail,
      guestPhone: cleanPhone,
      specialRequests: cleanRequests,
      addons: selectedAddons,
      nightlyRate: villa.basePrice,
      addonsTotal,
      taxAmount,
      securityDeposit: SECURITY_DEPOSIT_HOLD,
      totalAmount,
      paymentMethod,
      paymentPlan: effectivePaymentPlan,
      paymentSummary: safePaymentSummary,
      amountPaidNow,
      balanceDue,
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const availabilityPayload = {
      reservationId: reservationRef.id,
      guestUid: activeUser.uid,
      villaSlug: villa.slug,
      checkIn,
      checkOut,
      status: 'pending' as const,
      source: 'guest_booking' as const,
      note: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(reservationRef, reservationPayload);
      batch.set(availabilityRef, availabilityPayload);
      await batch.commit();

      const completed: Reservation = {
        ...reservationPayload,
        id: reservationRef.id,
      };
      // Clear transient card input state immediately
      setCardNumber('');
      setCardExpiry('');
      setCardCvc('');
      setBillingZip('');
      setConfirmedReservation(completed);
      onReservationCreated(completed);
      trackFunnelEvent('purchase', `Completed booking ${confirmationCode}`, {
        transaction_id: confirmationCode,
        item_id: villa.slug,
        payment_method: paymentMethod,
        payment_plan: effectivePaymentPlan,
        value: totalAmount,
        paid_now: amountPaidNow,
        currency: 'USD',
      });
      setStep('confirmed');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `reservations/${reservationRef.id}`);
      } catch {
        setErrorMessage(
          err instanceof Error
            ? `Unable to save reservation: ${err.message}`
            : 'Reservation error occurred. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D09]/85 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 lg:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${villa.name}`}
    >
      <div className="bg-[#151A14] text-[#F5F1E8] w-full max-w-6xl max-h-[100vh] sm:max-h-[92vh] overflow-y-auto border border-white/15 shadow-2xl">
        {/* Sticky Modal Top Header */}
        <div className="sticky top-0 z-20 bg-[#151A14]/95 backdrop-blur-md border-b border-white/15 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-[#D3A976] flex items-center gap-2 tracking-wide">
              <span>{villa.city}, {villa.state}</span>
              <span aria-hidden="true">·</span>
              <span>{villa.vantageLabel}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#F5F1E8] truncate">
              {villa.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking window"
            className="w-10 h-10 flex items-center justify-center border border-white/20 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2B392B] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Split: Real Gallery & Specs Left, Sticky Booking Engine Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 lg:p-8 items-start">
          {/* Left Column (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            <div>
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0E120D] border border-white/15">
                <VillaImage
                  src={villa.images[activePhoto]}
                  alt={`${villa.name} real photo ${activePhoto + 1}`}
                  title={villa.shortName}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setActivePhoto((prev) =>
                      prev === 0 ? villa.images.length - 1 : prev - 1
                    )
                  }
                  aria-label={`Previous photo of ${villa.shortName}`}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhoto((prev) =>
                      prev === villa.images.length - 1 ? 0 : prev + 1
                    )
                  }
                  aria-label={`Next photo of ${villa.shortName}`}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute right-3 bottom-3 px-2.5 py-1 bg-[#151A14]/80 border border-white/15 text-xs font-mono-tabular text-[#F5F1E8]">
                  {activePhoto + 1} / {villa.images.length}
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2 mt-2">
                {villa.images.map((imgSrc, idx) => (
                  <button
                    key={imgSrc}
                    type="button"
                    onClick={() => setActivePhoto(idx)}
                    aria-label={`View photo ${idx + 1} of ${villa.shortName}`}
                    className={`aspect-[4/3] overflow-hidden border transition-opacity cursor-pointer ${
                      activePhoto === idx
                        ? 'border-[#D3A976] opacity-100 ring-1 ring-[#D3A976]'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <VillaImage
                      src={imgSrc}
                      alt={`${villa.shortName} photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <section>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#D3A976] pb-4 border-b border-white/10">
                <span>{villa.capacity} Adults Max (18+)</span>
                <span aria-hidden="true">·</span>
                <span>{villa.bedrooms} Bedroom</span>
                <span aria-hidden="true">·</span>
                <span>{villa.beds} King Bed</span>
                <span aria-hidden="true">·</span>
                <span>{villa.bathrooms} Bath</span>
                <span aria-hidden="true">·</span>
                <span>No Pets</span>
              </div>

              <h3 className="font-display text-2xl font-normal text-[#F5F1E8] mt-6 mb-3">
                The Sanctuary
              </h3>
              <p className="text-[15px] font-light text-[#D5DAD2] leading-relaxed">
                {villa.description}
              </p>

              <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {villa.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm font-light text-[#F5F1E8]"
                  >
                    <Check className="w-4 h-4 text-[#D3A976] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="pt-6 border-t border-white/10">
              <h3 className="font-display text-2xl font-normal text-[#F5F1E8] mb-4">
                Included Amenities
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2.5 gap-x-4 text-sm font-light text-[#D0D5CE]">
                {villa.amenities.map((am) => (
                  <div key={am} className="truncate">
                    {am}
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#A9B0A6]">
                <div>
                  <div className="font-medium text-[#F5F1E8] mb-1">Check-In / Out</div>
                  <div>Check-in: 4:00 PM (Contactless)</div>
                  <div>Check-out: 10:00 AM</div>
                </div>
                <div>
                  <div className="font-medium text-[#F5F1E8] mb-1">Property Policy</div>
                  <div>Adults-only sanctuary (18+)</div>
                  <div>Pet-free · Quiet hours 10 PM</div>
                </div>
                <div>
                  <div className="font-medium text-[#F5F1E8] mb-1">Direct Guarantee</div>
                  <div>$0 Cleaning Fee</div>
                  <div>${SECURITY_DEPOSIT_HOLD} refundable security hold</div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column (5 cols): Sticky Dark Pine Booking Engine */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 bg-[#1F2A1F] border border-white/15 p-6">
            {/* 3-Step Booking Progress Indicator */}
            <div className="grid grid-cols-3 gap-2 pb-4 mb-5 border-b border-white/10 text-[11px] font-mono-tabular">
              {(
                [
                  { id: 'configure', label: '01. Dates' },
                  { id: 'checkout', label: '02. Payment' },
                  { id: 'confirmed', label: '03. Confirmed' },
                ] as const
              ).map((s) => {
                const isCurrent = step === s.id;
                const isDone =
                  (step === 'checkout' && s.id === 'configure') ||
                  (step === 'confirmed' && s.id !== 'confirmed');
                return (
                  <div
                    key={s.id}
                    className={`pb-1.5 border-b-2 transition-colors ${
                      isCurrent
                        ? 'border-[#D3A976] text-[#F5F1E8] font-medium'
                        : isDone
                        ? 'border-[#89C494] text-[#89C494]'
                        : 'border-white/10 text-[#A9B0A6]'
                    }`}
                  >
                    {s.label}
                  </div>
                );
              })}
            </div>

            {step === 'confirmed' && confirmedReservation ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3 pb-4 border-b border-white/10">
                  <CheckCircle2 className="w-6 h-6 text-[#D3A976] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-medium text-[#D3A976]">
                      Booking Request Held · Pending Host Confirmation
                    </div>
                    <h3 className="font-display text-2xl font-normal text-[#F5F1E8]">
                      Your dates at {villa.shortName} are reserved pending approval
                    </h3>
                  </div>
                </div>

                <div className="bg-[#151A14] border border-white/10 p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#A9B0A6]">Confirmation Code</span>
                    <span className="font-mono-tabular font-semibold text-[#D3A976]">
                      {confirmedReservation.confirmationCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B0A6]">Check-in</span>
                    <span className="font-mono-tabular text-[#F5F1E8]">
                      {formatDisplayDate(confirmedReservation.checkIn)} · 4:00 PM
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B0A6]">Check-out</span>
                    <span className="font-mono-tabular text-[#F5F1E8]">
                      {formatDisplayDate(confirmedReservation.checkOut)} · 10:00 AM
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B0A6]">Guests</span>
                    <span className="text-[#F5F1E8]">
                      {confirmedReservation.guests}{' '}
                      {confirmedReservation.guests === 1 ? 'Adult' : 'Adults'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#A9B0A6]">Payment Method</span>
                    <span className="text-[#F5F1E8]">{confirmedReservation.paymentSummary}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10 font-medium text-[#F5F1E8]">
                    <span>Paid Today</span>
                    <span className="font-mono-tabular text-[#D3A976]">
                      {formatCurrencyExact(confirmedReservation.amountPaidNow)}
                    </span>
                  </div>
                  {confirmedReservation.balanceDue > 0 && (
                    <div className="flex justify-between text-xs text-[#D0D5CE]">
                      <span>Remaining Balance (auto-charged {formatDisplayDate(addDays(confirmedReservation.checkIn, -30))})</span>
                      <span className="font-mono-tabular">
                        {formatCurrencyExact(confirmedReservation.balanceDue)}
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[#A9B0A6] leading-relaxed">
                  Your dates are immediately held on the calendar while our host confirms your reservation. Once accepted, exact directions and smart-lock access details will be sent to{' '}
                  <span className="text-[#F5F1E8] font-medium">
                    {confirmedReservation.guestEmail}
                  </span>{' '}
                  48 hours prior to arrival.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMyBookings();
                    }}
                    className="flex-1 py-2.5 px-4 bg-[#D3A976] text-[#151A14] text-sm font-medium hover:bg-[#DEC098] transition-colors cursor-pointer"
                  >
                    View My Bookings
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-4 border border-white/20 text-[#F5F1E8] text-sm font-medium hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : step === 'checkout' ? (
              <form onSubmit={handleConfirmBooking} className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage('');
                      setStep('configure');
                    }}
                    className="text-xs font-medium text-[#D3A976] hover:text-[#F5F1E8] underline underline-offset-4 cursor-pointer"
                  >
                    Edit dates &amp; add-ons
                  </button>
                  <span className="text-xs font-mono-tabular text-[#D0D5CE]">
                    {formatDisplayDate(checkIn)} — {formatDisplayDate(checkOut)}
                  </span>
                </div>

                <h3 className="font-display text-2xl font-normal text-[#F5F1E8]">
                  Guest Details &amp; Confirmation
                </h3>

                {!user && (
                  <div className="bg-[#151A14] border border-white/15 p-4 space-y-3">
                    <p className="text-xs text-[#D0D5CE] leading-relaxed">
                      Sign in with Google to save this reservation to your guest profile so you can manage arrival notes or dates anytime.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authLoading}
                      className="w-full py-2.5 px-4 bg-[#F5F1E8] text-[#151A14] text-sm font-medium hover:bg-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {authLoading ? 'Connecting Google Account...' : 'Continue with Google'}
                    </button>
                  </div>
                )}

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                      Primary Guest Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Full legal name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="guest@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                      Mobile Phone (for door code &amp; arrival text)
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={7}
                      maxLength={30}
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                      Arrival Notes or Special Requests (optional)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Estimated arrival window, anniversary note, EV charging..."
                      className="w-full px-3.5 py-2 text-sm bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976] resize-none"
                    />
                  </div>
                </div>

                {/* Payment Schedule (Matches Tàberg Falls 50/50 Policy) */}
                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Payment Schedule
                    </span>
                    {!splitEligible && (
                      <span className="text-[11px] text-[#A9B0A6]">
                        Check-in within 30 days
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentPlan('full')}
                      className={`p-3 border text-left transition-colors cursor-pointer ${
                        effectivePaymentPlan === 'full'
                          ? 'border-[#D3A976] bg-[#151A14]'
                          : 'border-white/15 bg-[#182018] hover:bg-[#151A14]'
                      }`}
                    >
                      <div className="text-xs font-medium text-[#F5F1E8]">Pay in Full</div>
                      <div className="font-mono-tabular text-xs text-[#D3A976] mt-0.5">
                        {formatCurrencyExact(totalAmount)} today
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!splitEligible}
                      onClick={() => setPaymentPlan('split_50_50')}
                      className={`p-3 border text-left transition-colors ${
                        !splitEligible
                          ? 'border-white/10 bg-[#151A14]/40 opacity-45 cursor-not-allowed'
                          : effectivePaymentPlan === 'split_50_50'
                          ? 'border-[#D3A976] bg-[#151A14] cursor-pointer'
                          : 'border-white/15 bg-[#182018] hover:bg-[#151A14] cursor-pointer'
                      }`}
                    >
                      <div className="text-xs font-medium text-[#F5F1E8]">
                        50% Deposit Now
                      </div>
                      <div className="font-mono-tabular text-xs text-[#D3A976] mt-0.5">
                        {splitEligible
                          ? `${formatCurrencyExact(Number((totalAmount * 0.5).toFixed(2)))} today`
                          : 'Available 30+ days out'}
                      </div>
                    </button>
                  </div>
                  {effectivePaymentPlan === 'split_50_50' && balanceDueDate && (
                    <p className="text-[11px] text-[#A9B0A6]">
                      Remaining{' '}
                      <span className="font-mono-tabular text-[#F5F1E8]">
                        {formatCurrencyExact(balanceDue)}
                      </span>{' '}
                      is billed automatically on {formatDisplayDate(balanceDueDate)}.
                    </p>
                  )}
                </div>

                {/* Payment Method Selection */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Payment Method
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#A9B0A6]">
                      <Lock className="w-3 h-3 text-[#D3A976]" />
                      <span>Encrypted checkout</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('card');
                        trackFunnelEvent('add_payment_info', 'Selected Card payment', {
                          payment_type: 'card',
                          value: amountPaidNow,
                        });
                      }}
                      className={`px-3 py-2.5 border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'card'
                          ? 'border-[#D3A976] bg-[#151A14] text-[#F5F1E8]'
                          : 'border-white/15 bg-[#182018] text-[#D0D5CE] hover:bg-[#151A14]'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 text-[#D3A976] shrink-0" />
                      <span>Credit / Debit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('apple_pay');
                        trackFunnelEvent('add_payment_info', 'Selected Apple Pay', {
                          payment_type: 'apple_pay',
                          value: amountPaidNow,
                        });
                      }}
                      className={`px-3 py-2.5 border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'apple_pay'
                          ? 'border-[#D3A976] bg-[#151A14] text-[#F5F1E8]'
                          : 'border-white/15 bg-[#182018] text-[#D0D5CE] hover:bg-[#151A14]'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-[#D3A976] shrink-0" />
                      <span>Apple Pay</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('google_pay');
                        trackFunnelEvent('add_payment_info', 'Selected Google Pay', {
                          payment_type: 'google_pay',
                          value: amountPaidNow,
                        });
                      }}
                      className={`px-3 py-2.5 border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'google_pay'
                          ? 'border-[#D3A976] bg-[#151A14] text-[#F5F1E8]'
                          : 'border-white/15 bg-[#182018] text-[#D0D5CE] hover:bg-[#151A14]'
                      }`}
                    >
                      <Smartphone className="w-4 h-4 text-[#D3A976] shrink-0" />
                      <span>Google Pay</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('bank_transfer');
                        trackFunnelEvent('add_payment_info', 'Selected Bank ACH', {
                          payment_type: 'bank_transfer',
                          value: amountPaidNow,
                        });
                      }}
                      className={`px-3 py-2.5 border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        paymentMethod === 'bank_transfer'
                          ? 'border-[#D3A976] bg-[#151A14] text-[#F5F1E8]'
                          : 'border-white/15 bg-[#182018] text-[#D0D5CE] hover:bg-[#151A14]'
                      }`}
                    >
                      <Landmark className="w-4 h-4 text-[#D3A976] shrink-0" />
                      <span>Bank (ACH)</span>
                    </button>
                  </div>

                  {paymentMethod === 'card' && (
                    <div className="bg-[#151A14] border border-white/15 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-[11px] font-medium text-[#D0D5CE]">
                          Card Number (Visa, Mastercard, Amex, Discover)
                        </label>
                        <button
                          type="button"
                          onClick={handleFillTestCard}
                          className="text-[11px] font-medium text-[#D3A976] hover:text-[#F5F1E8] underline underline-offset-2 cursor-pointer"
                        >
                          Use Test Card
                        </button>
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#1F2A1F] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-[#D0D5CE] mb-1">
                            Expiry
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                            placeholder="MM/YY"
                            className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#1F2A1F] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#D0D5CE] mb-1">
                            CVC
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvc}
                            onChange={(e) =>
                              setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder="•••"
                            className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#1F2A1F] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#D0D5CE] mb-1">
                            ZIP Code
                          </label>
                          <input
                            type="text"
                            autoComplete="postal-code"
                            maxLength={12}
                            value={billingZip}
                            onChange={(e) => setBillingZip(e.target.value)}
                            placeholder="13471"
                            className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#1F2A1F] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {(paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') && (
                    <div className="bg-[#151A14] border border-white/15 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#F5F1E8]">
                          {paymentMethod === 'apple_pay' ? 'Apple Pay Wallet' : 'Google Pay Wallet'}
                        </span>
                        <span className="text-[11px] text-[#89C494]">Ready to authorize</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {['Visa •••• 4821', 'Mastercard •••• 9014'].map((cardOpt) => (
                          <button
                            key={cardOpt}
                            type="button"
                            onClick={() => setWalletCard(cardOpt)}
                            className={`px-2.5 py-2 border text-xs font-mono-tabular text-left transition-colors cursor-pointer ${
                              walletCard === cardOpt
                                ? 'border-[#D3A976] bg-[#1F2A1F] text-[#F5F1E8]'
                                : 'border-white/10 bg-[#182018] text-[#A9B0A6] hover:text-white'
                            }`}
                          >
                            {cardOpt}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#A9B0A6] leading-relaxed">
                        {paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'} will authorize{' '}
                        <span className="font-mono-tabular text-[#F5F1E8]">
                          {formatCurrencyExact(amountPaidNow)}
                        </span>{' '}
                        using <span className="text-[#F5F1E8]">{walletCard}</span> when you confirm below.
                      </p>
                    </div>
                  )}

                  {paymentMethod === 'bank_transfer' && (
                    <div className="bg-[#151A14] border border-white/15 p-3.5 space-y-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#D0D5CE] mb-1.5">
                          Select or Enter Bank Institution
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {['Chase', 'Bank of America', 'Wells Fargo', 'Citi'].map((bank) => (
                            <button
                              key={bank}
                              type="button"
                              onClick={() => {
                                setBankName(bank);
                                setErrorMessage('');
                              }}
                              className={`px-2.5 py-1 border text-[11px] transition-colors cursor-pointer ${
                                bankName === bank
                                  ? 'border-[#D3A976] bg-[#1F2A1F] text-[#F5F1E8]'
                                  : 'border-white/15 bg-[#182018] text-[#D0D5CE] hover:text-white'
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
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="e.g. Chase, Bank of America, Citi"
                          className="w-full px-3 py-2 text-sm bg-[#1F2A1F] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                        />
                      </div>
                      <p className="text-[11px] text-[#A9B0A6]">
                        Direct ACH bank authorization with zero card surcharges.
                      </p>
                    </div>
                  )}
                </div>

                {/* Compact Summary */}
                <div className="pt-4 border-t border-white/10 space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span>
                      {formatCurrency(villa.basePrice)} × {nights} nights
                    </span>
                    <span className="font-mono-tabular">
                      {formatCurrencyExact(accommodationSubtotal)}
                    </span>
                  </div>
                  {addonsTotal > 0 && (
                    <div className="flex justify-between text-[#D0D5CE]">
                      <span>Stay Enhancements ({selectedAddons.length})</span>
                      <span className="font-mono-tabular">
                        {formatCurrencyExact(addonsTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span>Cleaning Fee</span>
                    <span className="font-mono-tabular">$0.00</span>
                  </div>
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span>NY &amp; Oneida Taxes (12%)</span>
                    <span className="font-mono-tabular">{formatCurrencyExact(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10 text-[#F5F1E8]">
                    <span>Total Direct Rate</span>
                    <span className="font-mono-tabular">
                      {formatCurrencyExact(totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#F5F1E8]">
                    <span>
                      {effectivePaymentPlan === 'split_50_50' ? 'Due Today (50% Deposit)' : 'Due Today'}
                    </span>
                    <span className="font-mono-tabular text-[#D3A976]">
                      {formatCurrencyExact(amountPaidNow)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#A9B0A6] flex items-center gap-1.5 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Plus ${SECURITY_DEPOSIT_HOLD} refundable security deposit hold prior to check-in.
                    </span>
                  </div>
                </div>

                {errorMessage && (
                  <p className="text-xs text-[#F5C5B8] font-medium bg-[#47211B] border border-[#8C3B2B] p-2.5">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting
                    ? 'Authorizing & Securing Dates...'
                    : !user
                    ? `Sign In with Google & Pay ${formatCurrencyExact(amountPaidNow)}`
                    : paymentMethod === 'apple_pay'
                    ? `Pay ${formatCurrencyExact(amountPaidNow)} with Apple Pay`
                    : paymentMethod === 'google_pay'
                    ? `Pay ${formatCurrencyExact(amountPaidNow)} with Google Pay`
                    : paymentMethod === 'bank_transfer'
                    ? `Authorize ${formatCurrencyExact(amountPaidNow)} via ACH`
                    : `Confirm & Pay ${formatCurrencyExact(amountPaidNow)}`}
                </button>
              </form>
            ) : (
              /* Step 1: Configure Dates & Enhancements */
              <div className="space-y-5">
                <div className="flex items-baseline justify-between pb-3 border-b border-white/10">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-2xl font-medium text-[#F5F1E8]">
                      {formatCurrency(villa.basePrice)}
                    </span>
                    <span className="text-xs text-[#A9B0A6]">/ night</span>
                  </div>
                  <span className="text-xs text-[#D3A976] font-medium">
                    Direct Rate · $0 Cleaning Fee
                  </span>
                </div>

                {/* Selected Date Summary */}
                <div className="grid grid-cols-3 border border-white/15 bg-[#151A14] divide-x divide-white/15">
                  <div className="p-2.5">
                    <div className="text-[11px] text-[#A9B0A6]">Check-in</div>
                    <div className="text-xs font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                      {checkIn ? formatDisplayDate(checkIn) : 'Select date'}
                    </div>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[11px] text-[#A9B0A6]">Check-out</div>
                    <div className="text-xs font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                      {checkOut ? formatDisplayDate(checkOut) : 'Select date'}
                    </div>
                  </div>
                  <div className="p-2.5">
                    <label htmlFor="villa-guests" className="block text-[11px] text-[#A9B0A6]">
                      Guests (18+)
                    </label>
                    <select
                      id="villa-guests"
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full text-xs font-medium text-[#F5F1E8] bg-[#151A14] focus:outline-none mt-0.5 cursor-pointer"
                    >
                      <option value={2}>2 Adults</option>
                      <option value={1}>1 Adult</option>
                    </select>
                  </div>
                </div>

                {/* Interactive Live Availability Calendar */}
                <AvailabilityCalendar
                  villaSlug={villa.slug}
                  minNights={villa.minNights}
                  nightlyRate={villa.basePrice}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  blocks={blocks}
                  onChangeDates={(ci, co) => {
                    setCheckIn(ci);
                    setCheckOut(co);
                    setErrorMessage('');
                  }}
                />

                {/* Curated Stay Add-Ons */}
                <div>
                  <div className="text-xs font-semibold text-[#F5F1E8] mb-2">
                    Optional Stay Enhancements
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {STAY_ADDONS.map((addon) => {
                      const active = selectedAddons.includes(addon.id);
                      return (
                        <label
                          key={addon.id}
                          className={`flex items-start justify-between gap-3 p-2.5 border text-xs cursor-pointer transition-colors ${
                            active
                              ? 'border-[#D3A976] bg-[#151A14]'
                              : 'border-white/10 bg-[#182018] hover:bg-[#151A14]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggleAddon(addon.id)}
                              className="mt-0.5 accent-[#D3A976]"
                            />
                            <div>
                              <div className="font-medium text-[#F5F1E8]">{addon.name}</div>
                              <div className="text-[11px] text-[#A9B0A6]">
                                {addon.description}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-tabular font-medium text-[#D3A976] shrink-0">
                            +{formatCurrency(addon.price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Live Price Breakdown */}
                {nights >= villa.minNights && (
                  <div className="pt-4 border-t border-white/10 space-y-1.5 text-sm">
                    <div className="flex justify-between text-[#D0D5CE]">
                      <span>
                        {formatCurrency(villa.basePrice)} × {nights} nights
                      </span>
                      <span className="font-mono-tabular">
                        {formatCurrencyExact(accommodationSubtotal)}
                      </span>
                    </div>
                    {addonsTotal > 0 && (
                      <div className="flex justify-between text-[#D0D5CE]">
                        <span>Enhancements</span>
                        <span className="font-mono-tabular">
                          {formatCurrencyExact(addonsTotal)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#D0D5CE]">
                      <span>Cleaning Fee</span>
                      <span className="font-mono-tabular">$0.00</span>
                    </div>
                    <div className="flex justify-between text-[#D0D5CE]">
                      <span>Occupancy &amp; Sales Tax (12%)</span>
                      <span className="font-mono-tabular">{formatCurrencyExact(taxAmount)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10 font-semibold text-[#F5F1E8]">
                      <span>Total</span>
                      <span className="font-mono-tabular text-[#D3A976]">
                        {formatCurrencyExact(totalAmount)}
                      </span>
                    </div>
                    <div className="pt-2 text-[11px] text-[#89C494] flex flex-wrap items-center justify-between gap-2">
                      <span>Direct Booking Benefit</span>
                      <span className="font-mono-tabular">
                        ~{formatCurrency(Math.round(accommodationSubtotal * 0.14))} OTA fee saved
                        {splitEligible ? ' · 50% deposit available' : ''}
                      </span>
                    </div>
                  </div>
                )}

                {errorMessage && (
                  <p className="text-xs text-[#F5C5B8] font-medium bg-[#47211B] border border-[#8C3B2B] p-2.5">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleProceedToCheckout}
                  className="w-full py-3 px-4 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
                >
                  {nights >= villa.minNights && datesAvailable
                    ? `Reserve ${villa.shortName} · ${formatCurrencyExact(totalAmount)}`
                    : 'Select Open Dates to Reserve'}
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-[#A9B0A6] text-center">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Next step: Payment Method (Card · Apple Pay · Google Pay · ACH)</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
