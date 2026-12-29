"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { useProfessionalPlatformShell } from "../components/ProfessionalPlatformShell";
import {
  formatApiMoney,
  getProfessionalEarningDetails,
  getProfessionalWallet,
  listProfessionalEarnings,
  listProfessionalPayouts,
  confirmProfessionalConsultationComplete,
  type EarningsSummary,
  type ProfessionalEarning,
  type ProfessionalEarningDetails,
  type ProfessionalPayout,
  type ProfessionalPayoutMethod,
} from "@/services/professionalApi";

type EarningsTab = "overview" | "transactions" | "payouts";

type EarningsSummaryCard = {
  id: string;
  title: string;
  value: string;
  note: string;
};

type TransactionItem = {
  id: string;
  transactionId: string;
  consultation: string;
  patient: string;
  date: string;
  createdAt: string;
  amount: string;
  amountCents: number;
  status: TransactionStatus;
};

type TransactionStatus =
  | "Pending"
  | "Available"
  | "Reserved for payout"
  | "Paid out"
  | "Completed"
  | "Requested"
  | "Awaiting funds availability"
  | "Processing"
  | "Failed"
  | "Cancelled";

const earningStatusLabel: Record<ProfessionalEarning["status"], TransactionStatus> = {
  pending: "Pending",
  available: "Available",
  // Earned, and already committed to a payout that has not completed. The
  // backend has always sent this; nothing here knew the word, so the status
  // field rendered blank and the row fell out of the month's total.
  reserved: "Reserved for payout",
  paid_out: "Paid out",
  cancelled: "Cancelled",
};

/** Never render an empty status. An unknown one is worth showing as unknown
 *  rather than as a coloured pill with nothing written on it. */
const earningStatusText = (status: ProfessionalEarning["status"]): TransactionStatus =>
  earningStatusLabel[status] ?? "Pending";

/** What the refund on a transaction is called. The backend derives this from
 *  the escrow, because an administrator's refund is not unused time and said
 *  so on this line for every refund there was. */
const refundLineLabel = (details: {
  refundReasonLabel?: string | null;
  settled?: boolean;
}): string => {
  const label = details.refundReasonLabel?.trim() || "Refund";
  return details.settled === false ? `${label} (estimated)` : label;
};

const payoutStatusLabel: Record<ProfessionalPayout["status"], TransactionStatus> = {
  requested: "Requested",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  reversed: "Failed",
};

const isPayoutAwaitingFundsAvailability = (payout: ProfessionalPayout) => {
  if (payout.provider !== "stripe" || payout.status !== "requested") return false;
  // Read from the readiness check the backend records, rather than by
  // matching its prose. Matching the sentence meant that correcting the
  // wording ("cents" to a professional paid in pence) would silently turn
  // this state back into a bare "Requested".
  const balance = payout.metadata?.connectedBalanceCents;
  if (typeof balance === "number") return balance < payout.amountCents;
  // Payouts written before that metadata existed, in either wording.
  return /^Connected Stripe balance is .+; .+ (is|are) required$/.test(
    payout.failureReason ?? "",
  );
};

const payoutDisplayStatus = (payout: ProfessionalPayout): TransactionStatus =>
  isPayoutAwaitingFundsAvailability(payout)
    ? "Awaiting funds availability"
    : payoutStatusLabel[payout.status];

const statusTone = (status: TransactionStatus) => {
  if (["Completed", "Available", "Paid out"].includes(status)) return "text-[#19AA4A]";
  if (status === "Reserved for payout") return "text-[#2563EB]";
  if (["Failed", "Cancelled"].includes(status)) return "text-[#DC2626]";
  return "text-[#B45309]";
};

const statusPillTone = (status: TransactionStatus) => {
  if (["Completed", "Available", "Paid out"].includes(status)) return "bg-[#DCFCE7] text-[#16A34A]";
  if (status === "Reserved for payout") return "bg-[#DBEAFE] text-[#2563EB]";
  if (["Failed", "Cancelled"].includes(status)) return "bg-[#FEE2E2] text-[#DC2626]";
  return "bg-[#FEF3C7] text-[#B45309]";
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));

const mapEarning = (earning: ProfessionalEarning): TransactionItem => ({
  id: earning.id,
  transactionId: earning.id.slice(0, 8),
  consultation: earning.description,
  patient: earning.counterpartyName ?? "SwiftHelp",
  date: formatDate(earning.createdAt),
  createdAt: earning.createdAt,
  amount: formatApiMoney(earning.amountCents, earning.currency),
  amountCents: earning.amountCents,
  status: earningStatusText(earning.status),
});

const mapPayout = (payout: ProfessionalPayout): TransactionItem => ({
  id: payout.id,
  transactionId: payout.id.slice(0, 8),
  consultation: "Payout",
  patient: payout.status,
  date: formatDate(payout.createdAt),
  createdAt: payout.createdAt,
  amount: formatApiMoney(payout.amountCents, payout.currency),
  amountCents: payout.amountCents,
  status: payoutDisplayStatus(payout),
});

const buildSummaryCards = (
  summary: EarningsSummary | null,
  periodTotalCents: number,
  periodLabel: string,
): EarningsSummaryCard[] => {
  const currentSummary: EarningsSummary = summary ?? {
    totalEarned: 0,
    availableBalance: 0,
    reservedBalance: 0,
    pendingEarnings: 0,
    currency: "NGN",
    transactionCount: 0,
  };

  return [
    {
      id: "total",
      title: "Total Earnings",
      value: formatApiMoney(periodTotalCents, currentSummary.currency),
      note: `${periodLabel} completed earnings`,
    },
    {
      id: "available",
      title: "Available Balance",
      value: formatApiMoney(currentSummary.availableBalance, currentSummary.currency),
      note: "Available for next payout",
    },
    {
      id: "pending",
      title: "Pending Earnings",
      value: formatApiMoney(currentSummary.pendingEarnings, currentSummary.currency),
      note: "Awaiting payout release",
    },
  ];
};

