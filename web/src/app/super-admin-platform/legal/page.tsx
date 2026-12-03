"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  createAdminLegalDocument,
  deleteAdminLegalDocument,
  getAdminLegalDocument,
  listAdminLegalDocuments,
  publishAdminLegalDocument,
  updateAdminLegalDocument,
  type LegalDocumentDetail,
  type LegalDocumentGroup,
  type LegalDocumentVersion,
} from "@/services/adminApi";
import { getApiErrorMessage } from "@/services/authApi";

/**
 * Loading approved legal text, and publishing it.
 *
 * Saving and publishing are separate buttons on purpose. Work in progress is a
 * draft and is served nowhere; making it live is a second, deliberate action.
 * A published version is read-only here, because people agreed to that text
 * and rewriting it would destroy the record of what they agreed to - a change
 * means a new version, which is what the New version button is for.
 *
 * Nothing on this screen generates content. A document with no published
 * version shows as not published on the public site and its page answers 404,
 * which is the rule an acceptance review set: no empty pages, and no
 * placeholder text presented as a final policy.
 */

type Draft = {
  slug: string;
  countryCode: string;
  version: string;
  title: string;
  changeSummary: string;
  effectiveAt: string;
  body: string;
};

const COUNTRIES = [
  { value: "", label: "All countries" },
  { value: "GB", label: "United Kingdom" },
  { value: "NG", label: "Nigeria" },
];

const emptyDraft: Draft = {
  slug: "",
  countryCode: "",
  version: "",
  title: "",
  changeSummary: "",
  effectiveAt: "",
  body: "",
};

