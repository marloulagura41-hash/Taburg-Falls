import { sendBookingEmail } from '../lib/booking-email.ts';

export default async function handler(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096) {
      return Response.json({ ok: false, error: 'Request is too large.' }, { status: 413, headers });
    }
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, error: 'Invalid request.' }, { status: 400, headers });
  }

  const result = await sendBookingEmail(request.headers.get('Authorization') ?? undefined, body);
  return Response.json(result.body, { status: result.status, headers });
}

export const config = {
  path: '/api/send-booking-email',
  method: 'POST',
  rateLimit: { windowLimit: 5, windowSize: 180, aggregateBy: ['ip', 'domain'] },
};
