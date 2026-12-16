"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  listOutstandingSettlements,
  type OutstandingSettlement,
  type OutstandingSettlementsSummary,
} from "@/services/adminApi";

function formatMoney(amountMinor: number, currency: string) {
  const normalized = (currency || "GBP").toUpperCase();
  const amount = Number(amountMinor || 0) / 100;
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: normalized,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatMoment(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Red once it has been sitting long enough to need chasing. */
function ageTone(days: number | null) {
  if (days === null) return "text-[#64748B]";
  if (days >= 30) return "text-[#B3261E]";
  if (days >= 7) return "text-[#92400E]";
  return "text-[#334155]";
}

function settlementIsStuckOnTheProfessional(settlement: OutstandingSettlement) {
  return !settlement.payoutsEnabled || settlement.accountStatus !== "active";
}

/**
 * Money owed to professionals that our books call settled and Stripe does not.
 *
 * These two are not the same claim. A consultation can be released in our own
 * ledger, with the professional credited and their earnings page showing it,
 * while the transfer to their connected account has never gone through. The
 * professional is not unpaid in our records and is entirely unpaid in reality.
 *
 * Nothing on this screen moves money. Forcing a transfer past Stripe's
 * onboarding requirements is not something we do, and in most cases the
 * platform cannot fix the cause anyway: it belongs to the professional's own
 * account. What this does is stop the gap being invisible between the times
 * somebody thinks to run an audit.
 */
export default function OutstandingSettlementsPage() {
  const [summary, setSummary] = useState<OutstandingSettlementsSummary | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setSummary(await listOutstandingSettlements());
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to load outstanding settlements",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = summary?.totals ?? [];
  const settlements = summary?.settlements ?? [];

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-[26px] font-semibold text-[#334155]">
          Outstanding settlements
        </h1>
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[#64748B]">
          Consultations our own ledger treats as settled, where the transfer to
          the professional&apos;s Stripe account never completed. The
          professional is credited in our records and unpaid in reality, and
          those are different things. Nothing here moves money.
        </p>
      </header>

      {totals.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {totals.map((total) => (
            <div
              key={total.currency}
              className="rounded-[14px] border border-[#DDE6F0] bg-white px-5 py-4"
            >
              <p className="text-[12px] font-medium text-[#94A3B8]">
                Outstanding in {total.currency}
              </p>
              <p className="mt-1 text-[22px] font-semibold text-[#334155]">
                {formatMoney(total.totalMinor, total.currency)}
              </p>
              <p className="text-[12px] text-[#64748B]">
                across {total.count} consultation
                {total.count === 1 ? "" : "s"}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6 text-[#94A3B8]">
          Loading…
        </div>
      ) : settlements.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#C9D7E6] bg-white p-6 text-[#64748B]">
          Nothing outstanding. Every settled consultation has reached the
          professional&apos;s connected account.
        </div>
      ) : (
        <ul className="space-y-4">
          {settlements.map((settlement) => {
            const released = formatMoment(settlement.releasedAt);
            const theirEnd = settlementIsStuckOnTheProfessional(settlement);
            return (
              <li
                key={settlement.escrowId}
                className="rounded-[14px] border border-[#DDE6F0] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                        theirEnd
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : "bg-[#FEE2E2] text-[#B3261E]"
                      }`}
                    >
                      {theirEnd ? "Waiting on the professional" : "Waiting on us"}
                    </span>
                    <h2 className="mt-2 text-[16px] font-semibold text-[#334155]">
                      {settlement.professionalName ?? "Unknown professional"}
                    </h2>
                    {settlement.professionalEmail ? (
                      <p className="text-[13px] text-[#64748B]">
                        {settlement.professionalEmail}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-medium text-[#94A3B8]">
                      Owed
                    </p>
                    <p className="text-[22px] font-semibold text-[#334155]">
                      {formatMoney(settlement.amountMinor, settlement.currency)}
                    </p>
                    <p
                      className={`text-[12px] font-medium ${ageTone(
                        settlement.daysOutstanding,
                      )}`}
                    >
                      {settlement.daysOutstanding === null
                        ? "age unknown"
                        : `${settlement.daysOutstanding} day${
                            settlement.daysOutstanding === 1 ? "" : "s"
                          } outstanding`}
                    </p>
                  </div>
                </div>

                <p className="mt-4 rounded-[10px] bg-[#F8FAFC] px-4 py-3 text-[13px] leading-relaxed text-[#475569]">
                  {settlement.blockedOn}
                </p>

                <dl className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[#94A3B8]">Released on</dt>
                    <dd className="text-[#334155]">{released ?? "Unknown"}</dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Stripe account</dt>
                    <dd className="text-[#334155]">
                      {settlement.hasConnectedAccount
                        ? (settlement.accountStatus ?? "connected")
                        : "not connected"}
                      {settlement.hasConnectedAccount
                        ? `, payouts ${
                            settlement.payoutsEnabled ? "enabled" : "disabled"
                          }, details ${
                            settlement.detailsSubmitted
                              ? "submitted"
                              : "not submitted"
                          }`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Consultation</dt>
                    <dd className="font-mono text-[12px] break-all text-[#334155]">
                      {settlement.consultationId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Escrow</dt>
                    <dd className="font-mono text-[12px] break-all text-[#334155]">
                      {settlement.escrowId}
                    </dd>
                  </div>
                </dl>

                {theirEnd ? (
                  <p className="mt-3 text-[12px] leading-relaxed text-[#94A3B8]">
                    The professional has been told that their payout setup is
                    holding this up, and is reminded at most once every three
                    days. It settles by itself on the next payout run once they
                    finish. No manual transfer is authorised.
                  </p>
                ) : (
                  <p className="mt-3 text-[12px] leading-relaxed text-[#94A3B8]">
                    The account can receive this, so the hold-up is on our side
                    — most often an empty platform balance. Worth checking
                    before the next payout run.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
