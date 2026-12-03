"use client";

import { apiRequest } from "./authApi";
import type { ReferralRewardStatus } from "./referralStatus";

/**
 * What the referral programme itself says about one partner.
 *
 * Distinct from the per-platform Referrals endpoints, which answer "what have
 * I earned". This answers "what are the rules where I earned it": whether the
 * market pays out at all yet, what the minimum is, how long a reward is held.
 *
 * The withdrawal screen needs that and had no way to ask. It checked a bank, an
 * amount and a balance, so it would happily take a withdrawal in a market where
 * payouts are switched off - which is currently every market.
 */

export type ReferralMarketRules = {
  countryCode: string;
  currency: string;
  payoutsEnabled: boolean;
  minimumWithdrawalMinor: number;
  holdingPeriodDays: number;
  qualifyingWindowDays: number;
  maxRewardMinor: number;
};

export type ReferralPartnerBalance = {
  currency: string;
  accruedMinor: number;
  availableMinor: number;
  paidMinor: number;
};

export type ReferralPartnerOverview = {
  level: number;
  levelTitle: string;
  counts: Record<string, number>;
  progress: { current: number; next: number | null; remaining: number | null };
  /** One per currency, never summed. */
  balances: ReferralPartnerBalance[];
  markets: ReferralMarketRules[];
  referrals: Array<{
    id: string;
    referredUserId: string;
    status: ReferralRewardStatus;
    currency: string | null;
    accruedMinor: number;
    maxPotentialMinor: number;
  }>;
};

export function getReferralPartnerOverview() {
  return apiRequest<ReferralPartnerOverview>("/referrals/me", {
    method: "GET",
  });
}

/**
 * Whether this partner can withdraw in this currency, and why not if not.
 *
 * Returns null when the rules have not loaded yet, so a caller can tell "no"
 * apart from "not known yet" and avoid blocking the screen on a request that
 * may never answer.
 */
export function withdrawalBlockReason(
  overview: ReferralPartnerOverview | null,
  currency: string,
  amountMinor: number,
): string | null {
  if (!overview) return null;

  const market = overview.markets.find(
    (entry) => entry.currency === currency,
  );
  if (!market) return null;

  if (!market.payoutsEnabled) {
    return "Referral payouts are not open in your market yet. Your balance is safe and will be here when they are.";
  }
  if (amountMinor > 0 && amountMinor < market.minimumWithdrawalMinor) {
    const minimum = new Intl.NumberFormat(
      currency === "NGN" ? "en-NG" : "en-GB",
      { style: "currency", currency, maximumFractionDigits: 0 },
    ).format(market.minimumWithdrawalMinor / 100);
    return `The smallest withdrawal in your market is ${minimum}.`;
  }
  return null;
}
