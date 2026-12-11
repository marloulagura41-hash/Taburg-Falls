/**
 * Verification specification for Dirty Dozen adversarial payloads against firestore.rules.
 * Each scenario validates that Firestore security rules reject identity spoofing,
 * unverified emails, orphaned writes, shadow fields, invariant bypasses, and PII leaks.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: 'reservations' | 'availability';
  operation: 'create' | 'update' | 'get' | 'list';
  expectedOutcome: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Create',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'guestUid set to another UID instead of request.auth.uid',
  },
  {
    id: 2,
    name: 'Unverified Email Booking',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'request.auth.token.email_verified == false',
  },
  {
    id: 3,
    name: 'Orphaned Reservation Write',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'Reservation created without matching /availability/{id} in same batch',
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'Includes extra unapproved field isAdmin: true',
  },
  {
    id: 5,
    name: 'Under-Minimum Stay Bypass',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'nights set to 1 (below 2-night minimum)',
  },
  {
    id: 6,
    name: 'Guest Capacity Overflow',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'guests set to 4 (above 2-guest villa maximum)',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'reservationId exceeds 128 chars or contains disallowed characters',
  },
  {
    id: 8,
    name: 'Timestamp Forgery',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'createdAt is client-supplied rather than request.time',
  },
  {
    id: 9,
    name: 'Terminal State Resurrection',
    collection: 'reservations',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'Attempts to transition cancelled reservation back to confirmed',
  },
  {
    id: 10,
    name: 'Desynchronized Cancellation',
    collection: 'reservations',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'Cancels reservation without atomically cancelling availability block',
  },
  {
    id: 11,
    name: 'PII Scraping via List Query',
    collection: 'reservations',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'Unscoped list query on /reservations without guestUid == request.auth.uid',
  },
  {
    id: 12,
    name: 'Addons Array Overflow & Type Poisoning',
    collection: 'reservations',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payloadSummary: 'addons exceeds 6 elements or contains non-allowlisted strings',
  },
];
