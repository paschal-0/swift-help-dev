"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  cancelProfessionalPayout,
  holdProfessionalPayout,
  listHeldProfessionalPayouts,
  releaseProfessionalPayoutHold,
  type HeldPayout,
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

/**
 * Payouts stopped before they reach the bank.
 *
 * Until this existed, nothing could stop one. A payout is raised by the
 * weekly job, and the retry sweep sends it within about a minute of the
 * provider balance covering it; "cancelled" was only ever written by a
 * provider reporting a cancellation back to us. Holding the earning behind
 * a payout does not help either, because the payout's amount is fixed when
 * it is raised and the sweep never reads the wallet again.
 *
 * Two steps, and the order is the safeguard. Holding is reversible and
 * keeps the money reserved against the payout, so nothing is decided by
 * it. Cancelling ends the payout and returns the amount to the
 * professional's available earnings, where the next weekly cycle picks it
 * up - so it delays a payout rather than taking anything away. Cancelling
 * is only offered on a payout that is already held, so the irreversible
 * half is never the first thing that happens.
 *
 * What neither can do is recall money the provider has accepted. At that
 * point it is not ours to stop, and the screen says so rather than
 * offering a button that would quietly fail.
 */
export default function PayoutHoldsPage() {
  const [held, setHeld] = useState<HeldPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [payoutId, setPayoutId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionNotes, setActionNotes] = useState<Record<string, string>>({});
  const [confirmingCancel, setConfirmingCancel] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setHeld(await listHeldProfessionalPayouts());
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to load the held payouts",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const byCurrency = new Map<string, { totalMinor: number; count: number }>();
    for (const payout of held) {
      const key = (payout.currency || "GBP").toUpperCase();
      const current = byCurrency.get(key) ?? { totalMinor: 0, count: 0 };
      current.totalMinor += payout.amountMinor;
      current.count += 1;
      byCurrency.set(key, current);
    }
    return [...byCurrency.entries()].map(([currency, value]) => ({
      currency,
      ...value,
    }));
  }, [held]);

  const placeHold = async () => {
    const id = payoutId.trim();
    const trimmed = reason.trim();
    if (!id) {
      toast.error("Paste the id of the payout to hold.");
      return;
    }
    if (trimmed.length < MIN_REASON_LENGTH) {
      toast.error(
        `Say why this is being held, in at least ${MIN_REASON_LENGTH} characters. The reason is the record.`,
      );
      return;
    }
    setBusy("hold");
    try {
      const result = await holdProfessionalPayout(id, trimmed);
      setPayoutId("");
      setReason("");
      await load();
      toast.success(result.note);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to hold the payout",
      );
    } finally {
      setBusy(null);
    }
  };

  const release = async (payout: HeldPayout) => {
    setBusy(`release-${payout.payoutId}`);
    try {
      const result = await releaseProfessionalPayoutHold(
        payout.payoutId,
        actionNotes[payout.payoutId]?.trim() || undefined,
      );
      await load();
      toast.success(result.note);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to release the hold",
      );
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (payout: HeldPayout) => {
    const note = actionNotes[payout.payoutId]?.trim() ?? "";
    if (note.length < MIN_REASON_LENGTH) {
      toast.error(
        `Cancelling cannot be undone. Say why, in at least ${MIN_REASON_LENGTH} characters.`,
      );
      return;
    }
    setBusy(`cancel-${payout.payoutId}`);
    try {
      const result = await cancelProfessionalPayout(payout.payoutId, note);
      setConfirmingCancel(null);
      await load();
      toast.success(result.note);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to cancel the payout",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="flex flex-col gap-6 p-4 md:p-6">
      <header>
        <h1 className="text-[26px] font-semibold text-[#334155]">
          Payout holds
        </h1>
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[#64748B]">
          Payouts stopped before they reach the bank. Holding is reversible and
          leaves the money reserved against the payout, so nothing is decided by
          it. Cancelling ends the payout and returns the amount to the
          professional&apos;s available earnings, where the next weekly cycle
          picks it up. Neither can recall a payout the provider has already
          accepted.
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
                across {total.count} payout{total.count === 1 ? "" : "s"}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#334155]">
          Hold a payout
        </h2>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[#64748B]">
          The id comes from the professional&apos;s payouts list. Only a payout
          that has been raised but not yet sent can be held; one the provider
          has accepted will be refused, and the refusal will say why.
        </p>

        <label
          htmlFor="payout-id"
          className="mt-4 block text-[13px] font-medium text-[#475569]"
        >
          Payout id
        </label>
        <input
          id="payout-id"
          value={payoutId}
          onChange={(event) => setPayoutId(event.target.value)}
          spellCheck={false}
          placeholder="80da39c8-b5f0-4e55-ba60-7edf0b515ff0"
          className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 font-mono text-[13px] text-[#334155] outline-none focus:border-[#1565C0]"
        />

        <label
          htmlFor="hold-reason"
          className="mt-4 block text-[13px] font-medium text-[#475569]"
        >
          Why is this being held?
        </label>
        <textarea
          id="hold-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          placeholder="Raised against a commission figure under review."
          className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[13px] text-[#334155] outline-none focus:border-[#1565C0]"
        />

        <button
          type="button"
          onClick={() => void placeHold()}
          disabled={busy === "hold"}
          className="mt-4 rounded-[10px] bg-[#1565C0] px-5 py-2 text-[14px] font-medium text-white disabled:opacity-60"
        >
          {busy === "hold" ? "Holding…" : "Hold this payout"}
        </button>
      </div>

      <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#334155]">
          Currently held
        </h2>

        {loading ? (
          <p className="mt-3 text-[13px] text-[#64748B]">Loading…</p>
        ) : held.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#64748B]">
            No payouts are being held. Payouts are running normally.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {held.map((payout) => (
              <li
                key={payout.payoutId}
                className="rounded-[12px] border border-[#DDE6F0] p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[18px] font-semibold text-[#334155]">
                    {formatMoney(payout.amountMinor, payout.currency)}
                  </p>
                  <p className="text-[12px] text-[#94A3B8]">
                    {payout.provider} · held {formatMoment(payout.heldAt) ?? "—"}
                  </p>
                </div>
                <p className="mt-1 break-all font-mono text-[12px] text-[#64748B]">
                  {payout.payoutId}
                </p>
                <p className="mt-2 text-[13px] text-[#475569]">
                  <span className="font-medium">Reason:</span>{" "}
                  {payout.heldReason || "—"}
                </p>

                <label
                  htmlFor={`note-${payout.payoutId}`}
                  className="mt-3 block text-[13px] font-medium text-[#475569]"
                >
                  Note
                </label>
                <textarea
                  id={`note-${payout.payoutId}`}
                  value={actionNotes[payout.payoutId] ?? ""}
                  onChange={(event) =>
                    setActionNotes((current) => ({
                      ...current,
                      [payout.payoutId]: event.target.value,
                    }))
                  }
                  rows={2}
                  placeholder="Optional when releasing. Required to cancel."
                  className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[13px] text-[#334155] outline-none focus:border-[#1565C0]"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void release(payout)}
                    disabled={busy === `release-${payout.payoutId}`}
                    className="rounded-[10px] border border-[#1565C0] px-4 py-2 text-[13px] font-medium text-[#1565C0] disabled:opacity-60"
                  >
                    {busy === `release-${payout.payoutId}`
                      ? "Releasing…"
                      : "Release the hold"}
                  </button>

                  {confirmingCancel === payout.payoutId ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void cancel(payout)}
                        disabled={busy === `cancel-${payout.payoutId}`}
                        className="rounded-[10px] bg-[#DC2626] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-60"
                      >
                        {busy === `cancel-${payout.payoutId}`
                          ? "Cancelling…"
                          : `Yes, cancel and return ${formatMoney(payout.amountMinor, payout.currency)}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingCancel(null)}
                        className="rounded-[10px] border border-[#DDE6F0] px-4 py-2 text-[13px] text-[#475569]"
                      >
                        Keep it held
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingCancel(payout.payoutId)}
                      className="rounded-[10px] border border-[#DC2626] px-4 py-2 text-[13px] font-medium text-[#DC2626]"
                    >
                      Cancel the payout
                    </button>
                  )}
                </div>

                {confirmingCancel === payout.payoutId ? (
                  <p className="mt-2 text-[12px] leading-relaxed text-[#B45309]">
                    This cannot be undone. The payout ends and{" "}
                    {formatMoney(payout.amountMinor, payout.currency)} goes back
                    to the professional&apos;s available earnings, where the
                    next weekly cycle will pick it up. They will be told the
                    payout was cancelled.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
