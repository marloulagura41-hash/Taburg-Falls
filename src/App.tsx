import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { MapPin, Menu, X } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { LocalFavoritesPage } from './components/LocalFavoritesPage';
import { MyBookingsDrawer } from './components/MyBookingsDrawer';
import { StaysPage } from './components/StaysPage';
import { VillaBookingModal } from './components/VillaBookingModal';
import { VistaLandingPage } from './components/VistaLandingPage';
import { VILLAS } from './data/villas';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AvailabilityBlock,
  Reservation,
  ReservationStatus,
  Villa,
} from './types/booking';
import { addDays, getNightsBetween, toDateString } from './utils/dates';
import {
  captureUtmAttribution,
  initializeTrackingPixels,
  trackFunnelEvent,
  updateDocumentSeo,
} from './utils/tracking';

export type SitePage = 'home' | 'the-vista' | 'stays' | 'experiences' | 'about' | 'admin';

const VALID_PAGES: SitePage[] = [
  'home',
  'the-vista',
  'stays',
  'experiences',
  'about',
  'admin',
];

const PAGE_SEO: Record<SitePage, { title: string; description: string }> = {
  home: {
    title: 'Tàberg Falls — Private Mirror Villas & Direct Stays',
    description:
      'Book private adults-only mirror villas overlooking East Branch Fish Creek in Tàberg, NY. Enjoy $0 cleaning fees, live availability, and direct rates.',
  },
  'the-vista': {
    title: 'The Vista at Tàberg Falls — Signature Waterfall Villa',
    description:
      'Reserve The Vista at Tàberg Falls: elevated waterfall views, private outdoor cedar hot tub, mirrored glass walls, and $0 cleaning fees when you book direct.',
  },
  stays: {
    title: 'All 6 Mirror Villas & Live Availability — Tàberg Falls',
    description:
      'Compare rates and live availability across all six Tàberg Falls mirror villas in Annsville & Tàberg, NY. Instant direct booking with 50/50 split deposit.',
  },
  experiences: {
    title: 'Local Favorites, Waterfalls & Dining — Tàberg Falls',
    description:
      'Discover Adirondack state parks, waterfalls, Delta Lake, and top Mohawk Valley dining minutes from Tàberg Falls Private Villas.',
  },
  about: {
    title: 'Our Story & Adirondack Location — Tàberg Falls',
    description:
      'Learn the story behind Tàberg Falls Private Villas and explore directions, drive times, and our interactive location map in Oneida County, NY.',
  },
  admin: {
    title: 'Host Management Console — Tàberg Falls',
    description:
      'Host reservations control, manual calendar holds, website audit checklist, and campaign tracking console for Tàberg Falls.',
  },
};

function readInitialPageFromUrl(): SitePage {
  if (typeof window === 'undefined') return 'the-vista';
  const params = new URLSearchParams(window.location.search);
  const p = params.get('page');
  if (p && VALID_PAGES.includes(p as SitePage)) {
    return p as SitePage;
  }
  return 'the-vista';
}

function readInitialVillaFromUrl(): Villa | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('villa');
  if (!slug) return null;
  return VILLAS.find((v) => v.slug === slug) || null;
}

