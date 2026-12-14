"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getOrganizationExtensionApprovers,
  nominateOrganizationExtensionApprover,
  withdrawOrganizationExtensionApprover,
  type OrganizationExtensionApprover,
} from "@/services/organizationApi";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * The people who may agree to more time on your consultations.
 *
 * Worth being plain about what this is and is not. A consultation can run
 * over, and when it does, the professional can ask for more time. Somebody
 * has to agree to pay for it, and until now that could only be the account
 * that made the booking - which is no use at two in the morning. Naming a
 * few colleagues here means the request reaches somebody who can answer it.
 *
 * It grants nothing else. Not the clinical record, not the booking, not any
 * other part of the account. Said on the screen, because a list of names
 * under a heading about authority invites people to assume otherwise.
 */
export default function OrganisationExtensionApproversPanel() {
  const [approvers, setApprovers] = useState<OrganizationExtensionApprover[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmingWithdrawal, setConfirmingWithdrawal] = useState<
    string | null
  >(null);

  const load = useCallback(async () => {
    try {
      setApprovers(await getOrganizationExtensionApprovers());
    } catch (error) {
      toast.error(
        errorMessage(error, "Unable to load who can approve extensions"),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const nominate = async () => {
    const value = handle.trim();
    if (!value) {
      toast.error("Enter the email address of the person you are authorising.");
      return;
    }
    setBusy("nominate");
    try {
      // An account id and an email both reach the same person; the server
      // works out which one it was given.
      const next = await nominateOrganizationExtensionApprover(value);
      setApprovers(next);
      setHandle("");
      toast.success("They can now approve extensions for this organisation.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to authorise that account"));
    } finally {
      setBusy(null);
    }
  };

  const withdraw = async (approverId: string) => {
    setBusy(approverId);
    try {
      const next = await withdrawOrganizationExtensionApprover(approverId);
      setApprovers(next);
      setConfirmingWithdrawal(null);
      toast.success("That authority has been withdrawn.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to withdraw that authority"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
        <h3 className="text-[20px] font-semibold text-[#334155]">
          Who can approve extra consultation time
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#64748B]">
          When a consultation your organisation is paying for needs longer, the
          professional can ask for more time. Anyone named here can agree to it
          and to the cost, alongside the account that made the booking.
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-[#64748B]">
          <span className="font-semibold text-[#334155]">
            This is the only thing it allows.
          </span>{" "}
          It gives no access to clinical records, to bookings, or to any other
          part of your account. Withdrawing it takes effect immediately.
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="min-w-[260px] flex-1">
            <span className="text-[13px] font-medium text-[#64748B]">
              Their Swift HELP email address
            </span>
            <input
              type="text"
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void nominate();
                }
              }}
              placeholder="colleague@yourorganisation.com"
              className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[14px] text-[#334155] outline-none focus:border-[#1565C0]"
            />
          </label>
          <button
            type="button"
            onClick={() => void nominate()}
            disabled={busy === "nominate"}
            className="cursor-pointer rounded-[10px] bg-[#1565C0] px-5 py-2.5 text-[14px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "nominate" ? "Authorising…" : "Authorise"}
          </button>
        </div>
        <p className="mt-2 text-[12px] text-[#94A3B8]">
          They need a Swift HELP account already. We will not create one.
        </p>
      </div>

      <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6">
        <h4 className="text-[16px] font-semibold text-[#334155]">
          Currently authorised
        </h4>

        {loading ? (
          <p className="mt-3 text-[14px] text-[#94A3B8]">Loading…</p>
        ) : approvers.length === 0 ? (
          <p className="mt-3 text-[14px] text-[#64748B]">
            Nobody yet. Only the account that made a booking can approve more
            time on it, so an out-of-hours request may go unanswered.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#EEF2F7]">
            {approvers.map((approver) => {
              const nominated = formatDate(approver.nominatedAt);
              return (
                <li
                  key={approver.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#334155]">
                      {approver.name || approver.email || "An account"}
                    </p>
                    <p className="truncate text-[13px] text-[#94A3B8]">
                      {approver.email}
                      {nominated ? ` · authorised ${nominated}` : null}
                    </p>
                  </div>

                  {confirmingWithdrawal === approver.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] text-[#64748B]">
                        Withdraw straight away?
                      </span>
                      <button
                        type="button"
                        onClick={() => void withdraw(approver.id)}
                        disabled={busy === approver.id}
                        className="cursor-pointer rounded-[8px] bg-[#B3261E] px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-60"
                      >
                        {busy === approver.id ? "Withdrawing…" : "Withdraw"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingWithdrawal(null)}
                        className="cursor-pointer rounded-[8px] border border-[#DDE6F0] px-3 py-1.5 text-[13px] font-medium text-[#64748B]"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingWithdrawal(approver.id)}
                      className="cursor-pointer rounded-[8px] border border-[#DDE6F0] px-3 py-1.5 text-[13px] font-medium text-[#64748B] transition hover:border-[#B3261E] hover:text-[#B3261E]"
                    >
                      Withdraw
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
