import { Fragment, type ReactNode } from "react";

/**
 * Renders an approved legal document.
 *
 * It builds React elements from the Markdown rather than setting HTML, so
 * there is no `dangerouslySetInnerHTML` anywhere near a page that renders text
 * an administrator typed. A legal page is read by regulators and quoted in
 * disputes; it is not somewhere to accept a script tag because a library
 * happened to allow one.
 *
 * It handles what legal prose is actually written in: headings, paragraphs,
 * numbered and bulleted lists, block quotes, rules, tables, and inline bold,
 * italic, code and links. Anything it does not recognise is rendered as the
 * plain text it is, which is the safe failure for a document nobody may
 * silently lose a clause from.
 */

type Block =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "rule" }
  | { kind: "table"; header: string[]; rows: string[][] };

export function LegalProse({ body }: { body: string }) {
  const blocks = parseBlocks(body);

  return (
    <div className="max-w-[72ch] text-[16px] leading-[1.75] text-[#334155]">
      {blocks.map((block, index) => (
        <Fragment key={index}>{renderBlock(block)}</Fragment>
      ))}
    </div>
  );
}

function renderBlock(block: Block): ReactNode {
  switch (block.kind) {
    case "heading": {
      const className =
        block.level === 2
          ? "mt-10 mb-3 text-[22px] font-bold leading-snug tracking-tight text-[#0F172A] first:mt-0"
          : block.level === 3
            ? "mt-8 mb-2 text-[18px] font-semibold leading-snug text-[#0F172A]"
            : "mt-6 mb-2 text-[16px] font-semibold text-[#0F172A]";
      const Tag = (`h${block.level}` as const) satisfies "h2" | "h3" | "h4";
      return <Tag className={className}>{renderInline(block.text)}</Tag>;
    }
    case "paragraph":
      return <p className="my-4">{renderInline(block.text)}</p>;
    case "list": {
      const className = block.ordered
        ? "my-4 list-decimal space-y-2 pl-6 marker:text-[#64748B]"
        : "my-4 list-disc space-y-2 pl-6 marker:text-[#64748B]";
      const items = block.items.map((item, index) => (
        <li key={index}>{renderInline(item)}</li>
      ));
      return block.ordered ? (
        <ol className={className}>{items}</ol>
      ) : (
        <ul className={className}>{items}</ul>
      );
    }
    case "quote":
      return (
        <blockquote className="my-5 border-l-[3px] border-[#CBD5E1] pl-4 text-[#475569] italic">
          {renderInline(block.text)}
        </blockquote>
      );
    case "rule":
      return <hr className="my-8 border-t border-[#E2E8F0]" />;
    case "table":
      return (
        <div className="my-6 overflow-x-auto">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr>
                {block.header.map((cell, index) => (
                  <th
                    key={index}
                    className="border-b-2 border-[#CBD5E1] px-3 py-2 text-left font-semibold text-[#0F172A]"
                  >
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className="border-b border-[#E2E8F0] px-3 py-2 align-top"
                    >
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function parseBlocks(body: string): Block[] {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ kind: "paragraph", text: paragraph.join(" ").trim() });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    if (/^(-{3,}|_{3,}|\*{3,})$/.test(trimmed)) {
      flushParagraph();
      blocks.push({ kind: "rule" });
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      // The page already carries the document title as its h1, so the
      // document's own top level starts at h2 and nothing goes below h4.
      const level = Math.min(Math.max(heading[1].length + 1, 2), 4) as 2 | 3 | 4;
      blocks.push({ kind: "heading", level, text: heading[2].trim() });
      continue;
    }

    if (trimmed.startsWith(">")) {
      flushParagraph();
      const quoted: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoted.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      index -= 1;
      blocks.push({ kind: "quote", text: quoted.join(" ").trim() });
      continue;
    }

    if (isTableRow(trimmed) && isTableDivider(lines[index + 1]?.trim())) {
      flushParagraph();
      const header = splitTableRow(trimmed);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && isTableRow(lines[index].trim())) {
        rows.push(splitTableRow(lines[index].trim()));
        index += 1;
      }
      index -= 1;
      blocks.push({ kind: "table", header, rows });
      continue;
    }

    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      const items: string[] = [];
      while (index < lines.length) {
        const current = lines[index].trim();
        const match = ordered
          ? /^\d+[.)]\s+(.*)$/.exec(current)
          : /^[-*+]\s+(.*)$/.exec(current);
        if (match) {
          items.push(match[1].trim());
          index += 1;
          continue;
        }
        // A wrapped line belongs to the item above it, not to a new one.
        if (current && !/^(#{1,6}\s|>|[-*+]\s|\d+[.)]\s)/.test(current)) {
          items[items.length - 1] = `${items[items.length - 1]} ${current}`;
          index += 1;
          continue;
        }
        break;
      }
      index -= 1;
      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();
  return blocks;
}

function isTableRow(line?: string) {
  return Boolean(line && line.startsWith("|") && line.endsWith("|"));
}

function isTableDivider(line?: string) {
  return Boolean(line && /^\|[\s:|-]+\|$/.test(line) && line.includes("-"));
}

function splitTableRow(line: string) {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

/**
 * Bold, italic, inline code and links, as React elements.
 *
 * A link is only rendered as one if it is an absolute http(s) address or a
 * path on this site. Anything else - `javascript:` above all - is left as the
 * plain text it was written as, so a document can never become a way to put an
 * executable link on a public page.
 */
function renderInline(text: string): ReactNode[] {
  const pattern =
    /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    key += 1;

    if (token.startsWith("**") || token.startsWith("__")) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#0F172A]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[14px]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const href = link?.[2] ?? "";
      const safe = /^https?:\/\//i.test(href) || href.startsWith("/");
      if (link && safe) {
        const external = /^https?:\/\//i.test(href);
        nodes.push(
          <a
            key={key}
            href={href}
            {...(external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="font-medium text-[#1565C0] underline underline-offset-2 hover:text-[#0D47A1]"
          >
            {link[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}
