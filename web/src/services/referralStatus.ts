/**
 * What a referral's state is called where a partner can read it.
 *
 * The programme tracks ten states and the screens used to show two, mapping
 * everything that was not paid to "Pending". That was tolerable while nothing
 * ever earned anything. It is not now: a referral that expired unfunded, or
 * was reversed when the customer was refunded, would sit on somebody's list
 * saying "Pending" for ever.
 *
 * The wording is the partner's, not the system's. "Qualified" means something
 * to whoever wrote the rules and nothing to somebody who shared a link, so it
 * reads as "Earning" - which is what has actually started happening.
 */

export type ReferralRewardStatus =
  | "registered"
  | "verified"
  | "qualified"
  | "pending"
  | "approved"
  | "available"
  | "paid"
  | "rejected"
  | "reversed"
  | "expired";

export type ReferralStatusTone = "neutral" | "progress" | "good" | "ended";

type ReferralStatusView = { label: string; tone: ReferralStatusTone };

const VIEWS: Record<ReferralRewardStatus, ReferralStatusView> = {
  registered: { label: "Signed up", tone: "neutral" },
  verified: { label: "Verified", tone: "neutral" },
  qualified: { label: "Earning", tone: "progress" },
  pending: { label: "Earning", tone: "progress" },
  approved: { label: "Approved", tone: "good" },
  available: { label: "Ready to withdraw", tone: "good" },
  paid: { label: "Paid", tone: "good" },
  rejected: { label: "Not eligible", tone: "ended" },
  reversed: { label: "Reversed", tone: "ended" },
  expired: { label: "Expired", tone: "ended" },
};

/**
 * Falls back to the old two-state wording where a record has no reward status
 * on it, so a screen reading an older response is not left blank.
 */
export function referralStatusView(
  rewardStatus?: string | null,
  settled?: boolean,
): ReferralStatusView {
  const view = rewardStatus
    ? VIEWS[rewardStatus as ReferralRewardStatus]
    : undefined;
  if (view) return view;
  return settled
    ? { label: "Completed", tone: "good" }
    : { label: "Pending", tone: "neutral" };
}

/**
 * Colours, by tone.
 *
 * Two maps because the three platforms do not agree: the patient and
 * professional lists colour the word itself, the organisation list puts it in
 * a filled pill. Keeping both here means a status that is red on one screen is
 * red on all of them.
 */
export const REFERRAL_STATUS_TEXT_CLASSES: Record<ReferralStatusTone, string> =
  {
    neutral: "text-[#94A3B8]",
    progress: "text-[#AF8D11]",
    good: "text-[#19AA4A]",
    ended: "text-[#DC2626]",
  };

export const REFERRAL_STATUS_PILL_CLASSES: Record<ReferralStatusTone, string> =
  {
    neutral: "bg-[#F1F5F9] text-[#64748B]",
    progress: "bg-[#FEF3C7] text-[#AF8D11]",
    good: "bg-[#D3F1DD] text-[#19AA4A]",
    ended: "bg-[#FEE2E2] text-[#DC2626]",
  };
