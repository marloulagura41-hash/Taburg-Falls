import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Mail,
  ShieldCheck,
  X,
} from './Icons';
import { SECURITY_DEPOSIT_HOLD } from '../data/villas';
import {
  auth,
  db,
  formatGoogleAuthError,
  handleFirestoreError,
  OperationType,
  signInWithGoogleBasic,
} from '../firebase';
import {
  AvailabilityBlock,
  PaymentMethod,
  PaymentPlan,
  Reservation,
  Villa,
} from '../types/booking';
import {
  addDays,
  calculateStayCharges,
  calculateStayPricing,
  formatCurrency,
  formatCurrencyExact,
  formatDisplayDate,
  generateConfirmationCode,
  getMinStayForDate,
  isVillaAvailable,
  parseDateString,
  toDateString,
} from '../utils/dates';
import {
  BookingEmailResult,
  buildBookingMailtoHref,
  sendAutomaticBookingEmail,
} from '../utils/gmailBookingEmail';
import { trackFunnelEvent } from '../utils/tracking';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { CheckoutView } from './CheckoutView';
import { VillaAmenitiesSection } from './VillaAmenitiesSection';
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
  const match = exp.match(/^(\d{2})\s*\/\s*(\d{2})$/);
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
  initialStep?: 'configure' | 'checkout';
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
  initialStep = 'configure',
  blocks,
  user,
  onClose,
  onReservationCreated,
  onOpenMyBookings,
}) => {
  const nameParts = (user?.displayName || '').trim().split(/\s+/).filter(Boolean);
  const [activePhoto, setActivePhoto] = useState(0);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState<number>(initialGuests === 1 ? 1 : 2);

  const [step, setStep] = useState<'configure' | 'checkout' | 'confirmed'>(initialStep);
  const [firstName, setFirstName] = useState(nameParts[0] || '');
  const [lastName, setLastName] = useState(nameParts.slice(1).join(' '));
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState('');
  const [smsUpdatesOptIn, setSmsUpdatesOptIn] = useState(false);
  const [specialRequests, setSpecialRequests] = useState('');
  const [hearAboutUs, setHearAboutUs] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('full');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [billingCountry, setBillingCountry] = useState('United States');
  const [billingZip, setBillingZip] = useState('');
  const [walletCard, setWalletCard] = useState('Visa •••• 4821');
  const [bankName, setBankName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleSignInError, setGoogleSignInError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoAppliedDiscount, setPromoAppliedDiscount] = useState(0);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailNotConfigured, setEmailNotConfigured] = useState(false);
  const [emailResult, setEmailResult] = useState<BookingEmailResult | null>(null);

  useEffect(() => {
    trackFunnelEvent('view_item', `Viewed ${villa.shortName}`, {
      item_id: villa.slug,
      item_name: villa.name,
      value: villa.basePrice,
      currency: 'USD',
    });
  }, [villa.slug, villa.shortName, villa.name, villa.basePrice]);

  const stayPricing = useMemo(
    () => calculateStayPricing(villa.slug, checkIn, checkOut, villa.basePrice),
    [villa.slug, checkIn, checkOut, villa.basePrice]
  );
  const nights = stayPricing.nights;
  const requiredMinNights = useMemo(
    () => (checkIn ? getMinStayForDate(villa.slug, checkIn, villa.minNights) : villa.minNights),
    [villa.slug, checkIn, villa.minNights]
  );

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
    if (!checkIn || !checkOut || nights < requiredMinNights) return false;
    return isVillaAvailable(villa.slug, checkIn, checkOut, blocks);
  }, [villa.slug, requiredMinNights, checkIn, checkOut, nights, blocks]);

  const accommodationSubtotal = stayPricing.subtotal;
  const addonsTotal = 0;

  const hasExactRange = nights >= requiredMinNights;
  const previewNights = hasExactRange ? nights : villa.minNights;
  const previewNightlyRate = hasExactRange ? stayPricing.averageNightlyRate : villa.basePrice;
  const previewAccommodationSubtotal = hasExactRange
    ? accommodationSubtotal
    : villa.basePrice * villa.minNights;

  const taxableSubtotal = accommodationSubtotal;
  const { otherFees, occupancyTax, salesTax, taxAmount, totalAmount } = useMemo(
    () => calculateStayCharges(taxableSubtotal),
    [taxableSubtotal]
  );

  const previewCharges = useMemo(
    () => calculateStayCharges(previewAccommodationSubtotal),
    [previewAccommodationSubtotal]
  );

  const finalTotalAmount = useMemo(
    () => Math.max(1, Number((totalAmount - promoAppliedDiscount).toFixed(2))),
    [totalAmount, promoAppliedDiscount]
  );

  const amountPaidNow = useMemo(() => {
    if (effectivePaymentPlan === 'split_50_50') {
      return Number((finalTotalAmount * 0.5).toFixed(2));
    }
    return finalTotalAmount;
  }, [effectivePaymentPlan, finalTotalAmount]);

  const balanceDue = useMemo(
    () => Number((finalTotalAmount - amountPaidNow).toFixed(2)),
    [finalTotalAmount, amountPaidNow]
  );

  const handleGoogleSignIn = async () => {
    setGoogleSignInError('');
    setErrorMessage('');
    setAuthLoading(true);
    try {
      const signedInUser = await signInWithGoogleBasic();
      if ((!firstName || !lastName) && signedInUser.displayName) {
        const parts = signedInUser.displayName.trim().split(/\s+/).filter(Boolean);
        if (!firstName && parts[0]) setFirstName(parts[0]);
        if (!lastName && parts.length > 1) setLastName(parts.slice(1).join(' '));
      }
      if (!guestEmail && signedInUser.email) setGuestEmail(signedInUser.email);
    } catch (err) {
      setGoogleSignInError(formatGoogleAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleApplyPromoCode = () => {
    const cleaned = promoCodeInput.trim().toUpperCase();
    if (!cleaned) {
      setPromoAppliedDiscount(0);
      setPromoMessage('Enter a promo code.');
      return;
    }
    if (cleaned === 'TABERG10' || cleaned === 'DIRECT10') {
      const discount = Number((accommodationSubtotal * 0.1).toFixed(2));
      setPromoAppliedDiscount(discount);
      setPromoMessage(`10% direct stay savings applied (-${formatCurrencyExact(discount)}).`);
      return;
    }
    setPromoAppliedDiscount(0);
    setPromoMessage('That promo code isn’t valid.');
  };

  const handleProceedToCheckout = () => {
    setErrorMessage('');
    if (!checkIn || !checkOut) {
      setErrorMessage('Please select both check-in and check-out dates on the calendar.');
      return;
    }
    if (nights < requiredMinNights) {
      setErrorMessage(`This stay requires a minimum ${requiredMinNights}-night stay.`);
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
    if ((!firstName || !lastName) && user?.displayName) {
      const parts = user.displayName.trim().split(/\s+/).filter(Boolean);
      if (!firstName && parts[0]) setFirstName(parts[0]);
      if (!lastName && parts.length > 1) setLastName(parts.slice(1).join(' '));
    }
    if (!guestEmail && user?.email) setGuestEmail(user.email);
    trackFunnelEvent('begin_checkout', `Started checkout for ${villa.shortName}`, {
      item_id: villa.slug,
      nights,
      value: finalTotalAmount,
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

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanName = [cleanFirst, cleanLast].filter(Boolean).join(' ');
    const cleanEmail = guestEmail.trim();
    const cleanPhone = guestPhone.trim();
    const noteParts = [
      specialRequests.trim(),
      hearAboutUs ? `Heard via: ${hearAboutUs}` : '',
      smsUpdatesOptIn ? 'SMS updates opted-in' : '',
    ].filter(Boolean);
    const cleanRequests = noteParts.join(' · ').slice(0, 500);

    if (cleanFirst.length < 1 || cleanLast.length < 1 || cleanName.length < 2 || cleanName.length > 100) {
      setErrorMessage('Please enter both your first and last name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (cleanPhone.length < 7 || cleanPhone.length > 30) {
      setErrorMessage('Please enter a valid phone number (at least 7 digits).');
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
        setErrorMessage('Please enter a valid card expiration date (MM / YY).');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvc.trim())) {
        setErrorMessage('Please enter a valid 3 or 4 digit security code (CVC).');
        return;
      }
      const cleanZip = billingZip.trim();
      if (cleanZip.length < 3 || cleanZip.length > 12) {
        setErrorMessage('Please enter your billing ZIP / postal code.');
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

    let activeUser = auth.currentUser || user;
    if (!activeUser) {
      try {
        activeUser = await signInWithGoogleBasic();
      } catch (err) {
        setSubmitting(false);
        setErrorMessage(formatGoogleAuthError(err));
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
      addons: [],
      nightlyRate: stayPricing.averageNightlyRate,
      addonsTotal,
      taxAmount,
      securityDeposit: SECURITY_DEPOSIT_HOLD,
      totalAmount: finalTotalAmount,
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
      setCardNumber('');
      setCardExpiry('');
      setCardCvc('');
      setBillingZip('');
      setConfirmedReservation(completed);
      setEmailResult(null);
      setEmailError('');
      setEmailNotConfigured(false);
      onReservationCreated(completed);
      trackFunnelEvent('purchase', `Completed booking ${confirmationCode}`, {
        transaction_id: confirmationCode,
        item_id: villa.slug,
        payment_method: paymentMethod,
        payment_plan: effectivePaymentPlan,
        value: finalTotalAmount,
        paid_now: amountPaidNow,
        currency: 'USD',
      });
      setStep('confirmed');
      void triggerAutomaticBookingEmail(completed, activeUser);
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

  const triggerAutomaticBookingEmail = async (
    reservation: Reservation,
    signedInUser?: User | null
  ) => {
    const activeAuthUser = signedInUser || user || auth.currentUser;
    if (!activeAuthUser) return;
    setEmailSending(true);
    setEmailError('');
    setEmailNotConfigured(false);
    try {
      const idToken = await activeAuthUser.getIdToken();
      const outcome = await sendAutomaticBookingEmail(reservation, idToken);
      if (outcome.ok && outcome.result) {
        setEmailResult(outcome.result);
      } else {
        setEmailNotConfigured(Boolean(outcome.notConfigured));
        setEmailError(
          outcome.error || 'Unable to send confirmation email right now.'
        );
      }
    } catch (err) {
      setEmailError(
        err instanceof Error
          ? err.message
          : 'Unable to send confirmation email right now.'
      );
    } finally {
      setEmailSending(false);
    }
  };

  if (step === 'checkout') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#FAF8F5] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={`Checkout for ${villa.name}`}
      >
        <CheckoutView
          villa={villa}
          checkIn={checkIn}
          checkOut={checkOut}
          nights={nights}
          guests={guests}
          averageNightlyRate={stayPricing.averageNightlyRate}
          accommodationSubtotal={accommodationSubtotal}
          otherFees={otherFees}
          occupancyTax={occupancyTax}
          salesTax={salesTax}
          totalAmount={totalAmount}
          amountPaidNow={amountPaidNow}
          balanceDue={balanceDue}
          balanceDueDate={balanceDueDate}
          splitEligible={splitEligible}
          effectivePaymentPlan={effectivePaymentPlan}
          onChangePaymentPlan={setPaymentPlan}
          firstName={firstName}
          lastName={lastName}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          guestEmail={guestEmail}
          onGuestEmailChange={setGuestEmail}
          guestPhone={guestPhone}
          onGuestPhoneChange={setGuestPhone}
          smsUpdatesOptIn={smsUpdatesOptIn}
          onSmsUpdatesOptInChange={setSmsUpdatesOptIn}
          specialRequests={specialRequests}
          onSpecialRequestsChange={setSpecialRequests}
          hearAboutUs={hearAboutUs}
          onHearAboutUsChange={setHearAboutUs}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={(method) => {
            setPaymentMethod(method);
            trackFunnelEvent('add_payment_info', `Selected ${method}`, {
              payment_type: method,
              value: amountPaidNow,
            });
          }}
          cardNumber={cardNumber}
          onCardNumberChange={(val) => setCardNumber(formatCardNumber(val))}
          cardExpiry={cardExpiry}
          onCardExpiryChange={(val) => setCardExpiry(formatExpiry(val))}
          cardCvc={cardCvc}
          onCardCvcChange={(val) => setCardCvc(val.replace(/\D/g, '').slice(0, 4))}
          billingCountry={billingCountry}
          onBillingCountryChange={setBillingCountry}
          billingZip={billingZip}
          onBillingZipChange={setBillingZip}
          walletCard={walletCard}
          onWalletCardChange={setWalletCard}
          bankName={bankName}
          onBankNameChange={(val) => {
            setBankName(val);
            setErrorMessage('');
          }}
          promoCodeInput={promoCodeInput}
          onPromoCodeInputChange={(val) => {
            setPromoCodeInput(val);
            setPromoMessage('');
          }}
          promoMessage={promoMessage}
          promoAppliedDiscount={promoAppliedDiscount}
          onApplyPromoCode={handleApplyPromoCode}
          onFillTestCard={handleFillTestCard}
          isUserSignedIn={!!user}
          authLoading={authLoading}
          googleSignInError={googleSignInError}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          submitting={submitting}
          errorMessage={errorMessage}
          onBack={() => {
            setErrorMessage('');
            setStep('configure');
          }}
          onSubmit={handleConfirmBooking}
        />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D09]/85 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 lg:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${villa.name}`}
    >
      <div className="bg-[#151A14] text-[#F5F1E8] w-full max-w-[1320px] max-h-[100vh] sm:max-h-[92vh] overflow-y-auto border border-white/15 shadow-2xl">
        {/* Sticky Modal Top Header */}
        <div className="sticky top-0 z-20 bg-[#151A14]/95 backdrop-blur-md border-b border-white/15 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-xs text-[#D3A976] flex flex-wrap items-center gap-x-2 gap-y-0.5 tracking-wide">
              <span>{villa.city}, {villa.state}</span>
              <span aria-hidden="true">·</span>
              <span>{villa.vantageLabel}</span>
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-normal text-[#F5F1E8] truncate">
              {villa.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking window"
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center border border-white/20 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2B392B] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Split: Real Gallery & Specs Left, Sticky Booking Engine Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 p-2.5 sm:p-5 lg:p-6 items-start">
          {/* Left Column (5 cols) */}
          <div className="lg:col-span-5 space-y-6 sm:space-y-8">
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
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhoto((prev) =>
                      prev === villa.images.length - 1 ? 0 : prev + 1
                    )
                  }
                  aria-label={`Next photo of ${villa.shortName}`}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#151A14]/75 backdrop-blur-xs border border-white/20 text-[#F5F1E8] flex items-center justify-center hover:bg-[#151A14] hover:border-[#D3A976] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <div className="absolute right-3 bottom-3 px-2.5 py-1 bg-[#151A14]/80 border border-white/15 text-xs font-mono-tabular text-[#F5F1E8]">
                  {activePhoto + 1} / {villa.images.length}
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mt-2">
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

            <VillaAmenitiesSection
              villaName={villa.name}
              featuredAmenities={villa.featuredAmenities}
              amenities={villa.amenities}
            />

            <div className="pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#A9B0A6]">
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
          </div>

          {/* Right Column (7 cols): Sticky Dark Pine Booking Engine */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 bg-[#1F2A1F] border border-white/15 p-3 sm:p-5 lg:p-6">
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
                const isDone = step === 'confirmed' && s.id !== 'confirmed';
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
                  <div className="flex justify-between gap-3">
                    <span className="text-[#A9B0A6] shrink-0">Confirmation Code</span>
                    <span className="font-mono-tabular font-semibold text-[#D3A976] text-right">
                      {confirmedReservation.confirmationCode}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#A9B0A6] shrink-0">Check-in</span>
                    <span className="font-mono-tabular text-[#F5F1E8] text-right">
                      {formatDisplayDate(confirmedReservation.checkIn)} · 4:00 PM
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#A9B0A6] shrink-0">Check-out</span>
                    <span className="font-mono-tabular text-[#F5F1E8] text-right">
                      {formatDisplayDate(confirmedReservation.checkOut)} · 10:00 AM
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#A9B0A6] shrink-0">Guests</span>
                    <span className="text-[#F5F1E8] text-right">
                      {confirmedReservation.guests}{' '}
                      {confirmedReservation.guests === 1 ? 'Adult' : 'Adults'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#A9B0A6] shrink-0">Payment Method</span>
                    <span className="text-[#F5F1E8] text-right">{confirmedReservation.paymentSummary}</span>
                  </div>
                  <div className="flex justify-between gap-3 pt-2 border-t border-white/10 font-medium text-[#F5F1E8]">
                    <span>Paid Today</span>
                    <span className="font-mono-tabular text-[#D3A976]">
                      {formatCurrencyExact(confirmedReservation.amountPaidNow)}
                    </span>
                  </div>
                  {confirmedReservation.balanceDue > 0 && (
                    <div className="flex justify-between gap-3 text-xs text-[#D0D5CE]">
                      <span>Remaining Balance (auto-charged {formatDisplayDate(addDays(confirmedReservation.checkIn, -30))})</span>
                      <span className="font-mono-tabular shrink-0">
                        {formatCurrencyExact(confirmedReservation.balanceDue)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Automatic Booking Confirmation Email Status */}
                <div className="bg-[#151A14] border border-white/15 p-4 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-[#D3A976] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F1E8]">
                        {emailSending
                          ? 'Sending confirmation email...'
                          : emailResult
                            ? 'Booking confirmation email sent'
                            : 'Booking confirmation email'}
                      </div>
                      <p className="text-[11px] text-[#A9B0A6] leading-relaxed mt-0.5">
                        {emailSending
                          ? `Delivering your receipt (${confirmedReservation.confirmationCode}) to ${confirmedReservation.guestEmail}...`
                          : emailResult
                            ? `Sent at ${emailResult.sentAt} to ${emailResult.recipients.join(', ')}.`
                            : emailError ||
                              `Confirmation receipt for ${confirmedReservation.guestEmail}.`}
                      </p>
                    </div>
                  </div>

                  {!emailSending && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          void triggerAutomaticBookingEmail(confirmedReservation)
                        }
                        className="text-[11px] text-[#D3A976] hover:text-[#F5F1E8] underline underline-offset-4 cursor-pointer"
                      >
                        {emailResult ? 'Resend confirmation email' : 'Retry sending email'}
                      </button>

                      {(!emailResult || emailNotConfigured) && (
                        <a
                          href={buildBookingMailtoHref(confirmedReservation)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#A9B0A6] hover:text-[#F5F1E8] underline underline-offset-4"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open in Mail App</span>
                        </a>
                      )}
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
            ) : (
              /* Step 1: Configure Dates */
              <div className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-white/10">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-2xl font-medium text-[#F5F1E8]">
                      From {formatCurrency(villa.basePrice)}
                    </span>
                    <span className="text-xs text-[#A9B0A6]">/ night</span>
                  </div>
                  <span className="text-xs text-[#D3A976] font-medium">
                    Direct Rate · $0 Cleaning Fee
                  </span>
                </div>

                {/* Selected Date Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-3 border border-white/15 bg-[#151A14]">
                  <div className="p-2.5 border-r border-white/15">
                    <div className="text-[11px] text-[#A9B0A6]">Check-in</div>
                    <div className="text-xs font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                      {checkIn ? formatDisplayDate(checkIn) : 'Select date'}
                    </div>
                  </div>
                  <div className="p-2.5 sm:border-r border-white/15">
                    <div className="text-[11px] text-[#A9B0A6]">Check-out</div>
                    <div className="text-xs font-mono-tabular font-medium text-[#F5F1E8] mt-0.5">
                      {checkOut ? formatDisplayDate(checkOut) : 'Select date'}
                    </div>
                  </div>
                  <div className="p-2.5 col-span-2 sm:col-span-1 border-t sm:border-t-0 border-white/15">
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

                {/* Custom Two-Month Live Availability Calendar */}
                <AvailabilityCalendar
                  villaSlug={villa.slug}
                  nightlyRate={villa.basePrice}
                  minNights={villa.minNights}
                  checkIn={checkIn}
                  checkOut={checkOut}
                  blocks={blocks}
                  onChangeDates={(ci, co) => {
                    setCheckIn(ci);
                    setCheckOut(co);
                    setErrorMessage('');
                  }}
                />

                {errorMessage && (
                  <p className="text-xs text-[#F5C5B8] font-medium bg-[#47211B] border border-[#8C3B2B] p-2.5">
                    {errorMessage}
                  </p>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    className="w-full py-3.5 px-4 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
                  >
                    {nights >= requiredMinNights && datesAvailable
                      ? `Book Now · ${formatCurrencyExact(totalAmount)}`
                      : 'Book Now'}
                  </button>
                  <p className="text-[11px] text-center text-[#A9B0A6]">
                    Best rate guaranteed. Book direct &amp; save on OTA fees
                  </p>
                </div>

                {/* Live Per-Villa Fee & Tax Breakdown (matches tabergfalls.com) */}
                <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span className="border-b border-dotted border-white/30">
                      {!hasExactRange
                        ? `Starting ${formatCurrency(previewNightlyRate)} × ${previewNights} nights`
                        : `${stayPricing.hasVariableRates ? 'Avg ' : ''}${formatCurrency(previewNightlyRate)} × ${previewNights} nights`}
                    </span>
                    <span className="font-mono-tabular">
                      {formatCurrencyExact(previewAccommodationSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span
                      title="Direct platform processing fee ($1)"
                      className="border-b border-dotted border-white/30 cursor-help"
                    >
                      Other fees
                    </span>
                    <span className="font-mono-tabular">
                      {formatCurrency(previewCharges.otherFees)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span
                      title="Oneida County occupancy tax (5%)"
                      className="border-b border-dotted border-white/30 cursor-help"
                    >
                      Occupancy tax
                    </span>
                    <span className="font-mono-tabular">
                      {formatCurrencyExact(previewCharges.occupancyTax)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#D0D5CE]">
                    <span
                      title="NY State & Oneida County sales tax (8.75%)"
                      className="border-b border-dotted border-white/30 cursor-help"
                    >
                      Sales tax
                    </span>
                    <span className="font-mono-tabular">
                      {formatCurrencyExact(previewCharges.salesTax)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2.5 border-t border-white/10 font-semibold text-[#F5F1E8]">
                    <span>{hasExactRange ? 'Total' : 'Estimated Total'}</span>
                    <span className="font-mono-tabular text-[#D3A976]">
                      {formatCurrencyExact(previewCharges.totalAmount)}
                    </span>
                  </div>

                  {/* Promo Code Input + Apply */}
                  <div className="pt-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoCodeInput}
                        onChange={(e) => {
                          setPromoCodeInput(e.target.value.toUpperCase());
                          setPromoMessage('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromoCode();
                          }
                        }}
                        placeholder="Promo code"
                        aria-label="Promo code"
                        autoCapitalize="characters"
                        spellCheck={false}
                        className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976] placeholder:text-[#7D857B]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromoCode}
                        className="px-4 py-2 border border-white/25 bg-[#151A14] text-xs font-medium text-[#F5F1E8] hover:border-[#D3A976] hover:text-[#D3A976] transition-colors shrink-0 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoMessage && (
                      <p className="mt-1.5 text-[11px] text-[#E8A899]">{promoMessage}</p>
                    )}
                  </div>

                  {splitEligible && hasExactRange && (
                    <div className="pt-1 text-[11px] text-[#89C494] text-right font-mono-tabular">
                      50% deposit option available at next step
                    </div>
                  )}
                </div>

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
