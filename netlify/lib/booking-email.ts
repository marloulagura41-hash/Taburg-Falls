import nodemailer from 'nodemailer';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const DEFAULT_HOST_EMAIL = 'aduranteh@gmail.com';
const EMAIL_REGEX = /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CODE_REGEX = /^[A-Z0-9-]{4,24}$/;
const RESERVATION_ID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;

type EmailEnvironment = {
  GMAIL_USER?: string;
  GMAIL_APP_PASSWORD?: string;
  HOST_NOTIFICATION_EMAIL?: string;
  EMAIL_FROM?: string;
  RESEND_API_KEY?: string;
};

type ReadEnvironment = (key: keyof EmailEnvironment) => string | undefined;

function readRuntimeEnvironment(key: keyof EmailEnvironment): string | undefined {
  const runtime = (globalThis as { Netlify?: { env: { get: ReadEnvironment } } }).Netlify;
  return runtime?.env.get(key) ?? process.env[key];
}

interface BookingEmailPayload {
  confirmationCode: string;
  villaName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests: string;
  paymentSummary: string;
  totalAmount: number;
  amountPaidNow: number;
  balanceDue: number;
  securityDeposit: number;
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDateReadable(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function subtractDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - days);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
}

function validateBookingPayload(body: unknown): BookingEmailPayload | null {
  if (!body || typeof body !== 'object') return null;
  const raw = body as Record<string, unknown>;

  const confirmationCode =
    typeof raw.confirmationCode === 'string'
      ? sanitizeHeader(raw.confirmationCode).toUpperCase()
      : '';
  const villaName =
    typeof raw.villaName === 'string' ? sanitizeHeader(raw.villaName) : '';
  const checkIn =
    typeof raw.checkIn === 'string' ? raw.checkIn.trim() : '';
  const checkOut =
    typeof raw.checkOut === 'string' ? raw.checkOut.trim() : '';
  const guestName =
    typeof raw.guestName === 'string' ? sanitizeHeader(raw.guestName) : '';
  const guestEmail =
    typeof raw.guestEmail === 'string' ? sanitizeHeader(raw.guestEmail) : '';
  const guestPhone =
    typeof raw.guestPhone === 'string' ? sanitizeHeader(raw.guestPhone) : '';
  const specialRequests =
    typeof raw.specialRequests === 'string'
      ? raw.specialRequests.trim().slice(0, 500)
      : '';
  const paymentSummary =
    typeof raw.paymentSummary === 'string'
      ? sanitizeHeader(raw.paymentSummary)
      : '';

  const nights = Number(raw.nights);
  const guests = Number(raw.guests);
  const totalAmount = Number(raw.totalAmount);
  const amountPaidNow = Number(raw.amountPaidNow);
  const balanceDue = Number(raw.balanceDue);
  const securityDeposit = Number(raw.securityDeposit);

  if (!CODE_REGEX.test(confirmationCode)) return null;
  if (villaName.length < 3 || villaName.length > 80) return null;
  if (!DATE_REGEX.test(checkIn) || !DATE_REGEX.test(checkOut)) return null;
  if (!Number.isInteger(nights) || nights < 1 || nights > 30) return null;
  if (!Number.isInteger(guests) || guests < 1 || guests > 6) return null;
  if (guestName.length < 2 || guestName.length > 100) return null;
  if (!EMAIL_REGEX.test(guestEmail) || guestEmail.length > 120) return null;
  if (guestPhone.length < 5 || guestPhone.length > 30) return null;
  if (paymentSummary.length < 2 || paymentSummary.length > 60) return null;
  if (
    !Number.isFinite(totalAmount) ||
    totalAmount < 0 ||
    !Number.isFinite(amountPaidNow) ||
    amountPaidNow < 0 ||
    !Number.isFinite(balanceDue) ||
    balanceDue < 0 ||
    !Number.isFinite(securityDeposit) ||
    securityDeposit < 0
  ) {
    return null;
  }

  return {
    confirmationCode,
    villaName,
    checkIn,
    checkOut,
    nights,
    guests,
    guestName,
    guestEmail,
    guestPhone,
    specialRequests,
    paymentSummary,
    totalAmount,
    amountPaidNow,
    balanceDue,
    securityDeposit,
  };
}

