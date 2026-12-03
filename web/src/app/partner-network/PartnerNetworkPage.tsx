"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { containerClass } from "../landing/classes";
import { getProfile, platformPathForRole, type BackendRole } from "@/services/authApi";

/**
 * The Partner Network, explained to the people who might join it.
 *
 * It used to be described only on the pricing page, in the language of a
 * pitch deck - "investor-friendly growth", "platform placement", "fraud
 * scoring". This says what somebody taking part actually does, what they have
 * to be, and what they get.
 *
 * Nothing here quotes a reward amount. Rates are set per region and per tier
 * and an administrator can change them, so the amounts belong in the
 * Referrals section of an account, where they are read from the live
 * configuration, not written into a marketing page.
 */

const steps = [
  {
    title: "Share your code",
    body: "Every Swift HELP account has a referral code and a link. You will find both in the Referrals section of your dashboard, ready to send or post.",
  },
  {
    title: "They join, and then they qualify",
    body: "Signing up records the referral against your code. It does not earn anything on its own. A reward begins to build only once the person or organisation you invited meets the applicable eligibility, qualifying activity and reward requirements - which means real, paid and settled activity on Swift HELP.",
  },
  {
    title: "Any reward builds as they use Swift HELP",
    body: "A qualified referral appears in your Referrals list with what it has earned so far, in your own currency. The figure rises as they use Swift HELP and can fall if something they paid for is refunded.",
  },
  {
    title: "Withdraw an available balance",
    body: "Earned rewards are held for a short period after the activity that funded them settles, and then build an available balance, withdrawn to the payout details your account already uses and subject to the applicable withdrawal conditions.",
  },
];

const whoCanJoin = [
  {
    title: "Patients",
    body: "Anyone with a Swift HELP patient account. Invite friends, family, professionals you rate, or a practice you would like to see on Swift HELP.",
  },
  {
    title: "Healthcare professionals",
    body: "Verified professionals can invite colleagues and the organisations they work with, alongside taking bookings as usual.",
  },
  {
    title: "Organisations",
    body: "Care organisations can invite the professionals they work with and other facilities in their group.",
  },
];

/**
 * What each kind of referral has to do before anything is earned.
 *
 * Spelled out per category rather than left as "qualifying activity",
 * because the whole point of the rule is that it is not signing up, and a
 * phrase nobody can check is indistinguishable from the old promise.
 */
const qualifyingActivity = [
  {
    title: "A patient you invite",
    body: "They complete account verification, then book and complete a genuine paid consultation that is financially settled.",
  },
  {
    title: "A professional you invite",
    body: "They complete identity and professional verification, are approved to practise on Swift HELP, and then complete a first genuine paid consultation or staffing shift that is financially settled.",
  },
  {
    title: "An organisation you invite",
    body: "They complete organisation verification and approval, activate a paid subscription, and then complete and pay for a first staffing transaction that is financially settled.",
  },
];

const rewardFacts = [
  {
    title: "The figures are maximums",
    body: "Every rate you see is the most a referral of that kind can earn, not a payment you are owed. What it actually earns depends on the activity that referral generates, and it is shown against the referral in your dashboard as it builds.",
  },
  {
    title: "Three tiers",
    body: "Everyone starts at the first tier. Reaching the number of completed referrals shown in your dashboard unlocks the next one, and the reward for each new referral rises with it.",
  },
  {
    title: "Different referrals, different rewards",
    body: "Inviting a patient, a professional and an organisation are rewarded at separate rates, because they take different amounts of effort.",
  },
  {
    title: "Priced for where you are",
    body: "Rewards are set per region and shown in your own currency, so a partner in Nigeria is not quoted a figure meant for the United Kingdom.",
  },
  {
    title: "Checked before they are paid",
    body: "Referrals are checked for duplicate and self-referral before a reward is credited, so the people doing the real work are not competing with made-up signups.",
  },
];

