import { useEffect, useRef, useMemo, useState } from "react";
import type { TaskRepoGroup, TaskPullRequest, TaskIssue } from "../types";
import { Icon } from "./Icons";
import { PopoverMenu } from "./PopoverMenu";
import {
  RailButton,
  RowShell,
  labelHue,
  rowMatches,
  timeAgo,
  type DetailData,
  type OpenDetail,
} from "./tasksShared";

// ── The GitHub matrix: type × (situation × repo) ─────────────────────
// GitHub's new issues/PR UX transposed into claude-classic. Type is the top
// tab; inside it the left rail carries situations (upper zone) and repos
// (lower zone), orthogonal filters. The query state — open/closed, author,
// label, assignee, free text — is one model projected into three control
// surfaces that stay in sync: token chips, the Open/Closed toggle, and the
// facet dropdowns. That interop is the soul of the GitHub interaction.

interface TypeRow {
  number: number;
  title: string;
  state: string;
  url: string;
  updatedAt: string;
  createdAt: string;
  author: string;
  labels: { name: string; color: string }[];
  assignees: string[];
  reviewRequests: string[];
  draft?: boolean;
  branch?: string;
  body: string;
  comments: DetailData["comments"];
  reactions: { content: string; count: number }[];
  repoFull: string;
  upstream: boolean;
}

type SituationKey = "all" | "authored" | "assigned" | "involves" | "review";

interface RemoteEntry {
  data: NonNullable<TaskRepoGroup["origin"]>;
  upstream: boolean;
  repoName: string;
}

function toRows(kind: "pr" | "issue", data: RemoteEntry["data"], repoFull: string, upstream: boolean): TypeRow[] {
  const base = {
    repoFull,
    upstream,
  };
  if (kind === "pr") {
    return data.prs.map((p: TaskPullRequest) => ({
      ...base,
      number: p.number,
      title: p.title,
      state: p.state,
      url: p.url,
      updatedAt: p.updatedAt,
      createdAt: p.createdAt,
      author: p.author,
      labels: p.labels ?? [],
      assignees: p.assignees ?? [],
      reviewRequests: p.reviewRequests ?? [],
      draft: p.draft,
      branch: p.branch,
      body: p.body,
      comments: p.comments,
      reactions: p.reactions ?? [],
    }));
  }
  return data.issues.map((i: TaskIssue) => ({
    ...base,
    number: i.number,
    title: i.title,
    state: i.state,
    url: i.url,
    updatedAt: i.updatedAt,
    createdAt: i.createdAt,
    author: i.author,
    labels: i.labels ?? [],
    assignees: i.assignees ?? [],
    reviewRequests: [],
    body: i.body,
    comments: i.comments,
    reactions: i.reactions ?? [],
  }));
}

function rowToDetail(row: TypeRow, kind: "pr" | "issue"): DetailData {
  return {
    kind,
    number: row.number,
    title: row.title,
    url: row.url,
    repoFull: row.repoFull,
    author: row.author,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    state: row.state,
    body: row.body,
    comments: row.comments,
    labels: row.labels,
    draft: row.draft,
    branch: row.branch,
  };
}

const CAP = 15;

function reactionCount(row: { reactions: { content: string; count: number }[] }, type: string) {
  return row.reactions.find((r) => r.content === type)?.count ?? 0;
}

function relevance(row: { title: string; number: number }, q: string) {
  if (!q) return 0;
  const t = row.title.toLowerCase();
  if (String(row.number) === q) return 100;
  if (t.startsWith(q)) return 50;
  const idx = t.indexOf(q);
  if (idx >= 0) return 30 - Math.min(idx, 29);
  return 0;
}

const REACTION_TYPES: [string, string][] = [
  ["THUMBS_UP", "👍"],
  ["THUMBS_DOWN", "👎"],
  ["LAUGH", "😄"],
  ["HOORAY", "🎉"],
  ["CONFUSED", "😕"],
  ["HEART", "❤️"],
  ["ROCKET", "🚀"],
  ["EYES", "👀"],
];

