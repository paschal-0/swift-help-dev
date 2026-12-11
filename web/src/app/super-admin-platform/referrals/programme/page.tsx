"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getReferralProgramme,
  getReferralRewardBreakdown,
  listReferralRewards,
  backfillReferralRewards,
  reconcileReferralRewards,
  saveReferralProgramme,
  type ReferralCostBreakdown,
  type ReferralLedgerEvent,
  type ReferralMarket,
  type ReferralProcessorName,
  listReferralAdjustments,
  writeOffReferralAdjustment,
  type ReferralAdjustment,
  type ReferralAiModelRate,
  type ReferralPayoutProviderName,
  type ReferralProcessorRates,
  type ReferralVideoRates,
  type ReferralProgrammeView,
  type ReferralRewardBreakdown,
  type ReferralRewardRow,
} from "@/services/adminApi";
import { getApiErrorMessage } from "@/services/authApi";
import { describeRefusals } from "@/services/referralRefusals";

/**
 * The referral programme as it now works, for whoever has to sign it off.
 *
 * Deliberately a separate screen from the Referrals list, which still reports
 * the older signup-rate model. Two things live here that live nowhere else:
 * the per-market configuration, and the arithmetic behind any single reward.
 *
 * The screen is built around one sentence the business wrote: a reward may not
 * exceed a share of the gross margin the referred customer actually generated.
 * Everything on it is either an input to that calculation or an output of it,
 * and the figures are the stored ones rather than a second, friendlier
 * calculation made here.
 */

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const CATEGORY_LABELS: Record<string, string> = {
  patient: "Patient",
  professional: "Professional",
  organisation: "Organisation",
};

const STATUS_LABELS: Record<string, string> = {
  registered: "Registered",
  verified: "Verified",
  qualified: "Qualified",
  pending: "Pending",
  approved: "Approved",
  available: "Available for withdrawal",
  paid: "Paid",
  rejected: "Rejected",
  reversed: "Reversed",
  expired: "Expired",
};

/** Nothing metered and nothing configured: where a new market starts. */
const EMPTY_DIRECT_COSTS = {
  perEventMinor: 0,
  percentageOfCommission: 0,
  video: {
    perParticipantMinuteMinor: 0,
    billingBasis: "scheduled" as const,
    recordingPerMinuteMinor: 0,
    confirmedAgainstInvoice: false,
    zeroIsEvidenceBased: false,
  },
  ai: { models: [], confirmedAgainstInvoice: false, zeroIsEvidenceBased: false },
};

/** Where an event's direct service cost came from, in words. */
const DIRECT_BASIS_LABELS: Record<string, string> = {
  measured: "Measured from recorded usage",
  allowance: "The configured allowance",
  none: "Nothing measured or configured",
};

/** The rails, named as somebody choosing one would recognise them. */
const PAYOUT_PROVIDER_LABELS: Record<ReferralPayoutProviderName, string> = {
  paystack_transfer: "Paystack Transfers",
  stripe_connect: "Stripe Connect",
  stripe_global_payouts: "Stripe Global Payouts",
  wise: "Wise Business",
  manual: "Paid by hand",
};

const ADJUSTMENT_STATUS_LABELS: Record<string, string> = {
  outstanding: "Owed",
  recovered: "Recovered",
  written_off: "Written off",
};

const ADJUSTMENT_REASON_LABELS: Record<string, string> = {
  refund_after_payout: "Refund after payout",
  chargeback_after_payout: "Chargeback after payout",
  manual: "Raised by an administrator",
};

const PROCESSOR_LABELS: Record<ReferralProcessorName, string> = {
  stripe: "Stripe",
  paystack: "Paystack",
};

/**
 * Where a processing cost came from, in words.
 *
 * The distinction the business asked for: a reported fee is what the
 * processor charged, an estimated one is what the rate card says it should
 * have charged, and only the second can be wrong.
 */
const BASIS_LABELS: Record<string, string> = {
  actual: "Reported by the processor",
  estimated: "Estimated from the rates",
  unrated: "No rates matched",
};

/** Why an event was left out, in words rather than in the code's name for it. */
const EXCLUSION_REASONS: Record<string, string> = {
  outside_window: "Settled outside the qualifying period",
  // Nothing here converts between currencies, so an amount taken in another
  // one cannot be added to this reward's total: the figures would read as
  // this market's units without ever having been converted into them.
  different_currency: "Taken in a different currency from this market",
};

/**
 * The currency one row's figures are in.
 *
 * The reward's own currency for anything counted, because the market and the
 * money agree there by definition - a row taken in another currency is never
 * counted. An excluded row is the case this exists for: its figures are in
 * the currency it was actually taken in, and stamping the market's symbol on
 * them states the opposite of the reason it was excluded. An auditor
 * reconciling 0.36 against a statement needs to see which 0.36 it is.
 */
function rowCurrency(row: ReferralLedgerEvent, fallback: string | null) {
  return row.currency ?? fallback;
}

