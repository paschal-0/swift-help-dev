import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Header } from "../../landing/components/Header";
import { FooterSection } from "../../landing/sections/FooterSection";
import { LegalProse } from "../LegalProse";
import {
  describeScope,
  formatEffectiveDate,
  getLegalDocument,
} from "@/services/legalContent";

type RouteParams = { params: Promise<{ slug: string }> };

/**
 * One legal document.
 *
 * `notFound()` where nothing is published, which answers 404 and renders the
 * site's not-found page. That is deliberate and it is the instruction an
 * acceptance review gave: never publish an empty page or placeholder text as
 * a final policy. A 200 response carrying a heading and nothing else would be
 * quoted, indexed and cached as though it were the policy.
 */
export async function generateMetadata({
  params,
}: RouteParams): Promise<Metadata> {
  const { slug } = await params;
  const document = await getLegalDocument(slug);
  if (!document) {
    return {
      title: "Not found | Swift Help",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${document.title} | Swift Help`,
    description: document.purpose,
  };
}

export default async function LegalDocumentRoute({ params }: RouteParams) {
  const { slug } = await params;
  const document = await getLegalDocument(slug);
  if (!document) notFound();

  const effective = formatEffectiveDate(document.effectiveAt);

  return (
    <div className="w-full overflow-x-hidden bg-white text-slate-900">
      <div className="[zoom:0.92] max-[1320px]:[zoom:1]">
        <Header />
      </div>

      <main className="mx-auto w-full max-w-[980px] px-6 py-14 max-[767px]:px-4 max-[767px]:py-9">
        <Link
          href="/legal"
          className="text-[14px] font-medium text-[#1565C0] hover:text-[#0D47A1]"
        >
          &larr; Legal Centre
        </Link>

        <h1 className="mt-5 text-[38px] leading-[1.12] font-bold tracking-tight text-[#0F172A] max-[767px]:text-[28px]">
          {document.title}
        </h1>

        {/* The version and the date it started are part of the document, not
            decoration: a policy without them cannot be cited. */}
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-y border-[#E2E8F0] py-5 text-[14px]">
          <div>
            <dt className="font-semibold tracking-[0.1em] text-[#94A3B8] uppercase">
              Version
            </dt>
            <dd className="mt-1 font-medium text-[#0F172A]">{document.version}</dd>
          </div>
          {effective ? (
            <div>
              <dt className="font-semibold tracking-[0.1em] text-[#94A3B8] uppercase">
                In effect from
              </dt>
              <dd className="mt-1 font-medium text-[#0F172A]">{effective}</dd>
            </div>
          ) : null}
          <div>
            <dt className="font-semibold tracking-[0.1em] text-[#94A3B8] uppercase">
              Applies to
            </dt>
            <dd className="mt-1 font-medium text-[#0F172A]">
              {describeScope(document.appliesTo)}
            </dd>
          </div>
        </dl>

        {document.changeSummary ? (
          <p className="mt-6 rounded-[12px] border border-[#DBEAFE] bg-[#EFF6FF] px-5 py-4 text-[15px] leading-7 text-[#1E40AF]">
            <span className="font-semibold">What changed in this version: </span>
            {document.changeSummary}
          </p>
        ) : null}

        <article className="mt-9">
          <LegalProse body={document.body} />
        </article>

        <p className="mt-12 border-t border-[#E2E8F0] pt-6 text-[15px] leading-7 text-[#64748B]">
          Questions about this document? Write to{" "}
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
