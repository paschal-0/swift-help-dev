"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

import {
  formatExtensionPrice,
  type ConsultationExtensionQuote,
  type ExtensionRequestedEvent,
  type RoomClosingWarning,
} from "@/services/consultationExtensionApi";

/**
 * What a consultation shows as its time runs out.
 *
 * One panel, two audiences. The professional is offered the lengths the
 * business publishes and, separately, a way to hold the room open on clinical
 * grounds. Whoever is paying is shown the price and asked.
 *
 * The professional never sees a button that charges anybody, because they
 * cannot: asking and agreeing are different acts and the server keeps them
 * apart. The clinical override is deliberately set away from the paid
 * options, and says plainly that nobody is charged for it, so it does not
 * read as a cheaper way to buy time.
 */

type Props = {
  role: "professional" | "patient" | "organization";
  warning: RoomClosingWarning | null;
  pending: ExtensionRequestedEvent | null;
  quote: ConsultationExtensionQuote | null;
  busy: boolean;
  error: string | null;
  notice: string | null;
  payWith?: "stripe" | "paystack";
  onAskForMore: (minutes: number) => void;
  onHoldOpen: (minutes: number, reason: string) => void;
  onAgreeAndPay: (provider: "stripe" | "paystack") => void;
  onDecline: () => void;
  onDismissNotice: () => void;
};

const CLINICAL_OVERRIDE_MINUTES = 15;

export function ConsultationTimePanel(props: Props) {
  const { role, warning, pending, notice, error } = props;
  const show = Boolean(warning || pending || notice || error);

  return (
    <AnimatePresence>
      {show ? (
        <motion.section
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          aria-live="polite"
          className="rounded-[14px] border border-[#FDE68A] bg-[#FFFBEB] p-4"
        >
          {notice ? (
            <Notice text={notice} onDismiss={props.onDismissNotice} />
          ) : null}

          {warning ? <Countdown warning={warning} /> : null}

          {error ? (
            <p className="mt-2 text-[13px] leading-5 text-[#B91C1C]">{error}</p>
          ) : null}

          {role === "professional" ? (
            <ProfessionalActions {...props} />
          ) : (
            <PayerActions {...props} />
          )}
        </motion.section>
      ) : null}
    </AnimatePresence>
  );
}

function Notice({
  text,
  onDismiss,
}: {
  text: string;
  onDismiss: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <p className="text-[14px] leading-5 text-[#166534]">{text}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 text-[13px] font-medium text-[#475569] underline"
      >
        Dismiss
      </button>
    </div>
  );
}

function Countdown({ warning }: { warning: RoomClosingWarning }) {
  const minutes = warning.minutesRemaining;
  return (
    <div>
      <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-[#92400E]">
        {minutes === 1
          ? "This consultation ends in about a minute"
          : `This consultation ends in about ${minutes} minutes`}
      </h3>
      <p className="mt-1 text-[13px] leading-5 text-[#78350F]">
        The room closes automatically when the booked time is up.
      </p>
    </div>
  );
}

function ProfessionalActions({
  warning,
  pending,
  busy,
  onAskForMore,
  onHoldOpen,
}: Props) {
  const [reason, setReason] = useState("");
  const [showOverride, setShowOverride] = useState(false);
  const options = warning?.extensionOptionsMinutes ?? [];

  if (pending) {
    return (
      <p className="mt-3 text-[13px] leading-5 text-[#78350F]">
        Waiting for {pending.approver === "organization" ? "the organisation" : "the patient"} to
        agree to {pending.minutes} more minutes. They have to agree and pay
        before the consultation continues.
      </p>
    );
  }

  return (
    <div className="mt-3">
      {options.length ? (
        <>
          <p className="text-[13px] leading-5 text-[#78350F]">
            You can ask for more time. Whoever is paying has to agree first.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((minutes) => (
              <button
                key={minutes}
                type="button"
                disabled={busy}
                onClick={() => onAskForMore(minutes)}
                className="inline-flex h-[38px] items-center justify-center rounded-[20px] border border-[#CBD5E1] bg-white px-4 text-[14px] font-medium text-[#334155] disabled:opacity-60"
              >
                Ask for {minutes} min
              </button>
            ))}
          </div>
        </>
      ) : null}

      <div className="mt-4 border-t border-[#FDE68A] pt-3">
        {showOverride ? (
          <div>
            <label
              htmlFor="clinical-override-reason"
              className="block text-[13px] font-medium text-[#78350F]"
            >
              Why does this consultation need to continue?
            </label>
            <textarea
              id="clinical-override-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-[10px] border border-[#CBD5E1] bg-white p-2 text-[14px] text-[#0F172A]"
              placeholder="Recorded with the consultation and visible to Swift HELP."
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || reason.trim().length < 10}
                onClick={() =>
                  onHoldOpen(CLINICAL_OVERRIDE_MINUTES, reason.trim())
                }
                className="inline-flex h-[38px] items-center justify-center rounded-[20px] bg-[#92400E] px-4 text-[14px] font-medium text-white disabled:opacity-50"
              >
                Hold the room open for {CLINICAL_OVERRIDE_MINUTES} minutes
              </button>
              <button
                type="button"
                onClick={() => setShowOverride(false)}
                className="inline-flex h-[38px] items-center justify-center rounded-[20px] border border-[#CBD5E1] bg-white px-4 text-[14px] font-medium text-[#334155]"
              >
                Cancel
              </button>
            </div>
            <p className="mt-2 text-[12px] leading-4 text-[#78350F]">
              Nobody is charged for this. It can be used once per consultation.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowOverride(true)}
            className="text-[13px] font-medium text-[#92400E] underline"
          >
            Clinically unsafe to end now?
          </button>
        )}
      </div>
    </div>
  );
}

function PayerActions({
  pending,
  quote,
  busy,
  payWith = "stripe",
  onAgreeAndPay,
  onDecline,
}: Props) {
  if (!pending) return null;

  const price = quote
    ? formatExtensionPrice(quote.amountMinor, quote.currency)
    : null;

  return (
    <div className="mt-3">
      <p className="text-[14px] leading-5 text-[#0F172A]">
        Your clinician has asked for {pending.minutes} more minutes
        {price ? (
          <>
            {" "}
            for <span className="font-semibold">{price}</span>
          </>
        ) : null}
        .
      </p>
      <p className="mt-1 text-[13px] leading-5 text-[#475569]">
        {price
          ? "That is the same rate as the rest of this consultation. Nothing is charged until you have paid."
          : "We are working out the price."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !quote}
          onClick={() => onAgreeAndPay(payWith)}
          className="inline-flex h-[42px] items-center justify-center rounded-[22px] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-5 text-[15px] font-medium text-[#E3F2FD] disabled:opacity-60"
        >
          {busy ? "Just a moment..." : price ? `Agree and pay ${price}` : "Agree"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDecline}
          className="inline-flex h-[42px] items-center justify-center rounded-[22px] border border-[#CBD5E1] bg-white px-5 text-[15px] font-medium text-[#334155] disabled:opacity-60"
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