function formatMinor(minor: number, currency: string | null) {
  const value = minor / 100;
  if (!currency) return value.toFixed(2);
  try {
    // Locale per currency, so a Naira figure gets the Naira symbol rather
    // than the three-letter code a British locale falls back to.
    return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en-GB", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function formatDate(value: string | null) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ReferralProgrammeRoute() {
  const [programme, setProgramme] = useState<ReferralProgrammeView | null>(null);
  const [rewards, setRewards] = useState<ReferralRewardRow[]>([]);
  const [adjustments, setAdjustments] = useState<ReferralAdjustment[]>([]);
  const [selected, setSelected] = useState<ReferralRewardBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [config, rows, owed] = await Promise.all([
        getReferralProgramme(),
        listReferralRewards({ limit: 100 }),
        listReferralAdjustments(),
      ]);
      setProgramme(config);
      setRewards(rows);
      setAdjustments(owed);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runReconcile = async () => {
    setBusy(true);
    try {
      const result = await reconcileReferralRewards();
      toast.success(
        `Recalculated ${result.refreshed} of ${result.total} referrals.` +
          (result.failed ? ` ${result.failed} failed.` : ""),
      );
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Creates the reward records that were never written at sign-up.
   *
   * Separate from recalculating, and deliberately phrased as a recovery
   * rather than a routine action: it exists because referrals made before
   * the database had a rewards table have no record at all, and the
   * recalculation only refreshes records that already exist.
   */
  const runBackfill = async () => {
    setBusy(true);
    try {
      const result = await backfillReferralRewards();
      if (result.created > 0) {
        toast.success(
          `Recovered ${result.created} referral${
            result.created === 1 ? "" : "s"
          } that had no record.` +
            (result.skipped ? ` ${result.skipped} already had one.` : ""),
        );
      } else {
        toast.success(
          `Nothing to recover. All ${result.considered} referrals already ` +
            `have a record.`,
        );
      }
      if (result.refused > 0) {
        // Not an error: a self-referral or a code nobody holds is refused on
        // purpose, and the refusal is the finding. Worded so that reading it
        // once answers the question rather than prompting a retest.
        toast.message(describeRefusals(result.refused, result.reasons));
      }
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const openBreakdown = async (rewardId: string) => {
    try {
      setSelected(await getReferralRewardBreakdown(rewardId));
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <header className="rounded-[18px] border border-[#DDE5EF] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#0F172A]">
              Partner Network programme
            </h1>
            <p className="mt-2 max-w-[760px] text-[15px] leading-6 text-[#475569]">
              Rewards are funded by the gross margin a referred customer
              generates in their qualifying period, capped at the configured
              share of it and at the advertised rate, whichever is lower. The
              rates below are maximum potential rewards, not amounts owed.
            </p>
            {programme ? (
              <p className="mt-3 text-[13px] text-[#64748B]">
                {programme.version > 0 ? (
                  <>
                    Financial settings revision {programme.version}, saved{" "}
                    {formatDate(programme.updatedAt)}. Every save that changes a
                    figure takes the next revision and records both sides, so a
                    reward can be reconciled against the settings it was
                    calculated under.
                  </>
                ) : (
                  <>
                    These are the figures the platform ships with. Nobody has
                    saved a revision yet.
                  </>
                )}
              </p>
            ) : null}
          </div>
          <div className="flex gap-3">
            <Link
              href="/super-admin-platform/referrals"
              className="inline-flex h-[44px] items-center rounded-[14px] border border-[#DDE5EF] px-5 text-[15px] font-medium text-[#334155] transition hover:bg-[#F8FAFC]"
            >
              Referrers and payouts
            </Link>
            <button
              type="button"
              onClick={runBackfill}
              disabled={busy}
              title="Creates reward records for referrals that never got one, attributed as at the referred person's own sign-up date"
              className="inline-flex h-[44px] items-center rounded-[14px] border border-[#DDE5EF] px-5 text-[15px] font-medium text-[#334155] transition hover:bg-[#F8FAFC] disabled:opacity-60"
            >
              {busy ? "Working..." : "Recover missing referrals"}
            </button>
            <button
              type="button"
              onClick={runReconcile}
              disabled={busy}
              className="inline-flex h-[44px] items-center rounded-[14px] bg-gradient-to-b from-[#1E88E5] to-[#0B4F83] px-5 text-[15px] font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
            >
              {busy ? "Recalculating..." : "Recalculate now"}
            </button>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="rounded-[18px] border border-[#DDE5EF] bg-white p-10 text-center text-[15px] text-[#94A3B8]">
          Loading the programme...
        </div>
      ) : (
        <>
          <section className="space-y-4">
            {(programme?.countries ?? []).map((market) => (
              <MarketCard
                key={market.countryCode}
                market={market}
                levelTitles={programme?.levelTitles ?? {}}
                onSaved={load}
              />
            ))}
          </section>

          <RewardTable rewards={rewards} onOpen={openBreakdown} />
          <AdjustmentTable adjustments={adjustments} onChanged={load} />
        </>
      )}

      {selected ? (
        <BreakdownPanel reward={selected} onClose={() => setSelected(null)} />
      ) : null}
    </div>
  );
}

function MarketCard({
  market,
  levelTitles,
  onSaved,
}: {
  market: ReferralMarket;
  levelTitles: Record<string, string>;
  onSaved: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(market);
  const [saving, setSaving] = useState(false);

  useEffect(() => setDraft(market), [market]);

  const save = async () => {
    setSaving(true);
    try {
      await saveReferralProgramme({
        config: { countries: [draft] },
        // Only ever true because the administrator ticked the box below, and
        // the server refuses the change anyway if the market could not pay.
        confirmPayoutActivation: draft.payoutsEnabled && !market.payoutsEnabled,
      });
      toast.success(`${draft.countryCode} settings saved.`);
      await onSaved();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  /** A processor with nothing filled in, for a market that has none yet. */
  const blankProcessor = (
    provider: ReferralProcessorName,
  ): ReferralProcessorRates => ({
    provider,
    percentage: 0,
    fixedMinor: 0,
    capMinor: 0,
    fixedWaivedBelowMinor: 0,
    // The business set this: ten per cent of the estimated fee, never of the
    // transaction. Pre-filled so a new processor is hedged by default rather
    // than by somebody remembering.
    estimateBufferPercentage: 10,
    disputeFeeMinor: 0,
    payoutFeeMinor: 0,
    refundFeeMinor: 0,
    // Both processors publish that they keep their fee on a refund, so this
    // is off unless somebody has read a contract that says otherwise.
    refundReturnsProcessingFee: false,
    // Editing a figure never confirms it. Only the tick box does, and only
    // deliberately.
    confirmedAgainstMerchantAgreement: false,
  });

  const costModel = draft.costModel ?? {
    processors: [],
    directCosts: EMPTY_DIRECT_COSTS,
  };

  const setProcessor = (
    provider: ReferralProcessorName,
    key: keyof ReferralProcessorRates,
    value: number | boolean,
  ) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      return {
        ...current,
        costModel: {
          ...model,
          processors: model.processors.map((rates) =>
            rates.provider === provider ? { ...rates, [key]: value } : rates,
          ),
        },
      };
    });

  const setDirectCost = (key: "perEventMinor" | "percentageOfCommission", value: number) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      return {
        ...current,
        costModel: { ...model, directCosts: { ...model.directCosts, [key]: value } },
      };
    });

  const setVideo = (
    key: keyof ReferralVideoRates,
    value: number | boolean,
  ) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      return {
        ...current,
        costModel: {
          ...model,
          directCosts: {
            ...model.directCosts,
            video: { ...model.directCosts.video, [key]: value },
          },
        },
      };
    });

  const setAiConfirmed = (value: boolean) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      return {
        ...current,
        costModel: {
          ...model,
          directCosts: {
            ...model.directCosts,
            ai: { ...model.directCosts.ai, confirmedAgainstInvoice: value },
          },
        },
      };
    });

  const setAiModels = (models: ReferralAiModelRate[]) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      return {
        ...current,
        costModel: {
          ...model,
          directCosts: { ...model.directCosts, ai: { ...model.directCosts.ai, models } },
        },
      };
    });

  const addProcessor = (provider: ReferralProcessorName) =>
    setDraft((current) => {
      const model = current.costModel ?? {
        processors: [],
        directCosts: EMPTY_DIRECT_COSTS,
      };
      if (model.processors.some((rates) => rates.provider === provider)) {
        return current;
      }
      return {
        ...current,
        costModel: {
          ...model,
          processors: [...model.processors, blankProcessor(provider)],
        },
      };
    });

  const removeProcessor = (provider: ReferralProcessorName) =>
    setDraft((current) => {
      const model = current.costModel;
      if (!model) return current;
      return {
        ...current,
        costModel: {
          ...model,
          processors: model.processors.filter(
            (rates) => rates.provider !== provider,
          ),
        },
      };
    });

  const missingProcessors = (
    Object.keys(PROCESSOR_LABELS) as ReferralProcessorName[]
  ).filter(
    (provider) =>
      !costModel.processors.some((rates) => rates.provider === provider),
  );

  return (
    <article className="rounded-[18px] border border-[#DDE5EF] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[19px] font-semibold tracking-[-0.03em] text-[#0F172A]">
          {market.countryCode} &middot; {market.currency}
        </h2>
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-semibold ${
            market.payoutsEnabled
              ? "bg-[#DCFCE7] text-[#166534]"
              : "bg-[#FEF3C7] text-[#92400E]"
          }`}
        >
          {market.payoutsEnabled ? "Payouts live" : "Payouts off"}
        </span>
      </div>

      {market.activationBlockers.length ? (
        <ul className="mt-4 space-y-2 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
          {market.activationBlockers.map((blocker) => (
            <li key={blocker}>{blocker}</li>
          ))}
        </ul>
      ) : null}

      <h3 className="mt-6 text-[15px] font-semibold text-[#334155]">
        Maximum potential reward, by level and referral type
      </h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-[14px]">
          <thead>
            <tr className="text-left text-[#64748B]">
              <th className="py-2 pr-4 font-medium">Level</th>
              {Object.keys(CATEGORY_LABELS).map((category) => (
                <th key={category} className="py-2 pr-4 font-medium">
                  {CATEGORY_LABELS[category]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(draft.maxRewardMinor).map(([level, byCategory]) => (
              <tr key={level} className="border-t border-[#EEF2F7]">
                <td className="py-2 pr-4 font-medium text-[#0F172A]">
                  {levelTitles[level] ?? `Level ${level}`}
                </td>
                {Object.keys(CATEGORY_LABELS).map((category) => (
                  <td key={category} className="py-2 pr-4">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={(byCategory[category] ?? 0) / 100}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          maxRewardMinor: {
                            ...current.maxRewardMinor,
                            [level]: {
                              ...current.maxRewardMinor[level],
                              [category]: Math.round(
                                Number(event.target.value) * 100,
                              ),
                            },
                          },
                        }))
                      }
                      className="h-[38px] w-[120px] rounded-[10px] border border-[#DDE5EF] px-3 text-[14px]"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField
          label="Qualifying period (days)"
          value={draft.qualifyingWindowDays}
          onChange={(value) =>
            setDraft((current) => ({ ...current, qualifyingWindowDays: value }))
          }
        />
        <NumberField
          label="Holding period (days)"
          value={draft.holdingPeriodDays}
          onChange={(value) =>
            setDraft((current) => ({ ...current, holdingPeriodDays: value }))
          }
        />
        <NumberField
          label="Share of gross margin (%)"
          value={draft.marginSharePercentage}
          onChange={(value) =>
            setDraft((current) => ({ ...current, marginSharePercentage: value }))
          }
        />
        <NumberField
          label={`Minimum withdrawal (${draft.currency})`}
          value={draft.minimumWithdrawalMinor / 100}
          step="0.01"
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              minimumWithdrawalMinor: Math.round(value * 100),
            }))
          }
        />
      </div>

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        The weekly payout run
      </h3>
      <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        On this day each week the run works out who is due and writes the batch
        down. It does not pay anybody: releasing a batch is a separate decision
        by a person, deliberately, so that no schedule can start moving money on
        its own.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-[13px] font-medium text-[#64748B]">
            Day of the week
          </span>
          <select
            value={draft.payoutDayOfWeek}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                payoutDayOfWeek: Number(event.target.value),
              }))
            }
            className="mt-1 h-[40px] w-full rounded-[10px] border border-[#DDE5EF] px-3 text-[14px]"
          >
            {WEEKDAYS.map((day, index) => (
              <option key={day} value={index}>
                {day}
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label="Hour (UTC)"
          value={draft.payoutHourUtc}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              payoutHourUtc: Math.min(Math.max(Math.round(value), 0), 23),
            }))
          }
        />
      </div>

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        What a payment costs, in this market
      </h3>
      <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        Where the processor reported what it actually charged, that figure is
        used and nothing below applies to it. These rates cover the payments
        where it did not: older ones taken before the fee was recorded, and any
        the processor returns without one. Clear them all and no reward in this
        market accrues anything at all.
      </p>

      {costModel.processors.map((rates) => (
        <div
          key={rates.provider}
          className="mt-4 rounded-[14px] border border-[#DDE5EF] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h4 className="text-[15px] font-semibold text-[#0F172A]">
                {PROCESSOR_LABELS[rates.provider]}
              </h4>
              <span
                className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                  rates.confirmedAgainstMerchantAgreement
                    ? "bg-[#DCFCE7] text-[#166534]"
                    : "bg-[#FEF3C7] text-[#92400E]"
                }`}
              >
                {rates.confirmedAgainstMerchantAgreement
                  ? "Checked against a statement"
                  : "Published list price"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeProcessor(rates.provider)}
              className="text-[13px] font-medium text-[#B91C1C] underline"
            >
              Remove
            </button>
          </div>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NumberField
              label="Percentage of the full payment"
              value={rates.percentage}
              step="0.01"
              onChange={(value) =>
                setProcessor(rates.provider, "percentage", value)
              }
            />
            <NumberField
              label={`Fixed fee (${draft.currency})`}
              value={rates.fixedMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(
                  rates.provider,
                  "fixedMinor",
                  Math.round(value * 100),
                )
              }
            />
            <NumberField
              label={`Cap on the charge (${draft.currency}, 0 for none)`}
              value={rates.capMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(rates.provider, "capMinor", Math.round(value * 100))
              }
            />
            <NumberField
              label={`Fixed fee waived below (${draft.currency}, 0 for never)`}
              value={rates.fixedWaivedBelowMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(
                  rates.provider,
                  "fixedWaivedBelowMinor",
                  Math.round(value * 100),
                )
              }
            />
            <NumberField
              label="Safety buffer (% of the estimated fee)"
              value={rates.estimateBufferPercentage}
              step="0.1"
              onChange={(value) =>
                setProcessor(rates.provider, "estimateBufferPercentage", value)
              }
            />
            <NumberField
              label={`Chargeback fee (${draft.currency})`}
              value={rates.disputeFeeMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(
                  rates.provider,
                  "disputeFeeMinor",
                  Math.round(value * 100),
                )
              }
            />
            <NumberField
              label={`Fee to pay a partner out (${draft.currency})`}
              value={rates.payoutFeeMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(
                  rates.provider,
                  "payoutFeeMinor",
                  Math.round(value * 100),
                )
              }
            />
            <NumberField
              label={`Fee to issue a refund (${draft.currency})`}
              value={rates.refundFeeMinor / 100}
              step="0.01"
              onChange={(value) =>
                setProcessor(
                  rates.provider,
                  "refundFeeMinor",
                  Math.round(value * 100),
                )
              }
            />
          </div>

          <label className="mt-3 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
            <input
              type="checkbox"
              checked={rates.refundReturnsProcessingFee}
              onChange={(event) =>
                setProcessor(
                  rates.provider,
                  "refundReturnsProcessingFee",
                  event.target.checked,
                )
              }
              className="mt-1 h-4 w-4"
            />
            <span className="text-[14px] leading-5 text-[#334155]">
              <strong className="font-semibold text-[#0F172A]">
                {PROCESSOR_LABELS[rates.provider]} returns its processing fee
                on a full refund.
              </strong>{" "}
              Both processors publish that they do not, so this is normally
              off and the fee stays a cost on a refunded consultation. Tick it
              only if the merchant agreement actually says otherwise. It never
              applies to a partial refund: a processor that returns its fee on
              a full refund does not return part of it on a partial one.
            </span>
          </label>

          <p className="mt-3 text-[13px] leading-5 text-[#64748B]">
            The buffer is a percentage of the estimated fee, not of the
            transaction: 10% of an estimated {formatMinor(50, draft.currency)}{" "}
            is {formatMinor(5, draft.currency)}, where 10% of a{" "}
            {formatMinor(2000, draft.currency)} payment would be{" "}
            {formatMinor(200, draft.currency)}. It is never added to a fee the
            processor reported, because there is nothing left to hedge once the
            real number is known.
          </p>

          <label className="mt-3 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
            <input
              type="checkbox"
              checked={rates.confirmedAgainstMerchantAgreement}
              onChange={(event) =>
                setProcessor(
                  rates.provider,
                  "confirmedAgainstMerchantAgreement",
                  event.target.checked,
                )
              }
              className="mt-1 h-4 w-4"
            />
            <span className="text-[14px] leading-5 text-[#334155]">
              <strong className="font-semibold text-[#0F172A]">
                These {PROCESSOR_LABELS[rates.provider]} figures have been
                checked against the merchant statements.
              </strong>{" "}
              Until this is ticked they are the published list price. That is
              enough to work out a margin and show a partner what they have
              earned; it is not enough to pay out on, because a negotiated
              rate, a monthly charge or a card mix with premium and
              international cards in it would all move it. Payouts stay off
              until every processor here is ticked.
            </span>
          </label>
        </div>
      ))}

      {missingProcessors.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {missingProcessors.map((provider) => (
            <button
              key={provider}
              type="button"
              onClick={() => addProcessor(provider)}
              className="h-[38px] rounded-[12px] border border-[#DDE5EF] px-4 text-[14px] font-medium text-[#334155] transition hover:bg-[#F8FAFC]"
            >
              Add {PROCESSOR_LABELS[provider]} rates
            </button>
          ))}
        </div>
      ) : null}

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        Other direct service costs
      </h3>
      <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        Video infrastructure, AI usage and anything else attributable to
        delivering the consultation. The reward cap applies to the margin after
        these, not to the commission after payment processing alone. Both are
        zero until somebody has measured them: a figure guessed here comes off
        every partner&apos;s reward on no evidence.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <NumberField
          label={`Per consultation (${draft.currency})`}
          value={costModel.directCosts.perEventMinor / 100}
          step="0.01"
          onChange={(value) =>
            setDirectCost("perEventMinor", Math.round(value * 100))
          }
        />
        <NumberField
          label="As a percentage of commission"
          value={costModel.directCosts.percentageOfCommission}
          step="0.01"
          onChange={(value) => setDirectCost("percentageOfCommission", value)}
        />
      </div>

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        Video, per participant minute
      </h3>
      <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        Billed per participant minute, so a thirty-minute consultation with two
        people in it is sixty. Swift HELP measures those from the join and
        leave events the video provider sends, and costs them at the rate
        below. A consultation with no presence events recorded falls back to
        the allowance above rather than being costed at nothing.
      </p>
      <p className="mt-2 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        Set the rate in {draft.currency}, not in the provider&apos;s own
        currency. Converting here would apply an exchange rate nobody agreed,
        and it would move every partner&apos;s reward each time it changed. The
        provider&apos;s monthly free allowance is not modelled: every
        consultation is costed at the standard paid rate and the allowance is
        settled against the invoice, which overstates cost slightly rather than
        understating it.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <NumberField
          label={`Per participant minute (${draft.currency})`}
          value={costModel.directCosts.video.perParticipantMinuteMinor / 100}
          step="0.0001"
          onChange={(value) =>
            setVideo("perParticipantMinuteMinor", Math.round(value * 100))
          }
        />
        <NumberField
          label={`Per minute of recording (${draft.currency})`}
          value={costModel.directCosts.video.recordingPerMinuteMinor / 100}
          step="0.0001"
          onChange={(value) =>
            setVideo("recordingPerMinuteMinor", Math.round(value * 100))
          }
        />
      </div>

      <label className="mt-3 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
        <input
          type="checkbox"
          checked={costModel.directCosts.video.confirmedAgainstInvoice}
          onChange={(event) =>
            setVideo("confirmedAgainstInvoice", event.target.checked)
          }
          className="mt-1 h-4 w-4"
        />
        <span className="text-[14px] leading-5 text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            The video cost settings have been reviewed against an invoice.
          </strong>{" "}
          Reviewed, not non-zero: if video genuinely costs nothing
          attributable in this market, tick this with the rate at zero. What
          the market may not do is go live with nobody having looked. Payouts
          stay off until this is ticked.
        </span>
      </label>

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        AI, per model
      </h3>
      <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
        Swift HELP records the token count of every model request and which
        consultation it belonged to. A model with no rate here has its usage
        costed at nothing rather than at a neighbouring model&apos;s price, so
        a model in use and missing from this list understates cost. Rates are
        per million tokens, in {draft.currency}.
      </p>
      <AiModelRates
        models={costModel.directCosts.ai.models}
        currency={draft.currency}
        onChange={setAiModels}
      />

      <label className="mt-3 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
        <input
          type="checkbox"
          checked={costModel.directCosts.ai.confirmedAgainstInvoice}
          onChange={(event) => setAiConfirmed(event.target.checked)}
          className="mt-1 h-4 w-4"
        />
        <span className="text-[14px] leading-5 text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            The AI cost settings have been reviewed against an invoice.
          </strong>{" "}
          As above: a review that concluded these are nil is a review. Payouts
          stay off until this is ticked.
        </span>
      </label>

      <h3 className="mt-7 text-[15px] font-semibold text-[#334155]">
        How partners are paid
      </h3>
      {draft.payoutProvider ? (
        <>
          <p className="mt-1 max-w-[760px] text-[14px] leading-5 text-[#64748B]">
            {PAYOUT_PROVIDER_LABELS[draft.payoutProvider.name] ??
              draft.payoutProvider.name}
            , at {formatMinor(draft.payoutProvider.feeMinor, draft.currency)} a
            transfer. That charge is reserved out of a partner&apos;s balance
            before the money is sent rather than deducted afterwards, so the
            figure they are shown is what they receive, and the reward plus
            the charge stay inside the margin the reward was capped at. One
            charge per transfer, not one per reward.
          </p>
          {draft.payoutProvider.available ? null : (
            <p className="mt-3 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
              This rail is chosen but not yet approved and built, so the market
              cannot pay on it.
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
          No payout rail is configured for {draft.countryCode}, so there is no
          way to send a partner their money and the market cannot go live.
          Stripe Connect pays out a connected account&apos;s own balance, which
          a patient or an organisation partner does not have, so an ordinary
          Connect payout is not the mechanism here. Configuring a rail is a
          deliberate change made once the provider has approved the use case.
        </p>
      )}

      <label className="mt-6 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
        <input
          type="checkbox"
          checked={draft.payoutsEnabled}
          onChange={(event) =>
            setDraft((current) => ({
              ...current,
              payoutsEnabled: event.target.checked,
            }))
          }
          className="mt-1 h-4 w-4"
        />
        <span className="text-[14px] leading-5 text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            Allow referral payouts in {draft.countryCode}.
          </strong>{" "}
          Until this is ticked, rewards can reach approved but never become
          withdrawable. Saving it on is refused if anything above is still
          missing.
        </span>
      </label>

      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="mt-5 h-[46px] rounded-[14px] bg-gradient-to-b from-[#1E88E5] to-[#0B4F83] px-6 text-[15px] font-semibold text-white transition hover:brightness-105 disabled:opacity-60"
      >
        {saving ? "Saving..." : `Save ${draft.countryCode} settings`}
      </button>
    </article>
  );
}