export function TypeSituation({
  kind,
  taskRepos,
  viewer,
  onStart,
  onOpen,
}: {
  kind: "pr" | "issue";
  taskRepos: TaskRepoGroup[];
  viewer: string;
  onStart: () => void;
  onOpen: OpenDetail;
}) {
  const typeLabel = kind === "pr" ? "Pull requests" : "Issues";

  // ── query state: one model, three projections ──
  const [qstate, setQstate] = useState<"open" | "closed" | "all">("open");
  const [author, setAuthor] = useState<string | null>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [assignee, setAssignee] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sortBy, setSortBy] = useState<"created" | "updated" | "comments" | "bestmatch" | "reactions">("created");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [reactionType, setReactionType] = useState("THUMBS_UP");
  const [situation, setSituation] = useState<SituationKey>("all");
  const [repoSel, setRepoSel] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Typed qualifiers extract into the model once they are followed by a
  // space (or when the input is submitted): the box itself only ever holds
  // the free-text fragment.
  const extractTokens = (raw: string, includeTrailing: boolean) => {
    let rest = raw;
    const re = /(?:^|\s)(is|author|label|assignee|sort):(\S+?)(?=\s|$)/g;
    const consumed: [string, string][] = [];
    rest = rest.replace(re, (match, key, value, offset) => {
      const followedBySpace = offset + match.length < raw.length;
      if (!followedBySpace && !includeTrailing) return match;
      consumed.push([key, value]);
      return " ";
    });
    for (const [key, value] of consumed) {
      if (key === "is") {
        if (value === "open") setQstate("open");
        else if (value === "closed" || value === "merged") setQstate("closed");
        // is:pr / is:issue are implied by the tab; unknown is: stays as text
        else if (value !== "pr" && value !== "issue") continue;
      } else if (key === "author") setAuthor(value);
      else if (key === "label") setLabel(value);
      else if (key === "assignee") setAssignee(value);
      else if (key === "sort") {
        const m = value.match(/^(created|updated|comments)-(asc|desc)$/);
        if (m) {
          setSortBy(m[1] as "created" | "updated" | "comments");
          setSortOrder(m[2] as "asc" | "desc");
        }
      }
    }
    return rest.replace(/\s{2,}/g, " ").trimStart();
  };

  const onSearchInput = (raw: string) => setText(extractTokens(raw, false));
  const onSearchSubmit = () => setText((t) => extractTokens(t, true));

  // ── universe ──
  const remotes = useMemo(() => {
    const own: RemoteEntry[] = [];
    const ups: RemoteEntry[] = [];
    for (const repo of taskRepos) {
      if (repo.origin) own.push({ data: repo.origin, upstream: false, repoName: repo.repoName });
      if (repo.upstream) ups.push({ data: repo.upstream, upstream: true, repoName: repo.repoName });
    }
    return { own, ups };
  }, [taskRepos]);

  const allRows = useMemo(() => {
    const scoped = repoSel
      ? [...remotes.own, ...remotes.ups].filter((r) => r.data.repoFull === repoSel)
      : remotes.own; // 全部 means YOUR repos; upstream is opt-in — signal hygiene
    return scoped.flatMap((r) => toRows(kind, r.data, r.data.repoFull, r.upstream));
  }, [remotes, repoSel, kind]);

  // counts for the toggle: real totals of the scope, facet-independent
  const scopeTotals = useMemo(() => {
    const scoped = repoSel
      ? [...remotes.own, ...remotes.ups].filter((r) => r.data.repoFull === repoSel)
      : remotes.own;
    return scoped.reduce(
      (acc, r) => ({
        open: acc.open + (kind === "pr" ? r.data.openPrCount : r.data.openIssueCount),
        closed: acc.closed + (kind === "pr" ? r.data.closedPrCount : r.data.closedIssueCount),
      }),
      { open: 0, closed: 0 }
    );
  }, [remotes, repoSel, kind]);

  // ── filtering pipeline ──
  const rows = useMemo(() => {
    const q = text.trim().toLowerCase();
    return allRows
      .filter((r) => qstate === "all" || (qstate === "open" ? r.state === "OPEN" : r.state !== "OPEN"))
      .filter((r) => {
        if (!viewer || situation === "all") return true;
        if (situation === "authored") return r.author === viewer;
        if (situation === "assigned") return r.assignees.includes(viewer);
        if (situation === "review") return r.reviewRequests.includes(viewer);
        return r.author === viewer || r.assignees.includes(viewer) || r.reviewRequests.includes(viewer);
      })
      .filter((r) => !author || r.author === author)
      .filter((r) => !label || r.labels.some((l) => l.name === label))
      .filter((r) => !assignee || r.assignees.includes(assignee))
      .filter((r) => rowMatches(q, r.title, r.number))
      .sort((a, b) => {
        if (sortBy === "bestmatch") {
          const ra = relevance(a, q);
          const rb = relevance(b, q);
          if (ra !== rb) return rb - ra;
          return (b.updatedAt || "").localeCompare(a.updatedAt || "");
        }
        const dir = sortOrder === "desc" ? -1 : 1;
        let cmp = 0;
        if (sortBy === "created") cmp = (a.createdAt || "").localeCompare(b.createdAt || "");
        else if (sortBy === "updated") cmp = (a.updatedAt || "").localeCompare(b.updatedAt || "");
        else if (sortBy === "comments") cmp = a.comments.length - b.comments.length;
        else cmp = reactionCount(a, reactionType) - reactionCount(b, reactionType);
        if (cmp !== 0) return cmp * dir;
        return (b.updatedAt || "").localeCompare(a.updatedAt || "");
      });
  }, [allRows, qstate, situation, author, label, assignee, text, viewer, sortBy, sortOrder, reactionType]);

  // facet vocabularies: derived from the rows in scope before facet narrowing
  const vocab = useMemo(() => {
    const pool = allRows.filter((r) => qstate === "all" || (qstate === "open" ? r.state === "OPEN" : r.state !== "OPEN"));
    const authors = [...new Set(pool.map((r) => r.author).filter(Boolean))].sort();
    const assignees = [...new Set(pool.flatMap((r) => r.assignees))].sort();
    const labelMap = new Map<string, number>();
    for (const r of pool) for (const l of r.labels) labelMap.set(l.name, (labelMap.get(l.name) ?? 0) + 1);
    const labels = [...labelMap.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    return { authors, assignees, labels };
  }, [allRows, qstate]);

  // rail entries: remotes that have any rows of this type at all
  const railRepos = useMemo(() => {
    const hasRows = (r: RemoteEntry) =>
      kind === "pr" ? r.data.prs.length > 0 : r.data.issues.length > 0;
    const countOf = (r: RemoteEntry) => (kind === "pr" ? r.data.openPrCount : r.data.openIssueCount);
    return {
      own: remotes.own.filter(hasRows).map((r) => ({ ...r, count: countOf(r) })),
      ups: remotes.ups.filter(hasRows).map((r) => ({ ...r, count: countOf(r) })),
    };
  }, [remotes, kind]);

  const situations: { key: SituationKey; label: string }[] = [
    { key: "all", label: typeLabel },
    { key: "authored", label: "Authored by me" },
    { key: "assigned", label: "Assigned to me" },
    { key: "involves", label: "Involves me" },
    ...(kind === "pr" ? [{ key: "review" as SituationKey, label: "Review requests" }] : []),
  ];

  const shown = expanded || text.trim() ? rows : rows.slice(0, CAP);
  const hidden = rows.length - shown.length;
  const singleRepo = repoSel !== null;
  const multiRemotePool = new Set(allRows.map((r) => r.repoFull)).size > 1;

  const chips: { qual: string; value: string; clear: () => void }[] = [
    // deleting the state token means ALL states — GitHub's tri-state, not a flip
    ...(qstate !== "all" ? [{ qual: "is", value: qstate, clear: () => setQstate("all") }] : []),
    ...(author ? [{ qual: "author", value: author, clear: () => setAuthor(null) }] : []),
    ...(label ? [{ qual: "label", value: label, clear: () => setLabel(null) }] : []),
    ...(assignee ? [{ qual: "assignee", value: assignee, clear: () => setAssignee(null) }] : []),
    ...(sortBy !== "created" || sortOrder !== "desc"
      ? [
          {
            qual: "sort",
            value: `${sortBy}-${sortOrder}`,
            clear: () => {
              setSortBy("created");
              setSortOrder("desc");
            },
          },
        ]
      : []),
  ];
  const dirty =
    text.trim() !== "" || qstate !== "open" || author !== null || label !== null || assignee !== null;
  const clearAll = () => {
    setQstate("open");
    setAuthor(null);
    setLabel(null);
    setAssignee(null);
    setText("");
  };

  return (
    <div className="flex gap-6 items-start">
      {/* ── left rail ── */}
      <nav className="sticky top-0 w-[188px] shrink-0 flex flex-col pt-1" aria-label="情境与仓库">
        {situations.map((sit) => (
          <RailButton
            key={sit.key}
            label={sit.label}
            bold={sit.key === "all"}
            active={situation === sit.key}
            onClick={() => setSituation(sit.key)}
          />
        ))}
        <div className="h-px bg-border-subtle my-2 mx-2" />
        <div className="px-2.5 pb-1 text-[11px] text-ink-muted">你的仓库</div>
        <RailButton
          label="全部"
          count={railRepos.own.reduce((n, r) => n + r.count, 0)}
          active={repoSel === null}
          onClick={() => setRepoSel(null)}
        />
        {railRepos.own.map((r) => (
          <RailButton
            key={r.data.repoFull}
            label={r.repoName}
            count={r.count}
            active={repoSel === r.data.repoFull}
            onClick={() => setRepoSel(r.data.repoFull)}
          />
        ))}
        {railRepos.ups.length > 0 && (
          <>
            <div className="px-2.5 pb-1 pt-2 text-[11px] text-ink-muted">上游</div>
            {railRepos.ups.map((r) => (
              <RailButton
                key={r.data.repoFull}
                label={r.data.repoFull}
                count={r.count}
                active={repoSel === r.data.repoFull}
                onClick={() => setRepoSel(r.data.repoFull)}
              />
            ))}
          </>
        )}
      </nav>

      {/* ── content ── */}
      <div className="flex-1 min-w-0">
        {/* search: inline-token box — tokens live inside the field, GitHub-style */}
        <div
          className="w-full flex items-center flex-wrap gap-1 px-2 py-[3px] mb-2 cursor-text"
          style={{
            background: "var(--cds-fill-secondary)",
            borderRadius: "var(--radius-lg)",
            boxShadow: searchFocused ? "var(--cds-focus-shadow)" : undefined,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) searchInputRef.current?.focus();
          }}
        >
          {chips.map((c) => (
            <span
              key={`${c.qual}:${c.value}`}
              className="inline-flex items-center gap-[3px] text-[11.5px] font-mono pl-2 pr-1 py-[1px] rounded-full bg-surface-2 border border-border-token leading-tight select-none"
            >
              <span className="text-ink-muted">{c.qual}:</span>
              <span className="text-ink-primary font-medium">{c.value}</span>
              <button
                type="button"
                aria-label={`移除 ${c.qual}:${c.value}`}
                onClick={c.clear}
                className="bg-transparent border-0 cursor-pointer text-ink-muted hover:text-ink-primary p-[1px] leading-none flex items-center"
              >
                <Icon name="x" size={9} />
              </button>
            </span>
          ))}
          <input
            ref={searchInputRef}
            type="text"
            className="flex-1 min-w-[110px] bg-transparent border-0 outline-none text-[12.5px] text-ink-primary placeholder:text-ink-muted py-[2px] px-0.5"
            style={{ fontFamily: "inherit" }}
            placeholder={chips.length ? "" : "搜索标题或编号，或用 is:open author:x label:y 限定符"}
            aria-label="搜索"
            value={text}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => {
              setSearchFocused(false);
              onSearchSubmit();
            }}
            onChange={(e) => onSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSearchSubmit();
            }}
          />
          {dirty && (
            <button
              type="button"
              aria-label="清除全部过滤"
              title="清除全部过滤"
              onClick={clearAll}
              className="bg-transparent border-0 cursor-pointer text-ink-muted hover:text-ink-primary p-0.5 leading-none flex items-center rounded-full"
            >
              <Icon name="x" size={11} />
            </button>
          )}
          <button
            type="button"
            aria-label="搜索"
            onClick={onSearchSubmit}
            className="bg-transparent border-0 cursor-pointer text-ink-muted hover:text-ink-secondary p-0.5 leading-none flex items-center"
          >
            <Icon name="magnifying-glass" size={12} />
          </button>
        </div>

        {/* filter bar: state segmented + facets */}
        <div className="flex items-center gap-2 py-1.5 mb-1">
          <div className="cds-segmented" role="radiogroup" aria-label="状态">
            <button
              type="button"
              role="radio"
              aria-checked={qstate === "open"}
              onClick={() => setQstate("open")}
              className={`cds-segmented__btn flex items-center gap-1.5 ${qstate === "open" ? "active" : ""}`}
            >
              Open
              <span className="tabular-nums text-ink-muted">{scopeTotals.open.toLocaleString("zh-CN")}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={qstate === "closed"}
              onClick={() => setQstate("closed")}
              className={`cds-segmented__btn flex items-center gap-1.5 ${qstate === "closed" ? "active" : ""}`}
            >
              Closed
              <span className="tabular-nums text-ink-muted">{scopeTotals.closed.toLocaleString("zh-CN")}</span>
            </button>
          </div>
          <div className="flex-1" />
          <FacetSelect
            label="Author"
            value={author}
            options={vocab.authors}
            onSelect={(v) => setAuthor(v === author ? null : v)}
          />
          <FacetSelect
            label="Label"
            value={label}
            options={vocab.labels}
            onSelect={(v) => setLabel(v === label ? null : v)}
          />
          <FacetSelect
            label="Assignee"
            value={assignee}
            options={vocab.assignees}
            onSelect={(v) => setAssignee(v === assignee ? null : v)}
          />
          <SortMenu
            sortBy={sortBy}
            sortOrder={sortOrder}
            reactionType={reactionType}
            onPickSort={(v) => setSortBy(v)}
            onPickOrder={(v) => setSortOrder(v)}
            onPickReaction={(t) => {
              setSortBy("reactions");
              setReactionType(t);
            }}
          />
        </div>

        {/* rows */}
        {rows.length === 0 ? (
          <div className="cds-empty-state py-14">
            <Icon name={kind === "pr" ? "git-pull-request" : "dot-outline"} size={20} className="text-ink-muted" />
            <div className="cds-empty-state__title">没有匹配的{typeLabel === "Pull requests" ? " Pull Request" : " Issue"}</div>
            <div className="cds-empty-state__hint">试试调整搜索或过滤条件</div>
          </div>
        ) : (
          <div className="flex flex-col">
            {shown.map((r) => (
              <TypeRowView
                key={`${r.repoFull}#${r.number}`}
                row={r}
                showRepo={multiRemotePool}
                onStart={onStart}
                onOpen={() => onOpen(rowToDetail(r, kind))}
              />
            ))}
            {hidden > 0 ? (
              <button
                type="button"
                className="w-full px-3 py-1.5 flex items-center gap-1.5 text-[12px] text-ink-secondary hover:bg-[var(--cds-fill-ghost-hover)] transition-colors bg-transparent border-0 cursor-pointer text-left rounded-lg"
                onClick={() => setExpanded(true)}
              >
                展开其余 {hidden} 条
                <Icon name="caret-down" size={11} />
              </button>
            ) : singleRepo ? (
              <a
                href={`https://github.com/${repoSel}/${kind === "pr" ? "pulls" : "issues"}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] text-ink-secondary hover:bg-[var(--cds-fill-ghost-hover)] transition-colors rounded-lg no-underline"
              >
                在 GitHub 上查看全部 {(qstate === "closed" ? scopeTotals.closed : qstate === "all" ? scopeTotals.open + scopeTotals.closed : scopeTotals.open).toLocaleString("zh-CN")} 个
                <Icon name="arrow-up-right" size={11} />
              </a>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function FacetSelect({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: string | null;
  options: string[];
  onSelect: (v: string) => void;
}) {
  if (options.length === 0) {
    return (
      <span className="text-[12px] text-ink-muted opacity-50 px-2 flex items-center gap-1">
        {label}
        <Icon name="caret-down" size={9} />
      </span>
    );
  }
  return (
    <PopoverMenu
      menuLabel={label}
      mode="radio"
      selectedValue={value ?? undefined}
      options={options.map((o) => ({ value: o, label: o }))}
      onSelect={onSelect}
      alignRight
      dropDown
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          type="button"
          ref={triggerRef}
          {...ariaProps}
          onClick={toggle}
          className={`cds-btn cds-btn--ghost cds-btn--xs flex items-center gap-1 ${
            value ? "text-ink-primary font-medium" : ""
          }`}
        >
          {value ? `${label}: ${value}` : label}
          <Icon name="caret-down" size={9} />
        </button>
      )}
    />
  );
}

function TypeRowView({
  row,
  showRepo,
  onStart,
  onOpen,
}: {
  row: TypeRow;
  showRepo: boolean;
  onStart: () => void;
  onOpen: () => void;
}) {
  const closed = row.state !== "OPEN";
  return (
    <RowShell dense open={onOpen} start={onStart} dimmed={closed}>
      {closed && (
        <span className="shrink-0 text-ink-muted" title={row.state === "MERGED" ? "已合并" : "已关闭"}>
          <Icon name={row.state === "MERGED" ? "git-merge" : "check"} size={11} />
        </span>
      )}
      <span className="text-[12px] text-ink-muted font-mono shrink-0">#{row.number}</span>
      <span className="truncate flex-1 min-w-0 text-[13px] text-ink-primary">
        {row.draft && <span className="text-ink-muted">[草稿] </span>}
        {row.title}
      </span>
      {showRepo && (
        <span className="text-[10.5px] text-ink-muted font-mono shrink-0 hidden lg:inline">
          {row.repoFull.split("/")[1]}
        </span>
      )}
      {row.labels.slice(0, 2).map((l) => (
        <span
          key={l.name}
          className="task-label text-[10px] px-1.5 py-0.5 rounded-full border shrink-0 hidden md:inline-block"
          style={labelHue(l.color)}
        >
          {l.name}
        </span>
      ))}
      {row.author && <span className="text-[11px] text-ink-muted shrink-0 hidden sm:inline">@{row.author}</span>}
      <span className="text-[11px] text-ink-muted shrink-0 pr-8">{timeAgo(row.updatedAt)}</span>
    </RowShell>
  );
}

// ── SortMenu: GitHub's two-section sort popover in claude-classic skin ──
// Two independent radio groups (Sort by / Order) live in one menu, which the
// generic PopoverMenu cannot express; Reactions carries a flyout of the eight
// reaction types. cds-popover-* classes keep the skin canonical.

function SortMenu({
  sortBy,
  sortOrder,
  reactionType,
  onPickSort,
  onPickOrder,
  onPickReaction,
}: {
  sortBy: "created" | "updated" | "comments" | "bestmatch" | "reactions";
  sortOrder: "asc" | "desc";
  reactionType: string;
  onPickSort: (v: "created" | "updated" | "comments" | "bestmatch" | "reactions") => void;
  onPickOrder: (v: "asc" | "desc") => void;
  onPickReaction: (t: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reactOpen, setReactOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      const menu = wrapRef.current?.querySelector<HTMLDivElement>('.cds-popover-menu[role="menu"]');
      const selected = menu?.querySelector<HTMLButtonElement>('.cds-popover-item[data-selected="true"]');
      (selected ?? menu?.querySelector<HTMLButtonElement>(".cds-popover-item"))?.focus();
    });
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setReactOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setReactOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const triggerLabel =
    sortBy === "bestmatch"
      ? "Best match"
      : sortBy === "created"
        ? sortOrder === "desc" ? "Newest" : "Oldest"
        : sortBy === "updated"
          ? sortOrder === "desc" ? "Recently updated" : "Least recently updated"
          : sortBy === "comments"
            ? sortOrder === "desc" ? "Most commented" : "Least commented"
            : sortOrder === "desc" ? "Most reactions" : "Least reactions";

  const sortItem = (key: typeof sortBy, label: string) => (
    <button
      key={key}
      type="button"
      className="cds-popover-item"
      role="menuitemradio"
      aria-checked={sortBy === key}
      data-selected={sortBy === key ? "true" : undefined}
      tabIndex={-1}
      onClick={() => {
        onPickSort(key);
        closeAndRefocus();
      }}
    >
      <span className="cds-popover-item-label">
        <span>{label}</span>
      </span>
      <span className="cds-popover-check">
        <Icon name="check" size={13} />
      </span>
    </button>
  );

  const close = () => {
    setOpen(false);
    setReactOpen(false);
  };
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const closeAndRefocus = () => {
    close();
    requestAnimationFrame(() => triggerBtnRef.current?.focus());
  };

  return (
    <div className="cds-popover-wrap" ref={wrapRef}>
      <button
        type="button"
        ref={triggerBtnRef}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="cds-btn cds-btn--ghost cds-btn--xs flex items-center gap-1"
      >
        <Icon name="arrows-down-up" size={11} />
        {triggerLabel}
        <Icon name="caret-down" size={9} />
      </button>
      <div
        className="cds-popover-menu align-right drop-down"
        role="menu"
        aria-label="排序"
        hidden={!open}
        onKeyDown={(e) => {
          const activeMenu =
            (document.activeElement as HTMLElement | null)?.closest?.('[role="menu"]') ?? e.currentTarget;
          const items = [...activeMenu.querySelectorAll<HTMLButtonElement>(".cds-popover-item")].filter(
            (el) => el.offsetParent !== null && el.closest('[role="menu"]') === activeMenu
          );
          const idx = items.findIndex((el) => el === document.activeElement);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            (items[(idx + 1) % items.length] ?? items[0])?.focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            (items[(idx - 1 + items.length) % items.length] ?? items[items.length - 1])?.focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            items[0]?.focus();
          } else if (e.key === "End") {
            e.preventDefault();
            items[items.length - 1]?.focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            closeAndRefocus();
          }
        }}
      >
        <div className="cds-menu-label" role="presentation">Sort by</div>
        {sortItem("created", "Created on")}
        {sortItem("updated", "Last updated")}
        {sortItem("comments", "Total comments")}
        {sortItem("bestmatch", "Best match")}
        <div className="relative">
          <button
            type="button"
            className="cds-popover-item"
            style={reactOpen ? { background: "var(--cds-fill-ghost-hover)" } : undefined}
            role="menuitemradio"
            aria-checked={sortBy === "reactions"}
            data-selected={sortBy === "reactions" ? "true" : undefined}
            aria-haspopup="menu"
            aria-expanded={reactOpen}
            onClick={() => setReactOpen((v) => !v)}
            onMouseEnter={() => setReactOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                e.stopPropagation();
                setReactOpen(true);
                requestAnimationFrame(() => {
                  wrapRef.current?.querySelector<HTMLButtonElement>('div[aria-label="Reactions"] .cds-popover-item')?.focus();
                });
              }
            }}
          >
            <span className="cds-popover-item-label">
              <span>Reactions</span>
            </span>
            <Icon name="caret-right" size={10} className="text-ink-muted" />
          </button>
          {reactOpen && (
            <div
              className="absolute z-10 min-w-[128px] rounded-[var(--radius-lg)] py-1"
              style={{
                right: "calc(100% - 4px)",
                top: 0,
                background: "var(--cds-surface-popover)",
                boxShadow: "var(--cds-shadow-popover)",
              }}
              role="menu"
              aria-label="Reactions"
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  e.stopPropagation();
                  setReactOpen(false);
                  requestAnimationFrame(() => {
                    wrapRef.current?.querySelector<HTMLButtonElement>('.cds-popover-item[aria-haspopup="menu"]')?.focus();
                  });
                }
              }}
            >
              {REACTION_TYPES.map(([type, emoji]) => (
                <button
                  key={type}
                  type="button"
                  className="cds-popover-item w-full"
                  tabIndex={-1}
                  role="menuitemradio"
                  aria-checked={sortBy === "reactions" && reactionType === type}
                  data-selected={sortBy === "reactions" && reactionType === type ? "true" : undefined}
                  onClick={() => {
                    onPickReaction(type);
                    close();
                  }}
                >
                  <span className="cds-popover-item-label">
                    <span className="w-4 text-center">{emoji}</span>
                    <span className="text-[11.5px]">{type.toLowerCase().replace("_", " ")}</span>
                  </span>
                  <span className="cds-popover-check">
                    <Icon name="check" size={13} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="cds-popover-separator" role="separator" />
        <div className="cds-menu-label" role="presentation">Order</div>
        {(["asc", "desc"] as const).map((ord) => (
          <button
            key={ord}
            type="button"
            className="cds-popover-item"
            role="menuitemradio"
            aria-checked={sortOrder === ord}
            data-selected={sortOrder === ord ? "true" : undefined}
            tabIndex={-1}
            onClick={() => {
              onPickOrder(ord);
              closeAndRefocus();
            }}
          >
            <span className="cds-popover-item-label">
              <span>{ord === "asc" ? "Oldest" : "Newest"}</span>
            </span>
            <span className="cds-popover-check">
              <Icon name="check" size={13} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
