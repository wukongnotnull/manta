import { ui } from "../i18n/locale";
import type { CSSProperties } from "react";
import type { TaskChecksState, TaskComment } from "../types";
import { Icon } from "./Icons";

// Shared pieces of the tasks page: the matrix situation view and the inbox
// both build rows on top of these.

export interface DetailData {
  kind: "pr" | "issue";
  number: number;
  title: string;
  url: string;
  repoFull: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  state: string;
  body: string;
  comments: TaskComment[];
  labels: { name: string; color: string }[];
  draft?: boolean;
  branch?: string;
  checks?: TaskChecksState;
}

export type OpenDetail = (d: DetailData) => void;

export function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  if (!d) return "";
  const mins = Math.max(0, Math.round((Date.now() - d) / 60000));
  if (mins < 60) return ui("{0} 分钟前", mins);
  const hours = Math.round(mins / 60);
  if (hours < 24) return ui("{0} 小时前", hours);
  const days = Math.round(hours / 24);
  if (days < 30) return ui("{0} 天前", days);
  return new Date(iso).toLocaleDateString("zh-CN");
}

export function waitingDays(iso: string): string {
  const d = new Date(iso).getTime();
  if (!d) return "";
  const days = Math.floor((Date.now() - d) / 86400000);
  if (days < 1) return ui("今天更新");
  return ui("等待 {0} 天", days);
}

export function labelHue(color: string) {
  const hex = color?.length === 6 ? color : "888888";
  return { "--label-hue": `#${hex}` } as CSSProperties;
}

export function rowMatches(query: string, title: string, number: number) {
  if (!query) return true;
  return title.toLowerCase().includes(query) || String(number).includes(query);
}

// CI status is the one place color carries signal in this page: everything
// else decorative was grilled out.
export function ChecksBadge({ checks }: { checks: TaskChecksState }) {
  if (checks === "none") return null;
  const map = {
    passing: { dot: "bg-success", text: ui("CI 通过"), tone: "text-success" },
    failing: { dot: "bg-danger", text: ui("CI 失败"), tone: "text-danger" },
    pending: { dot: "bg-warning", text: ui("CI 进行中"), tone: "text-warning" },
  } as const;
  const m = map[checks];
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11.5px] ${m.tone}`}>
      <span className={`w-2 h-2 rounded-full ${m.dot}`} />
      {m.text}
    </span>
  );
}

export function RowShell({
  dense,
  start,
  open,
  children,
}: {
  dense?: boolean;
  start?: () => void;
  open: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="group relative rounded-lg hover:bg-[var(--cds-fill-ghost-hover)] transition-colors">
      <button type="button" onClick={open} className={`w-full text-left bg-transparent border-0 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:shadow-[var(--cds-focus-shadow)] flex items-center gap-3 ${dense ? "px-3 py-1.5" : "px-4 py-3"}`}>
        {children}
      </button>
      {start && (
        <button
          type="button"
          onClick={start}
          className={`absolute right-2 top-1/2 -translate-y-1/2 z-[2] cds-btn cds-btn--secondary cds-btn--sm ${
            dense ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity" : ""
          }`}
        >
          {ui("开始")}
          <Icon name="arrow-up-right" size={11} />
        </button>
      )}
    </div>
  );
}

export function RailButton({ label, count, active, onClick, bold }: { label: string; count?: number; active: boolean; onClick: () => void; bold?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      data-active={active ? "true" : undefined}
      className="cds-session-row w-full border-0 text-left text-[12.5px]"
      style={{ height: "auto", paddingTop: 5, paddingBottom: 5 }}
    >
      <span className={`truncate flex-1 min-w-0 ${bold ? "font-medium" : ""}`}>{label}</span>
      {count != null && <span className="text-[11px] text-ink-muted tabular-nums shrink-0">{count.toLocaleString("zh-CN")}</span>}
    </button>
  );
}

export function SectionHead({ icon, title, count }: { icon: "git-pull-request" | "circle-dot" | "kanban" | "bell" | "user" | "push-pin"; title: string; count?: number }) {
  return (
    <div className="flex items-center gap-1.5 px-1 pt-4 pb-1.5">
      <Icon name={icon} size={13} className="text-ink-muted" />
      <span className="text-[12.5px] font-medium text-ink-secondary">{title}</span>
      {count != null && count > 0 && <span className="text-[11.5px] text-ink-muted">{count.toLocaleString("zh-CN")}</span>}
    </div>
  );
}
