"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { containerClass } from "../landing/classes";
import { getProfile, platformPathForRole, type BackendRole } from "@/services/authApi";
import { getPublicPricing, type PublicPricing, type PublicPricingPlan } from "@/services/pricingApi";
import {
  getProfessionalSubscription,
  type ProfessionalSubscriptionOverview,
} from "@/services/professionalApi";

type Audience = "patients" | "professionals" | "organizations";

type PricingPlan = {
  /** Matches the plan to the row the backend prices, where there is one. */
  planCode?: string;
  name: string;
  /** Used only until the real price arrives, and only where it is right. */
  price: string;
  /** Countries this written price is true for. Empty means every country. */
  priceCountries?: string[];
  /**
   * The plan costs nothing. Its price is written as zero in the currency the
   * visitor would otherwise be billed in, rather than as the word "Free",
   * which told a visitor nothing the plan name did not already say.
   */
  freeOfCharge?: boolean;
  /** Shown instead of a price where no price is published for the country. */
  priceUnavailable?: string;
  description: string;
  features: string[];
  highlights?: string[];
  cta: string;
  href: string;
  featured?: boolean;
  /**
   * What the badge on a featured card says.
   *
   * It used to say "Most relevant" on every featured plan, which was a claim
   * about the reader rather than the plan: Pro is not the most relevant plan
   * for a professional who has not yet seen a patient, and Growth is not the
   * most relevant plan for a small clinic. Each card now says who it suits.
   */
  badge?: string;
};

const audienceLabels: Record<Audience, string> = {
  patients: "Patients",
  professionals: "Professionals",
  organizations: "Organisations",
};

const SUBSCRIPTION_SETTINGS = "/professional-platform/settings?tab=subscription";

/**
 * Where each role manages its own plan. A signed-in visitor reading the plans
 * for their own audience belongs here rather than back at registration.
 */
const PLAN_SETTINGS: Partial<Record<BackendRole, string>> = {
  professional: SUBSCRIPTION_SETTINGS,
  organization: "/organisation-platform/settings?tab=Subscription",
  patient: "/patient-platform/settings?tab=billing",
};

/** The audience whose plans a role actually buys. */
const AUDIENCE_FOR_ROLE: Partial<Record<BackendRole, Audience>> = {
  professional: "professionals",
  organization: "organizations",
  patient: "patients",
};

/**
 * The written page, used where the backend publishes no price for a plan in
 * the country being viewed.
 *
 * Prices here are a last resort, not the source of truth: anything the
 * backend prices overwrites them. Each written price records the countries it
 * is actually true for, because quoting a pound figure to a visitor who would
 * be charged in naira is the fault this replaces.
 */
