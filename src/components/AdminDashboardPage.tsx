import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Activity,
  BarChart3,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { VILLAS } from '../data/villas';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isHostAdminEmail,
  OperationType,
} from '../firebase';
import {
  AvailabilityBlock,
  Reservation,
  ReservationStatus,
  VillaSlug,
} from '../types/booking';
import {
  addDays,
  formatCurrencyExact,
  formatDisplayDate,
  isVillaAvailable,
  toDateString,
} from '../utils/dates';

import {
  clearFunnelEvents,
  FunnelEventRecord,
  getFunnelEvents,
  getSavedTrackingConfig,
  getUtmAttribution,
  saveTrackingConfig,
  trackFunnelEvent,
} from '../utils/tracking';

interface AdminDashboardPageProps {
  user: User | null;
  availabilityBlocks: AvailabilityBlock[];
  onRefreshAvailability: () => Promise<void>;
  onReservationStatusChanged: (reservationId: string, status: ReservationStatus) => void;
  onManualHoldCreated: (block: AvailabilityBlock) => void;
  onManualHoldReleased: (blockId: string) => void;
  onOpenVistaLanding: () => void;
  onBackToSite: () => void;
}

const HOLD_REASONS = [
  'Walk-in Guest Hold',
  'Airbnb / External Channel',
  'Property Maintenance',
  'Owner Stay Hold',
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  availabilityBlocks,
  onRefreshAvailability,
  onReservationStatusChanged,
  onManualHoldCreated,
  onManualHoldReleased,
  onOpenVistaLanding,
  onBackToSite,
}) => {
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const [adminDocVerified, setAdminDocVerified] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [consoleTab, setConsoleTab] = useState<'bookings' | 'audit'>('bookings');
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'pending' | 'confirmed' | 'closed' | 'all'
  >('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Tracking & Campaign UTM Builder State
  const initialTracking = useMemo(() => getSavedTrackingConfig(), []);
  const [gaIdDraft, setGaIdDraft] = useState(initialTracking.gaMeasurementId);
  const [metaIdDraft, setMetaIdDraft] = useState(initialTracking.metaPixelId);
  const [utmTarget, setUtmTarget] = useState<'the-vista' | 'stays' | 'home'>('the-vista');
  const [utmSource, setUtmSource] = useState('meta');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState('vista_signature_launch');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [funnelEvents, setFunnelEvents] = useState<FunnelEventRecord[]>(() =>
    getFunnelEvents()
  );
  const sessionAttribution = useMemo(() => getUtmAttribution(), []);

  // Manual Hold Form
  const [holdVilla, setHoldVilla] = useState<VillaSlug>(VILLAS[0].slug);
  const [holdCheckIn, setHoldCheckIn] = useState<string>(addDays(todayStr, 3));
  const [holdCheckOut, setHoldCheckOut] = useState<string>(addDays(todayStr, 5));
  const [holdNote, setHoldNote] = useState<string>(HOLD_REASONS[0]);
  const [creatingHold, setCreatingHold] = useState(false);

  const isAdmin = isHostAdminEmail(user) || adminDocVerified;

  const builtCampaignUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://tabergfalls.com';
    const url = new URL(origin);
    if (utmTarget !== 'the-vista') {
      url.searchParams.set('page', utmTarget);
    }
    if (utmSource.trim()) url.searchParams.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) url.searchParams.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) url.searchParams.set('utm_campaign', utmCampaign.trim());
    return url.toString();
  }, [utmTarget, utmSource, utmMedium, utmCampaign]);

  const handleSaveTracking = (e: React.FormEvent) => {
    e.preventDefault();
    saveTrackingConfig({
      gaMeasurementId: gaIdDraft,
      metaPixelId: metaIdDraft,
    });
    setFeedback({
      type: 'ok',
      text: 'Tracking IDs saved and initialized for active dataLayer, gtag, and fbq funnel events.',
    });
  };

  const handleCopyCampaignUrl = async () => {
    try {
      await navigator.clipboard.writeText(builtCampaignUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setFeedback({ type: 'err', text: 'Unable to copy URL from clipboard.' });
    }
  };

  useEffect(() => {
    let active = true;
    if (!user || isHostAdminEmail(user)) {
      setAdminDocVerified(false);
      setCheckingRole(false);
      return;
    }
    setCheckingRole(true);
    getDoc(doc(db, 'admins', user.uid))
      .then((snap) => {
        if (active) setAdminDocVerified(snap.exists());
      })
      .catch(() => {
        if (active) setAdminDocVerified(false);
      })
      .finally(() => {
        if (active) setCheckingRole(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const loadAllReservations = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    const path = 'reservations';
    try {
      const snap = await getDocs(query(collection(db, path), limit(200)));
      const list: Reservation[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          guestUid: data.guestUid,
          confirmationCode: data.confirmationCode,
          villaSlug: data.villaSlug,
          villaName: data.villaName,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
          nights: data.nights,
          guests: data.guests,
          guestName: data.guestName,
          guestEmail: data.guestEmail,
          guestPhone: data.guestPhone,
          specialRequests: data.specialRequests || '',
          addons: data.addons || [],
          nightlyRate: data.nightlyRate,
          addonsTotal: data.addonsTotal,
          taxAmount: data.taxAmount,
          securityDeposit: data.securityDeposit,
          totalAmount: data.totalAmount,
          paymentMethod: data.paymentMethod || 'card',
          paymentPlan: data.paymentPlan || 'full',
          paymentSummary: data.paymentSummary || 'Card payment',
          amountPaidNow:
            typeof data.amountPaidNow === 'number' ? data.amountPaidNow : data.totalAmount,
          balanceDue: typeof data.balanceDue === 'number' ? data.balanceDue : 0,
          status: data.status,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      list.sort((a, b) => (b.checkIn > a.checkIn ? 1 : -1));
      setAllReservations(list);
      const hasPending = list.some((r) => r.status === 'pending');
      if (!hasPending) {
        setStatusFilter((prev) => (prev === 'pending' ? 'all' : prev));
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        setFeedback({
          type: 'err',
          text: 'Unable to load guest reservations. Verify your host Google account.',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadAllReservations();
    }
  }, [isAdmin, loadAllReservations]);

  const handleAdminSignIn = async () => {
    setFeedback(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to sign in with Google.',
      });
    }
  };

  const handleUpdateBookingStatus = async (
    res: Reservation,
    nextStatus: 'confirmed' | 'declined' | 'cancelled'
  ) => {
    setBusyId(res.id);
    setFeedback(null);
    const nextAvailabilityStatus = nextStatus === 'confirmed' ? 'confirmed' : 'cancelled';
    const path = `reservations/${res.id}`;
    try {
      const availRef = doc(db, 'availability', res.id);
      const availSnap = await getDoc(availRef);

      const batch = writeBatch(db);
      batch.update(doc(db, 'reservations', res.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      if (availSnap.exists()) {
        batch.update(availRef, {
          status: nextAvailabilityStatus,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();

      setAllReservations((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, status: nextStatus } : item))
      );
      onReservationStatusChanged(res.id, nextStatus);
      const label =
        nextStatus === 'confirmed'
          ? `Accepted & confirmed ${res.confirmationCode} (${res.villaName}).`
          : nextStatus === 'declined'
          ? `Declined ${res.confirmationCode} and released calendar dates.`
          : `Cancelled ${res.confirmationCode} and released calendar dates.`;
      setFeedback({ type: 'ok', text: label });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setFeedback({
          type: 'err',
          text: 'Could not update reservation status. Please refresh and try again.',
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateManualHold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setFeedback(null);

    if (!holdCheckIn || !holdCheckOut || holdCheckIn >= holdCheckOut) {
      setFeedback({
        type: 'err',
        text: 'Check-out date must be after check-in date.',
      });
      return;
    }

    if (!isVillaAvailable(holdVilla, holdCheckIn, holdCheckOut, availabilityBlocks)) {
      setFeedback({
        type: 'err',
        text: 'Selected villa already has a booking or hold overlapping those dates.',
      });
      return;
    }

    setCreatingHold(true);
    const blockRef = doc(collection(db, 'availability'));
    const cleanNote = holdNote.trim().slice(0, 120) || 'Owner Hold';

    try {
      await setDoc(blockRef, {
        reservationId: blockRef.id,
        guestUid: user.uid,
        villaSlug: holdVilla,
        checkIn: holdCheckIn,
        checkOut: holdCheckOut,
        status: 'confirmed',
        source: 'manual_hold',
        note: cleanNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      onManualHoldCreated({
        id: blockRef.id,
        reservationId: blockRef.id,
        guestUid: user.uid,
        villaSlug: holdVilla,
        checkIn: holdCheckIn,
        checkOut: holdCheckOut,
        status: 'confirmed',
        source: 'manual_hold',
        note: cleanNote,
      });

      const villaName =
        VILLAS.find((v) => v.slug === holdVilla)?.shortName || holdVilla;
      setFeedback({
        type: 'ok',
        text: `Reserved ${villaName} from ${formatDisplayDate(
          holdCheckIn
        )} to ${formatDisplayDate(holdCheckOut)} (${cleanNote}).`,
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `availability/${blockRef.id}`);
      } catch {
        setFeedback({
          type: 'err',
          text: 'Unable to create manual hold. Check dates and host sign-in.',
        });
      }
    } finally {
      setCreatingHold(false);
    }
  };

  const handleReleaseManualHold = async (block: AvailabilityBlock) => {
    setBusyId(block.id);
    setFeedback(null);
    const path = `availability/${block.id}`;
    try {
      await updateDoc(doc(db, 'availability', block.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      onManualHoldReleased(block.id);
      setFeedback({
        type: 'ok',
        text: `Released manual hold for ${formatDisplayDate(block.checkIn)} – ${formatDisplayDate(
          block.checkOut
        )}.`,
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setFeedback({
          type: 'err',
          text: 'Unable to release hold. Please refresh and try again.',
        });
      }
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = useMemo(
    () => allReservations.filter((r) => r.status === 'pending').length,
    [allReservations]
  );
  const confirmedCount = useMemo(
    () => allReservations.filter((r) => r.status === 'confirmed').length,
    [allReservations]
  );
  const confirmedRevenue = useMemo(
    () =>
      allReservations
        .filter((r) => r.status === 'confirmed')
        .reduce((sum, r) => sum + (r.totalAmount || 0), 0),
    [allReservations]
  );
  const activeManualHolds = useMemo(
    () =>
      availabilityBlocks.filter(
        (b) => b.source === 'manual_hold' && (b.status === 'confirmed' || b.status === 'pending')
      ),
    [availabilityBlocks]
  );

  const filteredReservations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allReservations.filter((r) => {
      if (statusFilter === 'pending' && r.status !== 'pending') return false;
      if (statusFilter === 'confirmed' && r.status !== 'confirmed') return false;
      if (
        statusFilter === 'closed' &&
        r.status !== 'declined' &&
        r.status !== 'cancelled'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.confirmationCode.toLowerCase().includes(q) ||
        r.guestName.toLowerCase().includes(q) ||
        r.guestEmail.toLowerCase().includes(q) ||
        r.villaName.toLowerCase().includes(q)
      );
    });
  }, [allReservations, statusFilter, searchTerm]);

  if (!user || checkingRole || !isAdmin) {
    return (
      <div className="max-w-[720px] mx-auto px-6 py-24">
        <div className="bg-[#1F2A1F] border border-white/15 p-8 sm:p-10 text-center space-y-5">
          <Lock className="w-8 h-8 text-[#D3A976] mx-auto" />
          <div>
            <div className="text-xs tracking-[0.18em] text-[#D4B787] mb-2">
              Host Management Console
            </div>
            <h1 className="font-display text-3xl font-normal text-[#F5F1E8]">
              Authorized Host Sign-In Required
            </h1>
          </div>
          <p className="text-sm font-light text-[#D0D5CE] leading-relaxed max-w-md mx-auto">
            {checkingRole
              ? 'Verifying host permissions...'
              : user
              ? `Signed in as ${user.email}. Only the authorized Tàberg Falls host account (${ADMIN_EMAIL}) can confirm bookings or block calendar dates.`
              : `Sign in with the host Google account (${ADMIN_EMAIL}) to review pending booking requests, confirm stays, and reserve dates manually.`}
          </p>

          {feedback && (
            <p className="text-xs text-[#F5C5B8] bg-[#47211B] border border-[#8C3B2B] p-2.5">
              {feedback.text}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={handleAdminSignIn}
                className="px-6 py-2.5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await signOut(auth);
                  await handleAdminSignIn();
                }}
                className="px-6 py-2.5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
              >
                Switch Google Account
              </button>
            )}
            <button
              type="button"
              onClick={onBackToSite}
              className="px-6 py-2.5 border border-white/20 text-[#F5F1E8] text-sm font-medium hover:bg-white/5 transition-colors cursor-pointer"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1120px] mx-auto px-6 pt-14 sm:pt-16 pb-24 space-y-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/15">
        <div>
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.18em] text-[#D4B787] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Host Management Console · {user.email}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#F5F1E8]">
            Reservations &amp; Calendar Control
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#151A14]/80 border border-white/15">
            <button
              type="button"
              onClick={() => setConsoleTab('bookings')}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                consoleTab === 'bookings'
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'text-[#D0D5CE] hover:text-white'
              }`}
            >
              Bookings &amp; Calendar
            </button>
            <button
              type="button"
              onClick={() => {
                setFunnelEvents(getFunnelEvents());
                setConsoleTab('audit');
              }}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                consoleTab === 'audit'
                  ? 'bg-[#D3A976] text-[#151A14]'
                  : 'text-[#D0D5CE] hover:text-white'
              }`}
            >
              Audit, Landing &amp; Tracking
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              void loadAllReservations();
              void onRefreshAvailability();
              setFunnelEvents(getFunnelEvents());
            }}
            disabled={loading}
            className="px-4 py-2 bg-[#1F2A1F] border border-white/15 text-xs font-medium text-[#F5F1E8] hover:border-[#D3A976] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onBackToSite}
            className="px-4 py-2 border border-white/20 text-xs font-medium text-[#D0D5CE] hover:text-white transition-colors cursor-pointer"
          >
            View Guest Site
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#1F2A1F] border border-white/15 p-5">
          <div className="text-xs text-[#A9B0A6]">Pending Approval</div>
          <div className="font-mono-tabular text-3xl font-medium text-[#D3A976] mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="bg-[#1F2A1F] border border-white/15 p-5">
          <div className="text-xs text-[#A9B0A6]">Confirmed Stays</div>
          <div className="font-mono-tabular text-3xl font-medium text-[#89C494] mt-1">
            {confirmedCount}
          </div>
        </div>
        <div className="bg-[#1F2A1F] border border-white/15 p-5">
          <div className="text-xs text-[#A9B0A6]">Manual Date Holds</div>
          <div className="font-mono-tabular text-3xl font-medium text-[#F5F1E8] mt-1">
            {activeManualHolds.length}
          </div>
        </div>
        <div className="bg-[#1F2A1F] border border-white/15 p-5">
          <div className="text-xs text-[#A9B0A6]">Confirmed Revenue</div>
          <div className="font-mono-tabular text-3xl font-medium text-[#D3A976] mt-1">
            {formatCurrencyExact(confirmedRevenue)}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 border text-xs font-medium flex items-center justify-between gap-4 ${
            feedback.type === 'ok'
              ? 'bg-[#1B2F22] border-[#4B8A61] text-[#B7E4C7]'
              : 'bg-[#47211B] border-[#8C3B2B] text-[#F5C5B8]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split: Bookings & Calendar OR Website Audit, Landing Page & Tracking */}
      {consoleTab === 'audit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7: Website Audit & Optimization Fixes + Campaign UTM Builder */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs tracking-[0.16em] text-[#D4B787]">
                    Website Audit &amp; Conversion Checklist
                  </div>
                  <h2 className="font-display text-2xl font-normal text-[#F5F1E8] mt-1">
                    Optimization &amp; Technical Fixes Applied
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onOpenVistaLanding}
                  className="px-3.5 py-2 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>Preview The Vista Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  {
                    title: '01. Dedicated Signature Villa Landing Page (The Vista)',
                    detail:
                      'Live campaign destination (?page=the-vista) with 5 real photos, architectural highlights, direct vs. OTA savings calculator, and scoped Vista availability calendar.',
                  },
                  {
                    title: '02. Booking Journey & Conversion Improvements',
                    detail:
                      'Added 3-step progress bar (Dates → Payment → Confirmed), inline ~14% OTA fee savings proof, and direct Google Sign-In flow inside checkout.',
                  },
                  {
                    title: '03. Technical Routing, Mobile Navigation & SEO',
                    detail:
                      'Fixed missing mobile nav links with a slide-down drawer, synced URL query deep-links (?page=...), improved hero spacing, and added Schema.org LodgingBusiness + dynamic OpenGraph tags.',
                  },
                  {
                    title: '04. Funnel Tracking & UTM Attribution Layer',
                    detail:
                      'Captures utm_source, utm_medium, utm_campaign and dispatches page_view, view_item, search, begin_checkout, add_payment_info, and purchase events to dataLayer, gtag, and Meta Pixel.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-4 bg-[#151A14] border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#F5F1E8]">
                        {item.title}
                      </span>
                      <span className="text-[11px] font-medium text-[#89C494] shrink-0">
                        Implemented
                      </span>
                    </div>
                    <p className="text-xs font-light text-[#D0D5CE] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Campaign URL & UTM Link Builder */}
            <section className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4">
              <div>
                <div className="text-xs tracking-[0.16em] text-[#D4B787]">
                  Landing Page Recommendations
                </div>
                <h2 className="font-display text-2xl font-normal text-[#F5F1E8] mt-1">
                  Campaign UTM Link Builder
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[#D0D5CE] mb-1">Destination Page</label>
                  <select
                    value={utmTarget}
                    onChange={(e) =>
                      setUtmTarget(e.target.value as 'the-vista' | 'stays' | 'home')
                    }
                    className="w-full px-3 py-2 bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none cursor-pointer"
                  >
                    <option value="the-vista">The Vista Flagship (Default Landing Page)</option>
                    <option value="stays">All 6 Stays Availability Page</option>
                    <option value="home">Resort Overview Page</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#D0D5CE] mb-1">utm_source</label>
                  <input
                    type="text"
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    placeholder="meta, google, email"
                    className="w-full px-3 py-2 bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                  />
                </div>
                <div>
                  <label className="block text-[#D0D5CE] mb-1">utm_medium</label>
                  <input
                    type="text"
                    value={utmMedium}
                    onChange={(e) => setUtmMedium(e.target.value)}
                    placeholder="paid_social, cpc, newsletter"
                    className="w-full px-3 py-2 bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                  />
                </div>
                <div>
                  <label className="block text-[#D0D5CE] mb-1">utm_campaign</label>
                  <input
                    type="text"
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    placeholder="vista_signature_launch"
                    className="w-full px-3 py-2 bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                  />
                </div>
              </div>

              <div className="bg-[#151A14] border border-white/15 p-3 flex items-center justify-between gap-3">
                <code className="text-[11px] font-mono-tabular text-[#D3A976] truncate">
                  {builtCampaignUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCampaignUrl}
                  className="px-3 py-1.5 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
            </section>
          </div>

          {/* Right 5: Tracking Integrations & Live Session Funnel Log */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSaveTracking}
              className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-[#D3A976]">
                <BarChart3 className="w-4 h-4" />
                <h2 className="font-display text-2xl font-normal text-[#F5F1E8]">
                  Tracking &amp; Pixel IDs
                </h2>
              </div>
              <p className="text-xs font-light text-[#D0D5CE] leading-relaxed">
                Connect your Google Analytics 4 (G-...) and Meta Pixel IDs to receive live booking funnel events alongside GTM dataLayer tracking.
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-[#D0D5CE] mb-1">
                    GA4 Measurement ID
                  </label>
                  <input
                    type="text"
                    value={gaIdDraft}
                    onChange={(e) => setGaIdDraft(e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full px-3 py-2 font-mono-tabular bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#D0D5CE] mb-1">
                    Meta Pixel ID
                  </label>
                  <input
                    type="text"
                    value={metaIdDraft}
                    onChange={(e) => setMetaIdDraft(e.target.value)}
                    placeholder="123456789012345"
                    className="w-full px-3 py-2 font-mono-tabular bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
                >
                  Save &amp; Initialize Pixels
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('view_item', 'QA Test Event (The Vista)', {
                      item_id: 'the-vista-at-taberg-falls',
                      value: 660,
                      currency: 'USD',
                    });
                    setFunnelEvents(getFunnelEvents());
                  }}
                  className="py-2.5 px-3 border border-white/20 text-xs text-[#F5F1E8] hover:border-[#D3A976] transition-colors cursor-pointer"
                >
                  Fire Test Event
                </button>
              </div>
            </form>

            <div className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#D3A976]">
                  <Activity className="w-4 h-4" />
                  <h3 className="font-display text-xl font-normal text-[#F5F1E8]">
                    Live Session Funnel Log
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearFunnelEvents();
                    setFunnelEvents([]);
                  }}
                  className="text-[11px] text-[#A9B0A6] hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              </div>

              {sessionAttribution && (
                <div className="p-3 bg-[#151A14] border border-white/10 text-[11px] font-mono-tabular text-[#D0D5CE] space-y-1">
                  <div>
                    Source: {sessionAttribution.utm_source || 'direct'} · Medium:{' '}
                    {sessionAttribution.utm_medium || 'none'}
                  </div>
                  <div>
                    Campaign: {sessionAttribution.utm_campaign || 'none'} · Entry:{' '}
                    {sessionAttribution.landingPage}
                  </div>
                </div>
              )}

              {funnelEvents.length === 0 ? (
                <p className="text-xs text-[#A9B0A6]">
                  No funnel events recorded in this browser session yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {funnelEvents.slice(0, 15).map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 bg-[#151A14] border border-white/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-[#D3A976]">{ev.event}</div>
                        <div className="text-[#D5DAD2] truncate">{ev.label}</div>
                      </div>
                      {typeof ev.value === 'number' && (
                        <span className="font-mono-tabular text-[#89C494] shrink-0">
                          {formatCurrencyExact(ev.value)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Guest Reservations Approval & Management */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-normal text-[#F5F1E8]">
              Guest Booking Requests
            </h2>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A9B0A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search code, guest, or villa..."
                className="pl-8 pr-3 py-1.5 bg-[#1F2A1F] border border-white/15 text-xs text-[#F5F1E8] placeholder:text-[#7B8278] focus:outline-none focus:border-[#D3A976]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#151A14]/80 border border-white/15">
            {(
              [
                { id: 'pending', label: `Pending (${pendingCount})` },
                { id: 'confirmed', label: `Confirmed (${confirmedCount})` },
                { id: 'closed', label: 'Declined / Cancelled' },
                { id: 'all', label: `All (${allReservations.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#D3A976] text-[#151A14]'
                    : 'text-[#D0D5CE] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#A9B0A6] border border-white/10 bg-[#1F2A1F]/40">
              Loading reservations...
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#A9B0A6] border border-white/10 bg-[#1F2A1F]/40 px-6">
              No reservations match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReservations.map((res) => {
                const statusColor =
                  res.status === 'pending'
                    ? 'text-[#D3A976]'
                    : res.status === 'confirmed'
                    ? 'text-[#89C494]'
                    : 'text-[#E8A899]';
                const statusLabel =
                  res.status === 'pending'
                    ? 'Pending Confirmation'
                    : res.status === 'confirmed'
                    ? 'Confirmed'
                    : res.status === 'declined'
                    ? 'Declined'
                    : 'Cancelled';

                return (
                  <article
                    key={res.id}
                    className="bg-[#1F2A1F] border border-white/15 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono-tabular text-[#D3A976]">
                          {res.confirmationCode} · {res.villaName}
                        </div>
                        <h3 className="font-display text-xl text-[#F5F1E8] mt-0.5">
                          {res.guestName}
                        </h3>
                        <div className="text-xs text-[#A9B0A6]">
                          {res.guestEmail} · {res.guestPhone}
                        </div>
                      </div>

                      <span className={`text-xs font-semibold ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t border-white/10 text-xs font-mono-tabular text-[#D0D5CE]">
                      <div>
                        Dates: {formatDisplayDate(res.checkIn)} —{' '}
                        {formatDisplayDate(res.checkOut)} ({res.nights} nights · {res.guests}{' '}
                        {res.guests === 1 ? 'Adult' : 'Adults'})
                      </div>
                      <div className="sm:text-right">
                        Paid {formatCurrencyExact(res.amountPaidNow)} ({res.paymentSummary})
                        {res.balanceDue > 0
                          ? ` · Bal ${formatCurrencyExact(res.balanceDue)}`
                          : ''}
                      </div>
                    </div>

                    {res.specialRequests && (
                      <div className="text-xs text-[#D5DAD2] bg-[#151A14] border border-white/10 p-2.5">
                        Guest Note: {res.specialRequests}
                      </div>
                    )}

                    {/* Host Action Controls */}
                    {res.status === 'pending' && (
                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={() => handleUpdateBookingStatus(res, 'confirmed')}
                          className="px-4 py-2 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {busyId === res.id ? 'Updating...' : 'Accept & Confirm Stay'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={() => handleUpdateBookingStatus(res, 'declined')}
                          className="px-4 py-2 border border-[#C96B5A]/60 text-[#F4B8AC] text-xs font-medium hover:bg-[#4D221C]/70 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Decline &amp; Release Dates</span>
                        </button>
                      </div>
                    )}

                    {res.status === 'confirmed' && (
                      <div className="pt-3 border-t border-white/10 flex justify-end">
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={() => handleUpdateBookingStatus(res, 'cancelled')}
                          className="text-xs font-medium text-[#E8A899] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
                        >
                          {busyId === res.id ? 'Cancelling...' : 'Cancel Stay & Release Dates'}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Manual Date Reserve / Block Manager */}
        <aside className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleCreateManualHold}
            className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#D3A976]">
              <CalendarPlus className="w-4 h-4" />
              <h2 className="font-display text-2xl font-normal text-[#F5F1E8]">
                Reserve / Block Dates Manually
              </h2>
            </div>
            <p className="text-xs font-light text-[#D0D5CE] leading-relaxed">
              Mark dates as reserved for walk-ins, external bookings (Airbnb/VRBO), or maintenance. Blocked dates immediately highlight on all site calendars.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                Villa
              </label>
              <select
                value={holdVilla}
                onChange={(e) => setHoldVilla(e.target.value as VillaSlug)}
                className="w-full px-3 py-2.5 text-xs bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976] cursor-pointer"
              >
                {VILLAS.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.shortName} (${v.basePrice}/nt)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={holdCheckIn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHoldCheckIn(val);
                    if (val && (!holdCheckOut || holdCheckOut <= val)) {
                      setHoldCheckOut(addDays(val, 1));
                    }
                  }}
                  className="w-full px-3 py-2 text-xs font-mono-tabular bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  min={holdCheckIn ? addDays(holdCheckIn, 1) : addDays(todayStr, 1)}
                  value={holdCheckOut}
                  onChange={(e) => setHoldCheckOut(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D0D5CE] mb-1">
                Hold Reason (non-PII label)
              </label>
              <select
                value={HOLD_REASONS.includes(holdNote) ? holdNote : 'custom'}
                onChange={(e) => {
                  if (e.target.value !== 'custom') setHoldNote(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976] mb-2 cursor-pointer"
              >
                {HOLD_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
                <option value="custom">Custom note...</option>
              </select>
              <input
                type="text"
                maxLength={120}
                value={holdNote}
                onChange={(e) => setHoldNote(e.target.value)}
                placeholder="Reason for manual hold"
                className="w-full px-3 py-2 text-xs bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
              />
            </div>

            <button
              type="submit"
              disabled={creatingHold}
              className="w-full py-2.5 px-4 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer disabled:opacity-50"
            >
              {creatingHold ? 'Blocking Dates...' : 'Mark Dates as Reserved'}
            </button>
          </form>

          {/* Active Manual Holds List */}
          <div className="bg-[#1F2A1F] border border-white/15 p-6 space-y-4">
            <h3 className="font-display text-xl font-normal text-[#F5F1E8]">
              Active Manual Holds ({activeManualHolds.length})
            </h3>
            {activeManualHolds.length === 0 ? (
              <p className="text-xs text-[#A9B0A6]">
                No manual blocks active right now.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeManualHolds.map((block) => {
                  const villaName =
                    VILLAS.find((v) => v.slug === block.villaSlug)?.shortName ||
                    block.villaSlug;
                  return (
                    <div
                      key={block.id}
                      className="p-3 bg-[#151A14] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F5F1E8]">
                          {villaName} · {block.note || 'Manual Hold'}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#D3A976]">
                          {formatDisplayDate(block.checkIn)} —{' '}
                          {formatDisplayDate(block.checkOut)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === block.id}
                        onClick={() => handleReleaseManualHold(block)}
                        className="px-2.5 py-1.5 border border-white/20 text-[11px] text-[#E8A899] hover:border-[#E8A899] transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <Unlock className="w-3 h-3" />
                        <span>Release</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
      )}
    </div>
  );
};