function buildEmailContent(payload: BookingEmailPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = `Tàberg Falls Booking Confirmation — ${payload.villaName} (${payload.confirmationCode})`;
  const checkInText = `${formatDateReadable(payload.checkIn)} · 4:00 PM`;
  const checkOutText = `${formatDateReadable(payload.checkOut)} · 10:00 AM`;
  const balanceDate =
    payload.balanceDue > 0
      ? formatDateReadable(subtractDays(payload.checkIn, 30))
      : '';

  const text = [
    'TÀBERG FALLS — BOOKING CONFIRMATION',
    '====================================',
    '',
    `Hello ${payload.guestName},`,
    '',
    `Thank you for reserving ${payload.villaName}. Your dates are now held on our calendar pending host confirmation.`,
    '',
    `Confirmation Code: ${payload.confirmationCode}`,
    `Villa: ${payload.villaName}`,
    `Check-in: ${checkInText}`,
    `Check-out: ${checkOutText}`,
    `Stay Length: ${payload.nights} nights`,
    `Guests: ${payload.guests} ${payload.guests === 1 ? 'Adult' : 'Adults'} (18+ only)`,
    `Payment Method: ${payload.paymentSummary}`,
    `Total Stay Price: ${formatMoney(payload.totalAmount)}`,
    `Paid Today: ${formatMoney(payload.amountPaidNow)}`,
    ...(payload.balanceDue > 0
      ? [
          `Remaining Balance: ${formatMoney(payload.balanceDue)} (auto-billed ${balanceDate})`,
        ]
      : []),
    `Refundable Security Deposit Hold: $${payload.securityDeposit} (requested prior to arrival)`,
    '',
    `Guest Contact: ${payload.guestEmail} · ${payload.guestPhone}`,
    ...(payload.specialRequests
      ? [`Special Requests / Notes: ${payload.specialRequests}`]
      : []),
    '',
    'Arrival & Access:',
    'Once accepted by our host team, exact driving directions and your contactless smart-lock door code will arrive 48 hours before check-in.',
    '',
    'Warm regards,',
    'The Tàberg Falls Team · Annsville & Tàberg, NY',
    'https://tabergfalls.com',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background-color:#F5F1E8;font-family:Georgia,'Times New Roman',serif;color:#1D241C;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E5DFD3;border-radius:12px;overflow:hidden;">
      <tr>
        <td style="background-color:#151A14;padding:28px 32px;text-align:center;">
          <div style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#D3A976;font-family:Arial,sans-serif;">
            Direct Reservation Receipt
          </div>
          <h1 style="margin:10px 0 0;font-size:26px;font-weight:400;color:#F5F1E8;letter-spacing:0.06em;">
            TÀBERG FALLS
          </h1>
        </td>
      </tr>
      <tr>
        <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.65;color:#2C332B;">
          <p style="margin:0 0 14px;">Hello <strong>${escapeHtml(payload.guestName)}</strong>,</p>
          <p style="margin:0 0 22px;">
            Thank you for booking <strong>${escapeHtml(payload.villaName)}</strong>. Your selected dates are immediately held on our calendar while our host confirms your reservation.
          </p>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF8F4;border:1px solid #EAE4D9;border-radius:10px;padding:18px;margin-bottom:22px;">
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Confirmation Code</td>
              <td style="padding:6px 0;text-align:right;font-weight:700;color:#8E6534;">${escapeHtml(payload.confirmationCode)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Villa</td>
              <td style="padding:6px 0;text-align:right;font-weight:600;color:#1D241C;">${escapeHtml(payload.villaName)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Check-in</td>
              <td style="padding:6px 0;text-align:right;color:#1D241C;">${escapeHtml(checkInText)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Check-out</td>
              <td style="padding:6px 0;text-align:right;color:#1D241C;">${escapeHtml(checkOutText)}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Guests</td>
              <td style="padding:6px 0;text-align:right;color:#1D241C;">${payload.guests} ${payload.guests === 1 ? 'Adult' : 'Adults'} · ${payload.nights} nights</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#6B665E;">Payment Method</td>
              <td style="padding:6px 0;text-align:right;color:#1D241C;">${escapeHtml(payload.paymentSummary)}</td>
            </tr>
            <tr>
              <td style="padding:10px 0 4px;border-top:1px solid #E5DFD3;font-weight:600;color:#1D241C;">Paid Today</td>
              <td style="padding:10px 0 4px;border-top:1px solid #E5DFD3;text-align:right;font-weight:700;color:#1D241C;">${escapeHtml(formatMoney(payload.amountPaidNow))}</td>
            </tr>
            ${
              payload.balanceDue > 0
                ? `<tr>
              <td style="padding:4px 0;font-size:12px;color:#6B665E;">Remaining Balance (auto-billed ${escapeHtml(balanceDate)})</td>
              <td style="padding:4px 0;text-align:right;font-size:12px;color:#1D241C;">${escapeHtml(formatMoney(payload.balanceDue))}</td>
            </tr>`
                : ''
            }
          </table>

          ${
            payload.specialRequests
              ? `<p style="margin:0 0 18px;font-size:13px;color:#4A5048;"><strong>Special Requests / Notes:</strong> ${escapeHtml(payload.specialRequests)}</p>`
              : ''
          }

          <p style="margin:0 0 12px;font-size:13px;color:#5C5850;">
            A refundable security deposit of $${payload.securityDeposit} will be requested separately prior to arrival and released within 5–7 business days after checkout.
          </p>
          <p style="margin:0;font-size:13px;color:#5C5850;">
            Exact driving directions and your contactless smart-lock code will arrive 48 hours before check-in.
          </p>
        </td>
      </tr>
      <tr>
        <td style="background-color:#FAF8F4;border-top:1px solid #EAE4D9;padding:18px 32px;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7A756C;">
          The Tàberg Falls Team · Annsville &amp; Tàberg, NY · tabergfalls.com
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

function getEmailSettings(readEnv: ReadEnvironment) {
  const gmailUser = (readEnv('GMAIL_USER') ?? '').trim();
  const gmailPass = (readEnv('GMAIL_APP_PASSWORD') ?? '').replace(/\s+/g, '');
  const resendKey = (readEnv('RESEND_API_KEY') ?? '').trim();
  const hostEmail = sanitizeHeader(readEnv('HOST_NOTIFICATION_EMAIL') || DEFAULT_HOST_EMAIL);
  const from = sanitizeHeader(readEnv('EMAIL_FROM') ?? '');
  const provider = EMAIL_REGEX.test(gmailUser) && gmailPass
    ? 'gmail_smtp'
    : resendKey ? 'resend' : null;
  return { gmailUser, gmailPass, resendKey, hostEmail, from, provider };
}

export function getBookingEmailStatus(readEnv = readRuntimeEnvironment) {
  const { provider } = getEmailSettings(readEnv);
  return { configured: Boolean(provider), provider };
}

async function deliverEmail(
  payload: BookingEmailPayload,
  { provider, gmailUser, gmailPass, resendKey, hostEmail, from }: ReturnType<typeof getEmailSettings>
): Promise<{ messageId: string; recipients: string[] }> {
  const { subject, text, html } = buildEmailContent(payload);
  const ccList =
    EMAIL_REGEX.test(hostEmail) &&
    hostEmail.toLowerCase() !== payload.guestEmail.toLowerCase()
      ? [hostEmail]
      : [];

  if (provider === 'gmail_smtp') {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const info = await transporter.sendMail({
      from: from || { name: 'Tàberg Falls', address: gmailUser },
      to: payload.guestEmail,
      cc: ccList.length > 0 ? ccList : undefined,
      replyTo: EMAIL_REGEX.test(hostEmail) ? hostEmail : gmailUser,
      subject,
      text,
      html,
    });

    const accepted = new Set(info.accepted.map(address => address.toLowerCase()));
    if (!accepted.has(payload.guestEmail.toLowerCase())) throw new Error('GUEST_REJECTED');
    return {
      messageId: info.messageId,
      recipients: [payload.guestEmail, ...ccList].filter(address => accepted.has(address.toLowerCase())),
    };
  }

  if (provider === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: from || 'Tàberg Falls <onboarding@resend.dev>',
        to: [payload.guestEmail],
        ...(ccList.length > 0 ? { cc: ccList } : {}),
        ...(EMAIL_REGEX.test(hostEmail) ? { reply_to: hostEmail } : {}),
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      throw new Error('RESEND_REJECTED');
    }

    const data = (await response.json()) as { id?: string };
    return {
      messageId: data.id || 'sent',
      recipients: [payload.guestEmail, ...ccList],
    };
  }

  throw new Error('EMAIL_NOT_CONFIGURED');
}

function errorResult(status: number, error: string, code?: string) {
  return { status, body: { ok: false, error, ...(code ? { code } : {}) } };
}

export async function sendBookingEmail(
  authorization: string | undefined,
  body: unknown,
  readEnv = readRuntimeEnvironment,
) {
  const token = authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
  if (!token || token.length > 8192) {
    return errorResult(401, 'Sign in again before sending the confirmation email.');
  }

  const reservationId = (body as { reservationId?: unknown } | null)?.reservationId;
  if (typeof reservationId !== 'string' || !RESERVATION_ID_REGEX.test(reservationId)) {
    return errorResult(400, 'A valid reservation is required to send the confirmation email.');
  }

  const settings = getEmailSettings(readEnv);
  if (!settings.provider) {
    return errorResult(503, 'Automatic email is not set up yet. Your booking is still saved.', 'EMAIL_NOT_CONFIGURED');
  }

  let reservation: Record<string, string | number>;
  try {
    const database = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${database}/documents/reservations/${reservationId}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) },
    );
    if (response.status === 401) {
      return errorResult(401, 'Your Google sign-in session expired. Sign in again and retry.');
    }
    if (response.status === 403 || response.status === 404) {
      return errorResult(404, 'This reservation is not available to your account.');
    }
    if (!response.ok) return errorResult(502, 'Unable to look up your reservation. Please retry.');

    const { fields } = await response.json() as {
      fields?: Record<string, { stringValue?: string; integerValue?: string; doubleValue?: number }>;
    };
    reservation = Object.fromEntries(Object.entries(fields ?? {}).flatMap(([key, value]) => {
      const field = value.stringValue ?? value.integerValue ?? value.doubleValue;
      return field === undefined ? [] : [[key, field]];
    }));
  } catch {
    return errorResult(502, 'Unable to look up your reservation. Please retry.');
  }

  const payload = validateBookingPayload(reservation);
  if (!payload || (reservation.status !== 'pending' && reservation.status !== 'confirmed')) {
    return errorResult(422, 'This reservation is not eligible for a confirmation email.');
  }

  try {
    const result = await deliverEmail(payload, settings);
    const sentAt = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short',
    });
    return { status: 200, body: { ok: true, ...result, sentAt } };
  } catch (error) {
    const authFailed = (error as { code?: string } | null)?.code === 'EAUTH';
    console.error('Booking email delivery failed:', authFailed ? 'SMTP authentication rejected' : 'delivery failed');
    return errorResult(502, 'Unable to deliver the confirmation email right now. Your booking is still saved.');
  }
}
