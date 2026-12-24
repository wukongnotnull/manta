import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import type { CitationSource } from "../types";
import { RUNTIME_GUARDS } from "../utils/guards";
import { tokenizeCode } from "../utils/syntax";
import { Icon } from "./Icons";
import { Tooltip } from "./Tooltip";

interface CodeBlockProps {
  code: string;
  lang: string;
  zeroInset?: boolean;
}

export function CodeBlock({ code, lang, zeroInset = true }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code)?.catch(() => {});
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, RUNTIME_GUARDS.copyCheckDecayMs);
  };

  const tokens = tokenizeCode(code, lang);

  return (
    <div className={zeroInset ? "cds-code-block cds-assistant-zero-inset" : "cds-code-block"}>
      <div className="cds-code-header">
        <span className="cds-code-lang">{lang || "text"}</span>
        <button
          type="button"
          className="cds-code-copy"
          data-copied={copied ? "true" : undefined}
          onClick={handleCopy}
        >
          {copied ? (
            <>
              <Icon name="check" size={12} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Icon name="copy" size={12} />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="cds-code-pre">
        {tokens.map((tok, i) => (
          <span key={i} className={tok.cls}>
            {tok.text}
          </span>
        ))}
      </pre>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
  citations?: CitationSource[];
  onCitationClick?: (sourceId: number) => void;
  streaming?: boolean;
}

interface ParsedBlock {
  type: "heading" | "paragraph" | "code" | "blockquote" | "ul" | "ol" | "table" | "hr";
  level?: number;
  lang?: string;
  content?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
}

function parseMarkdownBlocks(raw: string): ParsedBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w.+-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        content: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", content: quoteLines.join("\n") });
      continue;
    }

    // Table (header + separator)
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]+\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((cell) => cell.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith("```") &&
      !lines[i].startsWith(">") &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*(?:---+|\*\*\*+)\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: "paragraph", content: paraLines.join("\n") });
  }

  return blocks;
}

