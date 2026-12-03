"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  formatOrganizationMoney,
  getOrganizationReferrals,
  type OrganizationReferralRecord,
} from "@/services/organizationApi";
import { useOrganisationPlatformShell } from "../../components/OrganisationPlatformShell";
import {
  REFERRAL_STATUS_PILL_CLASSES,
  REFERRAL_STATUS_TEXT_CLASSES,
  referralStatusView,
} from "@/services/referralStatus";

type FilterKey = "All" | "patient" | "professional" | "organization";

const filters: { key: FilterKey; label: string }[] = [
  { key: "All", label: "All" },
  { key: "patient", label: "Patients" },
  { key: "professional", label: "Professionals" },
  { key: "organization", label: "Organizations" },
];

function cardView(referral: OrganizationReferralRecord) {
  return referralStatusView(
    referral.rewardStatus,
    referral.status === "completed",
  );
}

function ReferralTableRow({ referral }: { referral: OrganizationReferralRecord }) {
  const view = referralStatusView(
    referral.rewardStatus,
    referral.status === "completed",
  );
  return (
    <div className="grid gap-3 border-b border-[#E2E8F0] px-8 py-5 md:grid-cols-[2.2fr_1.4fr_1.5fr_1.2fr_1fr] md:items-center">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#E3F2FD] text-[13px] font-semibold tracking-[-0.05em] text-[#1565C0]">
          {referral.initials}
        </span>
        <span className="text-[15px] font-normal leading-[18px] tracking-[-0.07em] text-[#94A3B8]">
          {referral.name}
        </span>
      </div>
      <div className="text-[16px] font-light leading-[26px] tracking-[-0.07em] text-[#94A3B8]">
        {referral.type}
      </div>
      <div className="text-[16px] font-light leading-[26px] tracking-[-0.07em] text-[#94A3B8]">
        {new Date(referral.joinedAt).toLocaleDateString()}
      </div>
      <div className="text-[16px] font-light leading-[26px] tracking-[-0.07em] text-[#94A3B8]">
        {formatOrganizationMoney(referral.amountCents, referral.currency)}
      </div>
      <div
        className={`text-[16px] font-normal leading-[26px] tracking-[-0.07em] ${REFERRAL_STATUS_TEXT_CLASSES[view.tone]}`}
      >
        {view.label}
      </div>
    </div>
  );
}

export function OrganisationReferralPeoplePage() {
  const { searchText } = useOrganisationPlatformShell();
  const [activeFilter, setActiveFilter] = useState<FilterKey>("All");
  const [records, setRecords] = useState<OrganizationReferralRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    getOrganizationReferrals()
      .then((response) => {
        if (mounted) setRecords(response.records);
      })
      .catch((error) => {
        toast.error(
          error instanceof Error ? error.message : "Unable to load referrals.",
        );
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filteredRecords = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    const sourceRecords =
      activeFilter === "All"
        ? records
        : records.filter((record) => record.type === activeFilter);

    if (!query) {
      return sourceRecords;
    }

    return sourceRecords.filter((record) =>
      [record.name, record.type, record.email, record.status]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [activeFilter, records, searchText]);

  return (
    <section className="mt-[12px] pb-8 xl:pb-10">
      <h1 className="text-[22px] font-medium leading-[30px] tracking-[-0.05em] text-[#334155] sm:text-[24px] sm:leading-[42px]">
        Recent Referrals
      </h1>

      <div className="mt-2 flex flex-wrap items-end gap-x-5 gap-y-2 sm:gap-x-8 sm:gap-y-3">
        {filters.map((filter) => {
          const active = activeFilter === filter.key;

          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => setActiveFilter(filter.key)}
              className={`relative pb-3 text-[15px] font-medium leading-[18px] tracking-[-0.04em] transition sm:pb-4 sm:text-[18px] sm:leading-[19px] sm:tracking-[-0.05em] ${
                active ? "text-[#1565C0]" : "text-[#94A3B8]"
              }`}
            >
              {filter.label}
              {active ? (
                <span className="absolute bottom-0 left-1/2 h-1 w-[46px] -translate-x-1/2 rounded-[24px] bg-[#1565C0] sm:h-[6px] sm:w-[61px]" />
              ) : null}
            </button>
          );
        })}
      </div>

      <section className="mt-6 overflow-hidden rounded-[12px] bg-[#F8FAFC] sm:mt-8">
        <div className="hidden border-b border-[#E2E8F0] px-8 py-7 text-[16px] font-light leading-[26px] tracking-[-0.07em] text-[#334155] md:grid md:grid-cols-[2.2fr_1.4fr_1.5fr_1.2fr_1fr]">
          <span>Nme</span>
          <span>Type</span>
          <span>Joined</span>
          <span>Earned</span>
          <span>Status</span>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="flex h-[260px] items-center justify-center px-6 text-center text-[15px] tracking-[-0.05em] text-[#94A3B8]">
            No referrals match the current filter.
          </div>
        ) : (
          <>
            <div className="hidden max-h-[640px] overflow-y-auto md:block [scrollbar-color:#1565C0_#DCEAF8] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-[#DCEAF8] [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1565C0]">
      {filteredRecords.map((referral) => (
                <ReferralTableRow key={referral.id} referral={referral} />
              ))}
            </div>

            <div className="space-y-3 p-3 md:hidden">
              {filteredRecords.map((referral) => (
                <div key={referral.id} className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E3F2FD] text-[12px] font-semibold tracking-[-0.05em] text-[#1565C0]">
                        {referral.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-[18px] text-[#334155]">{referral.name}</p>
                        <p className="text-[12px] leading-[16px] text-[#94A3B8]">{referral.type}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium leading-[14px] ${REFERRAL_STATUS_PILL_CLASSES[cardView(referral).tone]}`}
                    >
                      {cardView(referral).label}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F1F5F9] pt-3">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#94A3B8]">Joined</p>
                      <p className="mt-1 text-[12px] leading-[17px] text-[#475569]">{new Date(referral.joinedAt).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-[0.04em] text-[#94A3B8]">Earned</p>
                      <p className="mt-1 text-[12px] leading-[17px] text-[#475569]">{formatOrganizationMoney(referral.amountCents, referral.currency)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </section>
  );
}
