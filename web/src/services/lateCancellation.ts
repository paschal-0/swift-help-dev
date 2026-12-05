/**
 * What a patient is told a late cancellation will cost, before they press it.
 *
 * The rule itself lives in the backend, in
 * `backend/src/modules/payments/consultation-late-cancellation.ts`, which is
 * what actually splits the money. This is the same sentence said in advance,
 * so nobody is charged half a fee by something they were never shown.
 *
 * Keep the two numbers below in step with that module. They are duplicated
 * rather than fetched because the dialog has to be honest the instant it
 * opens, and a figure that arrives a moment later is worse than no figure.
 */

/** A day's notice. Outside it, cancelling costs the patient nothing. */
export const LATE_CANCELLATION_WINDOW_HOURS = 24;

/** What the professional keeps of a late-cancelled fee. */
export const LATE_CANCELLATION_PROFESSIONAL_SHARE_PERCENT = 50;

/**
 * Whether cancelling this appointment now falls inside the window.
 *
 * Unknown or unreadable start times answer `false`: the backend refunds those
 * in full for the same reason, and a warning nobody can act on is worse than
 * none.
 */
export function isLateCancellation(
  startsAt: string | Date | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!startsAt) return false;
  const start = startsAt instanceof Date ? startsAt : new Date(startsAt);
  if (Number.isNaN(start.getTime())) return false;

  const hoursOfNotice = (start.getTime() - now.getTime()) / 3_600_000;
  return hoursOfNotice < LATE_CANCELLATION_WINDOW_HOURS;
}

/** The patient's share of a late-cancelled fee, in minor units. */
export function lateCancellationRefundMinor(amountMinor: number): number {
  const amount = Math.max(Math.round(amountMinor), 0);
  // The remainder, matching the backend, so the two halves always add back to
  // what was paid and the figure shown here is the figure returned.
  return (
    amount -
    Math.round((amount * LATE_CANCELLATION_PROFESSIONAL_SHARE_PERCENT) / 100)
  );
}