const tabOptions: Array<{ id: EarningsTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "payouts", label: "Payouts" },
];

export function ProfessionalEarningsPage() {
  const { searchText } = useProfessionalPlatformShell();
  const [activeTab, setActiveTab] = useState<EarningsTab>("overview");
  const [period, setPeriod] = useState<"This month" | "Last month">("This month");
  const [transactionStatusFilter, setTransactionStatusFilter] = useState<"All Statuses" | TransactionStatus>(
    "All Statuses",
  );
  const [payoutFilter, setPayoutFilter] = useState<"All Payouts" | TransactionStatus>("All Payouts");
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(null);
  const [selectedTransactionDetails, setSelectedTransactionDetails] = useState<ProfessionalEarningDetails | null>(null);
  const [isLoadingTransactionDetails, setIsLoadingTransactionDetails] = useState(false);
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [mobileScrollbarsVisible, setMobileScrollbarsVisible] = useState(true);
  const [walletSummary, setWalletSummary] = useState<EarningsSummary | null>(null);
  const [confirmingConsultationId, setConfirmingConsultationId] = useState<
    string | null
  >(null);
  const [payoutSchedule, setPayoutSchedule] = useState<{
    frequency: "weekly";
    nextPayoutAt: string;
  } | null>(null);
  const [transactionItems, setTransactionItems] = useState<TransactionItem[]>([]);
  const [payoutItems, setPayoutItems] = useState<TransactionItem[]>([]);
  const [payoutRecords, setPayoutRecords] = useState<ProfessionalPayout[]>([]);
  const [payoutMethodItems, setPayoutMethodItems] = useState<ProfessionalPayoutMethod[]>([]);
  const mobileScrollbarTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showOverviewEmptyState = transactionItems.length === 0 && payoutItems.length === 0;

  const query = searchText.trim().toLowerCase();

  const periodTransactions = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return transactionItems.filter((transaction) => {
      const createdAt = new Date(transaction.createdAt);
      if (period === "Last month") {
        return createdAt >= previousMonthStart && createdAt < monthStart;
      }
      return createdAt >= monthStart && createdAt < nextMonthStart;
    });
  }, [period, transactionItems]);

  const searchedTransactions = useMemo(() => {
    if (!query) {
      return periodTransactions;
    }

    return periodTransactions.filter((transaction) =>
      [transaction.consultation, transaction.patient, transaction.date, transaction.amount, transaction.status]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [periodTransactions, query]);

  const transactionsForTab = useMemo(() => {
    if (transactionStatusFilter === "All Statuses") {
      return searchedTransactions;
    }

    return searchedTransactions.filter((transaction) => transaction.status === transactionStatusFilter);
  }, [searchedTransactions, transactionStatusFilter]);

  const payoutsForTab = useMemo(() => {
    if (payoutFilter === "All Payouts") {
      return payoutRecords;
    }

    return payoutRecords.filter((payout) =>
      payoutFilter === "Requested"
        ? payout.status === "requested"
        : payoutDisplayStatus(payout) === payoutFilter,
    );
  }, [payoutRecords, payoutFilter]);

  useEffect(() => {
    setSelectedTransactionId(null);
    setSelectedTransactionDetails(null);
    setIsLoadingTransactionDetails(false);
  }, [transactionStatusFilter]);

  const overviewTransactions = searchedTransactions.slice(0, 9);
  // Reserving an earning for a payout does not un-earn it. Leaving it out
  // is what showed 0.00 for the month on this page beside 14.50 on the
  // dashboard, which reads the wallet and had always counted it.
  const completedPeriodTransactions = periodTransactions.filter((transaction) =>
    ["Completed", "Available", "Reserved for payout", "Paid out"].includes(
      transaction.status,
    ),
  );
  const completedConsultationCount = completedPeriodTransactions.length;
  const completedPeriodTotal = completedPeriodTransactions.reduce(
    (total, transaction) => total + transaction.amountCents,
    0,
  );
  const averagePeriodEarning =
    completedConsultationCount > 0
      ? Math.round(completedPeriodTotal / completedConsultationCount)
      : 0;
  const highestPeriodEarning = completedPeriodTransactions.reduce(
    (highest, transaction) => Math.max(highest, transaction.amountCents),
    0,
  );
  const periodCurrency = walletSummary?.currency ?? "NGN";
  const summaryCards = buildSummaryCards(walletSummary, completedPeriodTotal, period);
  const selectedTransaction =
    transactionsForTab.find((transaction) => transaction.id === selectedTransactionId) ?? null;
  const selectedPayout = payoutRecords.find((payout) => payout.id === selectedPayoutId) ?? null;

  const openTransactionDetails = async (transactionId: string) => {
    setActiveTab("transactions");
    setSelectedTransactionId(transactionId);
    setSelectedTransactionDetails(null);
    setIsLoadingTransactionDetails(true);
    try {
      const details = await getProfessionalEarningDetails(transactionId);
      setSelectedTransactionDetails(details);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load transaction details");
    } finally {
      setIsLoadingTransactionDetails(false);
    }
  };
  const openPayoutDetails = (payoutId: string) => {
    setSelectedPayoutId(payoutId);
  };

  useEffect(() => {
    if (!selectedPayoutId || activeTab !== "payouts") return;

    // Wait for React to commit the detail panel before scrolling. Scrolling in
    // the click handler races the render and was the reason View Details could
    // appear to do nothing.
    window.requestAnimationFrame(() => {
      document.getElementById("professional-payout-details")?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  }, [activeTab, selectedPayoutId]);

  const payoutDestination = (payout: ProfessionalPayout) => {
    const method = payoutMethodItems.find((item) => item.id === payout.payoutMethodId);
    if (!method) return "Payout method unavailable";
    return method.provider === "stripe"
      ? `Stripe connected account - ID ending ${method.accountNumberLast4}`
      : `${method.bankName} - **** ${method.accountNumberLast4}`;
  };
  // A requested or processing record means funds are reserved, not settled at
  // the professional's bank. Never present it as the last completed payout.
  const lastPayout = payoutRecords.find((payout) => payout.status === "completed") ?? null;
  const activePayoutMethodItem =
    payoutMethodItems.find((method) => method.defaultMethod) ?? payoutMethodItems[0] ?? null;
  const isStripePayoutMethod = activePayoutMethodItem?.provider === "stripe";
  const activePayoutMethod = activePayoutMethodItem
    ? isStripePayoutMethod
      ? `Stripe connected account - ID ending ${activePayoutMethodItem.accountNumberLast4}`
      : `${activePayoutMethodItem.bankName} - **** ${activePayoutMethodItem.accountNumberLast4}`
    : "No payout method added";
  const activePayoutBank = isStripePayoutMethod
    ? "Stripe connected account"
    : activePayoutMethodItem?.bankName ?? "Not added";
  const activePayoutAccount = isStripePayoutMethod
    ? `ID ending ${activePayoutMethodItem?.accountNumberLast4 ?? ""}`
    : activePayoutMethodItem
      ? `**** ${activePayoutMethodItem.accountNumberLast4}`
      : "Not added";
  const payoutSummaryItems = [
    {
      label: "Available for next payout",
      value: formatApiMoney(walletSummary?.availableBalance ?? 0, walletSummary?.currency ?? "NGN"),
    },
    {
      label: "Pending payouts",
      value: formatApiMoney(walletSummary?.reservedBalance ?? 0, walletSummary?.currency ?? "NGN"),
    },
    {
      label: "Last Payout",
      value: lastPayout ? formatApiMoney(lastPayout.amountCents, lastPayout.currency) : "No completed payouts",
    },
  ];

  const scheduleMobileScrollbarHide = (delay: number) => {
    if (mobileScrollbarTimeoutRef.current) {
      clearTimeout(mobileScrollbarTimeoutRef.current);
    }

    mobileScrollbarTimeoutRef.current = setTimeout(() => {
      setMobileScrollbarsVisible(false);
    }, delay);
  };

  const revealMobileScrollbars = () => {
    setMobileScrollbarsVisible(true);
    scheduleMobileScrollbarHide(1400);
  };

  useEffect(() => {
    scheduleMobileScrollbarHide(2400);

    return () => {
      if (mobileScrollbarTimeoutRef.current) {
        clearTimeout(mobileScrollbarTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadEarnings() {
      try {
        const [wallet, earnings, payouts] = await Promise.all([
          getProfessionalWallet(),
          listProfessionalEarnings(),
          listProfessionalPayouts(),
        ]);

        if (cancelled) return;

        setWalletSummary(wallet.summary);
        setPayoutSchedule(wallet.payoutSchedule);
        const payoutProvider = wallet.summary.currency === "NGN" ? "paystack" : "stripe";
        setPayoutMethodItems(
          wallet.payoutMethods.filter(
            (method) => method.currency === wallet.summary.currency && method.provider === payoutProvider,
          ),
        );
        setTransactionItems(earnings.length ? earnings.map(mapEarning) : []);
        setPayoutRecords(payouts);
        setPayoutItems(payouts.length ? payouts.map(mapPayout) : []);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load earnings");
        }
      }
    }

    void loadEarnings();

    return () => {
      cancelled = true;
    };
  }, []);

  const awaitingConfirmation = walletSummary?.awaitingConfirmation ?? [];

  const confirmConsultation = async (consultationId: string) => {
    if (confirmingConsultationId) return;
    setConfirmingConsultationId(consultationId);
    try {
      await confirmProfessionalConsultationComplete(consultationId);
      toast.success("Consultation confirmed. Your payment is on its way.");
      const refreshed = await getProfessionalWallet();
      setWalletSummary(refreshed.summary);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to confirm this consultation",
      );
    } finally {
      setConfirmingConsultationId(null);
    }
  };

  return (
    <section
      className="mt-[14px] pb-6 xl:mt-[6px]"
      data-mobile-scrollbars={mobileScrollbarsVisible ? "visible" : "hidden"}
    >
      {awaitingConfirmation.length > 0 ? (
        <div className="mb-4 rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-4">
          <h2 className="text-[15px] font-semibold tracking-[-0.03em] text-[#92400E]">
            {awaitingConfirmation.length === 1
              ? "A consultation is waiting on you"
              : `${awaitingConfirmation.length} consultations are waiting on you`}
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-[#92400E]">
            These have taken place but have not been paid out yet, because they
            have not been confirmed. Confirming releases the payment.
          </p>
          <ul className="mt-3 space-y-2">
            {awaitingConfirmation.map((item) => (
              <li
                key={item.consultationId}
                className="flex flex-col gap-2 rounded-[10px] bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#334155]">
                    {item.consultationLabel} - {item.patientName}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-4 text-[#64748B]">
                    {formatApiMoney(item.netCents, item.currency)} after
                    commission
                    {item.patientConfirmed
                      ? ". The patient has already confirmed."
                      : ""}
                  </p>
                  {item.confirmationDueAt ? (
                    <p className="mt-0.5 text-[12px] leading-4 text-[#B45309]">
                      {/* Said plainly, because after this it stops being a
                          button press and becomes an admin review. */}
                      Confirm by{" "}
                      {new Date(item.confirmationDueAt).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      , or it goes to Swift HELP for review instead.
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => confirmConsultation(item.consultationId)}
                  disabled={confirmingConsultationId !== null}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-[#1565C0] px-4 text-[14px] font-semibold text-white transition hover:bg-[#0D47A1] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {confirmingConsultationId === item.consultationId
                    ? "Confirming..."
                    : "Confirm and release"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-b border-[#94A3B8] pb-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-4 md:flex-nowrap md:items-center md:justify-between md:gap-3">
          <h1 className="text-[24px] font-semibold leading-[42px] tracking-[-0.05em] text-[#334155]">Earnings</h1>

          <div className="flex w-full items-center gap-3 md:w-auto">
            <Link
              href="/professional-platform/earnings/withdraw#payout-schedule"
              className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center rounded-[8px] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-5 text-[14px] font-medium leading-none whitespace-nowrap text-[#F8FAFC] shadow-sm transition hover:brightness-105 md:flex-none"
            >
              Payout setup
            </Link>
            <button
              type="button"
              onClick={() => setPeriod((current) => (current === "This month" ? "Last month" : "This month"))}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1 rounded-[8px] border border-[#94A3B8] bg-white px-3 text-[14px] font-medium leading-[19px] text-[#334155] transition hover:border-[#1565C0] md:bg-transparent"
            >
              {period}
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                <path fill="currentColor" d="m7 10 5 5 5-5H7Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div
        className="mt-6 flex snap-x snap-mandatory gap-[14px] overflow-x-auto pb-4 earnings-scroll earnings-scroll-surface md:grid md:grid-cols-2 md:gap-[18px] md:overflow-visible md:pb-0 xl:grid-cols-3"
        onPointerDown={revealMobileScrollbars}
        onTouchStart={revealMobileScrollbars}
        onScroll={revealMobileScrollbars}
      >
        {summaryCards.map((item) => (
          <motion.article
            key={item.id}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="w-[85%] min-w-[260px] shrink-0 snap-center rounded-[8px] bg-[#F8FAFC] px-4 py-4 shadow-sm md:w-auto md:min-w-0 md:shrink"
          >
            <span className="inline-flex min-h-[24px] items-center rounded-[7px] bg-[#E3F2FD] px-2.5 text-[13px] font-medium leading-4 text-[#334155]">
              {item.title}
            </span>
            <p className="mt-3 break-words text-[34px] font-semibold leading-none text-[#1565C0] md:text-[40px]">
              {item.value}
            </p>
            <p className="mt-3 text-[13px] font-normal leading-[18px] text-[#64748B]">
              {item.note}
            </p>
          </motion.article>
        ))}
      </div>
      <article className="mt-3 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-sm md:rounded-[12px] md:border-[#94A3B8] md:bg-transparent md:px-3 md:py-[6px] md:shadow-none">
        <div className="flex flex-col divide-y divide-[#F1F5F9] md:grid md:grid-cols-3 md:divide-none md:gap-[20px] xl:gap-[164px]">
          <p className="pb-3 text-[14px] font-semibold leading-[20px] tracking-[-0.05em] text-[#334155] md:pb-0 md:leading-[18px]">
            Last Payout
            <br />
            <span className="font-normal text-[#64748B] md:text-[#334155]">
              {lastPayout
                ? `${formatApiMoney(lastPayout.amountCents, lastPayout.currency)} - ${formatDate(lastPayout.processedAt ?? lastPayout.createdAt)}`
                : "No completed payouts yet"}
            </span>
          </p>
          <p className="py-3 text-[14px] font-semibold leading-[20px] tracking-[-0.05em] text-[#334155] md:py-0 md:leading-[18px]">
            Next Payout Window
            <br />
            <span className="font-normal text-[#64748B] md:text-[#334155]">
              {payoutSchedule
                ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
                    new Date(payoutSchedule.nextPayoutAt),
                  )
                : "Loading..."}
            </span>
          </p>
          <p className="pt-3 text-[14px] font-semibold leading-[20px] tracking-[-0.05em] text-[#334155] md:pt-0 md:leading-[18px]">
            Payout Method
            <br />
            <span className="font-normal text-[#64748B] md:text-[#334155]">{activePayoutMethod}</span>
          </p>
        </div>
      </article>
      <article className="mt-4 rounded-[12px] bg-[#0F172A] px-2 py-[13px] md:mt-3 md:px-4">
        <div
          className="earnings-tabs-list mx-auto flex w-full max-w-[517px] items-center justify-start gap-2 overflow-x-auto px-1 earnings-scroll earnings-scroll-surface sm:gap-6 md:justify-center md:gap-8 md:px-0"
          onPointerDown={revealMobileScrollbars}
          onTouchStart={revealMobileScrollbars}
          onScroll={revealMobileScrollbars}
        >
          {tabOptions.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-[42px] min-w-fit cursor-pointer whitespace-nowrap items-center justify-center rounded-[8px] px-3 text-[15px] leading-[22px] transition sm:px-5 md:min-w-[132px] md:px-4 ${
                activeTab === tab.id ? "bg-[#F8FAFC] font-medium text-[#334155]" : "font-light text-[#F8FAFC]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </article>
      {activeTab === "overview" ? (
        showOverviewEmptyState ? (
          <div className="mt-[58px] flex min-h-[360px] flex-col items-center justify-center text-center">
            <svg viewBox="0 0 64 64" className="h-[50px] w-[50px]" aria-hidden>
              <path
                fill="#94A3B8"
                d="M10 10h16v44H10V10Zm4 6v6h8v-6h-8Zm0 10v6h8v-6h-8Zm0 10v6h8v-6h-8Zm16-20h24v4H30v-4Zm0 12h24v4H30v-4Zm0 12h24v4H30v-4Z"
              />
            </svg>
            <p className="mt-4 text-[24px] font-medium leading-5 tracking-[-0.05em] text-[#94A3B8]">
              No earnings yet
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:mt-4 md:gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,267px)]">
            <article className="min-w-0 rounded-[8px] bg-transparent md:bg-[#F8FAFC]">
              <header className="flex items-center justify-between rounded-t-[12px] px-2 py-2 md:px-6 md:py-[14px]">
                <h2 className="text-[18px] font-semibold leading-[22px] text-[#334155]">
                  Recent transactions
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("transactions")}
                  className="cursor-pointer text-[14px] font-medium leading-[22px] text-[#1565C0] hover:underline"
                >
                  See all
                </button>
              </header>

              <div className="hidden grid-cols-5 bg-[#F8FAFC] px-3 py-1 text-[14px] font-normal leading-[22px] tracking-[-0.05em] text-[#94A3B8] shadow-[0_0_8px_rgba(21,101,192,0.1)] md:grid">
                <span>Consultation</span>
                <span>patient</span>
                <span>Date</span>
                <span>Amount</span>
                <span className="text-right">Status</span>
              </div>

              <div className="max-h-[500px] overflow-y-auto px-1 md:max-h-[377px] md:px-3 md:pb-3 earnings-scroll">
                {overviewTransactions.length === 0 ? (
                  <div className="flex h-[240px] items-center justify-center text-center text-[14px] tracking-[-0.05em] text-[#94A3B8]">
                    No transactions match your search.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 pt-2 md:block md:gap-0 md:pt-0">
                    {overviewTransactions.map((transaction) => (
                      <div key={transaction.id}>
                        <div className="hidden grid-cols-5 border-b-[1.5px] border-[#E2E8F0] py-[9px] text-[14px] font-medium leading-[22px] tracking-[-0.05em] text-[#334155] md:grid">
                          <span>{transaction.consultation}</span>
                          <span>{transaction.patient}</span>
                          <span>{transaction.date}</span>
                          <span>{transaction.amount}</span>
                          <span className="text-right text-[#19AA4A]">{transaction.status}</span>
                        </div>

                        <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm md:hidden">
                          <div className="flex items-start justify-between">
                            <div className="flex flex-col">
                              <span className="text-[15px] font-semibold text-[#334155]">{transaction.patient}</span>
                              <span className="text-[13px] text-[#64748B]">{transaction.consultation}</span>
                            </div>
                            <div className="flex flex-col items-end">
                              <span className="text-[15px] font-bold text-[#334155]">{transaction.amount}</span>
                              <span className="text-[12px] font-medium text-[#19AA4A]">{transaction.status}</span>
                            </div>
                          </div>
                          <div className="mt-1 border-t border-[#F1F5F9] pt-2">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-[12px] text-[#94A3B8]">{transaction.date}</span>
                              <button
                                type="button"
                                onClick={() => void openTransactionDetails(transaction.id)}
                                className="text-[12px] font-semibold text-[#1565C0] underline"
                              >
                                View Details
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>

            <aside className="mt-4 space-y-4 md:mt-0 md:space-y-2">
              <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-sm md:border-none md:bg-[#F8FAFC] md:px-[10px] md:pb-[7px] md:pt-[13px] md:shadow-none">
                <h3 className="text-[16px] font-semibold leading-[22px] text-[#334155]">
                  Payout Summary
                </h3>
                <div className="mt-4 space-y-[12px] md:mt-3 md:space-y-[9px]">
                  {payoutSummaryItems.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-[6px]">
                      <span className="text-[14px] font-normal leading-4 tracking-[-0.05em] text-[#64748B] md:text-[12px] md:font-light md:text-[#334155]">
                        {item.label}
                      </span>
                      <span className="inline-flex h-[28px] items-center rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-medium leading-4 tracking-[-0.05em] text-[#334155] md:h-[26px] md:border-[#94A3B8] md:text-[12px] md:font-normal">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-[12px] md:mt-4 md:gap-[10px]">
                  <button
                    type="button"
                    onClick={() => setActiveTab("payouts")}
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[#E2E8F0] px-3 text-[13px] font-medium leading-[15px] text-[#334155] transition hover:bg-[#CBD5E1]"
                  >
                    View Details
                  </button>
                  <Link
                    href="/professional-platform/earnings/withdraw#payout-schedule"
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-3 text-[13px] font-medium leading-4 text-white shadow-sm transition hover:brightness-105"
                  >
                    Payout Details
                  </Link>
                </div>
              </article>

              <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-sm md:border-none md:bg-[#F8FAFC] md:px-[13px] md:pb-[7px] md:pt-[10px] md:shadow-none">
                <h3 className="text-[16px] font-semibold leading-[22px] text-[#334155]">
                  Payout Method
                </h3>
                <p className="mt-3 text-[14px] font-normal leading-[26px] tracking-[-0.05em] text-[#64748B] md:mt-[10px] md:text-[12px] md:font-light md:leading-[22px] md:text-[#334155]">
                  {isStripePayoutMethod ? "Provider:" : "Bank name:"}{" "}
                  <span className="font-semibold text-[#334155]">{activePayoutBank}</span>
                  <br />
                  Account holder: <span className="font-semibold text-[#334155]">{activePayoutMethodItem?.accountName ?? "Not added"}</span>
                  <br />
                  {isStripePayoutMethod ? "Connected account:" : "Account number:"}{" "}
                  <span className="font-semibold text-[#334155]">{activePayoutAccount}</span>
                </p>
                <Link
                  href="/professional-platform/earnings/withdraw#payout-method"
                  className="mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[8px] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-3 text-[13px] font-medium leading-4 text-white transition hover:brightness-105"
                >
                  Manage Payout Method
                </Link>
              </article>

              <article className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-sm md:border-none md:bg-[#F8FAFC] md:px-3 md:py-[11px] md:shadow-none">
                <h3 className="text-[18px] font-semibold leading-[22px] tracking-[-0.05em] text-[#334155] md:text-[16px] md:font-medium">
                  {period}
                </h3>
                <p className="mt-3 text-[14px] font-normal leading-[26px] tracking-[-0.05em] text-[#64748B] md:mt-2 md:text-[12px] md:font-light md:leading-[22px] md:text-[#334155]">
                  Completed earnings: <span className="font-semibold text-[#334155]">{completedConsultationCount}</span>
                  <br />
                  Average earning: <span className="font-semibold text-[#334155]">{formatApiMoney(averagePeriodEarning, periodCurrency)}</span>
                  <br />
                  Highest single earning: <span className="font-semibold text-[#334155]">{formatApiMoney(highestPeriodEarning, periodCurrency)}</span>
                </p>
              </article>
            </aside>
          </div>
        )
      ) : null}
      {activeTab === "transactions" ? (
        <article className="mt-[18px] md:mt-[9px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-0">
            <h2 className="text-[20px] font-semibold leading-[32px] tracking-[-0.05em] text-[#334155] md:text-[18px] md:leading-[42px]">
              Transaction History
            </h2>
            <button
              type="button"
              onClick={() =>
                setTransactionStatusFilter((current) =>
                  current === "All Statuses" ? "Pending" : current === "Pending" ? "Available" : current === "Available" ? "Paid out" : "All Statuses"
                )
              }
              className="inline-flex h-10 w-full cursor-pointer items-center justify-between gap-1 rounded-[8px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-medium text-[#334155] shadow-sm transition hover:border-[#1565C0] md:w-auto md:justify-center md:border-[#94A3B8] md:bg-transparent md:px-3 md:shadow-none"
            >
              {transactionStatusFilter}
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#64748B] md:text-inherit" aria-hidden>
                <path fill="currentColor" d="m7 10 5 5 5-5H7Z" />
              </svg>
            </button>
          </div>

          <div className="mt-2 overflow-x-auto pb-4 md:mt-[5px] earnings-scroll">
            {selectedTransaction ? (
              <div className="mb-4 rounded-[12px] border border-[#E2E8F0] bg-white p-4 text-[14px] leading-[22px] tracking-[-0.05em] text-[#334155] shadow-sm md:mb-3 md:px-5 md:py-4 md:leading-[20px]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#334155]">Transaction details</h3>
                    <p className="mt-1 text-[12px] text-[#64748B]">{selectedTransaction.consultation}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTransactionId(null);
                      setSelectedTransactionDetails(null);
                    }}
                    className="text-[13px] font-medium text-[#1565C0] underline"
                  >
                    Close
                  </button>
                </div>
                {isLoadingTransactionDetails ? (
                  <p className="mt-4 text-[#64748B]">Loading transaction breakdown...</p>
                ) : selectedTransactionDetails ? (
                  <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {selectedTransactionDetails.settled === false ? (
                      <p className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[13px] leading-5 text-[#92400E] sm:col-span-2">
                        This consultation has not settled yet. The amounts
                        below are what it will settle at once the patient
                        confirms, at your current commission rate.
                      </p>
                    ) : null}
                    <p>Original payment: <span className="font-semibold">{formatApiMoney(selectedTransactionDetails.originalAmountCents, selectedTransactionDetails.currency)}</span></p>
                    <p>{selectedTransactionDetails.settled === false ? "Used / chargeable amount (estimated)" : "Used / chargeable amount"}: <span className="font-semibold">{formatApiMoney(selectedTransactionDetails.chargeableAmountCents, selectedTransactionDetails.currency)}</span></p>
                    <p>{refundLineLabel(selectedTransactionDetails)}: <span className="font-semibold">{formatApiMoney(selectedTransactionDetails.unusedRefundCents, selectedTransactionDetails.currency)}</span></p>
                    <p>{selectedTransactionDetails.settled === false ? "Swift HELP fee (estimated)" : "Swift HELP fee"}: <span className="font-semibold">{formatApiMoney(selectedTransactionDetails.platformFeeCents, selectedTransactionDetails.currency)} ({selectedTransactionDetails.feeRatePercentage}%)</span></p>
                    <p>{selectedTransactionDetails.settled === false ? "Professional net earning (estimated)" : "Professional net earning"}: <span className="font-semibold">{formatApiMoney(selectedTransactionDetails.professionalNetCents, selectedTransactionDetails.currency)}</span></p>
                    <p>Status: <span className={`font-semibold ${statusTone(earningStatusText(selectedTransactionDetails.status))}`}>{earningStatusText(selectedTransactionDetails.status)}</span></p>
                    <p>Transaction ID: <span className="break-all font-semibold">{selectedTransactionDetails.transactionId}</span></p>
                    <p>Booking reference: <span className="break-all font-semibold">{selectedTransactionDetails.bookingReference ?? "-"}</span></p>
                    <p>Date: <span className="font-semibold">{new Date(selectedTransactionDetails.date).toLocaleString()}</span></p>
                    <p>Provider: <span className="font-semibold">{selectedTransactionDetails.provider ?? "-"}</span></p>
                    <p>Payment reference: <span className="break-all font-semibold">{selectedTransactionDetails.providerReference ?? "-"}</span></p>
                    <p>Transfer reference: <span className="break-all font-semibold">{selectedTransactionDetails.transferReference ?? "-"}</span></p>
                  </div>
                ) : (
                  <p className="mt-4 text-[#64748B]">The transaction breakdown could not be loaded.</p>
                )}
              </div>
            ) : null}

            <div className="hidden min-w-[891px] md:block">
              <div className="grid grid-cols-[153px_175px_120px_132px_135px_99px_77px] bg-[#F8FAFC] px-[6px] py-[2px] text-[14px] font-normal leading-[22px] tracking-[-0.05em] text-[#94A3B8] shadow-[0_0_8px_rgba(21,101,192,0.1)]">
                <span>Transaction ID</span>
                <span>Consultation</span>
                <span>patient</span>
                <span>Date</span>
                <span>Amount</span>
                <span>Status</span>
                <span>Action</span>
              </div>

              {transactionsForTab.length === 0 ? (
                <div className="flex h-[120px] items-center justify-center border-b border-[#334155] text-[14px] tracking-[-0.05em] text-[#94A3B8]">
                  No transactions match this filter.
                </div>
              ) : (
                transactionsForTab.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="grid grid-cols-[153px_175px_120px_132px_135px_99px_77px] border-b border-[#334155] px-[6px] py-[8px] text-[14px] font-medium leading-[22px] tracking-[-0.05em] text-[#334155]"
                  >
                    <span>{transaction.transactionId}</span>
                    <span>{transaction.consultation}</span>
                    <span>{transaction.patient}</span>
                    <span>{transaction.date}</span>
                    <span>{transaction.amount}</span>
                    <span className={statusTone(transaction.status)}>{transaction.status}</span>
                    <button
                      type="button"
                      onClick={() => void openTransactionDetails(transaction.id)}
                      className="cursor-pointer text-left font-semibold text-[#1565C0] underline"
                    >
                      View Details
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-col gap-3 md:hidden">
              {transactionsForTab.length === 0 ? (
                <div className="flex h-[120px] items-center justify-center text-[14px] tracking-[-0.05em] text-[#94A3B8]">
                  No transactions match this filter.
                </div>
              ) : (
                transactionsForTab.map((transaction) => (
                  <div key={transaction.id} className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-[16px] font-semibold text-[#334155]">{transaction.patient}</span>
                        <span className="text-[13px] text-[#64748B]">{transaction.consultation}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[16px] font-bold text-[#334155]">{transaction.amount}</span>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusPillTone(transaction.status)}`}>
                          {transaction.status}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium text-[#94A3B8]">DATE</span>
                        <span className="text-[13px] text-[#475569]">{transaction.date}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void openTransactionDetails(transaction.id)}
                        className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-[#F1F5F9] px-3 text-[13px] font-medium text-[#1565C0] transition hover:bg-[#E2E8F0]"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      ) : null}
      {activeTab === "payouts" ? (
        <article className="mt-[18px] md:mt-[9px]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-0">
            <h2 className="text-[20px] font-semibold leading-[32px] tracking-[-0.05em] text-[#334155] md:text-[18px] md:leading-[42px]">
              Payout History
            </h2>
            <button
              type="button"
              onClick={() =>
                setPayoutFilter((current) =>
                  current === "All Payouts" ? "Requested" : current === "Requested" ? "Processing" : current === "Processing" ? "Completed" : "All Payouts"
                )
              }
              className="inline-flex h-10 w-full cursor-pointer items-center justify-between gap-1 rounded-[8px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-medium text-[#334155] shadow-sm transition hover:border-[#1565C0] md:w-auto md:justify-center md:border-[#94A3B8] md:bg-transparent md:px-3 md:shadow-none"
            >
              {payoutFilter}
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#64748B] md:text-inherit" aria-hidden>
                <path fill="currentColor" d="m7 10 5 5 5-5H7Z" />
              </svg>
            </button>
          </div>

          <div className="mt-2 overflow-x-auto pb-4 md:mt-[5px] earnings-scroll">
            {selectedPayout ? (
              <div
                id="professional-payout-details"
                className="mb-4 rounded-[12px] bg-[#F8FAFC] p-4 text-[14px] leading-[22px] tracking-[-0.05em] text-[#334155] shadow-[0_0_8px_rgba(21,101,192,0.1)] md:mb-3 md:px-4 md:py-3 md:leading-[20px]"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[16px] font-semibold">Payout details</h3>
                  <button
                    type="button"
                    onClick={() => setSelectedPayoutId(null)}
                    className="cursor-pointer font-semibold text-[#1565C0] underline"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                  <p>
                    Amount: <span className="font-semibold">{formatApiMoney(selectedPayout.amountCents, selectedPayout.currency)}</span>
                  </p>
                  <p>
                    Status: <span className={`font-semibold ${statusTone(payoutDisplayStatus(selectedPayout))}`}>
                      {payoutDisplayStatus(selectedPayout)}
                    </span>
                  </p>
                  <p>
                    Requested on: <span className="font-semibold">{new Date(selectedPayout.createdAt).toLocaleString()}</span>
                  </p>
                  <p>
                    Processed on: <span className="font-semibold">
                      {selectedPayout.processedAt ? new Date(selectedPayout.processedAt).toLocaleString() : "Not processed yet"}
                    </span>
                  </p>
                  <p>
                    Destination: <span className="font-semibold">{payoutDestination(selectedPayout)}</span>
                  </p>
                  <p>
                    Settlement reference: <span className="break-all font-semibold">{selectedPayout.providerReference ?? "Not assigned"}</span>
                  </p>
                  <p>
                    {selectedPayout.provider === "stripe" ? "Stripe payout reference" : "Transfer reference"}: <span className="break-all font-semibold">{selectedPayout.providerTransferCode ?? "Not created yet"}</span>
                  </p>
                  <p>
                    {isPayoutAwaitingFundsAvailability(selectedPayout) ? "Latest Stripe availability check" : "Failure reason"}: <span className="font-semibold">{selectedPayout.failureReason ?? "None recorded"}</span>
                  </p>
                  {isPayoutAwaitingFundsAvailability(selectedPayout) ? (
                    <>
                      <p>
                        Stripe available now: <span className="font-semibold">{formatApiMoney(selectedPayout.metadata?.connectedBalanceCents ?? 0, selectedPayout.currency)}</span>
                      </p>
                      <p>
                        Stripe pending: <span className="font-semibold">{formatApiMoney(selectedPayout.metadata?.pendingBalanceCents ?? 0, selectedPayout.currency)}</span>
                      </p>
                      <p>
                        Earliest pending funds availability: <span className="font-semibold">
                          {selectedPayout.metadata?.nextPendingAvailabilityAt
                            ? new Date(selectedPayout.metadata.nextPendingAvailabilityAt).toLocaleString()
                            : "Stripe has not provided a date"}
                        </span>
                      </p>
                      <p>
                        Last checked: <span className="font-semibold">
                          {selectedPayout.metadata?.lastReadinessCheckAt
                            ? new Date(selectedPayout.metadata.lastReadinessCheckAt).toLocaleString()
                            : "Not recorded"}
                        </span>
                      </p>
                      <p className="sm:col-span-2">
                        This payout is reserved and will retry automatically when Stripe reports enough funds available for a standard bank payout.
                      </p>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="hidden min-w-[891px] md:block">
              <div className="grid grid-cols-[153px_175px_120px_132px_135px_99px_77px] bg-[#F8FAFC] px-[6px] py-[2px] text-[14px] font-normal leading-[22px] tracking-[-0.05em] text-[#94A3B8] shadow-[0_0_8px_rgba(21,101,192,0.1)]">
                <span>Payout ID</span>
                <span>Requested On</span>
                <span>Amount</span>
                <span>Destination</span>
                <span>Processed On</span>
                <span>Status</span>
                <span>Action</span>
              </div>

              {payoutsForTab.length === 0 ? (
                <div className="flex h-[120px] items-center justify-center border-b border-[#334155] text-[14px] tracking-[-0.05em] text-[#94A3B8]">
                  No payouts match this filter.
                </div>
              ) : (
                payoutsForTab.map((payout) => (
                  <div
                    key={payout.id}
                    className="grid grid-cols-[153px_175px_120px_132px_135px_99px_77px] border-b border-[#334155] px-[6px] py-[8px] text-[14px] font-medium leading-[22px] tracking-[-0.05em] text-[#334155]"
                  >
                    <span>{payout.id.slice(0, 8)}</span>
                    <span>{formatDate(payout.createdAt)}</span>
                    <span>{formatApiMoney(payout.amountCents, payout.currency)}</span>
                    <span>{payoutDestination(payout)}</span>
                    <span>{payout.processedAt ? formatDate(payout.processedAt) : "Not processed yet"}</span>
                    <span className={statusTone(payoutDisplayStatus(payout))}>{payoutDisplayStatus(payout)}</span>
                    <button
                      type="button"
                      onClick={() => openPayoutDetails(payout.id)}
                      className="cursor-pointer text-left font-semibold text-[#1565C0] underline"
                    >
                      View Details
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-col gap-3 md:hidden">
              {payoutsForTab.length === 0 ? (
                <div className="flex h-[120px] items-center justify-center text-[14px] tracking-[-0.05em] text-[#94A3B8]">
                  No payouts match this filter.
                </div>
              ) : (
                payoutsForTab.map((payout) => (
                  <div key={payout.id} className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between border-b border-[#F1F5F9] pb-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-[16px] font-semibold text-[#334155]">Bank Transfer</span>
                        <span className="text-[13px] text-[#64748B]">ID: {payout.id.slice(0, 8)}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[16px] font-bold text-[#334155]">{formatApiMoney(payout.amountCents, payout.currency)}</span>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusPillTone(payoutDisplayStatus(payout))}`}>
                          {payoutDisplayStatus(payout)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-medium text-[#94A3B8]">PROCESSED ON</span>
                        <span className="text-[13px] text-[#475569]">{payout.processedAt ? formatDate(payout.processedAt) : "Not processed yet"}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPayoutDetails(payout.id)}
                        className="inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-[#F1F5F9] px-3 text-[13px] font-medium text-[#1565C0] transition hover:bg-[#E2E8F0]"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      ) : null}
      <style jsx>{`
        .earnings-scroll {
          scrollbar-color: #1e88e5 rgba(15, 23, 42, 0.15);
          scrollbar-width: thin;
          transition: scrollbar-color 0.25s ease;
        }

        .earnings-scroll::-webkit-scrollbar {
          width: 8px;
          height: 8px;
          transition: opacity 0.25s ease;
        }

        .earnings-scroll::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.15);
          border-radius: 999px;
        }

        .earnings-scroll::-webkit-scrollbar-thumb {
          background: #1e88e5;
          border-radius: 999px;
        }

        .earnings-tabs-list {
          scrollbar-color: #1e88e5 #dbeafe;
        }

        .earnings-tabs-list::-webkit-scrollbar-track {
          background: #dbeafe;
        }

        @media (max-width: 767px) {
          .earnings-tabs-list {
            padding-bottom: 0.75rem;
          }

          section[data-mobile-scrollbars="hidden"] .earnings-scroll-surface {
            scrollbar-color: transparent transparent;
            scrollbar-width: none;
          }

          section[data-mobile-scrollbars="hidden"] .earnings-scroll-surface::-webkit-scrollbar {
            height: 0;
          }
        }
      `}</style>
    </section>
  );
}