function renderInline(
  text: string,
  citations: CitationSource[] | undefined,
  onCitationClick?: (sourceId: number) => void
): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(?<img>!\[(?<imgAlt>[^\]]*)\]\((?<imgSrc>[^)\s]+)[^)]*\))|(?<code>`[^`]+`)|(?<bold>\*\*[^*]+\*\*)|(?<italic>\*[^*]+\*)|(?<link>\[(?<linkText>[^\]]+)\]\((?<linkUrl>[^)]+)\))|(?<cite>\[(?<citeNum>\d+)\])|(?<bareUrl>https?:\/\/[^\s)\]<>"']+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const g = match.groups ?? {};
    const full = match[0];
    const inlineCode = g.code;
    const bold = g.bold;
    const italic = g.italic;
    const linkFull = g.link;
    const linkText = g.linkText;
    const linkUrl = g.linkUrl;
    const citeFull = g.cite;
    const citeNumStr = g.citeNum;
    if (g.img) {
      nodes.push(
        <img key={key++} src={g.imgSrc} alt={g.imgAlt || ""} loading="lazy" />
      );
    } else if (g.bareUrl) {
      const trimmed = g.bareUrl.replace(/[.,;:]+$/, "");
      const trailingPunct = g.bareUrl.slice(trimmed.length);
      nodes.push(
        <a key={key++} href={trimmed} target="_blank" rel="noreferrer">
          {trimmed}
        </a>
      );
      if (trailingPunct) nodes.push(trailingPunct);
    } else if (inlineCode) {
      nodes.push(<code key={key++}>{inlineCode.slice(1, -1)}</code>);
    } else if (bold) {
      nodes.push(
        <strong key={key++}>{renderInline(bold.slice(2, -2), citations, onCitationClick)}</strong>
      );
    } else if (italic) {
      nodes.push(
        <em key={key++}>{renderInline(italic.slice(1, -1), citations, onCitationClick)}</em>
      );
    } else if (linkFull) {
      nodes.push(
        <a key={key++} href={linkUrl} target="_blank" rel="noreferrer">
          {linkText}
        </a>
      );
    } else if (citeFull && citeNumStr) {
      const num = Number(citeNumStr);
      const source = citations?.find((c) => c.id === num);
      if (source) {
        nodes.push(
          <Tooltip key={key++} label={source.title} subLabel={source.domain}>
            {(tipProps) => (
              <button
                type="button"
                className="cds-citation"
                aria-label={`Source ${source.id}: ${source.title}`}
                onClick={() => onCitationClick?.(source.id)}
                {...tipProps}
              >
                {source.id}
              </button>
            )}
          </Tooltip>
        );
      } else {
        nodes.push(full);
      }
    } else {
      nodes.push(full);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function renderInlineWithBreaks(
  text: string,
  citations: CitationSource[] | undefined,
  onCitationClick?: (sourceId: number) => void
): ReactNode[] {
  const segments = text.split("\n");
  const out: ReactNode[] = [];
  segments.forEach((seg, i) => {
    if (i > 0) out.push(<br key={`br-${i}`} />);
    out.push(...renderInline(seg, citations, onCitationClick));
  });
  return out;
}

export function MarkdownRenderer({
  content,
  citations,
  onCitationClick,
  streaming = false,
}: MarkdownRendererProps) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="cds-prose">
      {blocks.map((block, idx) => {
        const isLast = idx === blocks.length - 1;
        const cursor = streaming && isLast ? <span className="cds-stream-cursor" /> : null;

        switch (block.type) {
          case "heading": {
            const inner = renderInline(block.content ?? "", citations, onCitationClick);
            if (block.level === 1) return <h1 key={idx}>{inner}{cursor}</h1>;
            if (block.level === 2) return <h2 key={idx}>{inner}{cursor}</h2>;
            if (block.level === 3) return <h3 key={idx}>{inner}{cursor}</h3>;
            return <h4 key={idx}>{inner}{cursor}</h4>;
          }
          case "paragraph":
            return (
              <p key={idx}>
                {renderInlineWithBreaks(block.content ?? "", citations, onCitationClick)}
                {cursor}
              </p>
            );
          case "blockquote":
            return (
              <blockquote key={idx}>
                {renderInlineWithBreaks(block.content ?? "", citations, onCitationClick)}
                {cursor}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={idx}>
                {(block.items ?? []).map((item, li) => {
                  const task = item.match(/^\[([ xX])\]\s+(.*)$/);
                  return (
                    <li key={li} className={task ? "list-none -ml-5" : undefined}>
                      {task && (
                        <input type="checkbox" checked={task[1] !== " "} readOnly disabled className="mr-1.5 align-middle" />
                      )}
                      {renderInline(task ? task[2] : item, citations, onCitationClick)}
                      {isLast && li === (block.items?.length ?? 0) - 1 ? cursor : null}
                    </li>
                  );
                })}
              </ul>
            );
          case "ol":
            return (
              <ol key={idx}>
                {(block.items ?? []).map((item, li) => (
                  <li key={li}>
                    {renderInline(item, citations, onCitationClick)}
                    {isLast && li === (block.items?.length ?? 0) - 1 ? cursor : null}
                  </li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div key={idx} className="overflow-x-auto cds-assistant-zero-inset">
                <table>
                  <thead>
                    <tr>
                      {(block.headers ?? []).map((h, hi) => (
                        <th key={hi}>{renderInline(h, citations, onCitationClick)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(block.rows ?? []).map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci}>{renderInline(cell, citations, onCitationClick)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "code":
            return (
              <Fragment key={idx}>
                <CodeBlock code={block.content ?? ""} lang={block.lang ?? "text"} />
                {cursor}
              </Fragment>
            );
          case "hr":
            return <hr key={idx} />;
          default:
            return null;
        }
      })}
      {streaming && blocks.length === 0 && (
        <p>
          <span className="cds-stream-cursor" />
        </p>
      )}
    </div>
  );
}
