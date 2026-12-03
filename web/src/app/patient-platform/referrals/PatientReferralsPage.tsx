"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { type ReferralTier } from "./data";
import { getApiErrorMessage } from "@/services/authApi";
import {
  formatPatientMoney,
  getPatientReferrals,
  type PatientReferralTier,
  type PatientReferralSummary,
} from "@/services/patientApi";
import {
  REFERRAL_STATUS_TEXT_CLASSES,
  referralStatusView,
} from "@/services/referralStatus";

const tierTheme = {
  blue: {
    panel: "border-[#1565C0] bg-[#E3F2FD]",
    badge: "bg-[#1565C0] text-[#F8FAFC]",
    status: "border-[#1565C0] text-[#1565C0]",
    bar: "bg-[#1565C0]",
    label: "text-[#1565C0]",
  },
  green: {
    panel: "border-[#19AA4A] bg-[#D3F1DD]",
    badge: "bg-[#19AA4A] text-[#F8FAFC]",
    status: "border-[#94A3B8] text-[#94A3B8]",
    bar: "bg-[#19AA4A]",
    label: "text-[#19AA4A]",
  },
  gold: {
    panel: "border-[#AF8D11] bg-[#EEE7CE]",
    badge: "bg-[#AF8D11] text-[#F8FAFC]",
    status: "border-[#94A3B8] text-[#94A3B8]",
    bar: "bg-[#AF8D11]",
    label: "text-[#AF8D11]",
  },
} as const;

function ShieldBadge() {
  return (
    <svg viewBox="0 0 18 22" className="h-[22px] w-[18px] shrink-0" aria-hidden>
      <path
        d="M9 0L0 4V10C0 15.55 3.84 20.74 9 22C14.16 20.74 18 15.55 18 10V4L9 0Z"
        fill="#F8FAFC"
      />
    </svg>
  );
}

function CrownBadge() {
  return (
    <svg viewBox="0 0 20 18" className="h-[18px] w-5 shrink-0" aria-hidden>
      <path
        d="M3 18V16H17V18H3ZM3 14.5L1.725 6.475C1.69167 6.475 1.654 6.47934 1.612 6.488C1.57 6.49667 1.53267 6.50067 1.5 6.5C1.08334 6.5 0.729336 6.354 0.438002 6.062C0.146669 5.77 0.000668939 5.416 2.27273e-06 5C-0.000664394 4.584 0.145336 4.23 0.438002 3.938C0.730669 3.646 1.08467 3.5 1.5 3.5C1.91534 3.5 2.26967 3.646 2.563 3.938C2.85634 4.23 3.002 4.584 3 5C3 5.11667 2.98734 5.225 2.962 5.325C2.93667 5.425 2.90767 5.51667 2.875 5.6L6 7L9.125 2.725C8.94167 2.59167 8.79167 2.41667 8.675 2.2C8.55834 1.98334 8.5 1.75 8.5 1.5C8.5 1.08334 8.646 0.729002 8.938 0.437002C9.23 0.145002 9.584 -0.000664389 10 2.2779e-06C10.416 0.000668945 10.7703 0.146669 11.063 0.438002C11.3557 0.729336 11.5013 1.08334 11.5 1.5C11.5 1.75 11.4417 1.98334 11.325 2.2C11.2083 2.41667 11.0583 2.59167 10.875 2.725L14 7L17.125 5.6C17.0917 5.51667 17.0623 5.425 17.037 5.325C17.0117 5.225 16.9993 5.11667 17 5C17 4.58334 17.146 4.229 17.438 3.937C17.73 3.645 18.084 3.49934 18.5 3.5C18.916 3.50067 19.2703 3.64667 19.563 3.938C19.8557 4.22934 20.0013 4.58334 20 5C19.9987 5.41667 19.853 5.771 19.563 6.063C19.273 6.355 18.9187 6.50067 18.5 6.5C18.4667 6.5 18.4293 6.496 18.388 6.488C18.3467 6.48 18.309 6.47567 18.275 6.475L17 14.5H3Z"
        fill="#F8FAFC"
      />
    </svg>
  );
}

function TierBadgeIcon({ tier }: { tier: ReferralTier }) {
  if (tier.badge.startsWith("Level 2")) {
    return <ShieldBadge />;
  }

  if (tier.badge.startsWith("Level 3")) {
    return <CrownBadge />;
  }

  return null;
}

