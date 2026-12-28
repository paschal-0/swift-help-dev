/**
 * How a consultation escrow's status is shown to a Super Admin.
 *
 * The screen used to derive all of this from the status string itself:
 * underscores to spaces for the label, and a substring search for the
 * colour. That read "Partially Refunded" in the same red as "Failed",
 * because the word matched none of the green or amber substrings, and it
 * offered Release, Refund and Partial on an escrow whose refund was already
 * sitting with Stripe - the three statuses the string search did not know
 * were a decision already taken.
 *
 * These are the thirteen statuses the backend enum actually has
 * (ConsultationEscrowStatus). Spelling them out means a new one shows up as
 * unstyled rather than quietly landing in whichever branch its letters hit.
 */

export type EscrowDecisionState =
  /**
   * `canSendToReview` is false only where the escrow is already in review.
   * Parking it there a second time changes nothing, and a button that does
   * nothing is worse than no button.
   */
  | {
      kind: "actions";
      canSendToReview: boolean;
      /**
       * False where the payment has been established as a test. The three
       * decisions that move money are withheld, because there is no money
       * behind the escrow to release or return; the backend refuses them
       * too, so this is the screen agreeing with the server rather than
       * the only thing standing in the way.
       */
      moneyActions: boolean;
    }
  | { kind: "resolved"; label: string; note: string }
  | { kind: "awaiting_provider"; label: string; note: string };

export type EscrowStatusTone = "settled" | "pending" | "attention" | "neutral";

const LABELS: Record<string, string> = {
  authorized: "Authorised",
  captured_held: "Held in escrow",
  awaiting_professional_confirmation: "Awaiting professional",
  awaiting_patient_confirmation: "Awaiting patient",
  mutually_confirmed: "Both confirmed",
  disputed: "Disputed",
  admin_review: "In admin review",
  released_to_professional: "Paid to professional",
  refunded_to_patient: "Refunded in full",
  partially_refunded: "Partially refunded",
  // Short on purpose. The Decision column beside this badge already says
  // "With provider" and names what is queued, so repeating it here only
  // made the badge too long to read - it rendered as "Full refund with
  // pro...", cutting off the one word that carried the meaning.
  refund_pending: "Refund pending",
  partial_refund_pending: "Partial refund pending",
  failed: "Payment failed",
};

const TONES: Record<string, EscrowStatusTone> = {
  authorized: "neutral",
  captured_held: "pending",
  awaiting_professional_confirmation: "pending",
  awaiting_patient_confirmation: "pending",
  mutually_confirmed: "settled",
  disputed: "attention",
  admin_review: "pending",
  released_to_professional: "settled",
  // A refund is an outcome, not a fault. Showing it in the same red as a
  // failed payment told a Super Admin something had gone wrong.
  refunded_to_patient: "settled",
  partially_refunded: "settled",
  refund_pending: "pending",
  partial_refund_pending: "pending",
  failed: "attention",
};

/** Nothing further can be decided: the money has finished moving. */
export const ESCROW_RESOLVED_STATUSES = [
  "released_to_professional",
  "refunded_to_patient",
  "partially_refunded",
  "failed",
] as const;

/**
 * A refund has been asked of Stripe or Paystack and the provider has not
 * confirmed it yet. The escrow is not resolved, but it is not open to a
 * decision either - the backend rejects every action on it.
 */
export const ESCROW_AWAITING_PROVIDER_STATUSES = [
  "refund_pending",
  "partial_refund_pending",
] as const;

function titleCase(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function escrowStatusLabel(status: string): string {
  return LABELS[status] ?? titleCase(status);
}

export function escrowStatusTone(status: string): EscrowStatusTone {
  return TONES[status] ?? "neutral";
}

/**
 * What the Decision column should offer for an escrow in this state.
 *
 * The note is the point: an administrator who has just queued a refund needs
 * to be told the provider has it, otherwise the absence of buttons reads as
 * the screen being broken.
 */
export function escrowDecisionState(
  status: string,
  options?: { classifiedAs?: "test" | null },
): EscrowDecisionState {
  if ((ESCROW_RESOLVED_STATUSES as readonly string[]).includes(status)) {
    return {
      kind: "resolved",
      label: "Resolved",
      note: escrowStatusLabel(status),
    };
  }
  if (
    (ESCROW_AWAITING_PROVIDER_STATUSES as readonly string[]).includes(status)
  ) {
    return {
      kind: "awaiting_provider",
      label: "With provider",
      note:
        status === "refund_pending"
          ? "Full refund queued, awaiting the payment provider"
          : "Partial refund queued, awaiting the payment provider",
    };
  }
  return {
    kind: "actions",
    canSendToReview: status !== "admin_review",
    moneyActions: options?.classifiedAs !== "test",
  };
}

/**
 * How long of a consultation was billable, where that is known.
 *
 * The dialogue read "Not calculated yet" whenever the figure was falsy, which
 * is true of zero as well as of null. So a consultation where nobody turned
 * up - genuinely nothing billable - was indistinguishable from one that had
 * never been measured, on the screen where a Super Admin decides how much of
 * the payment to return. The backend already tells the two apart: null means
 * the duration was never calculated, a number means it was, and that number
 * can be zero.
 */
export function billableTimeLabel(row: {
  billableDurationMinutes?: number | null;
  paidDurationMinutes?: number | null;
}): string {
  if (
    row.billableDurationMinutes === null ||
    row.billableDurationMinutes === undefined
  ) {
    return "Not calculated yet";
  }
  if (row.billableDurationMinutes <= 0) {
    return "None recorded - nothing billable";
  }
  const paid = row.paidDurationMinutes ?? null;
  return paid === null
    ? `${row.billableDurationMinutes} minutes`
    : `${row.billableDurationMinutes} of ${paid} minutes`;
}