export default function SuperAdminLegalRoute() {
  const [groups, setGroups] = useState<LegalDocumentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [editing, setEditing] = useState<LegalDocumentDetail | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);

  const selected = useMemo(
    () => groups.find((group) => group.slug === selectedSlug) ?? null,
    [groups, selectedSlug],
  );

  const refresh = async () => {
    try {
      const rows = await listAdminLegalDocuments();
      setGroups(rows);
      return rows;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return [];
    }
  };

  useEffect(() => {
    void refresh().finally(() => setLoading(false));
  }, []);

  const startNewVersion = (group: LegalDocumentGroup) => {
    setEditing(null);
    setDraft({
      ...emptyDraft,
      slug: group.slug,
      title: group.title,
      version: suggestNextVersion(group.versions),
      effectiveAt: today(),
    });
  };

  const openVersion = async (version: LegalDocumentVersion, slug: string) => {
    try {
      const detail = await getAdminLegalDocument(version.id);
      setEditing(detail);
      setDraft({
        slug,
        countryCode: detail.countryCode ?? "",
        version: detail.version,
        title: detail.title,
        changeSummary: detail.changeSummary ?? "",
        effectiveAt: toDateInput(detail.effectiveAt),
        body: detail.body,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      if (editing) {
        await updateAdminLegalDocument(editing.id, {
          title: draft.title,
          body: draft.body,
          changeSummary: draft.changeSummary || null,
          version: draft.version,
          effectiveAt: draft.effectiveAt,
          countryCode: draft.countryCode || null,
        });
        toast.success("Draft saved. It is not on the public site until you publish it.");
      } else {
        const created = await createAdminLegalDocument({
          slug: draft.slug,
          countryCode: draft.countryCode || null,
          version: draft.version,
          title: draft.title,
          body: draft.body,
          changeSummary: draft.changeSummary || null,
          effectiveAt: draft.effectiveAt,
        });
        setEditing(created);
        toast.success("Draft created. It is not on the public site until you publish it.");
      }
      await refresh();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await publishAdminLegalDocument(editing.id);
      const rows = await refresh();
      const group = rows.find((row) => row.slug === draft.slug);
      const updated = group?.versions.find((row) => row.id === editing.id);
      if (updated) setEditing({ ...editing, ...updated });
      toast.success("Published. It is live on the public site from its effective date.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const discard = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await deleteAdminLegalDocument(editing.id);
      setEditing(null);
      setDraft(emptyDraft);
      await refresh();
      toast.success("Draft deleted.");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const isPublished = editing?.status === "published";
  const isArchived = editing?.status === "archived";
  const readOnly = isPublished || isArchived;

  return (
    <section className="min-w-0 pb-12">
      <header className="mb-7">
        <h1 className="text-[26px] font-bold tracking-tight text-[#334155]">Legal Centre</h1>
        <p className="mt-2 max-w-[80ch] text-[15px] leading-7 text-[#64748B]">
          The documents published at <span className="font-medium text-[#334155]">/legal</span>. A document
          with no published version is shown on the public site as not yet published and its page answers
          404 &mdash; nothing here ever puts placeholder text on a policy page. Saving creates a draft;
          publishing is a separate action.
        </p>
      </header>

      {loading ? (
        <p className="text-[15px] text-[#64748B]">Loading&hellip;</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <nav className="rounded-[14px] border border-[#DDE5EF] bg-[#F8FAFC] p-4">
            <ul className="space-y-1">
              {groups.map((group) => {
                const live = group.versions.filter((row) => row.status === "published");
                const drafts = group.versions.filter((row) => row.status === "draft");
                return (
                  <li key={group.slug}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlug(group.slug);
                        setEditing(null);
                        setDraft(emptyDraft);
                      }}
                      className={`w-full cursor-pointer rounded-[10px] px-3 py-2.5 text-left transition ${
                        selectedSlug === group.slug ? "bg-white shadow-sm" : "hover:bg-white/70"
                      }`}
                    >
                      <span className="block text-[14px] font-semibold text-[#334155]">{group.title}</span>
                      <span className="mt-0.5 block text-[12px] font-medium text-[#94A3B8]">
                        {live.length
                          ? `${live.length} live${drafts.length ? ` · ${drafts.length} draft` : ""}`
                          : drafts.length
                            ? `${drafts.length} draft · not published`
                            : "Not published"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="min-w-0 space-y-6">
            {!selected ? (
              <div className="rounded-[14px] border border-[#DDE5EF] bg-[#F8FAFC] p-7 text-[15px] leading-7 text-[#64748B]">
                Choose a document to see its versions, or to load approved text for one that has none yet.
              </div>
            ) : (
              <>
                <div className="rounded-[14px] border border-[#DDE5EF] bg-[#F8FAFC] p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-[18px] font-bold tracking-tight text-[#334155]">
                        {selected.title}
                      </h2>
                      <p className="mt-1 max-w-[70ch] text-[14px] leading-6 text-[#64748B]">
                        {selected.purpose}
                      </p>
                      <p className="mt-2 text-[13px] font-medium text-[#94A3B8]">
                        {selected.countrySpecific
                          ? "A separate version per country is expected: the law differs between the UK and Nigeria."
                          : "One version serves both countries."}
                        {selected.acceptanceRequiredFrom.length
                          ? ` Accepted by: ${selected.acceptanceRequiredFrom.join(", ")}.`
                          : " Binds by use; no acceptance is recorded."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startNewVersion(selected)}
                      className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-[#1565C0] px-5 text-[14px] font-semibold text-white transition hover:bg-[#0D47A1]"
                    >
                      New version
                    </button>
                  </div>

                  {selected.versions.length ? (
                    <ul className="mt-5 divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
                      {selected.versions.map((version) => (
                        <li key={version.id}>
                          <button
                            type="button"
                            onClick={() => void openVersion(version, selected.slug)}
                            className="flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-left transition hover:bg-white/70"
                          >
                            <span className="min-w-0">
                              <span className="block text-[14px] font-semibold text-[#334155]">
                                Version {version.version}
                                {version.countryCode ? ` · ${version.countryCode}` : " · All countries"}
                              </span>
                              <span className="mt-0.5 block text-[12px] font-medium text-[#94A3B8]">
                                In effect from {formatDate(version.effectiveAt)} ·{" "}
                                {version.bodyLength.toLocaleString()} characters
                              </span>
                            </span>
                            <StatusPill status={version.status} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-5 border-t border-[#E2E8F0] pt-4 text-[14px] leading-6 text-[#64748B]">
                      No version has been written yet. This document is listed on the public Legal Centre as
                      not yet published, and its own page answers 404.
                    </p>
                  )}
                </div>

                {draft.slug ? (
                  <form
                    className="rounded-[14px] border border-[#DDE5EF] bg-[#F8FAFC] p-6"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void save();
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-[16px] font-bold tracking-tight text-[#334155]">
                        {editing ? `Version ${editing.version}` : "New version"}
                      </h3>
                      {editing ? <StatusPill status={editing.status} /> : null}
                    </div>

                    {readOnly ? (
                      <p className="mt-4 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[14px] leading-6 text-[#92400E]">
                        {isPublished
                          ? "This version is live and cannot be edited. People agreed to this text; changing it would destroy the record of what they agreed to. Use New version instead."
                          : "This version has been superseded. It is kept because people agreed to it."}
                      </p>
                    ) : null}

                    <div className="mt-5 grid gap-x-5 gap-y-4 lg:grid-cols-3">
                      <label className="block min-w-0">
                        <span className="block text-[14px] font-medium text-[#0F172A]">Version label</span>
                        <input
                          required
                          disabled={readOnly}
                          value={draft.version}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, version: event.target.value }))
                          }
                          placeholder="1.0"
                          className={inputClass}
                        />
                      </label>
                      <label className="block min-w-0">
                        <span className="block text-[14px] font-medium text-[#0F172A]">Country</span>
                        <select
                          disabled={readOnly}
                          value={draft.countryCode}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, countryCode: event.target.value }))
                          }
                          className={inputClass}
                        >
                          {COUNTRIES.map((country) => (
                            <option key={country.value} value={country.value}>
                              {country.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block min-w-0">
                        <span className="block text-[14px] font-medium text-[#0F172A]">
                          In effect from
                        </span>
                        <input
                          required
                          type="date"
                          disabled={readOnly}
                          value={draft.effectiveAt}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, effectiveAt: event.target.value }))
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="block min-w-0 lg:col-span-3">
                        <span className="block text-[14px] font-medium text-[#0F172A]">Title</span>
                        <input
                          disabled={readOnly}
                          value={draft.title}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, title: event.target.value }))
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="block min-w-0 lg:col-span-3">
                        <span className="block text-[14px] font-medium text-[#0F172A]">
                          What changed in this version
                        </span>
                        <input
                          disabled={readOnly}
                          value={draft.changeSummary}
                          onChange={(event) =>
                            setDraft((current) => ({ ...current, changeSummary: event.target.value }))
                          }
                          placeholder="Shown to anyone asked to accept the new version. Leave blank for a first version."
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <label className="mt-5 block">
                      <span className="block text-[14px] font-medium text-[#0F172A]">
                        Approved text (Markdown)
                      </span>
                      <textarea
                        required
                        disabled={readOnly}
                        value={draft.body}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, body: event.target.value }))
                        }
                        rows={22}
                        placeholder={"## 1. Heading\n\nParagraph text. **Bold**, _italic_, [a link](https://example.com).\n\n- A bulleted point\n\n| A | Table |\n| --- | --- |\n| Row | Value |"}
                        className="mt-2 w-full rounded-[12px] border border-[#A8B7CC] bg-white px-4 py-3 font-mono text-[13px] leading-6 text-[#334155] outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0]/20 disabled:bg-[#F1F5F9]"
                      />
                    </label>

                    {!readOnly ? (
                      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                        {editing ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void discard()}
                            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] border border-[#FCA5A5] bg-white px-5 text-[14px] font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2] disabled:opacity-60"
                          >
                            Delete draft
                          </button>
                        ) : null}
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white px-5 text-[14px] font-semibold text-[#334155] transition hover:bg-[#F1F5F9] disabled:opacity-60"
                        >
                          {busy ? "Saving..." : "Save draft"}
                        </button>
                        {editing ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void publish()}
                            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-[#1565C0] px-5 text-[14px] font-semibold text-white transition hover:bg-[#0D47A1] disabled:opacity-60"
                          >
                            Publish
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </form>
                ) : null}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

const inputClass =
  "mt-2 h-[48px] w-full rounded-[12px] border border-[#A8B7CC] bg-white px-4 text-[15px] font-medium text-[#334155] outline-none focus:border-[#1565C0] focus:ring-1 focus:ring-[#1565C0]/20 disabled:bg-[#F1F5F9]";

function StatusPill({ status }: { status: LegalDocumentVersion["status"] }) {
  const style =
    status === "published"
      ? "bg-[#ECFDF5] text-[#047857]"
      : status === "draft"
        ? "bg-[#EFF6FF] text-[#1D4ED8]"
        : "bg-[#F1F5F9] text-[#64748B]";
  const label = status === "published" ? "Live" : status === "draft" ? "Draft" : "Superseded";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-bold tracking-wide uppercase ${style}`}
    >
      {label}
    </span>
  );
}

/** 1.0 for a first version, otherwise one past the highest whole number seen. */
function suggestNextVersion(versions: LegalDocumentVersion[]) {
  const highest = versions.reduce((max, version) => {
    const parsed = Number.parseFloat(version.version);
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 0);
  return highest ? `${Math.floor(highest) + 1}.0` : "1.0";
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function toDateInput(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? today() : date.toISOString().slice(0, 10);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "an unknown date";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
