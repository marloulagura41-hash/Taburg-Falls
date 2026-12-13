import { ADMIN_EMAIL } from '../firebase';
import { Reservation } from '../types/booking';
import { addDays, formatCurrencyExact, formatDisplayDate } from './dates';

export interface BookingEmailResult {
  messageId: string;
  recipients: string[];
  sentAt: string;
}

export interface AutomaticEmailOutcome {
  ok: boolean;
  result?: BookingEmailResult;
  notConfigured?: boolean;
  error?: string;
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function buildBookingPlainText(reservation: Reservation): string {
  const checkInText = `${formatDisplayDate(reservation.checkIn)} · 4:00 PM`;
  const checkOutText = `${formatDisplayDate(reservation.checkOut)} · 10:00 AM`;
  const balanceDate =
    reservation.balanceDue > 0
      ? formatDisplayDate(addDays(reservation.checkIn, -30))
      : '';

  return [
    'TÀBERG FALLS — BOOKING CONFIRMATION',
    '====================================',
    '',
    `Hello ${reservation.guestName},`,
    '',
    `Thank you for reserving ${reservation.villaName}. Your dates are now held on our calendar pending host confirmation.`,
    '',
    `Confirmation Code: ${reservation.confirmationCode}`,
    `Villa: ${reservation.villaName}`,
    `Check-in: ${checkInText}`,
    `Check-out: ${checkOutText}`,
    `Stay Length: ${reservation.nights} nights`,
    `Guests: ${reservation.guests} ${reservation.guests === 1 ? 'Adult' : 'Adults'} (18+ only)`,
    `Payment Method: ${reservation.paymentSummary}`,
    `Total Stay Price: ${formatCurrencyExact(reservation.totalAmount)}`,
    `Paid Today: ${formatCurrencyExact(reservation.amountPaidNow)}`,
    ...(reservation.balanceDue > 0
      ? [
          `Remaining Balance: ${formatCurrencyExact(reservation.balanceDue)} (auto-billed ${balanceDate})`,
        ]
      : []),
    `Refundable Security Deposit Hold: $${reservation.securityDeposit} (requested prior to arrival)`,
    '',
    `Guest Contact: ${reservation.guestEmail} · ${reservation.guestPhone}`,
    ...(reservation.specialRequests
      ? [`Special Requests / Notes: ${reservation.specialRequests}`]
      : []),
    '',
    'Arrival & Access:',
    'Once accepted by our host team, exact driving directions and contactless smart-lock door code will arrive 48 hours before check-in.',
    '',
    'Warm regards,',
    'The Tàberg Falls Team · Annsville & Tàberg, NY',
    'https://tabergfalls.com',
  ].join('\n');
}

export function buildBookingMailtoHref(reservation: Reservation): string {
  const to = sanitizeHeaderValue(reservation.guestEmail);
  const cc =
    ADMIN_EMAIL.toLowerCase() !== to.toLowerCase() ? ADMIN_EMAIL : '';
  const subject = `Tàberg Falls Booking Confirmation — ${reservation.villaName} (${reservation.confirmationCode})`;
  const body = buildBookingPlainText(reservation);
  const params = new URLSearchParams();
  if (cc) {
    params.set('cc', cc);
  }
  params.set('subject', subject);
  params.set('body', body);
  return `mailto:${encodeURIComponent(to)}?${params.toString()}`;
}

export async function sendAutomaticBookingEmail(
  reservation: Reservation,
  idToken: string
): Promise<AutomaticEmailOutcome> {
  try {
    const response = await fetch('/api/send-booking-email', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        confirmationCode: reservation.confirmationCode,
        villaName: reservation.villaName,
        checkIn: reservation.checkIn,
        checkOut: reservation.checkOut,
        nights: reservation.nights,
        guests: reservation.guests,
        guestName: reservation.guestName,
        guestEmail: reservation.guestEmail,
        guestPhone: reservation.guestPhone,
        specialRequests: reservation.specialRequests,
        paymentSummary: reservation.paymentSummary,
        totalAmount: reservation.totalAmount,
        amountPaidNow: reservation.amountPaidNow,
        balanceDue: reservation.balanceDue,
        securityDeposit: reservation.securityDeposit,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      code?: string;
      error?: string;
      messageId?: string;
      recipients?: string[];
      sentAt?: string;
    };

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        notConfigured: data.code === 'EMAIL_NOT_CONFIGURED',
        error:
          data.error ||
          'Unable to send confirmation email automatically right now.',
      };
    }

    return {
      ok: true,
      result: {
        messageId: data.messageId || 'sent',
        recipients: data.recipients || [reservation.guestEmail],
        sentAt: data.sentAt || 'just now',
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Unable to reach the booking email service right now.',
    };
  }
}