function TabergFallsWebsite() {
  const todayStr = useMemo(() => toDateString(new Date()), []);
  const defaultCheckIn = useMemo(() => addDays(todayStr, 7), [todayStr]);
  const defaultCheckOut = useMemo(() => addDays(todayStr, 10), [todayStr]);

  const [currentPage, setCurrentPage] = useState<SitePage>(readInitialPageFromUrl);
  const [checkIn, setCheckIn] = useState<string>(defaultCheckIn);
  const [checkOut, setCheckOut] = useState<string>(defaultCheckOut);
  const [guests, setGuests] = useState<number>(2);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [availabilityBlocks, setAvailabilityBlocks] = useState<AvailabilityBlock[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState<boolean>(true);
  const [availabilityError, setAvailabilityError] = useState<string>('');

  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState<boolean>(false);

  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(
    readInitialVillaFromUrl
  );
  const [bookingsOpen, setBookingsOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    captureUtmAttribution();
    initializeTrackingPixels();
  }, []);

  useEffect(() => {
    updateDocumentSeo(PAGE_SEO[currentPage]);
    trackFunnelEvent('page_view', `Viewed ${currentPage}`, {
      page_path: currentPage === 'the-vista' ? '/' : `/?page=${currentPage}`,
      page_title: PAGE_SEO[currentPage].title,
    });
  }, [currentPage]);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(readInitialPageFromUrl());
      setMobileMenuOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadAvailability = useCallback(async () => {
    setAvailabilityLoading(true);
    setAvailabilityError('');
    const path = 'availability';
    try {
      const q = query(
        collection(db, path),
        where('status', 'in', ['pending', 'confirmed']),
        limit(200)
      );
      const snap = await getDocs(q);
      const items: AvailabilityBlock[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          reservationId: data.reservationId,
          guestUid: data.guestUid,
          villaSlug: data.villaSlug,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
          status: data.status,
          source: data.source || 'guest_booking',
          note: data.note || '',
        };
      });
      setAvailabilityBlocks(items);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        setAvailabilityError('Live calendar sync is temporarily unavailable.');
      }
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const loadMyReservations = useCallback(async (uid: string) => {
    setReservationsLoading(true);
    const path = 'reservations';
    try {
      const q = query(
        collection(db, path),
        where('guestUid', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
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
      setMyReservations(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    } finally {
      setReservationsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setMyReservations([]);
      return;
    }
    void loadMyReservations(user.uid);
  }, [authReady, user, loadMyReservations]);

  const nights = useMemo(() => getNightsBetween(checkIn, checkOut), [checkIn, checkOut]);
  const hasValidRange = Boolean(checkIn && checkOut && nights >= 2);

  const handleCheckInChange = (nextCheckIn: string) => {
    setCheckIn(nextCheckIn);
    if (!nextCheckIn) return;
    const minOut = addDays(nextCheckIn, 2);
    if (!checkOut || checkOut < minOut) {
      setCheckOut(minOut);
    }
  };

  const handleCheckOutChange = (nextCheckOut: string) => {
    if (checkIn && nextCheckOut <= checkIn) {
      setCheckOut(addDays(checkIn, 2));
      return;
    }
    setCheckOut(nextCheckOut);
  };

  const handleStartOver = () => {
    setCheckIn(defaultCheckIn);
    setCheckOut(defaultCheckOut);
    setGuests(2);
  };

  const navigateTo = (page: SitePage) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (page === 'the-vista') {
        url.searchParams.delete('page');
      } else {
        url.searchParams.set('page', page);
      }
      url.searchParams.delete('villa');
      window.history.pushState({}, '', url.pathname + url.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToFaq = () => {
    setMobileMenuOpen(false);
    if (currentPage !== 'home' && currentPage !== 'stays' && currentPage !== 'the-vista') {
      navigateTo('home');
      setTimeout(() => {
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleReservationCreated = (reservation: Reservation) => {
    setMyReservations((prev) => [reservation, ...prev]);
    setAvailabilityBlocks((prev) => [
      ...prev,
      {
        id: reservation.id,
        reservationId: reservation.id,
        guestUid: reservation.guestUid,
        villaSlug: reservation.villaSlug,
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        status: reservation.status === 'pending' ? 'pending' : 'confirmed',
        source: 'guest_booking',
        note: '',
      },
    ]);
  };

  const handleReservationCancelled = (reservationId: string) => {
    setMyReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, status: 'cancelled' } : r))
    );
    setAvailabilityBlocks((prev) => prev.filter((b) => b.reservationId !== reservationId));
  };

  const handleAdminReservationStatusChanged = (
    reservationId: string,
    status: ReservationStatus
  ) => {
    setMyReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, status } : r))
    );
    if (status === 'confirmed') {
      setAvailabilityBlocks((prev) =>
        prev.map((b) =>
          b.reservationId === reservationId ? { ...b, status: 'confirmed' } : b
        )
      );
    } else if (status === 'declined' || status === 'cancelled') {
      setAvailabilityBlocks((prev) =>
        prev.filter((b) => b.reservationId !== reservationId)
      );
    }
  };

  const handleManualHoldCreated = (block: AvailabilityBlock) => {
    setAvailabilityBlocks((prev) => [block, ...prev]);
  };

  const handleManualHoldReleased = (blockId: string) => {
    setAvailabilityBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleUpdatedNote = (reservationId: string, specialRequests: string) => {
    setMyReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, specialRequests } : r))
    );
  };

  const activeBookingsCount = myReservations.filter(
    (r) => r.status === 'confirmed' || r.status === 'pending'
  ).length;

  return (
    <div className="min-h-screen bg-[#151A14] text-[#F5F1E8] flex flex-col">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar Contract: Strict 1-row, 3-zone header */}
      <header className="sticky top-0 z-40 bg-[#161616]/90 backdrop-blur-md border-b border-white/20">
        <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Official Tàberg Falls Logo */}
          <button
            type="button"
            onClick={() => navigateTo('the-vista')}
            className="flex items-center shrink-0 hover:opacity-85 transition-opacity cursor-pointer"
            aria-label="The Vista at Tàberg Falls home"
          >
            <img
              src="/photos/taberg-falls-logo.svg"
              alt="Tàberg Falls"
              className="h-10 w-auto block"
            />
          </button>

          {/* Zone 2: 5 Clean Single-Line Website Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm text-[#F5F1E8]">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'home' ? 'text-[#D3A976]' : ''
              }`}
            >
              Villas
            </button>
            <button
              type="button"
              onClick={() => navigateTo('stays')}
              className={`hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'stays' ? 'text-[#D3A976]' : ''
              }`}
            >
              All Stays
            </button>
            <button
              type="button"
              onClick={() => navigateTo('experiences')}
              className={`hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'experiences' ? 'text-[#D3A976]' : ''
              }`}
            >
              Local Favorites
            </button>
            <button
              type="button"
              onClick={() => navigateTo('about')}
              className={`hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'about' ? 'text-[#D3A976]' : ''
              }`}
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => setBookingsOpen(true)}
              className="hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              My Bookings{activeBookingsCount > 0 ? ` (${activeBookingsCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button (+ compact mobile drawer trigger) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (currentPage === 'the-vista') {
                  setSelectedVilla(VILLAS[0]);
                } else {
                  navigateTo('the-vista');
                }
              }}
              className="px-5 py-2 bg-[#1F2A1F] text-[#F5F1E8] text-sm font-medium border border-white/20 hover:bg-[#2E3D2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentPage === 'the-vista' ? 'Reserve The Vista' : 'The Vista Flagship'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle site menu"
              className="md:hidden w-9 h-9 flex items-center justify-center border border-white/20 bg-[#1F2A1F] text-[#F5F1E8] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/15 bg-[#151A14] px-6 py-4 space-y-2 text-sm">
            {(
              [
                { id: 'the-vista', label: 'The Vista (Signature Villa)' },
                { id: 'home', label: 'Villas Overview' },
                { id: 'stays', label: 'All 6 Stays' },
                { id: 'experiences', label: 'Local Favorites' },
                { id: 'about', label: 'About Us & Map' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`block w-full text-left py-2 border-b border-white/10 cursor-pointer ${
                  currentPage === item.id ? 'text-[#D3A976] font-medium' : 'text-[#F5F1E8]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleJumpToFaq}
              className="block w-full text-left py-2 border-b border-white/10 text-[#F5F1E8] cursor-pointer"
            >
              FAQ
            </button>
            <div className="pt-2 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setBookingsOpen(true);
                }}
                className="text-[#D3A976] font-medium cursor-pointer"
              >
                My Bookings{activeBookingsCount > 0 ? ` (${activeBookingsCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="text-xs text-[#A9B0A6] hover:text-white cursor-pointer"
              >
                Host Console
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Active Website Page */}
      <main
        className={`flex-1 ${
          currentPage !== 'home' && currentPage !== 'the-vista' ? 'tf-forest-canvas' : ''
        }`}
      >
        {currentPage === 'home' && (
          <HomePage
            todayStr={todayStr}
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            nights={nights}
            hasValidRange={hasValidRange}
            availabilityBlocks={availabilityBlocks}
            onCheckInChange={handleCheckInChange}
            onCheckOutChange={handleCheckOutChange}
            onGuestsChange={setGuests}
            onSelectVilla={(v) => setSelectedVilla(v)}
            onNavigate={(page) => navigateTo(page)}
          />
        )}

        {currentPage === 'the-vista' && (
          <VistaLandingPage
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            availabilityBlocks={availabilityBlocks}
            onChangeDates={(ci, co) => {
              setCheckIn(ci);
              setCheckOut(co);
            }}
            onGuestsChange={setGuests}
            onReserveVista={(v) => setSelectedVilla(v)}
            onSelectVilla={(v) => setSelectedVilla(v)}
            onBrowseAllStays={() => navigateTo('stays')}
          />
        )}

        {currentPage === 'stays' && (
          <StaysPage
            todayStr={todayStr}
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            nights={nights}
            hasValidRange={hasValidRange}
            availabilityBlocks={availabilityBlocks}
            availabilityLoading={availabilityLoading}
            availabilityError={availabilityError}
            onCheckInChange={handleCheckInChange}
            onCheckOutChange={handleCheckOutChange}
            onGuestsChange={setGuests}
            onStartOver={handleStartOver}
            onSelectVilla={(v) => setSelectedVilla(v)}
            onOpenMyBookings={() => setBookingsOpen(true)}
            onExploreVista={() => navigateTo('the-vista')}
          />
        )}

        {currentPage === 'experiences' && (
          <LocalFavoritesPage onGoToStays={() => navigateTo('stays')} />
        )}

        {currentPage === 'about' && (
          <AboutPage onGoToStays={() => navigateTo('stays')} />
        )}

        {currentPage === 'admin' && (
          <AdminDashboardPage
            user={user}
            availabilityBlocks={availabilityBlocks}
            onRefreshAvailability={loadAvailability}
            onReservationStatusChanged={handleAdminReservationStatusChanged}
            onManualHoldCreated={handleManualHoldCreated}
            onManualHoldReleased={handleManualHoldReleased}
            onOpenVistaLanding={() => navigateTo('the-vista')}
            onBackToSite={() => navigateTo('home')}
          />
        )}
      </main>

      {/* Authentic Forest Footer */}
      <footer className="tf-footer-canvas border-t border-white/10">
        <div className="max-w-[1120px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => navigateTo('the-vista')}
              className="inline-block hover:opacity-85 transition-opacity cursor-pointer"
            >
              <img
                src="/photos/hero-lockup-v2.svg"
                alt="Tàberg Falls — Private Villas"
                className="w-64 h-auto block"
              />
            </button>
            <p className="text-sm font-light text-[#D5DAD2] leading-relaxed max-w-sm">
              Six mirror villas. A waterfall. A river. Private, quiet, and built for two. Come to the water. Leave restored.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-medium tracking-wider text-[#D4B787]">
              Quick Menu
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F1E8]">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('the-vista')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  The Vista Flagship
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  Villas Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('stays')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  Stays
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('experiences')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  Local Favorites
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleJumpToFaq}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setBookingsOpen(true)}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  My Bookings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('admin')}
                  className="hover:text-[#D4B787] transition-colors cursor-pointer"
                >
                  Host Console
                </button>
              </li>
              {user && (
                <li>
                  <button
                    type="button"
                    onClick={() => void signOut(auth)}
                    className="hover:text-[#D4B787] transition-colors cursor-pointer"
                  >
                    Sign Out ({user.email})
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-sm font-medium tracking-wider text-[#D4B787]">
              Stays
            </h3>
            <ul className="space-y-1.5 text-sm text-[#F5F1E8]">
              {VILLAS.map((v) => (
                <li key={v.slug}>
                  <button
                    type="button"
                    onClick={() => setSelectedVilla(v)}
                    className="inline-flex items-center gap-2.5 py-1 hover:text-[#D4B787] transition-colors cursor-pointer text-left"
                  >
                    <span className="w-7 h-7 rounded-full bg-[#314131] flex items-center justify-center shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-[#F5F1E8]" />
                    </span>
                    <span>{v.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-[#0D110C]/80 border-t border-white/10">
          <div className="max-w-[1120px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/75">
            <span>Tàberg Falls · Annsville &amp; Tàberg, NY · info@tabergfalls.com</span>
            <a
              href="https://tabergfalls.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              tabergfalls.com
            </a>
          </div>
        </div>
      </footer>

      {/* Villa Booking Modal */}
      {selectedVilla && (
        <VillaBookingModal
          villa={selectedVilla}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
          initialGuests={guests}
          blocks={availabilityBlocks}
          user={user}
          onClose={() => setSelectedVilla(null)}
          onReservationCreated={handleReservationCreated}
          onOpenMyBookings={() => setBookingsOpen(true)}
        />
      )}

      {/* Guest Reservations Drawer */}
      <MyBookingsDrawer
        open={bookingsOpen}
        user={user}
        reservations={myReservations}
        loading={reservationsLoading}
        onClose={() => setBookingsOpen(false)}
        onCancelled={handleReservationCancelled}
        onUpdatedNote={handleUpdatedNote}
        onOpenAdmin={() => {
          setBookingsOpen(false);
          navigateTo('admin');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TabergFallsWebsite />
    </ErrorBoundary>
  );
}
