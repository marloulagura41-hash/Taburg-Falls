# Security Specification — Tàberg Falls Booking Engine

## 1. Data Invariants
1. A `Reservation` in `/reservations/{reservationId}` MUST belong to `request.auth.uid` (`guestUid == request.auth.uid`) with a verified email (`request.auth.token.email_verified == true`).
2. Every `Reservation` creation MUST atomically create a corresponding non-PII `AvailabilityBlock` at `/availability/{reservationId}` in the same write batch (`existsAfter`).
3. Cancelling a `Reservation` MUST atomically set `/availability/{reservationId}.status` to `'cancelled'` (`getAfter`) and lock the reservation against subsequent edits once cancelled.
4. `AvailabilityBlock` documents contain ZERO guest PII (`guestName`, `guestEmail`, `guestPhone`, `specialRequests`). Only `'confirmed'` blocks are publicly listable for calendar availability checks.
5. `nights` MUST be `>= 2` and `<= 30`, `guests` MUST be `1` or `2` (adults-only property), `addons` MUST be bounded to `<= 6` items, and all timestamps (`createdAt`, `updatedAt`) MUST equal `request.time`.
6. Document IDs MUST match `^[a-zA-Z0-9_-]+$` and be `<= 128` chars.
7. Reservations MUST NEVER store raw card numbers or CVVs; only bounded payment metadata (`paymentMethod`, `paymentPlan`, masked `paymentSummary`, `amountPaidNow`, `balanceDue`) is permitted, and payment fields are immutable after creation.
8. Only the verified host admin (`aduranteh@gmail.com` or UID in `/admins/{uid}`) may accept/decline pending reservations, list all guest reservations, or create/release standalone `manual_hold` calendar blocks.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: `{ ...validReservation, guestUid: "other-user-uid" }` -> `PERMISSION_DENIED`
2. **Unverified Email Booking**: Valid payload sent with `email_verified: false` -> `PERMISSION_DENIED`
3. **Orphaned Reservation (Missing Availability Block)**: Creating `/reservations/res_1` without `/availability/res_1` in the same batch -> `PERMISSION_DENIED`
4. **Shadow Ghost Field Injection**: `{ ...validReservation, isAdmin: true, discountOverride: 100 }` -> `PERMISSION_DENIED`
5. **Under-Minimum Nights Bypass**: `{ ...validReservation, nights: 1 }` -> `PERMISSION_DENIED`
6. **Guest Capacity Overflow**: `{ ...validReservation, guests: 5 }` -> `PERMISSION_DENIED`
7. **ID Poisoning**: Creating `/reservations/` with a 500-char ID or `/` characters -> `PERMISSION_DENIED`
8. **Backdated / Forged Timestamp**: `{ ...validReservation, createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED`
9. **Terminal State Resurrection**: Updating a `cancelled` reservation back to `confirmed` -> `PERMISSION_DENIED`
10. **Desynchronized Cancellation**: Setting reservation `status: "cancelled"` without updating `/availability/{id}.status` to `"cancelled"` -> `PERMISSION_DENIED`
11. **PII Scraping via List**: Calling `list` on `/reservations` without `where('guestUid', '==', uid)` or as another user -> `PERMISSION_DENIED`
12. **Type / Array Poisoning**: Passing `addons: ["a", "b", "c", "d", "e", "f", "g"]` (7 items) or `addons: [123]` -> `PERMISSION_DENIED`