const pricingPlans: Record<Audience, PricingPlan[]> = {
  patients: [
    {
      name: "Free Account",
      price: "Free",
      freeOfCharge: true,
      // The wording the business approved for patient pricing, used as it was
      // written. "Core access for people who want basic digital healthcare
      // support" said less in more words and never mentioned the two things a
      // patient wants to know.
      description: "Free to join. Pay only when you book care.",
      features: [
        "Basic AI symptom checker - informational guidance, not a diagnosis",
        "Browse healthcare professionals",
        "View professional availability",
        "Secure patient account",
      ],
      cta: "Get started free",
      href: "/get-started/create-account?role=patient",
    },
    {
      name: "Pay as you go",
      price: "No subscription",
      description: "Book care only when you need it, at a price you see before you pay.",
      features: [
        "The professional sets their consultation price",
        "The specialist sets their specialist price",
        "The provider sets their home care price",
        "Unused time on eligible time-based consultations is refunded in accordance with our consultation and refund policy",
      ],
      highlights: [
        "Pay only when you need care",
        "The full price is shown before checkout",
      ],
      cta: "Book a consultation",
      href: "/patient-platform/appointments/book",
      featured: true,
      badge: "Free to join",
    },
    // The Premium patient plan is not on sale. It was advertised here at a
    // price that existed in no plan on the system, and none of the benefits
    // it described - higher AI allowances, priority booking, a consultation
    // discount - was gated on holding it. It returns when those are built and
    // enforced by entitlement, and priced for each country.
  ],
  professionals: [
    {
      planCode: "professional_starter",
      name: "Starter",
      price: "Free",
      freeOfCharge: true,
      description:
        "Everything you need to start receiving bookings and earning on Swift HELP.",
      features: [
        "Commission on the final chargeable consultation amount",
        "Professional profile visible in eligible patient searches",
        "Appointment booking and scheduling",
        "Secure professional payouts",
        "Consultation earnings and transaction history",
      ],
      cta: "Join as a Professional",
      href: "/get-started/create-account?role=professional",
    },
    {
      planCode: "professional_pro",
      name: "Pro",
      price: "£29/month",
      priceCountries: ["GB"],
      priceUnavailable: "See your plan options",
      description:
        "Designed for healthcare professionals looking to grow their practice, reduce consultation commission and enhance their visibility within clinically suitable patient search results.",
      features: [
        "A lower commission on the final chargeable consultation amount",
        // Not "listed above Starter professionals". Search ranks the better
        // clinical match first and lets Pro decide the order only among
        // professionals who matched equally well.
        "Enhanced visibility among equally clinically suitable professionals, clearly labelled as Promoted",
        "Repeat patient, cancellation rate and busiest times analytics",
        "Earnings trends over the last six months",
        "Everything in Starter",
      ],
      cta: "Join and start on Pro",
      href: "/get-started/create-account?role=professional&plan=pro",
      featured: true,
      badge: "For growing practices",
    },
  ],
  organizations: [
    {
      planCode: "organization_starter",
      name: "Starter",
      price: "£99/month",
      priceCountries: ["GB"],
      priceUnavailable: "See your plan options",
      description:
        "For a single facility posting shifts and settling its staffing costs weekly.",
      features: [
        "A staffing service fee, charged only on shifts actually worked",
        "Shift posting and management",
        "Shifts offered only to verified healthcare professionals",
        "Applicant management",
        "Staffing dashboard",
        "Shift tracking from accepted to completed",
        "Weekly staffing settlement, with no wallet to preload",
        "Single-facility support",
      ],
      cta: "Start hiring",
      href: "/get-started/create-account?role=organisation&plan=starter",
    },
    {
      planCode: "organization_growth",
      name: "Growth",
      price: "£299/month",
      priceCountries: ["GB"],
      priceUnavailable: "See your plan options",
      description:
        "Designed for growing healthcare organisations that require regular staffing support and want to reduce their staffing service costs through a lower commission rate.",
      // Priority staff matching, a workforce dashboard, an AI operational
      // assistant and an admin seat allowance were all advertised here and
      // none of them exists in the platform. What a Growth plan actually
      // changes is the staffing fee and the weekly credit limit.
      features: [
        "A lower staffing service fee than Starter",
        "Everything in Starter",
        "The saving grows with the number of shifts you fill",
        "A higher weekly shift credit limit for regular staffing",
      ],
      cta: "Upgrade to Growth",
      href: "/get-started/create-account?role=organisation&plan=growth",
      featured: true,
      badge: "Best for high-volume staffing",
    },
    {
      name: "Enterprise",
      price: "Custom pricing",
      description:
        "For multi-location healthcare groups. Scoped, quoted and built for your organisation under contract.",
      // None of these is a switch that flips on when an Enterprise plan is
      // bought - there is no multi-location model, no API programme and no
      // seat allowance in the platform today. They are written as what a
      // contract can cover rather than as what the plan includes, which is
      // the distinction the acceptance review asked for.
      features: [
        "Multi-location support",
        "Advanced analytics",
        "AI workflow support",
        "API integrations",
        "Dedicated account management",
        "Custom workflows",
        "Admin seats sized to need",
      ],
      // The original specification quotes GBP 500 to GBP 5,000 for setup. It
      // is written as a quote rather than a range because there is no
      // equivalent figure for Nigeria, and a pound range on a naira page is
      // the fault this page was just corrected for.
      highlights: [
        "These are capabilities a contract can cover, not features switched on at checkout. What your organisation gets is agreed in scoping.",
        "Setup and onboarding quoted for your organisation",
      ],
      cta: "Book a demo",
      href: "/#contact",
    },
  ],
};

const trustItems = [
  "Secure payments",
  "Verified professionals",
  "Designed to support healthcare compliance requirements",
  "Scalable for individuals and organisations",
];

