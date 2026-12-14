import dotenv from 'dotenv';
import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_HOST_EMAIL = 'aduranteh@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CODE_REGEX = /^[A-Z0-9-]{4,24}$/;

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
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

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return {};
  }
}

const firebaseConfig = loadFirebaseConfig();

// Per-user sliding window rate limiter (max 5 booking emails per 10 minutes per UID)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

function isRateLimited(uid: string): boolean {
  const now = Date.now();
  const existing = (rateBuckets.get(uid) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (existing.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(uid, existing);
    return true;
  }
  existing.push(now);
  rateBuckets.set(uid, existing);

  if (rateBuckets.size > 500) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const active = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (active.length === 0) {
        rateBuckets.delete(key);
      } else {
        rateBuckets.set(key, active);
      }
    }
  }
  return false;
}

async function verifyFirebaseIdToken(
  idToken: string
): Promise<{ uid: string; email: string | null } | null> {
  if (!idToken || idToken.length > 8192 || !firebaseConfig.apiKey) {
    return null;
  }
  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      users?: Array<{ localId?: string; email?: string }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return null;
    return { uid: user.localId, email: user.email || null };
  } catch {
    return null;
  }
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

function getEmailProvider(): 'gmail_smtp' | 'resend' | null {
  if (!process.env.GMAIL_USER && !process.env.RESEND_API_KEY) {
    dotenv.config();
  }
  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (gmailUser && gmailPass) return 'gmail_smtp';
  if ((process.env.RESEND_API_KEY || '').trim()) return 'resend';
  return null;
}

