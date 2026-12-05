"use client";

import { AnimatePresence, motion } from "framer-motion";

/**
 * Offers a patient the credit they already hold, before sending them to a card.
 *
 * Only shown where the credit covers the whole fee. Part-paying a
 * consultation from credit is not offered anywhere: it would mean holding
 * credit against a card payment that might never arrive, and the states that
 * produces are worse than the convenience is worth.
 *
 * Nothing is spent by opening this. The card remains the way out of it, so a
 * patient saving their credit for something else never has to fight the page
 * for it.
 */

type PayWithCreditDialogProps = {
  open: boolean;
  /** What the consultation costs, in minor units. */
  feeMinor: number;
  /** What they hold, in minor units. */
  balanceMinor: number;
  currency: string;
  consultationLabel?: string | null;
  busy?: boolean;
  onPayWithCard: () => void;
  onPayWithCredit: () => void;
};

function formatAmount(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency || "GBP",
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

export function PayWithCreditDialog({
  open,
  ...props
}: PayWithCreditDialogProps) {
  return <AnimatePresence>{open ? <Form {...props} /> : null}</AnimatePresence>;
}

function Form({
  feeMinor,
  balanceMinor,
  currency,
  consultationLabel,
  busy = false,
  onPayWithCard,
  onPayWithCredit,
}: Omit<PayWithCreditDialogProps, "open">) {
  const fee = formatAmount(feeMinor, currency);
  const balance = formatAmount(balanceMinor, currency);
  const remaining = formatAmount(Math.max(balanceMinor - feeMinor, 0), currency);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pay-with-credit-title"
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="max-h-[90vh] w-full max-w-[460px] overflow-y-auto rounded-[16px] bg-white p-5 shadow-xl"
      >
        <h2
          id="pay-with-credit-title"
          className="text-[18px] font-semibold tracking-[-0.03em] text-[#0F172A]"
        >
          Use your Swift HELP credit?
        </h2>
        <p className="mt-2 text-[14px] leading-5 text-[#475569]">
          {consultationLabel ? `${consultationLabel}. ` : ""}
          You have {balance} in credit, which covers this {fee} consultation.
        </p>

        <div className="mt-4 rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-3">
          <ul className="space-y-1 text-[13px] leading-5 text-[#166534]">
            <li>Nothing is charged to your card.</li>
            <li>{remaining} stays in your credit afterwards.</li>
          </ul>
        </div>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={onPayWithCredit}
            disabled={busy}
            className="inline-flex h-[46px] w-full items-center justify-center rounded-[24px] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-4 text-[16px] font-medium text-[#E3F2FD] disabled:opacity-60"
          >
            {busy ? "Paying..." : `Pay ${fee} from credit`}
          </button>
          <button
            type="button"
            onClick={onPayWithCard}
            disabled={busy}
            className="inline-flex h-[46px] w-full items-center justify-center rounded-[24px] border border-[#CBD5E1] bg-white px-4 text-[16px] font-medium text-[#334155] disabled:opacity-60"
          >
            Pay by card instead
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