const rules = [
  "Invite people who would genuinely benefit. Referring yourself, or creating accounts to refer, earns nothing and can close your partner access.",
  "Describe Swift HELP accurately. Do not promise clinical outcomes, and do not present Swift HELP as a replacement for emergency care.",
  "Do not send unsolicited bulk messages, and follow the rules of any platform you post on.",
  "A reward is earned once per qualifying referral. A referral that is reversed or refunded can be reversed too.",
  "Rates shown are maximum potential rewards, not guaranteed payments. What a referral earns depends on the qualifying activity it generates.",
  "A referral has a qualifying period that runs from the day it registers. Anything the rate has not earned by the end of it does not carry over.",
  "Rewards come from referring customers who use Swift HELP. Recruiting other partners earns nothing on its own.",
  "Reward rates can change. The rate shown in your dashboard when a referral qualifies is the rate it earns.",
  "Rewards, tier progression and withdrawals follow the Partner Network terms and the applicable withdrawal conditions.",
];

export function PartnerNetworkPage() {
  const [role, setRole] = useState<BackendRole | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Quiet: this is a public page asking whether anybody is signed in.
    // A 401 is the answer, not a failure, and must not redirect the visitor.
    getProfile({ quiet: true })
      .then((profile) => {
        if (cancelled) return;
        const value =
          profile && typeof profile === "object" && "role" in profile
            ? (profile as { role?: unknown }).role
            : null;
        setRole(typeof value === "string" ? (value as BackendRole) : null);
      })
      .catch(() => {
        // Signed out. The public invitation below is the right one.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const primaryHref = role
    ? `${platformPathForRole(role)}/referrals`
    : "/get-started/create-account?role=patient";
  const primaryLabel = role ? "Open your Referrals dashboard" : "Create an account to start";

  return (
    <main className="bg-white text-slate-900">
      <section className="bg-[#e3f2fd] pb-[90px] pt-[35px] max-[767px]:pb-14 max-[767px]:pt-5">
        <div className={containerClass}>
          <div className="grid items-center gap-10 px-6 max-[767px]:px-2 lg:grid-cols-[minmax(0,1fr)_390px]">
            <div className="min-w-0">
              <p className="m-0 text-[24px] font-light leading-7 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:text-[16px] max-[767px]:leading-5">
                Swift HELP Partner Network
              </p>
              <h1 className="m-0 mt-5 max-w-[830px] text-[56px] font-semibold leading-[60px] tracking-[-0.05em] text-[#1e1e1e] max-[767px]:mt-3 max-[767px]:text-[34px] max-[767px]:leading-9">
                Help someone find care. Earn something for it.
              </h1>
              <p className="mt-6 max-w-[760px] text-[24px] font-light leading-8 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:mt-4 max-[767px]:text-[16px] max-[767px]:leading-6">
                Invite people and organisations who could benefit from Swift
                HELP. Earn rewards when your referrals meet the applicable
                eligibility, qualifying activity and reward requirements.
                Track your referrals, progress and available rewards directly
                from your account.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={primaryHref}
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[45px] bg-[linear-gradient(180deg,#1565c0_0%,#0d3f6e_72.12%)] px-6 text-[17px] font-medium tracking-[-0.05em] text-white transition hover:brightness-110"
                >
                  {primaryLabel}
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[45px] border border-[#1565c0] bg-white px-6 text-[17px] font-medium tracking-[-0.05em] text-[#1565c0] transition hover:bg-white/70"
                >
                  See Swift HELP pricing
                </Link>
              </div>
            </div>

            <aside className="rounded-[8px] border border-white/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,136,229,0.13)]">
              <p className="text-[18px] font-semibold leading-6 tracking-[-0.05em] text-[#1565c0]">
                At a glance
              </p>
              <div className="mt-5 space-y-4">
                {[
                  ["Free to join", "No application and no joining fee."],
                  ["Open to every account", "Patients, professionals and organisations alike."],
                  ["Rewards on qualifying activity", "A referral earns when it meets the applicable eligibility, qualifying activity and reward requirements, not when it is sent."],
                  ["Maximums, not promises", "Every rate shown is the most a referral of that kind can earn."],
                  ["Withdrawals", "Withdrawals are subject to the applicable withdrawal conditions."],
                ].map(([label, text]) => (
                  <div key={label} className="border-l-4 border-[#1e88e5] pl-4">
                    <p className="font-semibold tracking-[-0.05em] text-slate-950">{label}</p>
                    <p className="mt-1 text-[14px] leading-5 tracking-[-0.05em] text-slate-700">{text}</p>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              How it works
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <article
                  key={step.title}
                  className="flex h-full min-w-0 flex-col rounded-[8px] border border-[#dbeafe] bg-white p-6 shadow-[0_18px_55px_rgba(30,136,229,0.10)]"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#e3f2fd] text-[15px] font-semibold text-[#1565c0]">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-[20px] font-semibold leading-7 tracking-[-0.05em] text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                    {step.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f4fbff] py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              Who can take part
            </h2>
            <p className="mt-3 max-w-[760px] text-[18px] font-light leading-7 tracking-[-0.05em] text-slate-700">
              Anybody with a Swift HELP account, in any country Swift HELP
              operates in. You need a verified account and payout details to
              withdraw an available balance, and withdrawals are subject to the
              applicable withdrawal conditions.
            </p>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {whoCanJoin.map((item) => (
                <article
                  key={item.title}
                  className="flex h-full min-w-0 flex-col rounded-[8px] border border-[#dbeafe] bg-white p-6 shadow-sm"
                >
                  <h3 className="text-[22px] font-semibold leading-7 tracking-[-0.05em] text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              What counts as qualifying activity
            </h2>
            <p className="mt-3 max-w-[760px] text-[18px] font-light leading-7 tracking-[-0.05em] text-slate-700">
              Registering through your link records the referral against your
              code. It does not earn anything on its own. This is what each
              kind of referral has to do before a reward begins to build.
            </p>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {qualifyingActivity.map((item) => (
                <article
                  key={item.title}
                  className="flex h-full min-w-0 flex-col rounded-[8px] border border-[#dbeafe] bg-white p-6 shadow-sm"
                >
                  <h3 className="text-[22px] font-semibold leading-7 tracking-[-0.05em] text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              What you earn
            </h2>
            <p className="mt-3 max-w-[760px] text-[18px] font-light leading-7 tracking-[-0.05em] text-slate-700">
              Reward amounts are set for your region and your tier, and are
              shown in your Referrals dashboard in your own currency. They are
              read from the live settings rather than printed here, so the
              amounts you see are the ones that apply to your account.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {rewardFacts.map((item) => (
                <article
                  key={item.title}
                  className="flex h-full min-w-0 flex-col rounded-[8px] border border-[#dbeafe] bg-white p-6 shadow-sm"
                >
                  <h3 className="text-[22px] font-semibold leading-7 tracking-[-0.05em] text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                    {item.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#e3f2fd] py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              The rules, in plain terms
            </h2>
            <div className="mt-8 grid gap-4">
              {rules.map((rule) => (
                <div
                  key={rule}
                  className="flex min-w-0 items-start gap-3 rounded-[8px] bg-white p-5 shadow-[0_12px_35px_rgba(30,136,229,0.08)]"
                >
                  <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3f2fd] text-[13px] font-semibold text-[#1565c0]">
                    +
                  </span>
                  <p className="min-w-0 text-[16px] font-light leading-6 tracking-[-0.05em] text-slate-800">
                    {rule}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-10">
              <Link
                href={primaryHref}
                className="inline-flex min-h-[54px] items-center justify-center rounded-[45px] bg-[linear-gradient(180deg,#1565c0_0%,#0d3f6e_72.12%)] px-6 text-[17px] font-medium tracking-[-0.05em] text-white transition hover:brightness-110"
              >
                {primaryLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
