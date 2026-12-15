"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  holdProfessionalEarnings,
  listHeldProfessionalEarnings,
  releaseProfessionalEarningHold,
  type EarningHoldResult,
  type HeldEarningsSummary,
  type HeldProfessionalEarning,
} from "@/services/adminApi";

/** Matches the server, so a hold with no reason is refused before it is sent. */
const MIN_REASON_LENGTH = 10;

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
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** One id per line, or comma separated; blanks and duplicates dropped. */
function parseEarningIds(raw: string) {
  return Array.from(
    new Set(
      raw
        .split(/[\s,]+/)
        .map((part) => part.trim())
        .filter(Boolean),
    ),
  );
}

/**
 * Earnings frozen while somebody works out whether they are real.
 *
 * A hold is not a correction. An earning that turns out to be wrong is
 * cancelled with a compensating ledger entry, which is a decision with a
 * paper trail behind it; an earning that is merely doubted is frozen, and
 * freezing has to be perfectly reversible. Nothing on this screen deletes a
 * record, rewrites a balance or reverses a credit.
 *
 * What a hold does is take the earning out of the payout sweep and move the
 * credit behind it from the professional's spendable balance to the same
 * reserved account a requested withdrawal uses. Releasing puts both back.
 *
 * The reason is the point. A hold placed without one records only that
 * somebody froze some money, which is worse than not freezing it, because
 * the next person to look has nothing to go on.
 */