async function deliverEmail(
  payload: BookingEmailPayload
): Promise<{ messageId: string; recipients: string[]; provider: string }> {
  const { subject, text, html } = buildEmailContent(payload);
  const hostEmail = sanitizeHeader(
    process.env.HOST_NOTIFICATION_EMAIL || DEFAULT_HOST_EMAIL
  );
  const ccList =
    EMAIL_REGEX.test(hostEmail) &&
    hostEmail.toLowerCase() !== payload.guestEmail.toLowerCase()
      ? [hostEmail]
      : [];

  const provider = getEmailProvider();

  if (provider === 'gmail_smtp') {
    const gmailUser = sanitizeHeader(process.env.GMAIL_USER || '');
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    const fromHeader = sanitizeHeader(
      process.env.EMAIL_FROM || `Tàberg Falls <${gmailUser}>`
    );

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const info = await transporter.sendMail({
      from: fromHeader,
      to: payload.guestEmail,
      cc: ccList.length > 0 ? ccList : undefined,
      replyTo: hostEmail || gmailUser,
      subject,
      text,
      html,
    });

    return {
      messageId: info.messageId || 'sent',
      recipients: [payload.guestEmail, ...ccList],
      provider: 'gmail_smtp',
    };
  }

  if (provider === 'resend') {
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const fromHeader = sanitizeHeader(
      process.env.EMAIL_FROM || 'Tàberg Falls <onboarding@resend.dev>'
    );

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [payload.guestEmail],
        ...(ccList.length > 0 ? { cc: ccList } : {}),
        reply_to: hostEmail,
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Email delivery service rejected the request (${response.status})${
          errText ? `: ${errText.slice(0, 140)}` : ''
        }`
      );
    }

    const data = (await response.json()) as { id?: string };
    return {
      messageId: data.id || 'sent',
      recipients: [payload.guestEmail, ...ccList],
      provider: 'resend',
    };
  }

  throw new Error('EMAIL_NOT_CONFIGURED');
}

const VILLA_SLUGS = [
  'the-vista-at-taberg-falls',
  'the-overlook-at-taberg-falls',
  'the-cascade-at-taberg-falls',
  'the-perch-at-taberg-falls',
  'the-canopy-at-taberg-falls',
  'the-bluff-at-taberg-falls',
] as const;

interface LiveVillaCalendarPayload {
  booked: string[];
  prices: Record<string, number>;
  minStays: Record<string, number>;
  closedOnArrival: string[];
}

const LIVE_CALENDAR_CACHE_TTL_MS = 5 * 60 * 1000;
let liveCalendarCache: {
  fetchedAt: number;
  calendars: Record<string, LiveVillaCalendarPayload>;
} | null = null;

function formatUtcDate(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function fetchTabergLiveCalendars(): Promise<
  Record<string, LiveVillaCalendarPayload>
> {
  const now = Date.now();
  if (
    liveCalendarCache &&
    now - liveCalendarCache.fetchedAt < LIVE_CALENDAR_CACHE_TTL_MS
  ) {
    return liveCalendarCache.calendars;
  }

  const today = new Date();
  const end = new Date(today);
  end.setUTCMonth(end.getUTCMonth() + 13);
  const startDate = formatUtcDate(today);
  const endDate = formatUtcDate(end);

  const entries = await Promise.all(
    VILLA_SLUGS.map(async (slug) => {
      const url = `https://tabergfalls.com/api/calendar?stay=${encodeURIComponent(
        slug
      )}&startDate=${startDate}&endDate=${endDate}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) {
        throw new Error(`tabergfalls.com returned ${resp.status} for ${slug}`);
      }
      const data = (await resp.json()) as {
        days?: Array<{
          date: string;
          status: string;
          price?: number;
          minimumStay?: number;
          closedOnArrival?: boolean;
        }>;
      };
      const booked: string[] = [];
      const prices: Record<string, number> = {};
      const minStays: Record<string, number> = {};
      const closedOnArrival: string[] = [];

      for (const day of data.days || []) {
        if (day.status !== 'available') {
          booked.push(day.date);
        }
        if (typeof day.price === 'number') {
          prices[day.date] = day.price;
        }
        if (typeof day.minimumStay === 'number' && day.minimumStay > 2) {
          minStays[day.date] = day.minimumStay;
        }
        if (day.closedOnArrival) {
          closedOnArrival.push(day.date);
        }
      }

      return [slug, { booked, prices, minStays, closedOnArrival }] as const;
    })
  );

  const calendars = Object.fromEntries(entries);
  liveCalendarCache = { fetchedAt: now, calendars };
  return calendars;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/email-status', (_req: Request, res: Response) => {
    const provider = getEmailProvider();
    res.json({
      configured: Boolean(provider),
      provider,
    });
  });

  app.get('/api/live-calendars', async (_req: Request, res: Response) => {
    try {
      const calendars = await fetchTabergLiveCalendars();
      res.json({
        ok: true,
        source: 'https://tabergfalls.com',
        calendars,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sync live calendars.';
      console.error('Live calendar sync error:', message);
      res.status(502).json({
        ok: false,
        error: 'Live calendar sync temporarily unavailable.',
      });
    }
  });

  app.post('/api/send-booking-email', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }

    const verifiedUser = await verifyFirebaseIdToken(tokenMatch[1].trim());
    if (!verifiedUser) {
      res.status(401).json({ ok: false, error: 'Invalid or expired sign-in session.' });
      return;
    }

    if (isRateLimited(verifiedUser.uid)) {
      res.status(429).json({
        ok: false,
        error: 'Too many confirmation emails sent recently. Please wait a few minutes.',
      });
      return;
    }

    const payload = validateBookingPayload(req.body);
    if (!payload) {
      res.status(400).json({
        ok: false,
        error: 'Booking email details are incomplete or invalid.',
      });
      return;
    }

    if (!getEmailProvider()) {
      res.status(503).json({
        ok: false,
        code: 'EMAIL_NOT_CONFIGURED',
        error:
          'Server email is not configured yet. Add GMAIL_USER and GMAIL_APP_PASSWORD in AI Studio Settings → Secrets.',
      });
      return;
    }

    try {
      const result = await deliverEmail(payload);
      const sentAt = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      res.json({
        ok: true,
        messageId: result.messageId,
        recipients: result.recipients,
        sentAt,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to deliver confirmation email.';
      console.error('Booking email delivery failed:', message);
      const isAuthFailure =
        /535|EAUTH|Invalid login|Username and Password not accepted/i.test(message);
      res.status(502).json({
        ok: false,
        error: isAuthFailure
          ? 'Gmail rejected the credentials. Make sure GMAIL_APP_PASSWORD is a 16-letter Google App Password (not your regular Gmail password).'
          : 'Unable to deliver confirmation email right now. Please try again.',
      });
    }
  });

  const serveStaticDist = () => {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('/{*splat}', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  };

  if (process.env.NODE_ENV === 'production') {
    serveStaticDist();
  } else {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch {
      serveStaticDist();
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tàberg Falls server listening on port ${PORT}`);
  });
}

void startServer();
