"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getReferralProgramme,
  getReferralRewardBreakdown,
  listReferralRewards,
  reconcileReferralRewards,
  saveReferralProgramme,
  type ReferralMarket,
  type ReferralProgrammeView,
  type ReferralRewardBreakdown,
  type ReferralRewardRow,
} from "@/services/adminApi";
import { getApiErrorMessage } from "@/services/authApi";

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

/** Why an event was left out, in words rather than in the code's name for it. */
const EXCLUSION_REASONS: Record<string, string> = {
  outside_window: "Settled outside the qualifying period",
};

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
  const [selected, setSelected] = useState<ReferralRewardBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [config, rows] = await Promise.all([
        getReferralProgramme(),
        listReferralRewards({ limit: 100 }),
      ]);
      setProgramme(config);
      setRewards(rows);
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

  const EMPTY_COSTS = {
    gatewayPercentage: 0,
    gatewayFixedMinor: 0,
    gatewayCapMinor: 0,
    gatewayFixedWaivedBelowMinor: 0,
    otherCostPercentageOfCommission: 0,
    // Editing a figure never confirms it. Only the tick box below does, and
    // only deliberately.
    confirmedAgainstMerchantAgreement: false,
  };

  const setCost = (
    key: keyof NonNullable<ReferralMarket["costModel"]>,
    value: number | boolean,
  ) =>
    setDraft((current) => ({
      ...current,
      costModel: {
        ...EMPTY_COSTS,
        ...(current.costModel ?? {}),
        [key]: value,
      },
    }));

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
        Swift HELP does not record what the payment processor takes, so gross
        margin is worked out from these rather than read off a transaction.
        Clear them and no reward in this market accrues anything at all.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        <NumberField
          label="Processor percentage of the full payment"
          value={draft.costModel?.gatewayPercentage ?? 0}
          step="0.01"
          onChange={(value) => setCost("gatewayPercentage", value)}
        />
        <NumberField
          label={`Processor fixed fee (${draft.currency})`}
          value={(draft.costModel?.gatewayFixedMinor ?? 0) / 100}
          step="0.01"
          onChange={(value) => setCost("gatewayFixedMinor", Math.round(value * 100))}
        />
        <NumberField
          label="Other costs, as a percentage of commission"
          value={draft.costModel?.otherCostPercentageOfCommission ?? 0}
          step="0.01"
          onChange={(value) => setCost("otherCostPercentageOfCommission", value)}
        />
        <NumberField
          label={`Cap on the processor charge (${draft.currency}, 0 for none)`}
          value={(draft.costModel?.gatewayCapMinor ?? 0) / 100}
          step="0.01"
          onChange={(value) => setCost("gatewayCapMinor", Math.round(value * 100))}
        />
        <NumberField
          label={`Fixed fee waived below (${draft.currency}, 0 for never)`}
          value={(draft.costModel?.gatewayFixedWaivedBelowMinor ?? 0) / 100}
          step="0.01"
          onChange={(value) =>
            setCost("gatewayFixedWaivedBelowMinor", Math.round(value * 100))
          }
        />
      </div>

      <label className="mt-4 flex items-start gap-3 rounded-[14px] bg-[#F8FAFC] p-4">
        <input
          type="checkbox"
          checked={draft.costModel?.confirmedAgainstMerchantAgreement ?? false}
          onChange={(event) =>
            setCost("confirmedAgainstMerchantAgreement", event.target.checked)
          }
          className="mt-1 h-4 w-4"
        />
        <span className="text-[14px] leading-5 text-[#334155]">
          <strong className="font-semibold text-[#0F172A]">
            These figures have been checked against the merchant statements.
          </strong>{" "}
          Until this is ticked they are the processor&apos;s published list
          price. That is enough to work out a margin and show a partner what
          they have earned; it is not enough to pay out on, because a
          negotiated rate, a monthly charge or a card mix with premium and
          international cards in it would all move it.
        </span>
      </label>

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
            note="Processor charges and the configured allowance"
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
  rows: Array<{
    sourceId: string;
    sourceType: string;
    revenueMinor: number;
    costMinor: number;
    marginMinor: number;
    settledAt: string;
    reason?: string;
    marginSharedWithAnotherReferral?: boolean;
  }>;
}) {
  return (
    <section className="mt-6">
      <h3 className="text-[15px] font-semibold text-[#334155]">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-[14px] text-[#94A3B8]">{emptyMessage}</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[#64748B]">
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Settled</th>
                <th className="py-2 pr-4 font-medium">Revenue</th>
                <th className="py-2 pr-4 font-medium">Cost</th>
                <th className="py-2 pr-4 font-medium">Margin</th>
                {rows.some((row) => row.reason) ? (
                  <th className="py-2 font-medium">Why not counted</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.sourceId} className="border-t border-[#EEF2F7]">
                  <td className="py-2 pr-4 capitalize">
                    {row.sourceType}
                    {row.marginSharedWithAnotherReferral ? (
                      <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[12px] font-medium text-[#9A3412]">
                        shared
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-4">{formatDate(row.settledAt)}</td>
                  <td className="py-2 pr-4">{formatMinor(row.revenueMinor, currency)}</td>
                  <td className="py-2 pr-4">{formatMinor(row.costMinor, currency)}</td>
                  <td className="py-2 pr-4">{formatMinor(row.marginMinor, currency)}</td>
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