const faqs = [
  {
    question: "What does Swift HELP charge for?",
    answer:
      "Three things, all shown before you pay: a monthly plan for professionals and organisations who want one, a commission on the final chargeable amount of each consultation, and a service fee on staffing shifts filled for organisations. Patients pay only for the care they book.",
  },
  {
    question: "Do patients need a subscription?",
    answer:
      "No, and there is no patient plan to buy at the moment. Patients keep a free account and pay for each consultation, at the price shown before checkout.",
  },
  {
    question: "How are professionals paid?",
    answer: [
      "Professional earnings are calculated after a consultation is completed and financially settled, less the applicable platform commission. Available earnings are paid according to the applicable payout schedule.",
      "Your transaction history provides a complete breakdown of the original payment, chargeable amount, refunds, commission and net earnings.",
    ],
  },
  {
    question: "What happens to time we do not use?",
    answer:
      "Unused time on eligible time-based consultations is refunded in accordance with our consultation and refund policy. Where it applies, the patient is charged only for the time used, and commission is worked out on that final chargeable amount rather than on the original booking.",
  },
  {
    question: "Does paying for Pro put a professional ahead of a better match?",
    answer: [
      "No. Specialisation, consultation type, location and verification decide who is shown at all, and how closely each professional matches what you searched for decides the order they are shown in.",
      "A Pro subscription settles the order only among professionals who matched equally well, and those listings are labelled Promoted. It cannot move a less suitable professional above a more suitable one.",
    ],
  },
  {
    question: "Are there hidden fees?",
    answer:
      "No. Consultation prices, plan prices and commission rates are shown in full before checkout, and every settled consultation keeps the rate it was charged at.",
  },
  {
    question: "How does weekly staffing settlement work for organisations?",
    answer: [
      "Each billing week runs Monday to Sunday. Shifts your organisation completed in a week are gathered into one invoice for that week, covering the pay for the slots actually worked plus the staffing service fee on those slots.",
      "Where a payment method is on file the invoice is charged automatically. Your staffing costs, service fees and any outstanding balance are listed separately from your subscription, so the two are never mixed up.",
    ],
  },
  {
    question: "Do organisations need to fund a wallet before posting shifts?",
    answer:
      "No. There is nothing to preload. Each plan carries a weekly shift credit limit, and shifts are posted against it and settled in the following week's invoice. Posting is only blocked where a shift would take you past that limit, or where a previous week's invoice is still unpaid after its grace period.",
  },
  {
    question: "When is the staffing service fee charged?",
    answer:
      "On the weekly invoice, and only for shifts actually worked. The fee follows the slots that were completed, so a shift that was half filled carries half the fee and a shift nobody worked carries none. Cancelling a shift releases the credit it had reserved.",
  },
  {
    question: "What happens when a professional does not work a shift?",
    answer:
      "A professional who declines an offer never takes the slot, and it stays open for someone else. Where an accepted shift is not worked it is recorded as missed, the slot reopens and the shift returns to open or partly filled. Either way your organisation is billed only for the slots actually worked.",
  },
  {
    question: "Can an organisation change plan?",
    answer:
      "Yes, from your subscription settings. An upgrade is charged for the part of the current period that remains and takes effect immediately, including the lower staffing fee and the higher credit limit. A downgrade is recorded and applied when the period you have already paid for ends, so nothing you have paid for is lost.",
  },
  {
    question: "Are plan prices inclusive of applicable taxes?",
    answer:
      "Yes. Swift HELP advertises tax-inclusive prices, so nothing is added at checkout. Where a tax applies in your country and Swift HELP is registered to charge it, it is shown as part of the price on your invoice rather than added on top of it.",
  },
  {
    question: "How are healthcare professionals verified?",
    answer: [
      "Every professional uploads their registration and identity documents, which Swift HELP reviews before approving the account.",
      "Only an approved professional appears in patient search, and only an approved professional is shown a shift offer or can accept one. The organisation staffing directory shows every professional with their verification status, so you can see where somebody has got to.",
    ],
  },
];

function Mark() {
  return (
    <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#e3f2fd] text-[13px] font-semibold text-[#1565c0]">
      +
    </span>
  );
}

/**
 * The country whose prices this visitor should see.
 *
 * The public site is country-prefixed - /uk/pricing, /ng/pricing - and the
 * prefix is rewritten away before the route renders, so it is read from the
 * address bar rather than from the router. `uk` in a path is `GB` in the data.
 */
function readCountry(): string {
  if (typeof window === "undefined") return "GB";
  const segment = window.location.pathname.split("/").filter(Boolean)[0] ?? "";
  if (/^[a-z]{2}$/i.test(segment)) {
    return segment.toUpperCase() === "UK" ? "GB" : segment.toUpperCase();
  }
  const cookie = document.cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith("swifthelp_country="))
    ?.split("=")[1];
  if (!cookie) return "GB";
  return cookie.toUpperCase() === "UK" ? "GB" : cookie.toUpperCase();
}

/**
 * The currency a visitor in this country would be billed in.
 *
 * Taken from whatever the backend publishes for the country, because that is
 * the currency checkout will actually charge in. The map is only for the case
 * where the pricing call has not answered yet or has failed.
 */
const CURRENCY_BY_COUNTRY: Record<string, string> = {
  GB: "GBP",
  NG: "NGN",
};