/**
 * The per-model rate card.
 *
 * A free-text model id rather than a dropdown, because the models in use are
 * configured by environment variable and change without this screen being
 * redeployed. The id has to match exactly what is sent to the provider: a
 * typo here does not error, it silently costs that model's usage at nothing.
 */
/**
 * Rewards paid before a refund cut the margin behind them.
 *
 * Deliberately a separate table from the rewards. A paid reward is a record
 * of what happened and is never edited; this is a record of what the business
 * is owed, and reading both is how the two are reconciled.
 */
function AdjustmentTable({
  adjustments,
  onChanged,
}: {
  adjustments: ReferralAdjustment[];
  onChanged: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const writeOff = async (adjustment: ReferralAdjustment) => {
    const note = window.prompt(
      "Why is this overpayment not being pursued? This is recorded against the decision.",
    );
    if (!note?.trim()) return;

    setBusyId(adjustment.id);
    try {
      await writeOffReferralAdjustment(adjustment.id, { note: note.trim() });
      toast.success("Written off.");
      await onChanged();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-[18px] border border-[#DDE5EF] bg-white p-6">
      <h2 className="text-[19px] font-semibold tracking-[-0.03em] text-[#0F172A]">
        Overpayments
      </h2>
      <p className="mt-2 max-w-[760px] text-[15px] leading-6 text-[#475569]">
        A reward that is still pending is simply recalculated when a refund
        lands. One that has already been paid cannot be: the money has gone,
        and rewriting the figure would falsify the record. The difference is
        recorded here instead, and recovered by taking it out of what the
        partner earns next, in the same market. Nothing here ever debits a
        partner&apos;s bank account.
      </p>

      {adjustments.length === 0 ? (
        <p className="mt-4 text-[15px] text-[#94A3B8]">
          Nothing is owed. No reward has been paid and then undercut by a
          refund.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[#64748B]">
                <th className="py-2 pr-4 font-medium">Raised</th>
                <th className="py-2 pr-4 font-medium">Market</th>
                <th className="py-2 pr-4 font-medium">Why</th>
                <th className="py-2 pr-4 font-medium">Paid</th>
                <th className="py-2 pr-4 font-medium">Funded</th>
                <th className="py-2 pr-4 font-medium">Owed</th>
                <th className="py-2 pr-4 font-medium">Recovered</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {adjustments.map((adjustment) => {
                const owed =
                  Number(adjustment.amountMinor) -
                  Number(adjustment.recoveredMinor);
                return (
                  <tr key={adjustment.id} className="border-t border-[#EEF2F7]">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {formatDate(adjustment.createdAt)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {adjustment.countryCode ?? "--"}
                    </td>
                    <td className="py-2 pr-4 text-[13px] text-[#64748B]">
                      {ADJUSTMENT_REASON_LABELS[adjustment.reason] ??
                        adjustment.reason}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {formatMinor(
                        Number(adjustment.paidMinor),
                        adjustment.currency,
                      )}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {formatMinor(
                        Number(adjustment.supportedMinor),
                        adjustment.currency,
                      )}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap font-semibold text-[#0F172A]">
                      {formatMinor(owed, adjustment.currency)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {formatMinor(
                        Number(adjustment.recoveredMinor),
                        adjustment.currency,
                      )}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      <span
                        className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                          adjustment.status === "outstanding"
                            ? "bg-[#FEF3C7] text-[#92400E]"
                            : "bg-[#DCFCE7] text-[#166534]"
                        }`}
                      >
                        {ADJUSTMENT_STATUS_LABELS[adjustment.status] ??
                          adjustment.status}
                      </span>
                    </td>
                    <td className="py-2">
                      {adjustment.status === "outstanding" ? (
                        <button
                          type="button"
                          onClick={() => void writeOff(adjustment)}
                          disabled={busyId === adjustment.id}
                          className="text-[13px] font-medium text-[#B91C1C] underline disabled:opacity-60"
                        >
                          Write off
                        </button>
                      ) : adjustment.note ? (
                        <span className="text-[13px] text-[#94A3B8]">
                          {adjustment.note}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function AiModelRates({
  models,
  currency,
  onChange,
}: {
  models: ReferralAiModelRate[];
  currency: string;
  onChange: (models: ReferralAiModelRate[]) => void;
}) {
  const update = (index: number, patch: Partial<ReferralAiModelRate>) =>
    onChange(
      models.map((model, position) =>
        position === index ? { ...model, ...patch } : model,
      ),
    );

  return (
    <div className="mt-3 space-y-3">
      {models.length === 0 ? (
        <p className="rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
          No model rates are set, so all AI usage in this market is costed at
          nothing. The margin is overstated by whatever the models actually
          cost, and every reward funded by it is correspondingly too high.
        </p>
      ) : null}

      {models.map((model, index) => (
        <div
          key={index}
          className="rounded-[14px] border border-[#DDE5EF] p-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="block flex-1">
              <span className="text-[13px] font-medium text-[#64748B]">
                Model id, exactly as it is sent to the provider
              </span>
              <input
                type="text"
                value={model.model}
                onChange={(event) =>
                  update(index, { model: event.target.value })
                }
                placeholder="gpt-4o-mini"
                className="mt-1 h-[40px] w-full rounded-[10px] border border-[#DDE5EF] px-3 text-[14px]"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                onChange(models.filter((_, position) => position !== index))
              }
              className="h-[40px] text-[13px] font-medium text-[#B91C1C] underline"
            >
              Remove
            </button>
          </div>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NumberField
              label={`Input, per million tokens (${currency})`}
              value={model.inputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, { inputPerMillionMinor: Math.round(value * 100) })
              }
            />
            <NumberField
              label={`Cached input, per million (${currency})`}
              value={model.cachedInputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, {
                  cachedInputPerMillionMinor: Math.round(value * 100),
                })
              }
            />
            <NumberField
              label={`Output, per million tokens (${currency})`}
              value={model.outputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, {
                  outputPerMillionMinor: Math.round(value * 100),
                })
              }
            />
            <NumberField
              label={`Audio in, per million (${currency})`}
              value={model.audioInputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, {
                  audioInputPerMillionMinor: Math.round(value * 100),
                })
              }
            />
            <NumberField
              label={`Audio out, per million (${currency})`}
              value={model.audioOutputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, {
                  audioOutputPerMillionMinor: Math.round(value * 100),
                })
              }
            />
            <NumberField
              label={`Cached audio in, per million (${currency})`}
              value={model.cachedAudioInputPerMillionMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, {
                  cachedAudioInputPerMillionMinor: Math.round(value * 100),
                })
              }
            />
            <NumberField
              label={`Audio, per minute (${currency})`}
              value={model.audioPerMinuteMinor / 100}
              step="0.0001"
              onChange={(value) =>
                update(index, { audioPerMinuteMinor: Math.round(value * 100) })
              }
            />
          </div>

          <p className="mt-3 text-[13px] leading-5 text-[#64748B]">
            The realtime models price audio tokens well above text. Left at
            zero, audio is billed at the text rate above, which understates a
            voice session rather than overstating it.
          </p>
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          onChange([
            ...models,
            {
              model: "",
              inputPerMillionMinor: 0,
              cachedInputPerMillionMinor: 0,
              outputPerMillionMinor: 0,
              audioInputPerMillionMinor: 0,
              audioOutputPerMillionMinor: 0,
              cachedAudioInputPerMillionMinor: 0,
              audioPerMinuteMinor: 0,
            },
          ])
        }
        className="h-[38px] rounded-[12px] border border-[#DDE5EF] px-4 text-[14px] font-medium text-[#334155] transition hover:bg-[#F8FAFC]"
      >
        Add a model
      </button>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step = "1",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-[#64748B]">{label}</span>
      <input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-[40px] w-full rounded-[10px] border border-[#DDE5EF] px-3 text-[14px]"
      />
    </label>
  );
}

function RewardTable({
  rewards,
  onOpen,
}: {
  rewards: ReferralRewardRow[];
  onOpen: (rewardId: string) => void;
}) {
  return (
    <section className="rounded-[18px] border border-[#DDE5EF] bg-white">
      <div className="border-b border-[#EEF2F7] p-6">
        <h2 className="text-[19px] font-semibold tracking-[-0.03em] text-[#0F172A]">
          Referral rewards
        </h2>
        <p className="mt-1 text-[14px] text-[#64748B]">
          Earned is what the referred customer&apos;s settled margin has funded
          so far. It is never above the maximum and can fall if something is
          refunded.
        </p>
      </div>

      {rewards.length === 0 ? (
        <div className="p-10 text-center text-[15px] text-[#94A3B8]">
          No referrals have been attributed yet.
        </div>
      ) : (
        <div className="overflow-x-auto p-6 pt-4">
          <table className="w-full min-w-[840px] border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[#64748B]">
                <th className="py-2 pr-4 font-medium">Referral</th>
                <th className="py-2 pr-4 font-medium">Market</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Maximum</th>
                <th className="py-2 pr-4 font-medium">Earned</th>
                <th className="py-2 pr-4 font-medium">Qualifying period ends</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rewards.map((reward) => (
                <tr key={reward.id} className="border-t border-[#EEF2F7]">
                  <td className="py-3 pr-4 text-[#0F172A]">
                    {CATEGORY_LABELS[reward.category] ?? reward.category}
                    <span className="ml-2 text-[13px] text-[#94A3B8]">
                      Level {reward.level}
                    </span>
                  </td>
                  <td className="py-3 pr-4">{reward.countryCode ?? "Unpriced"}</td>
                  <td className="py-3 pr-4">
                    {STATUS_LABELS[reward.status] ?? reward.status}
                  </td>
                  <td className="py-3 pr-4">
                    {formatMinor(reward.maxPotentialMinor, reward.currency)}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-[#0F172A]">
                    {formatMinor(reward.accruedMinor, reward.currency)}
                  </td>
                  <td className="py-3 pr-4">{formatDate(reward.windowEndsAt)}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => onOpen(reward.id)}
                      className="text-[14px] font-semibold text-[#1565C0] underline"
                    >
                      Show calculation
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function BreakdownPanel({
  reward,
  onClose,
}: {
  reward: ReferralRewardBreakdown;
  onClose: () => void;
}) {
  const ledger = reward.ledger ?? {};
  const counted = ledger.counted ?? [];
  const excluded = ledger.excluded ?? [];
  const margin = reward.attributableRevenueMinor - reward.attributableCostMinor;
  const cost = totalCost(counted);
  const reported = counted.filter(
    (row) => row.breakdown?.processingBasis === "actual",
  ).length;
  const estimated = counted.filter(
    (row) => row.breakdown?.processingBasis === "estimated",
  ).length;
  // The business asked that a missing meter never look like a measured zero.
  // This is the count that says so on the face of the breakdown.
  const unmetered = counted.filter(
    (row) =>
      row.breakdown && !(row.breakdown.videoMetered && row.breakdown.aiMetered),
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6">
      <div className="w-full max-w-[860px] rounded-[18px] bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-[#0F172A]">
              How this reward was calculated
            </h2>
            <p className="mt-1 text-[14px] text-[#64748B]">
              {reward.referrer?.name ?? "Unknown partner"} referred{" "}
              {reward.referred?.name ?? "an account"} &middot;{" "}
              {CATEGORY_LABELS[reward.category] ?? reward.category} &middot;{" "}
              {STATUS_LABELS[reward.status] ?? reward.status}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] border border-[#DDE5EF] px-4 py-2 text-[14px] font-medium text-[#334155]"
          >
            Close
          </button>
        </div>

        {ledger.note ? (
          <p className="mt-5 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] text-[#9A3412]">
            {ledger.note}
          </p>
        ) : null}

        <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Figure
            label="Attributable revenue"
            value={formatMinor(reward.attributableRevenueMinor, reward.currency)}
            note="Swift HELP commission, not the full payment"
          />
          <Figure
            label="Attributable cost"
            value={formatMinor(reward.attributableCostMinor, reward.currency)}
            note="Processing, buffer and direct service costs"
          />
          <Figure
            label="Gross margin"
            value={formatMinor(margin, reward.currency)}
            note="Revenue less cost"
          />
          <Figure
            label={`Cap at ${ledger.marginSharePercentage ?? 0}% of margin`}
            value={formatMinor(ledger.marginCapMinor ?? 0, reward.currency)}
            note="The ceiling the margin sets"
          />
          <Figure
            label="Advertised maximum"
            value={formatMinor(reward.maxPotentialMinor, reward.currency)}
            note="The ceiling the rate sets"
          />
          <Figure
            label="Earned"
            value={formatMinor(reward.accruedMinor, reward.currency)}
            note="The lower of the two ceilings"
          />
          <Figure
            label="Not funded"
            value={formatMinor(ledger.unfundedMinor ?? 0, reward.currency)}
            note="Expires when the qualifying period closes"
          />
          <Figure
            label="Holding period ends"
            value={formatDate(reward.holdingEndsAt)}
            note="Measured from the latest settlement"
          />
        </dl>

        {unmetered > 0 ? (
          <p className="mt-5 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
            {unmetered} of the {counted.length} settled{" "}
            {counted.length === 1 ? "item" : "items"} counted here had no
            video or AI usage recorded against{" "}
            {unmetered === 1 ? "it" : "them"}, so{" "}
            {unmetered === 1 ? "its" : "their"} service cost is the configured
            allowance rather than a measurement. Where that allowance is zero,
            the cost is zero because nothing was metered, not because nothing
            was spent, and this reward is funded by a margin that is
            correspondingly overstated.
          </p>
        ) : null}

        {counted.length ? (
          <section className="mt-6">
            <h3 className="text-[15px] font-semibold text-[#334155]">
              What the cost was made up of
            </h3>
            <p className="mt-1 text-[14px] leading-5 text-[#64748B]">
              Totalled across the {counted.length} settled{" "}
              {counted.length === 1 ? "item" : "items"} counted above.{" "}
              {reported > 0 ? (
                <>
                  Of those, {reported} used the fee the processor reported
                  {estimated > 0 ? (
                    <>
                      {" "}
                      and {estimated} fell back to the configured rates plus the
                      safety buffer
                    </>
                  ) : null}
                  .
                </>
              ) : estimated > 0 ? (
                <>
                  All of them fell back to the configured rates plus the safety
                  buffer, because no processor fee was recorded against them.
                </>
              ) : null}
            </p>
            <dl className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Figure
                label="Payment processing"
                value={formatMinor(cost.processingFeeMinor, reward.currency)}
                note="What the processor took"
              />
              <Figure
                label="Safety buffer"
                value={formatMinor(cost.processingBufferMinor, reward.currency)}
                note="On estimated fees only"
              />
              <Figure
                label="Video"
                value={formatMinor(cost.videoCostMinor, reward.currency)}
                note="Measured participant minutes"
              />
              <Figure
                label="AI"
                value={formatMinor(cost.aiCostMinor, reward.currency)}
                note="Measured token usage"
              />
              <Figure
                label="Allowance"
                value={formatMinor(cost.allowanceCostMinor, reward.currency)}
                note="For what is not metered yet"
              />
              <Figure
                label="Refund fees"
                value={formatMinor(cost.refundFeeMinor, reward.currency)}
                note="Charged to send money back"
              />
              <Figure
                label="Fees a refund left behind"
                value={formatMinor(cost.nonRefundableFeeMinor, reward.currency)}
                note="Charged on money that went back"
              />
              <Figure
                label="Chargeback fees"
                value={formatMinor(cost.disputeFeeMinor, reward.currency)}
                note="Charged whoever wins"
              />
            </dl>
          </section>
        ) : null}

        {ledger.sharedMarginMinor ? (
          <p className="mt-5 rounded-[14px] bg-[#FFF7ED] p-4 text-[14px] leading-5 text-[#9A3412]">
            {formatMinor(ledger.sharedMarginMinor, reward.currency)} of the
            margin counted here also funds another partner&apos;s referral,
            because the other side of those transactions was referred too. Both
            rewards are capped at their own share of it, so one margin can fund
            two.
          </p>
        ) : null}

        <EventTable
          title="Settled activity counted"
          emptyMessage="Nothing has settled inside the qualifying period yet."
          currency={reward.currency}
          rows={counted}
        />
        {excluded.length ? (
          <EventTable
            title="Activity not counted"
            emptyMessage=""
            currency={reward.currency}
            rows={excluded}
          />
        ) : null}
      </div>
    </div>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-[14px] bg-[#F8FAFC] p-4">
      <dt className="text-[13px] font-medium text-[#64748B]">{label}</dt>
      <dd className="mt-1 text-[18px] font-semibold text-[#0F172A]">{value}</dd>
      <p className="mt-1 text-[12px] leading-4 text-[#94A3B8]">{note}</p>
    </div>
  );
}

function EventTable({
  title,
  emptyMessage,
  currency,
  rows,
}: {
  title: string;
  emptyMessage: string;
  currency: string | null;
  rows: ReferralLedgerEvent[];
}) {
  return (
    <section className="mt-6">
      <h3 className="text-[15px] font-semibold text-[#334155]">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-[14px] text-[#94A3B8]">{emptyMessage}</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[#64748B]">
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Settled</th>
                <th className="py-2 pr-4 font-medium">Revenue</th>
                <th className="py-2 pr-4 font-medium">Cost</th>
                <th className="py-2 pr-4 font-medium">Margin</th>
                <th className="py-2 pr-4 font-medium">Processing cost</th>
                <th className="py-2 pr-4 font-medium">Service cost</th>
                {rows.some((row) => row.reason) ? (
                  <th className="py-2 font-medium">Why not counted</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.sourceId} className="border-t border-[#EEF2F7]">
                  <td className="py-2 pr-4 capitalize whitespace-nowrap">
                    {row.sourceType}
                    {row.marginSharedWithAnotherReferral ? (
                      <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[12px] font-medium text-[#9A3412]">
                        shared
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatDate(row.settledAt)}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatMinor(row.revenueMinor, rowCurrency(row, currency))}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatMinor(row.costMinor, rowCurrency(row, currency))}
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {formatMinor(row.marginMinor, rowCurrency(row, currency))}
                  </td>
                  <td className="py-2 pr-4 text-[13px] text-[#64748B]">
                    {row.breakdown
                      ? BASIS_LABELS[row.breakdown.processingBasis] ??
                        row.breakdown.processingBasis
                      : "--"}
                  </td>
                  <td className="py-2 pr-4 text-[13px] text-[#64748B]">
                    {row.breakdown ? (
                      <>
                        {DIRECT_BASIS_LABELS[row.breakdown.directCostBasis] ??
                          row.breakdown.directCostBasis}
                        {row.breakdown.videoMetered &&
                        row.breakdown.aiMetered ? null : (
                          <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[12px] font-medium text-[#9A3412]">
                            {!row.breakdown.videoMetered &&
                            !row.breakdown.aiMetered
                              ? "no meter"
                              : row.breakdown.videoMetered
                                ? "no AI meter"
                                : "no video meter"}
                          </span>
                        )}
                      </>
                    ) : (
                      "--"
                    )}
                  </td>
                  {rows.some((candidate) => candidate.reason) ? (
                    <td className="py-2">
                      {row.reason
                        ? EXCLUSION_REASONS[row.reason] ?? row.reason
                        : ""}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/**
 * The itemised cost, added up across the events that were counted.
 *
 * Summed here rather than stored, because the stored figure is per event and
 * the question being answered is about the reward as a whole. An event from
 * before the breakdown was recorded contributes nothing to the itemisation
 * but still contributes to the total cost, which is why these five can come
 * to less than the attributable cost above.
 */
function totalCost(rows: ReferralLedgerEvent[]): ReferralCostBreakdown {
  return rows.reduce<ReferralCostBreakdown>(
    (total, row) => {
      const part = row.breakdown;
      if (!part) return total;
      return {
        provider: total.provider ?? part.provider,
        processingBasis: total.processingBasis,
        directCostBasis: total.directCostBasis,
        videoMetered: total.videoMetered || part.videoMetered,
        aiMetered: total.aiMetered || part.aiMetered,
        videoBillingBasis: part.videoBillingBasis,
        participantMinutes:
          total.participantMinutes + part.participantMinutes,
        processingFeeMinor:
          total.processingFeeMinor + part.processingFeeMinor,
        processingBufferMinor:
          total.processingBufferMinor + part.processingBufferMinor,
        directServiceCostMinor:
          total.directServiceCostMinor + part.directServiceCostMinor,
        videoCostMinor: total.videoCostMinor + part.videoCostMinor,
        aiCostMinor: total.aiCostMinor + part.aiCostMinor,
        allowanceCostMinor:
          total.allowanceCostMinor + part.allowanceCostMinor,
        refundFeeMinor: total.refundFeeMinor + part.refundFeeMinor,
        nonRefundableFeeMinor:
          total.nonRefundableFeeMinor + part.nonRefundableFeeMinor,
        disputeFeeMinor: total.disputeFeeMinor + part.disputeFeeMinor,
      };
    },
    {
      provider: null,
      processingBasis: "unrated",
      directCostBasis: "none",
      videoMetered: false,
      aiMetered: false,
      videoBillingBasis: "scheduled",
      participantMinutes: 0,
      processingFeeMinor: 0,
      processingBufferMinor: 0,
      directServiceCostMinor: 0,
      videoCostMinor: 0,
      aiCostMinor: 0,
      allowanceCostMinor: 0,
      refundFeeMinor: 0,
      nonRefundableFeeMinor: 0,
      disputeFeeMinor: 0,
    },
  );
}
