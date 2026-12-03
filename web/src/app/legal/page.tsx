import type { Metadata } from "next";
import Link from "next/link";

import { Header } from "../landing/components/Header";
import { FooterSection } from "../landing/sections/FooterSection";
import {
  describeScope,
  formatEffectiveDate,
  getLegalIndex,
  type LegalIndexEntry,
} from "@/services/legalContent";

export const metadata: Metadata = {
  title: "Legal Centre | Swift Help",
  description:
    "Swift HELP's terms, privacy policy, refund policy and the other documents that govern using the platform in the United Kingdom and Nigeria.",
};

const GROUPS: Array<{ audience: LegalIndexEntry["audience"]; heading: string }> = [
  { audience: "everyone", heading: "For everyone" },
  { audience: "professionals", heading: "For healthcare professionals" },
  { audience: "organisations", heading: "For organisations" },
];

/**
 * The Legal Centre index.
 *
 * It lists every document the Legal Centre has a place for, published or not,
 * and says which. A document still being drafted is named and marked as not
 * yet published rather than hidden - somebody following a link from a contract
 * or an email deserves to know it exists and is coming, instead of a 404 - but
 * it is not a link, and its own page answers 404 until there is real approved
 * text behind it.
 */
export default async function LegalCentreRoute() {
  const { documents } = await getLegalIndex();
  const publishedCount = documents.filter((entry) => entry.published).length;

  return (
    <div className="w-full overflow-x-hidden bg-white text-slate-900">
      <div className="[zoom:0.92] max-[1320px]:[zoom:1]">
        <Header />
      </div>

      <main className="mx-auto w-full max-w-[980px] px-6 py-16 max-[767px]:px-4 max-[767px]:py-10">
        <p className="text-[13px] font-semibold tracking-[0.14em] text-[#1565C0] uppercase">
          Legal Centre
        </p>
        <h1 className="mt-3 text-[40px] leading-[1.1] font-bold tracking-tight text-[#0F172A] max-[767px]:text-[30px]">
          The documents that govern using Swift HELP
        </h1>
        <p className="mt-4 max-w-[62ch] text-[17px] leading-8 text-[#475569]">
          Each document carries its version and the date it takes effect. Where the law differs between
          the United Kingdom and Nigeria, you are shown the version for the country you are browsing
          from.
        </p>

        {documents.length === 0 ? (
          <EmptyCentre />
        ) : (
          <>
            {publishedCount === 0 ? (
              <p className="mt-8 rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] px-5 py-4 text-[15px] leading-7 text-[#92400E]">
                None of these documents has been published yet. They are listed here so you can see what
                is being prepared. Nothing below is in force, and nothing below should be relied on until
                it is published with an effective date.
              </p>
            ) : null}

            {GROUPS.map((group) => {
              const entries = documents.filter(
                (entry) => entry.audience === group.audience,
              );
              if (!entries.length) return null;

              return (
                <section key={group.audience} className="mt-12">
                  <h2 className="text-[13px] font-semibold tracking-[0.12em] text-[#64748B] uppercase">
                    {group.heading}
                  </h2>
                  <ul className="mt-5 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                    {entries.map((entry) => (
                      <li key={entry.slug}>
                        <DocumentRow entry={entry} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}

        <p className="mt-12 text-[15px] leading-7 text-[#64748B]">
          Questions about any of these? Write to{" "}
          <a
            href="mailto:support@swifthelp.net"
            className="font-medium text-[#1565C0] underline underline-offset-2"
          >
            support@swifthelp.net
          </a>
          .
        </p>
      </main>

      <div className="[zoom:0.92] max-[1320px]:[zoom:1]">
        <FooterSection />
      </div>
    </div>
  );
}

function DocumentRow({ entry }: { entry: LegalIndexEntry }) {
  const effective = formatEffectiveDate(entry.effectiveAt);

  const body = (
    <div className="flex items-start justify-between gap-6 py-5 max-[640px]:flex-col max-[640px]:gap-2">
      <div className="min-w-0">
        <p className="text-[18px] font-semibold text-[#0F172A]">{entry.title}</p>
        <p className="mt-1 max-w-[62ch] text-[15px] leading-7 text-[#64748B]">
          {entry.purpose}
        </p>
        {entry.published ? (
          <p className="mt-2 text-[13px] font-medium text-[#64748B]">
            Version {entry.version}
            {effective ? ` · In effect from ${effective}` : null}
            {entry.countrySpecific ? ` · ${describeScope(entry.appliesTo)}` : null}
          </p>
        ) : null}
      </div>
      <div className="shrink-0">
        {entry.published ? (
          <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-3 py-1 text-[12px] font-semibold tracking-wide text-[#047857] uppercase">
            In effect
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-3 py-1 text-[12px] font-semibold tracking-wide text-[#64748B] uppercase">
            Not yet published
          </span>
        )}
      </div>
    </div>
  );

  // Only a published document is a link. An unpublished one is named so that
  // somebody who was told it exists can see that it is coming, but it leads
  // nowhere, because there is nothing to read.
  return entry.published ? (
    <Link
      href={`/legal/${entry.slug}`}
      className="block transition hover:bg-[#F8FAFC]"
    >
      {body}
    </Link>
  ) : (
    <div className="opacity-75">{body}</div>
  );
}

function EmptyCentre() {
  return (
    <div className="mt-10 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-8">
      <p className="text-[16px] leading-7 text-[#334155]">
        The Legal Centre is not available at the moment. Please try again shortly, or write to{" "}
        <a
          href="mailto:support@swifthelp.net"
          className="font-medium text-[#1565C0] underline underline-offset-2"
        >
          support@swifthelp.net
        </a>{" "}
        if you need a copy of a specific document.
      </p>
    </div>
  );
}
