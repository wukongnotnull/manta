import { ui } from "../i18n/locale";
import { useEffect, useRef, useState } from "react";
import type {
  TaskInboxAssigned,
  TaskInboxData,
  TaskInboxPr,
  TaskProjectBoard,
  TaskRepoGroup,
} from "../types";
import { Icon } from "./Icons";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { TypeSituation } from "./TasksTypeSituation";
import {
  ChecksBadge,
  RowShell,
  SectionHead,
  labelHue,
  timeAgo,
  waitingDays,
  type DetailData,
  type OpenDetail,
} from "./tasksShared";

interface TasksViewProps {
  taskRepos: TaskRepoGroup[];
  taskProjects: TaskProjectBoard[];
  taskInbox: TaskInboxData;
  onShowToast: (message: string) => void;
}

type SituationId = "inbox" | "issues" | "prs" | "boards";

// ── Inbox rows (loose density) ──────────────────────────────────────

function inboxPrDetail(pr: TaskInboxPr): DetailData {
  return {
    kind: "pr",
    number: pr.number,
    title: pr.title,
    url: pr.url,
    repoFull: pr.repoFull,
    author: pr.author,
    createdAt: pr.createdAt,
    updatedAt: pr.updatedAt,
    state: "OPEN",
    body: pr.body,
    comments: pr.comments,
    labels: [],
    draft: pr.draft,
    checks: pr.checks,
  };
}

function InboxPrRow({ pr, flavor, onStart, onOpen }: { pr: TaskInboxPr; flavor: "review" | "authoring"; onStart: () => void; onOpen: OpenDetail }) {
  return (
    <RowShell open={() => onOpen(inboxPrDetail(pr))} start={onStart}>
      <span className="flex-1 min-w-0">
        <span className="flex items-baseline gap-2 min-w-0">
          <span className="text-[12.5px] text-ink-muted font-mono shrink-0">#{pr.number}</span>
          <span className="truncate text-[13.5px] text-ink-primary">
            {pr.draft && <span className="text-ink-muted">{ui("[草稿]")} </span>}
            {pr.title}
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11.5px] text-ink-muted">
          {flavor === "review" && pr.author && <span>@{pr.author}</span>}
          <span className="font-mono text-[11px]">{pr.repoFull}</span>
          {flavor === "review" && <span className="text-ink-secondary">{waitingDays(pr.updatedAt)}</span>}
          {flavor === "authoring" && <ChecksBadge checks={pr.checks} />}
        </span>
      </span>
      <span className="text-[11.5px] text-ink-muted shrink-0 pr-14">{timeAgo(pr.updatedAt)}</span>
    </RowShell>
  );
}

function assignedDetail(item: TaskInboxAssigned): DetailData {
  return {
    kind: item.kind,
    number: item.number,
    title: item.title,
    url: item.url,
    repoFull: item.repoFull,
    author: item.author,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    state: "OPEN",
    body: item.body,
    comments: item.comments,
    labels: item.labels,
  };
}

function InboxAssignedRow({ item, onStart, onOpen }: { item: TaskInboxAssigned; onStart: () => void; onOpen: OpenDetail }) {
  return (
    <RowShell open={() => onOpen(assignedDetail(item))} start={onStart}>
      <span className="mt-0.5 shrink-0 self-start pt-0.5">
        <Icon name={item.kind === "pr" ? "git-pull-request" : "circle-dot"} size={13} className="text-ink-muted" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-baseline gap-2 min-w-0">
          <span className="text-[12.5px] text-ink-muted font-mono shrink-0">#{item.number}</span>
          <span className="truncate text-[13.5px] text-ink-primary">{item.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11.5px] text-ink-muted">
          <span className="font-mono text-[11px]">{item.repoFull}</span>
          {item.labels.slice(0, 3).map((l) => (
            <span key={l.name} className="task-label text-[10.5px] px-1.5 py-0.5 rounded-full border" style={labelHue(l.color)}>
              {l.name}
            </span>
          ))}
        </span>
      </span>
      <span className="text-[11.5px] text-ink-muted shrink-0 pr-14">{timeAgo(item.updatedAt)}</span>
    </RowShell>
  );
}