function currencyForCountry(country: string, pricing: PublicPricing | null) {
  const published =
    pricing?.professionals[0]?.currency ??
    pricing?.organizations[0]?.currency ??
    pricing?.patients[0]?.currency;
  return published ?? CURRENCY_BY_COUNTRY[country] ?? "GBP";
}

/**
 * An amount in the currency it will actually be charged in.
 *
 * `narrowSymbol` is what puts a naira sign on the Nigerian page. The default
 * display gives en-GB a bare "NGN 75,000" while writing "£75,000" for the
 * same figure in pounds, which reads to a Nigerian visitor as the less
 * finished of the two pages. It is requested first and the plain symbol is
 * the fallback, because an engine old enough not to know the option throws
 * rather than ignoring it.
 */
function formatCurrency(major: number, currency: string) {
  const options: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  };
  try {
    return new Intl.NumberFormat("en-GB", {
      ...options,
      currencyDisplay: "narrowSymbol",
    }).format(major);
  } catch {
    try {
      return new Intl.NumberFormat("en-GB", options).format(major);
    } catch {
      return `${currency} ${major}`;
    }
  }
}

/**
 * Nothing, written as money.
 *
 * A free plan still has a price, and it belongs in the currency the visitor
 * would pay in anywhere else on the page. Quoting a zero in pounds to someone
 * who would be charged in naira is the same fault as quoting them a pound
 * figure for a paid plan.
 */
function formatZeroPrice(currency: string) {
  return formatCurrency(0, currency);
}

/** A price in the currency it will actually be charged in. */
function formatMonthlyPrice(minor: number, currency: string) {
  if (minor <= 0) return formatZeroPrice(currency);
  return `${formatCurrency(minor / 100, currency)}/month`;
}

type AudienceState = {
  plans: PricingPlan[];
  /** True when these prices came from the backend rather than the page. */
  priced: boolean;
};

/**
 * The written plan, with whatever the backend actually prices laid over it.
 *
 * Only the price, the commission line and the feature list are taken from the
 * backend; the marketing description and the call to action stay here.
 */
function applyPricing(
  plans: PricingPlan[],
  priced: PublicPricingPlan[],
  country: string,
  currency: string,
): AudienceState {
  if (!priced.length) {
    return {
      plans: plans.map((plan) => withCountryPrice(plan, country, currency)),
      priced: false,
    };
  }

  const byCode = new Map(
    priced.filter((plan) => plan.planCode).map((plan) => [plan.planCode, plan]),
  );

  return {
    plans: plans.map((plan) => {
      const match = plan.planCode ? byCode.get(plan.planCode) : undefined;
      if (!match) return withCountryPrice(plan, country, currency);
      return {
        ...plan,
        price: formatMonthlyPrice(match.monthlyPriceMinor, match.currency),
        priceCountries: undefined,
        description: match.description ?? plan.description,
        features: match.features.length ? match.features : plan.features,
      };
    }),
    priced: true,
  };
}

/**
 * A written price is shown only in the countries it is true for. Elsewhere
 * the card says so rather than quoting a figure nobody would be charged.
 */
function withCountryPrice(
  plan: PricingPlan,
  country: string,
  currency: string,
): PricingPlan {
  if (plan.freeOfCharge) return { ...plan, price: formatZeroPrice(currency) };
  if (!plan.priceCountries?.length) return plan;
  if (plan.priceCountries.includes(country)) return plan;
  return { ...plan, price: plan.priceUnavailable ?? "Shown at checkout" };
}

function defaultAudienceForRole(role: BackendRole | null): Audience {
  if (role === "professional") return "professionals";
  if (role === "organization") return "organizations";
  return "patients";
}

type Viewer = {
  role: BackendRole | null;
  subscription: ProfessionalSubscriptionOverview | null;
};

/**
 * Where a plan's button should lead for whoever is reading the page, and what
 * it should say.
 *
 * A professional already paying for Pro was being shown "Join as a
 * Professional" and "Upgrade to Pro" - an invitation to register a second
 * time and to buy a plan they already hold. What someone is offered here now
 * depends on what they already have.
 */