export default function EarningHoldsPage() {
  const [summary, setSummary] = useState<HeldEarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [idsText, setIdsText] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<EarningHoldResult | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setSummary(await listHeldProfessionalEarnings());
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to load the held earnings",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingIds = useMemo(() => parseEarningIds(idsText), [idsText]);

  const placeHold = async () => {
    const trimmed = reason.trim();
    if (pendingIds.length === 0) {
      toast.error("Paste at least one earning id to hold.");
      return;
    }
    if (trimmed.length < MIN_REASON_LENGTH) {
      toast.error(
        `Say why these are being held, in at least ${MIN_REASON_LENGTH} characters. The reason is the record.`,
      );
      return;
    }
    setBusy("hold");
    try {
      const result = await holdProfessionalEarnings(pendingIds, trimmed);
      setLastResult(result);
      setIdsText("");
      setReason("");
      await load();
      toast.success(result.message);
      if (result.shortfalls.length > 0) {
        toast.warning(
          `${result.shortfalls.length} earning(s) could not be held in full. Some of that money had already left the balance.`,
        );
      }
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to place the hold",
      );
    } finally {
      setBusy(null);
    }
  };

  const release = async (earning: HeldProfessionalEarning) => {
    setBusy(`release-${earning.earningId}`);
    try {
      const result = await releaseProfessionalEarningHold(
        [earning.earningId],
        releaseNotes[earning.earningId]?.trim() || undefined,
      );
      setReleaseNotes((current) => {
        const next = { ...current };
        delete next[earning.earningId];
        return next;
      });
      await load();
      toast.success(result.message);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to release that hold",
      );
    } finally {
      setBusy(null);
    }
  };

  const totals = summary?.totals ?? [];
  const earnings = summary?.earnings ?? [];

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-[26px] font-semibold text-[#334155]">
          Earning holds
        </h1>
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[#64748B]">
          Professional earnings frozen while their validity is established. A
          held earning cannot be withdrawn and is never swept into an automated
          payout. Nothing here is a correction: holding is reversible, and an
          earning found to be wrong is cancelled separately, with a compensating
          ledger entry.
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
                Held in {total.currency}
              </p>
              <p className="mt-1 text-[22px] font-semibold text-[#334155]">
                {formatMoney(total.totalMinor, total.currency)}
              </p>
              <p className="text-[12px] text-[#64748B]">
                across {total.count} earning{total.count === 1 ? "" : "s"}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#334155]">
          Place a hold
        </h2>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[#64748B]">
          Paste one earning id per line. Ids come from the earnings audit. An
          earning that has already been paid out cannot be held, and will be
          reported as skipped rather than silently ignored.
        </p>

        <label
          htmlFor="earning-ids"
          className="mt-4 block text-[13px] font-medium text-[#475569]"
        >
          Earning ids
        </label>
        <textarea
          id="earning-ids"
          value={idsText}
          onChange={(event) => setIdsText(event.target.value)}
          rows={4}
          spellCheck={false}
          placeholder={"80da39c8-b5f0-4e55-ba60-7edf0b515ff0\n89f6256c-e17c-4cbc-8d50-fcb8c52a7669"}
          className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 font-mono text-[13px] text-[#334155] outline-none focus:border-[#1565C0]"
        />
        <p className="mt-1 text-[12px] text-[#94A3B8]">
          {pendingIds.length === 0
            ? "No ids yet."
            : `${pendingIds.length} id${pendingIds.length === 1 ? "" : "s"} ready.`}
        </p>

        <label
          htmlFor="hold-reason"
          className="mt-4 block text-[13px] font-medium text-[#475569]"
        >
          Why are these being held?
        </label>
        <textarea
          id="hold-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          placeholder="What is in doubt, and what will settle it."
          className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[14px] text-[#334155] outline-none focus:border-[#1565C0]"
        />

        <button
          type="button"
          onClick={() => void placeHold()}
          disabled={busy === "hold"}
          className="mt-4 rounded-[10px] bg-[#1565C0] px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
        >
          {busy === "hold" ? "Holding…" : "Hold these earnings"}
        </button>
      </div>

      {lastResult ? (
        <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
          <h2 className="text-[16px] font-semibold text-[#334155]">
            What that hold did
          </h2>
          <ul className="mt-3 space-y-2 text-[13px] text-[#475569]">
            {lastResult.held.map((entry) => (
              <li key={entry.earningId} className="leading-relaxed">
                <span className="font-mono text-[12px] text-[#64748B]">
                  {entry.earningId}
                </span>
                {" — "}
                {formatMoney(entry.amountMinor, entry.currency)} held
                {entry.creditFound
                  ? `, ${formatMoney(entry.movedToReservedMinor, entry.currency)} moved out of the spendable balance`
                  : ". No wallet credit had ever been posted for it, so there was nothing to move"}
                {entry.shortfallMinor > 0 ? (
                  <span className="font-semibold text-[#B3261E]">
                    {" "}
                    — {formatMoney(entry.shortfallMinor, entry.currency)} could
                    not be reached; it had already left the balance.
                  </span>
                ) : null}
              </li>
            ))}
            {lastResult.skipped.map((entry) => (
              <li key={entry.earningId} className="text-[#92400E]">
                <span className="font-mono text-[12px]">{entry.earningId}</span>
                {" — skipped: "}
                {entry.why}
              </li>
            ))}
            {lastResult.notFound.map((id) => (
              <li key={id} className="text-[#92400E]">
                <span className="font-mono text-[12px]">{id}</span>
                {" — no earning with that id."}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6 text-[#94A3B8]">
          Loading…
        </div>
      ) : earnings.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#C9D7E6] bg-white p-6 text-[#64748B]">
          Nothing is held. Every professional earning is free to settle the
          normal way.
        </div>
      ) : (
        <ul className="space-y-4">
          {earnings.map((earning) => {
            const heldAt = formatMoment(earning.heldAt);
            const releasing = busy === `release-${earning.earningId}`;
            return (
              <li
                key={earning.earningId}
                className="rounded-[14px] border border-[#DDE6F0] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-semibold text-[#92400E]">
                      Held
                    </span>
                    <h2 className="mt-2 text-[16px] font-semibold text-[#334155]">
                      {earning.description}
                    </h2>
                    <p className="mt-1 font-mono text-[12px] break-all text-[#94A3B8]">
                      {earning.earningId}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[12px] font-medium text-[#94A3B8]">
                      Frozen
                    </p>
                    <p className="text-[22px] font-semibold text-[#334155]">
                      {formatMoney(earning.amountMinor, earning.currency)}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[#94A3B8]">Reason</dt>
                    <dd className="text-[#334155]">
                      {earning.heldReason ?? "Not recorded"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Held since</dt>
                    <dd className="text-[#334155]">{heldAt ?? "Unknown"}</dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Was</dt>
                    <dd className="text-[#334155]">
                      {earning.wasStatus ?? "Unknown"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#94A3B8]">Consultation</dt>
                    <dd className="font-mono text-[12px] break-all text-[#334155]">
                      {earning.consultationId ?? "None"}
                    </dd>
                  </div>
                </dl>

                <label
                  htmlFor={`release-note-${earning.earningId}`}
                  className="mt-4 block text-[13px] font-medium text-[#475569]"
                >
                  Note on releasing (optional)
                </label>
                <input
                  id={`release-note-${earning.earningId}`}
                  value={releaseNotes[earning.earningId] ?? ""}
                  onChange={(event) =>
                    setReleaseNotes((current) => ({
                      ...current,
                      [earning.earningId]: event.target.value,
                    }))
                  }
                  placeholder="What settled it."
                  className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[14px] text-[#334155] outline-none focus:border-[#1565C0]"
                />
                <button
                  type="button"
                  onClick={() => void release(earning)}
                  disabled={releasing}
                  className="mt-3 rounded-[10px] border border-[#1565C0] px-5 py-2.5 text-[14px] font-semibold text-[#1565C0] disabled:opacity-60"
                >
                  {releasing ? "Releasing…" : "Release this hold"}
                </button>
                <p className="mt-2 text-[12px] text-[#94A3B8]">
                  Releasing puts the earning back as it was and returns the
                  money to the professional&apos;s spendable balance. If it is
                  wrong rather than doubtful, cancel it instead.
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
