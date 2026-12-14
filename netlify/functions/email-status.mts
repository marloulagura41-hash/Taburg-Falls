import { getBookingEmailStatus } from '../lib/booking-email.ts';

export default function handler() {
  return Response.json(getBookingEmailStatus(), { headers: { 'Cache-Control': 'no-store' } });
}

export const config = { path: '/api/email-status', method: 'GET' };
