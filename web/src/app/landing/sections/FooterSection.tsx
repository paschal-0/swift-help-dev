import Image from "next/image";
import Link from "next/link";

import { containerClass } from "../classes";
import { getSocialLinks, type SocialLink } from "@/services/siteSettings";
import { getLegalIndex } from "@/services/legalContent";

/** The icon for each platform the site can link to. */
const SOCIAL_ICONS: Record<SocialLink["platform"], string> = {
  linkedin: "/mdi_linkedin.png",
  facebook: "/ic_baseline-facebook.png",
  instagram: "/ri_instagram-fill.png",
  x: "/prime_twitter.png",
};

/**
 * Rendered on the server so the links are in the HTML, not fetched after it.
 *
 * The social addresses used to be four `href="#"` anchors: icons that looked
 * like links, went nowhere, and could only be changed by editing this file.
 * They are now an administrator-managed setting. Until the business supplies
 * the real addresses, none are configured and the whole block is absent -
 * which is why there is no fallback list here. An icon linking to the current
 * page is worse than no icon.
 */
export async function FooterSection() {
  const [socialLinks, legal] = await Promise.all([
    getSocialLinks(),
    getLegalIndex(),
  ]);
  // Only documents that actually exist are linked from here. Privacy Policy
  // and Terms used to be href="#"; linking them to a policy that has not been
  // published yet would be the same dead link with a longer URL.
  const published = legal.documents.filter((entry) => entry.published);
  const footerLegal = (
    [
      { slug: "privacy", label: "Privacy Policy" },
      { slug: "terms", label: "Terms" },
    ] as const
  ).filter((link) => published.some((entry) => entry.slug === link.slug));

  return (
    <footer className="bg-slate-900 py-[84px] pb-9 text-white max-[767px]:py-8 max-[767px]:pb-6">
      <div className={containerClass}>
        <div className="grid grid-cols-[170px_minmax(0,1fr)_minmax(380px,420px)] items-start gap-x-[88px] gap-y-10 px-6 max-[1100px]:grid-cols-[180px_minmax(0,1fr)] max-[1100px]:gap-x-10 max-[1100px]:gap-y-12 max-[767px]:grid-cols-1 max-[767px]:gap-8 max-[767px]:px-3">
          <div className="flex items-center gap-2 text-[24px] font-medium leading-8 tracking-[-0.05em] max-[767px]:gap-2 max-[767px]:text-[18px] max-[767px]:leading-6">
            <span className="inline-flex h-[66px] w-[66px] items-center justify-center max-[767px]:h-11 max-[767px]:w-11">
              <Image
                src="/Vector (3).png"
                alt="SwiftHelp footer logo"
                width={66}
                height={66}
                className="h-[66px] w-[66px] object-contain max-[767px]:h-11 max-[767px]:w-11"
              />
            </span>
            <span>SwiftHelp</span>
          </div>

          {/* Two columns on a phone rather than one. Stacked, these eleven
              links ran the footer to most of a screen on their own, which an
              acceptance review picked up. The `max-[1100px]:grid-cols-3` that
              used to sit here was dead: the rule after it overrode it. */}
          <div className="grid grid-cols-3 gap-8 max-[1100px]:col-span-1 max-[1100px]:grid-cols-2 max-[767px]:grid-cols-2 max-[767px]:gap-x-4 max-[767px]:gap-y-5">
            <div className="flex flex-col gap-[11px] max-[767px]:gap-2">
              <Link
                href="/#home"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                Home
              </Link>
              <Link
                href="/#how-it-works"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                How it works
              </Link>
              <Link
                href="/#features"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                Features
              </Link>
              <Link
                href="/pricing"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                Pricing
              </Link>
              <Link
                href="/partner-network"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                Partner Network
              </Link>
            </div>

            <div className="flex flex-col gap-[11px] max-[767px]:gap-2">
              <Link
                href="/#faq"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                FAQs
              </Link>
              {footerLegal.map((link) => (
                <Link
                  key={link.slug}
                  href={`/legal/${link.slug}`}
                  className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
                >
                  {link.label}
                </Link>
              ))}
              {published.length > 0 ? (
                <Link
                  href="/legal"
                  className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
                >
                  Legal Centre
                </Link>
              ) : null}
              <Link
                href="/#contact"
                className="text-[21px] font-medium leading-8 tracking-[-0.05em] transition duration-200 hover:text-[#60a5fa] active:scale-[0.98] max-[767px]:text-[14px] max-[767px]:leading-[18px]"
              >
                Contact us
              </Link>
            </div>

            {/* On a phone this is one line - the label and the icons beside
                it - rather than a third stacked column. Absent entirely while
                no account is configured, rather than a label over nothing. */}
            {socialLinks.length > 0 && (
              <div className="flex flex-col gap-[11px] max-[767px]:col-span-2 max-[767px]:flex-row max-[767px]:items-center max-[767px]:gap-3">
                <span className="text-[21px] font-medium leading-8 tracking-[-0.05em] max-[767px]:text-[14px] max-[767px]:leading-[18px]">
                  Follow us
                </span>
                <div className="flex items-center gap-2">
                  {socialLinks.map((link) => (
                    <a
                      key={link.platform}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Swift HELP on ${link.label}`}
                      className="inline-flex h-5 w-5 items-center justify-center transition duration-200 hover:scale-110 hover:opacity-85 active:scale-95"
                    >
                      <Image
                        src={SOCIAL_ICONS[link.platform]}
                        alt=""
                        aria-hidden
                        width={24}
                        height={24}
                        className="block h-5 w-5 object-contain"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="justify-self-end self-end max-[1100px]:col-span-2 max-[1100px]:justify-self-start max-[767px]:col-span-1">
            <p className="mb-5 text-[18px] font-light leading-6 tracking-[-0.05em] max-[767px]:mb-3 max-[767px]:text-[13px] max-[767px]:leading-[16px]">
              Subscribe to our newsletter
            </p>
            <div className="flex items-center gap-4 max-[767px]:flex-col max-[767px]:items-stretch max-[767px]:gap-3">
              <input
                type="email"
                placeholder="Enter your email"
                className="h-[58px] w-[220px] rounded-[24px] border border-slate-400 bg-transparent px-5 text-[16px] font-light leading-6 tracking-[-0.05em] text-white outline-none transition duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-[#1e88e5] focus:shadow-[0_0_0_4px_rgba(30,136,229,0.12)] xl:w-[250px] max-[767px]:h-[44px] max-[767px]:w-full max-[767px]:rounded-[22px] max-[767px]:px-4 max-[767px]:text-[13px] max-[767px]:leading-[16px]"
              />
              <Link
                href="/get-started"
                className="inline-flex h-[58px] w-[150px] items-center justify-center rounded-[36px] bg-[linear-gradient(180deg,#1e88e5_0%,#114b7f_72.12%)] text-[20px] font-normal leading-7 tracking-[-0.05em] text-[#e3f2fd] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_10px_24px_rgba(30,136,229,0.25)] active:scale-[0.97] xl:w-[160px] max-[767px]:h-[44px] max-[767px]:w-[124px] max-[767px]:text-[13px] max-[767px]:leading-[16px]"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>

        {/* The year was written into the page, so every January the whole
            site would have claimed copyright in the year before. It is read
            at render instead. The footer is a server component, so this is
            the server's year and no two visitors disagree about it. */}
        <p className="mt-10 px-6 text-[16px] font-medium leading-6 tracking-[-0.05em] text-white max-[767px]:mt-6 max-[767px]:px-3 max-[767px]:text-[11px] max-[767px]:leading-[13px]">
          &copy; {new Date().getFullYear()} Swift HELP. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