export function TasksView({ taskRepos, taskProjects, taskInbox, onShowToast }: TasksViewProps) {
  const [tab, setTab] = useState<SituationId>("inbox");
  const [detail, setDetail] = useState<DetailData | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const savedScroll = useRef(0);

  const start = () => onShowToast(ui("原型中不真的启动 agent 会话"));

  const openDetail = (d: DetailData) => {
    savedScroll.current = scrollRef.current?.scrollTop ?? 0;
    setDetail(d);
  };
  const closeDetail = () => setDetail(null);

  // The list stays mounted (hidden) while the detail page is open so
  // situation-private state — search query, filters — survives the trip.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = detail ? 0 : savedScroll.current;
  }, [detail]);

  const inboxCount = taskInbox.review.length + taskInbox.authoring.length + taskInbox.assigned.length;

  const tabs: { id: SituationId; label: string; badge?: number }[] = [
    { id: "inbox", label: ui("需要你的"), badge: inboxCount },
    { id: "issues", label: "Issues" },
    { id: "prs", label: "Pull requests" },
    { id: "boards", label: "Projects" },
  ];

  return (
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-10">
      {detail && (
        <div className="max-w-[1000px] mx-auto">
          <ItemDetail item={detail} onBack={closeDetail} onStart={start} />
        </div>
      )}
      <div className={`max-w-[1000px] mx-auto ${detail ? "hidden" : ""}`}>
        <div className="flex items-center gap-3 mt-0 mb-1">
          <h1 className="font-prose text-[26px] font-medium text-ink-primary">{ui("任务")}</h1>
        </div>

        {/* Matrix navigation: 需要你的 is the cross-type inbox GitHub lacks;
            the other three are type tabs with situation × repo rails inside. */}
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 mb-4" aria-label={ui("情境")}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => setTab(t.id)}
              className={`relative flex whitespace-nowrap items-center gap-1.5 pb-2 pt-1 bg-transparent border-0 cursor-pointer text-[13.5px] transition-colors ${
                tab === t.id ? "text-ink-primary font-medium" : "text-ink-muted hover:text-ink-secondary"
              }`}
            >
              {t.label}
              {t.badge != null && t.badge > 0 && (
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-surface-2 text-ink-muted tabular-nums">
                  {t.badge.toLocaleString("zh-CN")}
                </span>
              )}
              {tab === t.id && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink-primary rounded-full" />}
            </button>
          ))}
        </nav>

        {/* ── 需要你的 ─────────────────────────────────────────── */}
        {tab === "inbox" && (
          <section aria-label={ui("需要你的")}>
            {inboxCount === 0 ? (
              <div className="flex items-center gap-2 justify-center py-16 text-ink-muted text-[13.5px]">
                <Icon name="check" size={15} className="text-success" />
                {ui("没有需要你处理的事项")}
              </div>
            ) : (
              <>
                {taskInbox.review.length > 0 && (
                  <div>
                    <SectionHead icon="bell" title={ui("待你评审")} count={taskInbox.review.length} />
                    <div className="flex flex-col">
                      {taskInbox.review.map((p) => (
                        <InboxPrRow key={p.url} pr={p} flavor="review" onStart={start} onOpen={openDetail} />
                      ))}
                    </div>
                  </div>
                )}
                {taskInbox.authoring.length > 0 && (
                  <div>
                    <SectionHead icon="git-pull-request" title={ui("你的进行中")} count={taskInbox.authoring.length} />
                    <div className="flex flex-col">
                      {taskInbox.authoring.map((p) => (
                        <InboxPrRow key={p.url} pr={p} flavor="authoring" onStart={start} onOpen={openDetail} />
                      ))}
                    </div>
                  </div>
                )}
                {taskInbox.assigned.length > 0 && (
                  <div>
                    <SectionHead icon="user" title={ui("分配给你")} count={taskInbox.assigned.length} />
                    <div className="flex flex-col">
                      {taskInbox.assigned.map((i) => (
                        <InboxAssignedRow key={i.url} item={i} onStart={start} onOpen={openDetail} />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            <div className="mt-8 px-1">
              <button
                type="button"
                className="flex items-center gap-1.5 text-[12.5px] text-ink-muted hover:text-ink-secondary bg-transparent border-0 cursor-pointer transition-colors"
                onClick={() => onShowToast(ui("原型中不真的连接 Jira"))}
              >
                <Icon name="plug" size={13} />
                {ui("连接 Jira 等更多来源")}
              </button>
            </div>
          </section>
        )}

        {/* ── type tabs: the GitHub matrix ───────────────────────── */}
        {tab === "issues" && (
          <TypeSituation kind="issue" taskRepos={taskRepos} viewer={taskInbox.viewer} onStart={start} onOpen={openDetail} />
        )}
        {tab === "prs" && (
          <TypeSituation kind="pr" taskRepos={taskRepos} viewer={taskInbox.viewer} onStart={start} onOpen={openDetail} />
        )}

        {/* ── Projects ───────────────────────────────────────────── */}
        {tab === "boards" && (
          <section aria-label="Projects">
            {taskProjects.length === 0 ? (
              <div className="text-center py-14 text-ink-muted text-[13.5px]">{ui("没有 GitHub Projects 看板")}</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                {taskProjects.map((b) => (
                  <BoardCard key={b.number} board={b} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

// ── Detail page ─────────────────────────────────────────────────
// The row click destination. Flat, quiet layout: metadata and actions up
// top, then the body as prose, then the comment thread. The 开始 action
// repeats here because the detail page is where the dispatch decision
// actually happens.
function ItemDetail({ item, onBack, onStart }: { item: DetailData; onBack: () => void; onStart: () => void }) {
  const kindLabel = item.kind === "pr" ? "Pull Request" : "Issue";
  const stateLabel = item.state === "MERGED" ? ui("已合并") : item.state === "CLOSED" ? ui("已关闭") : ui("开放");
  return (
    <div className="pt-1 pb-8 max-w-[760px]">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-[12.5px] text-ink-muted hover:text-ink-secondary bg-transparent border-0 cursor-pointer transition-colors -ml-1 px-1 py-1"
      >
        <Icon name="caret-left" size={12} />
        {ui("返回")}
      </button>

      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1.5 text-[12px] text-ink-muted">
        <Icon name={item.kind === "pr" ? "git-pull-request" : "circle-dot"} size={12} />
        <span>{kindLabel}</span>
        <span className="text-ink-muted">·</span>
        <span className="font-mono text-[11.5px]">{item.repoFull}</span>
        <span className="font-mono">#{item.number}</span>
        <span className="text-ink-muted">·</span>
        {item.state === "OPEN" || !item.state ? (
          <span className="inline-flex items-center gap-1 text-success">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            {stateLabel}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-ink-secondary">
            <Icon name={item.state === "MERGED" ? "git-merge" : "check"} size={11} />
            {stateLabel}
          </span>
        )}
      </div>

      <h1 className="font-prose text-[22px] leading-snug font-semibold text-ink-primary mt-2.5 tracking-[-0.01em]">
        {item.draft && <span className="text-ink-muted">{ui("[草稿]")} </span>}
        {item.title}
      </h1>

      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-2 text-[12px] text-ink-muted">
        {item.author && <span>@{item.author}</span>}
        {item.createdAt && (
          <>
            <span className="text-ink-muted">·</span>
            <span>{timeAgo(item.createdAt)}{ui("打开")}</span>
          </>
        )}
        <span className="text-ink-muted">·</span>
        <span>{timeAgo(item.updatedAt)}{ui("更新")}</span>
        {item.branch && (
          <>
            <span className="text-ink-muted">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11.5px]">
              <Icon name="git-branch" size={11} />
              {item.branch}
            </span>
          </>
        )}
        {item.checks && (
          <>
            <span className="text-ink-muted">·</span>
            <ChecksBadge checks={item.checks} />
          </>
        )}
      </div>

      {item.labels.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
          {item.labels.map((l) => (
            <span key={l.name} className="task-label text-[11px] px-2 py-0.5 rounded-full border" style={labelHue(l.color)}>
              {l.name}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mt-4">
        <button type="button" className="cds-btn cds-btn--primary cds-btn--sm" onClick={onStart}>
          {ui("开始")}
          <Icon name="arrow-up-right" size={11} />
        </button>
        <a href={item.url} target="_blank" rel="noreferrer" className="cds-btn cds-btn--secondary cds-btn--sm no-underline">
          {ui("在 GitHub 中查看")}
          <Icon name="arrow-square-out" size={11} />
        </a>
      </div>

      <div className="mt-7">
        {item.body.trim() ? (
          <MarkdownRenderer content={item.body} />
        ) : (
          <p className="text-[13px] text-ink-muted">{ui("（没有描述）")}</p>
        )}
      </div>

      {item.comments.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center gap-1.5 mb-4">
            <Icon name="chat-circle" size={13} className="text-ink-muted" />
            <span className="text-[12.5px] font-medium text-ink-secondary">{ui("评论")}</span>
            <span className="text-[11.5px] text-ink-muted">{item.comments.length}</span>
          </div>
          <div className="flex flex-col gap-7">
            {item.comments.map((c, i) => (
              <div key={i}>
                <div className="flex items-center gap-1.5 text-[12px] mb-2">
                  <span className="font-medium text-ink-secondary">@{c.author}</span>
                  <span className="text-ink-muted">·</span>
                  <span className="text-ink-muted">{timeAgo(c.createdAt)}</span>
                </div>
                <MarkdownRenderer content={c.body} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function BoardCard({ board }: { board: TaskProjectBoard }) {
  return (
    <a
      href={board.url}
      target="_blank"
      rel="noreferrer"
      className="rounded-xl border border-border-token bg-surface-0 px-4 py-3 flex items-center gap-3 hover:bg-surface-2 transition-colors"
    >
      <span className="w-8 h-8 rounded-lg bg-surface-2 border border-border-subtle flex items-center justify-center shrink-0">
        <Icon name="kanban" size={15} className="text-ink-secondary" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block truncate text-[13.5px] text-ink-primary">{board.title}</span>
        <span className="block text-[11.5px] text-ink-muted mt-0.5">{board.itemCount} {ui("个条目")}</span>
      </span>
      <Icon name="arrow-up-right" size={13} className="text-ink-muted shrink-0" />
    </a>
  );
}