function TierCard({ tier }: { tier: ReferralTier }) {
  const theme = tierTheme[tier.accent];

  return (
    <motion.section
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={`rounded-[12px] border px-4 py-5 sm:px-5 ${theme.panel}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3 pr-0 sm:pr-4">
          <span
            className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-[16px] font-medium tracking-[-0.05em] ${theme.badge}`}
          >
            <TierBadgeIcon tier={tier} />
            {tier.badge}
          </span>
          <div>
            <h3 className="text-[18px] font-semibold tracking-[-0.05em] text-[#334155]">
              {tier.title}
            </h3>
            <p className="mt-1 max-w-[760px] text-[16px] leading-[1.35] tracking-[-0.05em] text-[#94A3B8]">
              {tier.description}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex h-10 w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] border px-4 text-[16px] font-medium tracking-[-0.05em] ${theme.status}`}
        >
          {tier.statusLabel}
        </span>
      </div>

      <div className="mt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#F8FAFC]">
            <div
              className={`h-full rounded-full ${theme.bar}`}
              style={{ width: `${tier.progressValue * 100}%` }}
            />
          </div>
          <p
            className={`text-right text-[16px] font-medium tracking-[-0.05em] ${theme.label}`}
          >
            {tier.progressLabel}
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tier.rewards.map((reward) => (
          <div
            key={reward.label}
            className="rounded-[6px] bg-[#F8FAFC] px-4 py-3"
          >
            <p className="text-[16px] tracking-[-0.05em] text-[#334155]">
              {reward.label}
            </p>
            <p className="mt-1 text-[18px] font-bold tracking-[-0.06em] text-[#334155]">
              {reward.value}
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

function mapReferralTier(
  tier: PatientReferralTier,
  currency?: string,
): ReferralTier {
  const accent =
    tier.level === 1 ? "blue" : tier.level === 2 ? "green" : "gold";
  const tierCurrency = tier.currency || currency;

  return {
    accent,
    badge: tier.badge,
    title: tier.title,
    description: tier.description,
    progressLabel: tier.progressLabel,
    progressValue: tier.progressValue,
    statusLabel: tier.active ? "Active" : "Locked",
    statusTone: tier.active ? "active" : "locked",
    rewards: [
      {
        label: "Patient signup",
        value: formatPatientMoney(
          tier.rewards.patientAmountCents,
          tierCurrency,
        ),
      },
      {
        label: "Professional signup",
        value: formatPatientMoney(
          tier.rewards.professionalAmountCents,
          tierCurrency,
        ),
      },
      {
        label: "Organization onboarded",
        value: formatPatientMoney(
          tier.rewards.organizationAmountCents,
          tierCurrency,
        ),
      },
      {
        label: "Unlock criteria",
        value:
          tier.threshold > 0
            ? `${tier.threshold} referrals`
            : "Verified account",
      },
    ],
  };
}

export function PatientReferralsPage() {
  const pathname = usePathname();
  const country = pathname.match(/^\/([a-z]{2})(?=\/)/i)?.[1]?.toUpperCase();
  const [copied, setCopied] = useState(false);
  const [summary, setSummary] = useState<PatientReferralSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadReferrals() {
      try {
        const response = await getPatientReferrals(country);
        if (isMounted) setSummary(response);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadReferrals();
    return () => {
      isMounted = false;
    };
  }, [country]);

  const liveReferralCode = summary?.referralCode || "Unavailable";
  const liveReferralLink = summary?.referralLink || "";
  const liveMetrics = useMemo(
    () =>
      summary
        ? [
            {
              label: "Total referrals",
              value: String(summary.totalReferred),
              note: "All referred users",
            },
            {
              label: "Organizations",
              value: String(summary.organizationReferrals),
              note: "Organization signups",
            },
            {
              label: "Professionals",
              value: String(summary.professionalReferrals),
              note: "Professional signups",
            },
            {
              label: "Patients",
              value: String(summary.patientReferrals),
              note: "Patient signups",
            },
          ]
        : [
            {
              label: "Total referrals",
              value: isLoading ? "-" : "0",
              note: "All referred users",
            },
            {
              label: "Organizations",
              value: isLoading ? "-" : "0",
              note: "Organization signups",
            },
            {
              label: "Professionals",
              value: isLoading ? "-" : "0",
              note: "Professional signups",
            },
            {
              label: "Patients",
              value: isLoading ? "-" : "0",
              note: "Patient signups",
            },
          ],
    [isLoading, summary],
  );

  const recentReferralRows = useMemo(
    () =>
      summary?.recentReferrals.map((record) => ({
        initials: record.name
          .split(" ")
          .map((part) => part[0])
          .join("")
          .slice(0, 2)
          .toUpperCase(),
        name: record.name,
        type: record.role,
        joined: new Date(record.joinedAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        earned: formatPatientMoney(record.amountCents, record.currency),
        status: referralStatusView(
          record.rewardStatus,
          record.status === "completed",
        ).label,
        statusTone: referralStatusView(
          record.rewardStatus,
          record.status === "completed",
        ).tone,
      })) ?? [],
    [summary],
  );
  const liveTiers = useMemo(
    () =>
      summary?.tiers?.length
        ? summary.tiers.map((tier) => mapReferralTier(tier, summary.currency))
        : [],
    [summary],
  );

  const handleCopyCode = async () => {
    if (!summary?.referralCode) {
      toast.error("Referral details are not available yet.");
      return;
    }

    try {
      await navigator.clipboard.writeText(liveReferralCode);
      setCopied(true);
      toast.success("Referral code copied");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy referral code");
    }
  };

  const handleShareLink = async () => {
    if (!liveReferralLink) {
      toast.error("Referral details are not available yet.");
      return;
    }

    try {
      if (navigator.share) {
        await navigator.share({
          title: "SwiftHelp referral link",
          text: "Join SwiftHelp with my referral link.",
          url: liveReferralLink,
        });
      } else {
        await navigator.clipboard.writeText(liveReferralLink);
        toast.success("Referral link copied");
      }
    } catch {
      toast.error("Unable to share referral link");
    }
  };

  return (
    <div className="mt-[8px] pb-8 xl:pb-10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <h1 className="text-[24px] font-semibold tracking-[-0.05em] text-[#334155]">
          Referrals
        </h1>
        <span className="inline-flex w-fit items-center rounded-[8px] bg-[#1565C0] px-4 py-2 text-[16px] font-medium tracking-[-0.05em] text-[#F8FAFC] shadow-[0_12px_24px_rgba(21,101,192,0.22)]">
          {summary?.tiers?.find((tier) => tier.active)?.badge ??
            (isLoading ? "Loading tier" : "No active tier")}
        </span>
      </div>

      <section className="relative mt-5 overflow-hidden rounded-[12px] bg-[linear-gradient(86.99deg,#1565C0_-24.97%,#0F172A_99.72%)] px-4 py-6 text-[#F8FAFC] shadow-[0_24px_48px_rgba(15,23,42,0.18)] sm:px-5 xl:min-h-[233px] xl:px-[24px] xl:py-[22px]">
        <div className="absolute right-[48px] top-[-50px] h-[166px] w-[152px] rounded-full bg-[rgba(17,75,127,0.45)]" />
        <div className="absolute right-[138px] top-[-28px] h-[166px] w-[152px] rounded-full bg-[rgba(17,75,127,0.45)]" />

        <div className="relative z-10 grid gap-8 xl:grid-cols-[minmax(0,493px)_1fr] xl:gap-10">
          <div className="min-w-0 pr-0 xl:pr-4">
            <h2 className="text-[18px] font-semibold tracking-[-0.07em]">
              Your referral code
            </h2>
            <p className="mt-3 max-w-[360px] text-[15px] leading-[1.2] tracking-[-0.07em] text-[#E2E8F0]">
              Share this code with other organizations, professionals, or
              patients. Rewards are credited according to your active referral
              tier.
            </p>

            <div className="mt-8 flex flex-col gap-3 xl:flex-row xl:items-center">
              <motion.div
                whileHover={{ y: -1 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="flex min-h-[48px] flex-1 items-center justify-between rounded-[12px] bg-[#E2E8F0] px-4 py-2 text-[#334155] sm:px-5"
              >
                <span className="text-[15px] font-semibold leading-[20px] tracking-[-0.07em] sm:text-[18px] sm:leading-normal">
                  {liveReferralCode}
                </span>
                <motion.button
                  type="button"
                  onClick={handleCopyCode}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex h-[34px] min-w-[88px] items-center justify-center rounded-[12px] border border-[#1565C0] px-3 text-[14px] font-medium leading-[16px] tracking-[-0.05em] text-[#1565C0] transition hover:bg-[#d9ebff] sm:min-w-[112px] sm:px-4 sm:text-[16px] sm:leading-normal"
                >
                  {copied ? "Copied" : "Copy code"}
                </motion.button>
              </motion.div>

              <motion.button
                type="button"
                onClick={handleShareLink}
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex h-[47px] items-center justify-center rounded-[12px] border border-[#F8FAFC] bg-[linear-gradient(180deg,#1E88E5_0%,#114B7F_72.12%)] px-6 text-[16px] font-medium tracking-[-0.05em] text-[#E3F2FD] transition hover:brightness-110"
              >
                Share link
              </motion.button>
            </div>
          </div>

          <div className="relative z-10 flex min-w-0 flex-col items-start gap-3 pr-0 xl:items-end xl:pt-3 xl:pr-2">
            <p className="text-[18px] font-semibold tracking-[-0.07em]">
              Total Earnings
            </p>
            <p className="text-[40px] font-semibold leading-[1.1] tracking-[-0.07em]">
              {formatPatientMoney(summary?.totalEarned ?? 0, summary?.currency)}
            </p>
            <p className="text-[16px] tracking-[-0.07em] text-[#AF8D11]">
              Pending:{" "}
              {formatPatientMoney(
                summary?.pendingBalance ?? 0,
                summary?.currency,
              )}
            </p>
            {summary?.otherCurrencyRewards ? (
              <p className="max-w-[260px] text-[13px] leading-[18px] tracking-[-0.05em] text-[#E3F2FD]/80 xl:text-right">
                {summary.otherCurrencyRewards === 1
                  ? "1 more referral earned in another currency, shown separately."
                  : `${summary.otherCurrencyRewards} more referrals earned in another currency, shown separately.`}
              </p>
            ) : null}
            <motion.div
              whileHover={{ y: -1 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <Link
                href="/patient-platform/referrals/withdraw"
                className="mt-1 inline-flex h-9 items-center justify-center rounded-[12px] border border-[#F8FAFC] px-5 text-[16px] font-medium tracking-[-0.05em] text-[#E3F2FD] transition hover:bg-white/10"
              >
                Withdraw Earnings
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {liveMetrics.map((metric) => (
          <motion.div
            key={metric.label}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="rounded-[6px] bg-[#F8FAFC] px-5 py-[14px] shadow-[0_8px_20px_rgba(148,163,184,0.08)] sm:px-[27px]"
          >
            <p className="text-[20px] font-semibold leading-6 tracking-[-0.07em] text-[#0F172A]">
              {metric.value}
            </p>
            <p className="mt-2 text-[15px] tracking-[-0.07em] text-[#0F172A]">
              {metric.label}
            </p>
            <p className="mt-1 text-[12px] tracking-[-0.07em] text-[#1565C0]">
              {metric.note}
            </p>
          </motion.div>
        ))}
      </section>

      <section className="mt-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-[18px] font-semibold tracking-[-0.07em] text-[#334155]">
            Your partner Level
          </h2>
          <p className="text-[18px] tracking-[-0.07em] text-[#94A3B8]">
            Progress to unlock higher tiers
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {liveTiers.map((tier) => (
            <TierCard key={tier.title} tier={tier} />
          ))}
          {!isLoading && liveTiers.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#94A3B8] px-5 py-8 text-center text-[16px] text-[#94A3B8]">
              Referral tiers are not available.
            </div>
          ) : null}
        </div>
      </section>

      <section className="mt-4 overflow-hidden rounded-[12px] bg-[#F8FAFC] shadow-[0_10px_24px_rgba(148,163,184,0.08)]">
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="text-[18px] font-medium tracking-[-0.05em] text-[#334155]">
            Recent referrals
          </h2>
          <Link
            href="/patient-platform/referrals/people"
            className="text-[18px] font-semibold tracking-[-0.07em] text-[#1565C0]"
          >
            view all
          </Link>
        </div>

        <div className="hidden border-b border-[#E2E8F0] px-6 py-4 text-[16px] font-light tracking-[-0.07em] text-[#334155] md:grid md:grid-cols-[2.1fr_1.2fr_1.5fr_1.2fr_1fr]">
          <span>Name</span>
          <span>Type</span>
          <span>Joined</span>
          <span>Earned</span>
          <span>Status</span>
        </div>

        <div>
          {recentReferralRows.map((record) => (
            <div
              key={`${record.name}-${record.joined}`}
              className="border-b border-[#E2E8F0] px-6 py-4 md:grid md:grid-cols-[2.1fr_1.2fr_1.5fr_1.2fr_1fr] md:items-center"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-full bg-[#E3F2FD] text-[11px] font-semibold tracking-[-0.05em] text-[#1565C0]">
                  {record.initials}
                </span>
                <span className="text-[15px] tracking-[-0.07em] text-[#94A3B8]">
                  {record.name}
                </span>
              </div>
              <div className="mt-3 text-[16px] font-light tracking-[-0.07em] text-[#94A3B8] md:mt-0">
                {record.type}
              </div>
              <div className="mt-1 text-[16px] font-light tracking-[-0.07em] text-[#94A3B8] md:mt-0">
                {record.joined}
              </div>
              <div className="mt-1 text-[16px] font-light tracking-[-0.07em] text-[#94A3B8] md:mt-0">
                {record.earned}
              </div>
              <div
                className={`mt-2 text-[16px] tracking-[-0.07em] md:mt-0 ${REFERRAL_STATUS_TEXT_CLASSES[record.statusTone]}`}
              >
                {record.status}
              </div>
            </div>
          ))}
          {!isLoading && recentReferralRows.length === 0 ? (
            <p className="px-6 py-8 text-center text-[16px] tracking-[-0.05em] text-[#94A3B8]">
              No referrals yet.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
