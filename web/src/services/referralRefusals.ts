/**
 * Why a referral could not be attributed, in words.
 *
 * The recovery used to report its refusals by spelling out the internal
 * reason: "10 could not be attributed: 10 unknown code". That reads as a
 * malfunction, so it was retested and re-reported for days when the finding
 * had been the same every time - those ten codes are held by no account and
 * never will be. A refusal is a result, and it should say what was found
 * rather than name the branch it came from.
 *
 * Kept out of the page so it can be exercised on its own.
 */

/** Each entry reads as the tail of "N ...", singular then plural. */
export const REFUSAL_REASONS: Record<string, [string, string]> = {
  unknown_code: [
    "code that no account has ever held",
    "codes that no account has ever held",
  ],
  ambiguous_code: [
    "code held by more than one account",
    "codes held by more than one account",
  ],
  unknown_account: [
    "account that no longer exists",
    "accounts that no longer exist",
  ],
  unsupported_role: [
    "account of a kind the programme does not cover",
    "accounts of a kind the programme does not cover",
  ],
  self_referral: ["self-referral", "self-referrals"],
  self_referral_email: [
    "self-referral, by email address",
    "self-referrals, by email address",
  ],
  self_referral_phone: [
    "self-referral, by phone number",
    "self-referrals, by phone number",
  ],
  duplicate_referral: [
    "referral already recorded",
    "referrals already recorded",
  ],
  referrer_suspended: [
    "referrer whose account is suspended",
    "referrers whose accounts are suspended",
  ],
  error: ["record that could not be read", "records that could not be read"],
};

/** One reason, counted and spelled out. */
export function describeRefusal(reason: string, count: number): string {
  const words = REFUSAL_REASONS[reason];
  // An unmapped reason still has to read as English rather than as an
  // identifier, so the underscores come out either way.
  if (!words) return `${count} ${reason.replace(/_/g, " ")}`;
  return `${count} ${count === 1 ? words[0] : words[1]}`;
}

/**
 * The whole sentence the recovery reports when it refused anything.
 *
 * It ends by saying there is nothing further to get, because the question it
 * kept prompting was whether running it again would help.
 */
export function describeRefusals(
  refused: number,
  reasons: Record<string, number>,
): string {
  const parts = Object.entries(reasons)
    .sort(([, a], [, b]) => b - a)
    .map(([reason, count]) => describeRefusal(reason, count))
    .join(", ");

  return (
    `${refused} could not be recovered: ${parts}. ` +
    `Nothing further can be attributed from these.`
  );
}
