import React, { useState } from 'react';
import { User, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { Calendar, Check, ShieldCheck, X } from 'lucide-react';
import { VILLAS } from '../data/villas';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isHostAdminEmail,
  OperationType,
} from '../firebase';
import { Reservation } from '../types/booking';
import { formatCurrencyExact, formatDisplayDate } from '../utils/dates';
import { VillaImage } from './VillaImage';

interface MyBookingsDrawerProps {
  open: boolean;
  user: User | null;
  reservations: Reservation[];
  loading: boolean;
  onClose: () => void;
  onCancelled: (reservationId: string) => void;
  onUpdatedNote: (reservationId: string, specialRequests: string) => void;
  onOpenAdmin: () => void;
}

export const MyBookingsDrawer: React.FC<MyBookingsDrawerProps> = ({
  open,
  user,
  reservations,
  loading,
  onClose,
  onCancelled,
  onUpdatedNote,
  onOpenAdmin,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  if (!open) return null;

  const handleSignIn = async () => {
    setFeedback('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleSaveNote = async (res: Reservation) => {
    setBusyId(res.id);
    setFeedback('');
    const path = `reservations/${res.id}`;
    const trimmed = noteDraft.trim().slice(0, 500);
    try {
      await updateDoc(doc(db, 'reservations', res.id), {
        specialRequests: trimmed,
        updatedAt: serverTimestamp(),
      });
      onUpdatedNote(res.id, trimmed);
      setEditingId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setFeedback('Unable to update arrival notes. Please try again.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const PAID_CANCEL_NOTICE =
    'You cannot cancel a booking once payment has been made. Kindly contact Tàberg Falls at info@tabergfalls.com for assistance.';

  const handleCancelReservation = async (res: Reservation) => {
    if (res.amountPaidNow > 0) {
      setConfirmCancelId(null);
      setFeedback(PAID_CANCEL_NOTICE);
      return;
    }
    setBusyId(res.id);
    setFeedback('');
    const path = `reservations/${res.id}`;
    try {
      const availRef = doc(db, 'availability', res.id);
      const availSnap = await getDoc(availRef);

      const batch = writeBatch(db);
      batch.update(doc(db, 'reservations', res.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      if (availSnap.exists()) {
        batch.update(availRef, {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      onCancelled(res.id);
      setConfirmCancelId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch {
        setFeedback(PAID_CANCEL_NOTICE);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0D09]/75 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="My Reservations"
    >
      <div className="w-full max-w-xl bg-[#151A14] text-[#F5F1E8] h-full overflow-y-auto border-l border-white/15 flex flex-col">
        <div className="sticky top-0 z-10 bg-[#151A14]/95 backdrop-blur-md border-b border-white/15 px-6 py-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-normal text-[#F5F1E8]">
              My Reservations
            </h2>
            {user && (
              <p className="text-xs text-[#A9B0A6] mt-0.5">{user.email}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reservations drawer"
            className="w-9 h-9 flex items-center justify-center border border-white/20 bg-[#1F2A1F] text-[#F5F1E8] hover:bg-[#2B392B] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex-1 space-y-5">
          {/* Quick access to Host Management Console */}
          <div className="bg-[#1F2A1F] border border-[#D3A976]/35 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#D3A976] shrink-0" />
              <div className="text-xs text-[#D0D5CE] truncate">
                {isHostAdminEmail(user)
                  ? 'Host account signed in'
                  : 'Property owner or staff?'}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-3 py-1.5 bg-[#D3A976] text-[#151A14] text-xs font-semibold hover:bg-[#E0BC8E] transition-colors shrink-0 cursor-pointer"
            >
              Host Console
            </button>
          </div>

          {feedback && (
            <div className="p-3 bg-[#47211B] border border-[#8C3B2B] text-xs text-[#F5C5B8]">
              {feedback}
            </div>
          )}

          {!user ? (
            <div className="bg-[#1F2A1F] border border-white/15 p-8 text-center space-y-4">
              <Calendar className="w-8 h-8 text-[#D3A976] mx-auto stroke-[1.5]" />
              <h3 className="font-display text-2xl font-normal text-[#F5F1E8]">
                Access Your Tàberg Falls Stays
              </h3>
              <p className="text-sm font-light text-[#D0D5CE] leading-relaxed">
                Sign in with the Google account used at checkout to view confirmation codes, update arrival notes, or release reserved dates.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-6 py-2.5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          ) : loading ? (
            <div className="py-12 text-center text-sm text-[#A9B0A6]">
              Loading your reservations...
            </div>
          ) : reservations.length === 0 ? (
            <div className="bg-[#1F2A1F] border border-white/15 p-8 text-center space-y-3">
              <h3 className="font-display text-2xl font-normal text-[#F5F1E8]">
                No stays reserved yet
              </h3>
              <p className="text-sm font-light text-[#D0D5CE]">
                Choose your dates on any of the six mirror villas to book direct with instant confirmation.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 bg-[#D3A976] text-[#151A14] text-sm font-semibold hover:bg-[#E0BC8E] transition-colors cursor-pointer"
              >
                Browse Villas
              </button>
            </div>
          ) : (
            reservations.map((res) => {
              const villa = VILLAS.find((v) => v.slug === res.villaSlug);
              const isActive = res.status === 'pending' || res.status === 'confirmed';
              const statusLabel =
                res.status === 'pending'
                  ? 'Pending Approval'
                  : res.status === 'confirmed'
                  ? 'Confirmed'
                  : res.status === 'declined'
                  ? 'Declined'
                  : 'Cancelled';
              const statusClass =
                res.status === 'confirmed'
                  ? 'text-[#89C494]'
                  : res.status === 'pending'
                  ? 'text-[#D3A976]'
                  : 'text-[#E8A899]';

              return (
                <div
                  key={res.id}
                  className="bg-[#1F2A1F] border border-white/15 overflow-hidden"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-4 aspect-[4/3] sm:aspect-auto bg-[#0E120D]">
                      <VillaImage
                        src={villa?.images[0] || ''}
                        alt={res.villaName}
                        title={villa?.shortName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-8 p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono-tabular text-[#D3A976]">
                            {res.confirmationCode}
                          </div>
                          <h3 className="font-display text-xl font-normal text-[#F5F1E8]">
                            {res.villaName}
                          </h3>
                        </div>
                        <span className={`text-xs font-medium ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </div>

                      <div className="text-xs text-[#D0D5CE] space-y-1 font-mono-tabular">
                        <div>
                          {formatDisplayDate(res.checkIn)} — {formatDisplayDate(res.checkOut)} ({res.nights} nights)
                        </div>
                        <div>
                          {res.guests} {res.guests === 1 ? 'Adult' : 'Adults'} · Total{' '}
                          {formatCurrencyExact(res.totalAmount)}
                        </div>
                        <div className="text-[#A9B0A6]">
                          Paid {formatCurrencyExact(res.amountPaidNow)} via {res.paymentSummary}
                          {res.balanceDue > 0 ? ` · Balance due ${formatCurrencyExact(res.balanceDue)}` : ''}
                        </div>
                      </div>

                      {editingId === res.id ? (
                        <div className="space-y-2 pt-2 border-t border-white/10">
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-[#151A14] text-[#F5F1E8] border border-white/20 focus:outline-none focus:border-[#D3A976]"
                            placeholder="Add arrival window or note..."
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === res.id}
                              onClick={() => handleSaveNote(res)}
                              className="px-3 py-1.5 bg-[#D3A976] text-[#151A14] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Save Note
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1.5 text-xs text-[#A9B0A6] hover:text-[#F5F1E8] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        res.specialRequests && (
                          <div className="text-xs text-[#A9B0A6] pt-2 border-t border-white/10">
                            Note: {res.specialRequests}
                          </div>
                        )
                      )}

                      {isActive && editingId !== res.id && (
                        <div className="pt-2 border-t border-white/10 space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(res.id);
                                setNoteDraft(res.specialRequests || '');
                              }}
                              className="text-xs font-medium text-[#D3A976] underline underline-offset-4 hover:text-[#F5F1E8] cursor-pointer"
                            >
                              Edit arrival note
                            </button>

                            {confirmCancelId === res.id ? (
                              res.amountPaidNow > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="text-xs text-[#A9B0A6] hover:text-[#F5F1E8] cursor-pointer"
                                >
                                  Dismiss
                                </button>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={busyId === res.id}
                                    onClick={() => handleCancelReservation(res)}
                                    className="px-2.5 py-1 bg-[#8C3B2B] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                                  >
                                    {busyId === res.id ? 'Cancelling...' : 'Confirm Cancel'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelId(null)}
                                    className="text-xs text-[#A9B0A6] cursor-pointer"
                                  >
                                    Keep
                                  </button>
                                </div>
                              )
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (res.amountPaidNow > 0) {
                                    setConfirmCancelId(res.id);
                                    setFeedback(PAID_CANCEL_NOTICE);
                                  } else {
                                    setConfirmCancelId(res.id);
                                  }
                                }}
                                className="text-xs font-medium text-[#E8A899] hover:underline underline-offset-4 cursor-pointer"
                              >
                                Cancel stay
                              </button>
                            )}
                          </div>

                          {confirmCancelId === res.id && res.amountPaidNow > 0 && (
                            <div className="p-2.5 bg-[#47211B]/80 border border-[#8C3B2B] text-xs text-[#F5C5B8] leading-relaxed">
                              You cannot cancel a booking once payment has been made. Kindly contact Tàberg Falls at{' '}
                              <a
                                href="mailto:info@tabergfalls.com"
                                className="underline font-medium text-white hover:text-[#D3A976]"
                              >
                                info@tabergfalls.com
                              </a>{' '}
                              for assistance.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
