"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getApiErrorMessage, logout as logoutSession } from "@/services/authApi";
import {
  acceptLegalDocument,
  getOutstandingAcceptances,
  type OutstandingAcceptance,
} from "@/services/legalApi";

/**
 * Asks a signed-in account to agree to a document whose version has changed.
 *
 * It exists because acceptance is recorded per version. Agreement to Terms 1.0
 * is not agreement to Terms 2.0, so publishing a new version puts every
 * affected account back into "has not accepted the current version" and this
 * is what closes that gap.
 *
 * Three things it deliberately does not do:
 *
 *   - It never asks for agreement to an unpublished document. The backend
 *     only returns documents that are live, so while nothing is published
 *     this renders nothing at all and nobody ever sees it. That is the
 *     expected state today.
 *   - It fails open. If the check cannot be made - the API is down, the
 *     session is not valid yet - it renders nothing rather than blocking the
 *     product behind a modal nobody can clear.
 *   - It does not let somebody agree without being able to read what they are
 *     agreeing to. Every document is a link, and the link opens in a new tab
 *     so the prompt is not lost.
 *
 * There is a way out other than agreeing, because trapping somebody in a
 * modal with no exit is not consent. Signing out is that way.
 */
export function LegalAcceptancePrompt() {
  const [outstanding, setOutstanding] = useState<OutstandingAcceptance[]>([]);
  const [accepting, setAccepting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const check = useCallback(async () => {
    try {
      setOutstanding(await getOutstandingAcceptances());
    } catch {
      // Fail open: never block the product on a check that could not run.
      setOutstanding([]);
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  if (!outstanding.length) return null;

  const isUpdate = outstanding.some((document) => document.previouslyAccepted);

  const acceptAll = async () => {
    setAccepting(true);
    try {
      // One at a time, so a failure part-way leaves the agreements that did
      // succeed on record rather than all of them in doubt.
      for (const document of outstanding) {
        await acceptLegalDocument(document.slug, "acceptance_prompt");
      }
      await check();
      toast.success("Thank you. Your agreement has been recorded.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      await check();
    } finally {
      setAccepting(false);
    }
  };

  const signOut = async () => {
    try {
      await logoutSession();
    } finally {
      window.location.href = "/login";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-acceptance-heading"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0F172A]/55 px-4 py-8"
    >
      <div className="max-h-[90vh] w-full max-w-[560px] overflow-auto rounded-[16px] border border-[#DDE5EF] bg-white shadow-2xl">
        <div className="px-6 py-6 sm:px-7">
          <h2
            id="legal-acceptance-heading"
            className="text-[21px] font-bold tracking-tight text-[#0F172A]"
          >
            {isUpdate
              ? "We have updated our terms"
              : "Please review our terms"}
          </h2>
          <p className="mt-2 text-[15px] leading-7 text-[#64748B]">
            {isUpdate
              ? "Please read what has changed and confirm you agree before carrying on."
              : "Please read these and confirm you agree before carrying on."}
          </p>

          <ul className="mt-5 space-y-4">
            {outstanding.map((document) => (
              <li
                key={document.slug}
                className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <Link
                    href={`/legal/${document.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[16px] font-semibold text-[#1565C0] underline underline-offset-2 hover:text-[#0D47A1]"
                  >
                    {document.title}
                  </Link>
                  <span className="text-[12px] font-medium text-[#94A3B8]">
                    Version {document.version}
                  </span>
                </div>
                {document.changeSummary ? (
                  <p className="mt-2 text-[14px] leading-6 text-[#475569]">
                    <span className="font-semibold text-[#334155]">
                      What changed:{" "}
                    </span>
                    {document.changeSummary}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>

          <label className="mt-6 flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-1 h-4 w-4 cursor-pointer accent-[#1565C0]"
            />
            <span className="text-[14px] leading-6 text-[#334155]">
              I have read and agree to{" "}
              {outstanding.length === 1
                ? `the ${outstanding[0].title}`
                : "the documents above"}
              .
            </span>
          </label>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-5 text-[14px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9]"
            >
              Sign out instead
            </button>
            <button
              type="button"
              disabled={!confirmed || accepting}
              onClick={() => void acceptAll()}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-[#1565C0] px-6 text-[14px] font-semibold text-white transition hover:bg-[#0D47A1] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {accepting ? "Recording..." : "I agree"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
