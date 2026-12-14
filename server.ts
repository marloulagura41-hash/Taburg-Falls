import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getBookingEmailStatus, sendBookingEmail } from './netlify/lib/booking-email.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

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
    res.set('Cache-Control', 'no-store').json(getBookingEmailStatus());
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
    const result = await sendBookingEmail(req.headers.authorization, req.body);
    res.status(result.status).set('Cache-Control', 'no-store').json(result.body);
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