function resolvePlanCta(
  plan: PricingPlan,
  audience: Audience,
  viewer: Viewer,
): PricingPlan {
  const { role, subscription } = viewer;
  if (!role) return plan;

  if (audience === "professionals" && role === "professional") {
    const isPro = subscription?.isPro ?? false;
    const ending = subscription?.cancelAtPeriodEnd ?? false;

    if (plan.planCode === "professional_pro") {
      if (isPro && ending) {
        return { ...plan, cta: "Resume your Pro plan", href: SUBSCRIPTION_SETTINGS };
      }
      if (isPro) {
        return { ...plan, cta: "Current Plan - manage subscription", href: SUBSCRIPTION_SETTINGS };
      }
      return { ...plan, cta: "Upgrade to Pro", href: SUBSCRIPTION_SETTINGS };
    }

    if (plan.planCode === "professional_starter") {
      if (isPro && ending) {
        return { ...plan, cta: "Your plan returns to Starter", href: SUBSCRIPTION_SETTINGS };
      }
      if (isPro) {
        return { ...plan, cta: "Switch to Starter", href: SUBSCRIPTION_SETTINGS };
      }
      return { ...plan, cta: "Current Plan", href: SUBSCRIPTION_SETTINGS };
    }
  }

  // Their own audience: send them to the place they manage that plan.
  if (AUDIENCE_FOR_ROLE[role] === audience && PLAN_SETTINGS[role]) {
    return { ...plan, cta: "Manage your plan", href: PLAN_SETTINGS[role] as string };
  }

  // Someone else's audience. One account holds one role, so a signed-in
  // patient reading the professional plans is not invited to register as a
  // professional - they are sent back to their own dashboard.
  return { ...plan, cta: "Go to your dashboard", href: platformPathForRole(role) };
}

function PlanCard({ plan }: { plan: PricingPlan }) {
  return (
    <article
      className={`flex h-full min-w-0 flex-col rounded-[8px] border bg-white p-6 shadow-[0_18px_55px_rgba(30,136,229,0.10)] transition duration-300 hover:-translate-y-1 max-[767px]:p-5 ${
        plan.featured ? "border-[#1565c0] ring-2 ring-[#d5ecff]" : "border-[#dbeafe]"
      }`}
    >
      {plan.featured && plan.badge ? (
        <span className="mb-5 w-fit rounded-full bg-[#e3f2fd] px-4 py-2 text-[12px] font-semibold uppercase leading-4 text-[#1565c0]">
          {plan.badge}
        </span>
      ) : null}
      <h2 className="m-0 text-[24px] font-semibold leading-8 tracking-[-0.05em] text-slate-950 max-[767px]:text-[20px]">
        {plan.name}
      </h2>
      <p className="mt-3 text-[34px] font-semibold leading-10 tracking-[-0.05em] text-[#1565c0] max-[767px]:text-[28px]">
        {plan.price}
      </p>
      <p className="mt-4 min-h-[72px] text-[16px] font-light leading-6 tracking-[-0.05em] text-slate-700 max-[767px]:min-h-0 max-[767px]:text-[14px]">
        {plan.description}
      </p>

      <div className="mt-6 space-y-3">
        {plan.features.map((feature) => (
          <p key={feature} className="flex min-w-0 items-start gap-3 text-[15px] leading-6 tracking-[-0.05em] text-slate-800">
            <Mark />
            <span className="min-w-0 break-words">{feature}</span>
          </p>
        ))}
      </div>

      {plan.highlights?.length ? (
        <div className="mt-5 space-y-2 rounded-[8px] bg-[#f4fbff] p-4">
          {plan.highlights.map((highlight) => (
            <p key={highlight} className="text-[14px] font-medium leading-5 tracking-[-0.05em] text-slate-700">
              {highlight}
            </p>
          ))}
        </div>
      ) : null}

      {/* The button used to sit tight against the last feature on any card
          the grid did not have to stretch, which on a phone put a call to
          action a line below the last tick. The space is padding on the
          wrapper rather than on the button, so the button's own height is
          unchanged. */}
      <div className="mt-auto pt-8 max-[767px]:pt-6">
      <Link
        href={plan.href}
        className={`inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[45px] px-5 py-3 text-center text-[18px] font-medium tracking-[-0.05em] transition max-[767px]:text-[16px] ${
          plan.featured
            ? // White on a darker blue, so the label is readable on a phone
              // in daylight. The old pale-blue-on-light-blue was below the
              // contrast floor for text this size.
              "bg-[linear-gradient(180deg,#1565c0_0%,#0d3f6e_72.12%)] text-white hover:brightness-110"
            : "border border-[#1565c0] bg-white text-[#1565c0] hover:bg-[#e3f2fd]"
        }`}
      >
        <span className="min-w-0">{plan.cta}</span>
        <span aria-hidden="true">-&gt;</span>
      </Link>
      </div>
    </article>
  );
}

/** The country is a property of the address bar, not of React state. */
const subscribeToNothing = () => () => {};

