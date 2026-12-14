"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  listAdminRoomExceptions,
  resolveAdminRoomException,
  type ConsultationRoomException,
} from "@/services/adminApi";

/** Matches the server's rule, so the refusal happens before the request. */
const MIN_NOTE_LENGTH = 10;

const KIND_LABELS: Record<string, string> = {
  overdue_occupied: "Ran past its closing time",
  override_ceiling: "Clinician out of overrides",
};

const KIND_EXPLAINERS: Record<string, string> = {
  overdue_occupied:
    "The room should have shut and people were still in it. That time was not sold to anybody.",
  override_ceiling:
    "A clinician asked to hold a consultation open after using every clinical override allowed, and was refused.",
};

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
 * The consultation rooms waiting for somebody to look at them.
 *
 * Nothing on this screen moves money. A room that outran its closing time
 * may mean a refund is owed, or extra time that should be paid for, or
 * nothing at all - and which of those it is cannot be read off a timestamp.
 * So an administrator reads what happened, writes down what they found, and
 * uses the escrow and refund tools if anything is actually owed.
 *
 * The written explanation is the point. An exception closed without one
 * records only that somebody clicked it away, which is worse than leaving it
 * open, because it looks answered.
 */
export default function ConsultationExceptionsPage() {
  const [exceptions, setExceptions] = useState<ConsultationRoomException[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setExceptions(await listAdminRoomExceptions());
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to load the exception queue",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resolve = async (exception: ConsultationRoomException) => {
    const note = (notes[exception.id] ?? "").trim();
    if (note.length < MIN_NOTE_LENGTH) {
      toast.error(
        `Please say what happened, in at least ${MIN_NOTE_LENGTH} characters. The explanation is the record.`,
      );
      return;
    }
    setBusy(exception.id);
    try {
      await resolveAdminRoomException(exception.id, note);
      setExceptions((current) =>
        current.filter((item) => item.id !== exception.id),
      );
      setNotes((current) => {
        const next = { ...current };
        delete next[exception.id];
        return next;
      });
      toast.success("Recorded. It has left the queue.");
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : "Unable to record that",
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-[26px] font-semibold text-[#334155]">
          Consultation exceptions
        </h1>
        <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-[#64748B]">
          Consultation rooms that did not behave the way the rules say they
          should. Answering one records what you found; it does not move any
          money. If a refund or a release is owed, raise it through payments as
          usual.
        </p>
      </header>

      {loading ? (
        <div className="rounded-[14px] border border-[#DDE6F0] bg-white p-6 text-[#94A3B8]">
          Loading…
        </div>
      ) : exceptions.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#C9D7E6] bg-white p-6 text-[#64748B]">
          Nothing waiting. Rooms are closing when they should and no clinician
          has run out of overrides.
        </div>
      ) : (
        <ul className="space-y-4">
          {exceptions.map((exception) => {
            const detected = formatMoment(exception.detectedAt);
            const closesAt = formatMoment(exception.roomClosesAt);
            const note = notes[exception.id] ?? "";
            return (
              <li
                key={exception.id}
                className="rounded-[14px] border border-[#DDE6F0] bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-semibold text-[#92400E]">
                      {KIND_LABELS[exception.kind] ?? exception.kind}
                    </span>
                    <h2 className="mt-2 truncate text-[16px] font-semibold text-[#334155]">
                      Consultation {exception.consultationId}
                    </h2>
                  </div>
                  {exception.overdueMinutes > 0 ? (
                    <div className="text-right">
                      <p className="text-[12px] font-medium text-[#94A3B8]">
                        Unsold time
                      </p>
                      <p className="text-[22px] font-semibold text-[#B3261E]">
                        {exception.overdueMinutes} min
                      </p>
                    </div>
                  ) : null}
                </div>

                <p className="mt-3 text-[14px] leading-relaxed text-[#334155]">
                  {exception.summary ?? KIND_EXPLAINERS[exception.kind]}
                </p>

                <dl className="mt-3 grid gap-x-6 gap-y-1 text-[13px] text-[#64748B] sm:grid-cols-2">
                  {closesAt ? (
                    <div className="flex gap-2">
                      <dt className="text-[#94A3B8]">Room should have closed</dt>
                      <dd className="font-medium text-[#334155]">{closesAt}</dd>
                    </div>
                  ) : null}
                  {detected ? (
                    <div className="flex gap-2">
                      <dt className="text-[#94A3B8]">Noticed</dt>
                      <dd className="font-medium text-[#334155]">{detected}</dd>
                    </div>
                  ) : null}
                </dl>

                <div className="mt-4 border-t border-[#EEF2F7] pt-4">
                  <label className="block">
                    <span className="text-[13px] font-medium text-[#64748B]">
                      What did you find?
                    </span>
                    <textarea
                      value={note}
                      rows={3}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [exception.id]: event.target.value,
                        }))
                      }
                      placeholder="What happened, what you checked, and whether anything is owed."
                      className="mt-1 w-full rounded-[10px] border border-[#DDE6F0] px-3 py-2 text-[14px] text-[#334155] outline-none focus:border-[#1565C0]"
                    />
                  </label>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-[12px] text-[#94A3B8]">
                      This is kept against the consultation and in the audit
                      log. It cannot be edited afterwards.
                    </p>
                    <button
                      type="button"
                      onClick={() => void resolve(exception)}
                      disabled={busy === exception.id}
                      className="shrink-0 cursor-pointer rounded-[10px] bg-[#1565C0] px-5 py-2.5 text-[14px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busy === exception.id ? "Recording…" : "Record and close"}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