export function PricingPage() {
  /** Set once the visitor picks a tab, so their choice is not overridden. */
  const [chosenAudience, setChosenAudience] = useState<Audience | null>(null);
  const [viewer, setViewer] = useState<Viewer>({ role: null, subscription: null });
  const [pricing, setPricing] = useState<PublicPricing | null>(null);

  // Read through a store rather than set in an effect, so the server and the
  // first client render agree and nothing cascades.
  const country = useSyncExternalStore(
    subscribeToNothing,
    readCountry,
    () => "GB",
  );

  // Open on the plans that belong to whoever is reading, rather than always
  // on the patient ones - and stay wherever they then click.
  const audience: Audience =
    chosenAudience ?? defaultAudienceForRole(viewer.role);

  useEffect(() => {
    let cancelled = false;
    getPublicPricing(country)
      .then((next) => {
        if (!cancelled) setPricing(next);
      })
      .catch(() => {
        // The written prices stand in. They say which countries they apply to.
      });
    return () => {
      cancelled = true;
    };
  }, [country]);

  // Someone already signed in should be shown what they already have, and
  // sent to the plan they can actually act on.
  useEffect(() => {
    let cancelled = false;
    // Quiet: this is a public page asking whether anybody is signed in.
    // A 401 is the answer, not a failure, and must not redirect the visitor.
    getProfile({ quiet: true })
      .then(async (profile) => {
        if (cancelled) return;
        const value =
          profile && typeof profile === "object" && "role" in profile
            ? (profile as { role?: unknown }).role
            : null;
        const role = typeof value === "string" ? (value as BackendRole) : null;
        if (role !== "professional") {
          setViewer({ role, subscription: null });
          return;
        }
        // Their actual plan, so the page cannot offer Pro to somebody paying
        // for it. A failure here leaves the public wording, which is safe.
        const subscription = await getProfessionalSubscription(country).catch(
          () => null,
        );
        if (!cancelled) setViewer({ role, subscription });
      })
      .catch(() => {
        // Signed out. The public call to action is correct as written.
      });
    return () => {
      cancelled = true;
    };
  }, [country]);

  const { plans, priced } = useMemo(() => {
    const written = pricingPlans[audience];
    const fromBackend = pricing ? pricing[audience] : [];
    const state = applyPricing(
      written,
      fromBackend,
      country,
      currencyForCountry(country, pricing),
    );
    return {
      plans: state.plans.map((plan) => resolvePlanCta(plan, audience, viewer)),
      priced: state.priced,
    };
  }, [audience, pricing, country, viewer]);

  const commission = pricing?.commission ?? null;
  const subscription = viewer.subscription;
  const periodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <main className="bg-white text-slate-900">
      <section className="bg-[#e3f2fd] pb-[90px] pt-[35px] max-[767px]:pb-14 max-[767px]:pt-5">
        <div className={containerClass}>
          <div className="grid items-center gap-10 px-6 max-[767px]:px-2 lg:grid-cols-[minmax(0,1fr)_390px]">
            <div className="min-w-0">
              <p className="m-0 text-[24px] font-light leading-7 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:text-[16px] max-[767px]:leading-5">
                Swift HELP Pricing
              </p>
              <h1 className="m-0 mt-5 max-w-[830px] text-[56px] font-semibold leading-[60px] tracking-[-0.05em] text-[#1e1e1e] max-[767px]:mt-3 max-[767px]:text-[34px] max-[767px]:leading-9">
                Simple, Transparent Pricing for Modern Healthcare Access
              </h1>
              <p className="mt-6 max-w-[760px] text-[24px] font-light leading-8 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:mt-4 max-[767px]:text-[16px] max-[767px]:leading-6">
                Whether you are a patient, healthcare professional, or
                organisation, Swift HELP scales with your needs.
              </p>
              {viewer.role ? (
                <Link
                  href={platformPathForRole(viewer.role)}
                  className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-[45px] border border-[#1565c0] bg-white px-6 text-[16px] font-medium tracking-[-0.05em] text-[#1565c0] transition hover:bg-white/70"
                >
                  Back to your dashboard
                </Link>
              ) : null}
            </div>

            <aside className="rounded-[8px] border border-white/80 bg-white p-6 shadow-[0_18px_55px_rgba(30,136,229,0.13)]">
              <p className="text-[18px] font-semibold leading-6 tracking-[-0.05em] text-[#1565c0]">
                What you pay for
              </p>
              <div className="mt-5 space-y-4">
                {[
                  [
                    "Care when you need it",
                    "Book and pay per consultation, with the price shown before checkout. Unused time on eligible time-based consultations is refunded in accordance with our consultation and refund policy.",
                  ],
                  [
                    "Flexible access and monthly plans",
                    "Patients enjoy free access and pay only when booking care. Healthcare professionals and organisations can choose from available plans designed to support their practice and operational needs.",
                  ],
                  [
                    "A clear commission",
                    commission
                      ? `Professionals keep the consultation fee less commission: ${commission.starterPercentage}% on Starter, ${commission.proPercentage}% on Pro, charged on the final chargeable amount.`
                      : "Professionals keep the consultation fee less a commission charged on the final chargeable amount, never on time that was refunded.",
                  ],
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
          <div className="flex items-end justify-between gap-6 px-6 max-[900px]:flex-col max-[900px]:items-start max-[767px]:px-2">
            <div>
              <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
                Choose your access
              </h2>
              <p className="mt-3 max-w-[560px] text-[21px] font-light leading-7 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:text-[15px] max-[767px]:leading-6">
                Explore pricing tailored to your healthcare needs.
              </p>
            </div>
            <div className="grid w-full max-w-[560px] grid-cols-3 rounded-[45px] border border-[#dbeafe] bg-white p-1 shadow-[0_10px_35px_rgba(30,136,229,0.10)] max-[767px]:max-w-none">
              {(Object.keys(audienceLabels) as Audience[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChosenAudience(key)}
                  aria-pressed={audience === key}
                  className={`min-h-[52px] rounded-[45px] px-4 text-[17px] font-normal tracking-[-0.05em] transition max-[767px]:min-h-[44px] max-[767px]:px-2 max-[767px]:text-[13px] ${
                    audience === key
                      ? "bg-[#334155] text-white shadow-sm"
                      : "text-slate-700 hover:bg-[#e3f2fd]"
                  }`}
                >
                  {audienceLabels[key]}
                </button>
              ))}
            </div>
          </div>

          {subscription && audience === "professionals" ? (
            <div className="mt-8 rounded-[8px] border border-[#1565c0] bg-[#f4fbff] px-6 py-4 max-[767px]:mx-2 max-[767px]:px-4">
              <p className="text-[16px] font-semibold tracking-[-0.05em] text-slate-950">
                You are on the {subscription.planName} plan.
              </p>
              <p className="mt-1 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                {subscription.cancelAtPeriodEnd && periodEnd
                  ? `Your Pro plan ends on ${periodEnd}. You keep Pro and the ${subscription.commissionPercentage}% commission rate until then, and you can resume it before that date.`
                  : `Your commission is ${subscription.commissionPercentage}% on the final chargeable amount of each consultation.`}{" "}
                <Link href={SUBSCRIPTION_SETTINGS} className="font-semibold text-[#1565c0] underline">
                  Manage your subscription
                </Link>
                .
              </p>
            </div>
          ) : null}

          {!priced ? (
            <p className="mt-8 px-6 text-[14px] leading-5 tracking-[-0.05em] text-slate-500 max-[767px]:px-2">
              Prices for your country are confirmed at checkout before you pay.
            </p>
          ) : null}

          <div className="mt-10 grid items-stretch gap-6 px-6 max-[767px]:px-2 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.name} plan={plan} />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#f4fbff] py-12">
        <div className={containerClass}>
          <div className="grid gap-5 px-6 max-[767px]:px-2 sm:grid-cols-2 lg:grid-cols-4">
            {trustItems.map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-[8px] bg-white p-5 shadow-[0_12px_35px_rgba(30,136,229,0.08)]">
                <Mark />
                <p className="text-[16px] font-semibold leading-6 tracking-[-0.05em] text-slate-800">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-[78px] max-[767px]:py-12">
        <div className={containerClass}>
          <div className="grid gap-9 px-6 max-[767px]:px-2 lg:grid-cols-[380px_minmax(0,1fr)]">
            <div>
              <p className="text-[20px] font-light leading-7 tracking-[-0.05em] text-[#1565c0]">
                Share Swift HELP, earn rewards
              </p>
              <h2 className="mt-3 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
                Swift HELP Partner Network
              </h2>
              <p className="mt-5 text-[20px] font-light leading-7 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:text-[15px] max-[767px]:leading-6">
                Invite people and organisations who could benefit from Swift
                HELP. Earn rewards when your referrals meet the applicable
                eligibility, qualifying activity and reward requirements.
                Track your referrals, progress and available rewards directly
                from your account.
              </p>
              <p className="mt-4 text-[20px] font-light leading-7 tracking-[-0.05em] text-[#1e1e1e] max-[767px]:text-[15px] max-[767px]:leading-6">
                Withdrawals are subject to the applicable withdrawal
                conditions.
              </p>
              <Link
                href="/partner-network"
                className="mt-6 inline-flex min-h-[54px] items-center justify-center rounded-[45px] bg-[linear-gradient(180deg,#1565c0_0%,#0d3f6e_72.12%)] px-6 text-[17px] font-medium tracking-[-0.05em] text-white transition hover:brightness-110"
              >
                How the Partner Network works
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <article className="rounded-[8px] border border-[#dbeafe] bg-white p-5 shadow-sm">
                <h3 className="text-[24px] font-semibold leading-8 tracking-[-0.05em] text-slate-950">
                  Open to everyone
                </h3>
                <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                  Patients, professionals and organisations all have a referral
                  code and a Referrals section in their account. There is
                  nothing to apply for and nothing to pay.
                </p>
              </article>

              <article className="rounded-[8px] border border-[#dbeafe] bg-white p-5 shadow-sm">
                <h3 className="text-[24px] font-semibold leading-8 tracking-[-0.05em] text-slate-950">
                  Rewards you can check
                </h3>
                <p className="mt-3 text-[15px] font-light leading-6 tracking-[-0.05em] text-slate-700">
                  Every referral, what it has earned so far and your
                  withdrawable balance are listed in your account, in your own
                  currency. The rates shown are maximums rather than
                  guaranteed payments, and they rise as you reach each tier.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#e3f2fd] py-[72px] max-[767px]:py-12">
        <div className={containerClass}>
          {/* Collapsed by default. Thirteen answers laid out open ran to
              several phone screens of text between the plans and the rest of
              the page, so the questions are a list to scan and the answer is
              a tap away. Native <details>, so it works without JavaScript and
              a browser's own find-in-page can still reach the answers. */}
          <div className="mx-auto max-w-[880px] px-6 max-[767px]:px-2">
            <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
              Frequently asked questions
            </h2>
            <div className="mt-8 space-y-3 max-[767px]:mt-6">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group overflow-hidden rounded-[8px] bg-white shadow-[0_12px_35px_rgba(30,136,229,0.10)]"
                >
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5 text-[18px] font-semibold leading-7 tracking-[-0.05em] text-slate-950 transition hover:bg-[#f4fbff] max-[767px]:p-4 max-[767px]:text-[16px] max-[767px]:leading-6 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">{faq.question}</span>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e3f2fd] text-[15px] font-semibold text-[#1565c0] transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="px-5 pb-5 max-[767px]:px-4 max-[767px]:pb-4">
                    {(Array.isArray(faq.answer) ? faq.answer : [faq.answer]).map(
                      (paragraph) => (
                        <p
                          key={paragraph}
                          className="mt-2 text-[16px] font-light leading-6 tracking-[-0.05em] text-slate-700"
                        >
                          {paragraph}
                        </p>
                      ),
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f4fbff] py-10 max-[767px]:py-8">
        <div className={containerClass}>
          <div className="px-6 max-[767px]:px-2">
            <p className="mx-auto max-w-[860px] text-center text-[16px] font-light leading-7 tracking-[-0.05em] text-slate-700">
              <span className="font-semibold text-slate-950">
                Clinical suitability and patient safety take precedence over
                paid search placement.
              </span>{" "}
              Specialisation, consultation type, location and verification
              decide which professionals a patient sees, and how well each one
              matches decides the order they are seen in. A Pro subscription
              settles the order only among professionals who match equally
              well. It can never lift a less suitable professional above a
              more suitable one. Promoted listings are clearly labelled.
            </p>
          </div>
        </div>
      </section>

      {viewer.role ? null : (
        <section className="py-[72px] max-[767px]:py-12">
          <div className={containerClass}>
            <div className="px-6 text-center max-[767px]:px-2">
              <h2 className="m-0 text-[42px] font-semibold leading-[46px] tracking-[-0.05em] text-black max-[767px]:text-[30px] max-[767px]:leading-9">
                Ready for smarter healthcare access?
              </h2>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  href="/get-started/create-account?role=patient"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[45px] bg-[linear-gradient(180deg,#1565c0_0%,#0d3f6e_72.12%)] px-7 text-[17px] font-medium tracking-[-0.05em] text-white transition hover:brightness-110"
                >
                  Get started free
                </Link>
                <Link
                  href="/#contact"
                  className="inline-flex min-h-[54px] items-center justify-center rounded-[45px] border border-[#1565c0] bg-white px-7 text-[17px] font-medium tracking-[-0.05em] text-[#1565c0] transition hover:bg-[#e3f2fd]"
                >
                  Book a demo
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
