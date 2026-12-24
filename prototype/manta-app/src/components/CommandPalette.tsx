import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ArtifactRecord,
  ChatSession,
  CodeFolderGroup,
  NavRoute,
  ProjectItem,
  ScheduledTaskItem,
  SearchFilterType,
} from "../types";
import { Dialog } from "./Dialog";
import { Icon, type IconName } from "./Icons";

interface CommandPaletteProps {
  open: boolean;
  initialTab?: SearchFilterType;
  sessions: ChatSession[];
  projects: ProjectItem[];
  artifacts: ArtifactRecord[];
  scheduledTasks: ScheduledTaskItem[];
  codeFolders: CodeFolderGroup[];
  onClose: () => void;
  onNavigate: (route: NavRoute) => void;
}

interface SearchRow {
  id: string;
  section: "Recents" | "Actions";
  title: string;
  subtitle?: string;
  badge?: string;
  icon: IconName;
  onSelect: () => void;
}

const FILTER_TABS: { id: SearchFilterType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "artifacts", label: "Artifacts" },
  { id: "sessions", label: "Sessions" },
  { id: "code", label: "Code" },
  { id: "projects", label: "Projects" },
  { id: "scheduled", label: "Scheduled" },
];

export function CommandPalette({
  open,
  initialTab = "all",
  sessions,
  projects,
  artifacts,
  scheduledTasks,
  codeFolders,
  onClose,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState<SearchFilterType>(initialTab);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setFilterType(initialTab);
      setSelectedIndex(0);
    }
  }, [open, initialTab]);

  const folderMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const f of codeFolders) m.set(f.id, f.name);
    return m;
  }, [codeFolders]);

  const rows = useMemo<SearchRow[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchRow[] = [];

    const matches = (...parts: (string | undefined)[]) =>
      !q || parts.some((p) => p?.toLowerCase().includes(q));

    if (filterType === "all" || filterType === "code" || filterType === "sessions") {
      for (const s of sessions) {
        if (filterType === "code" && s.mode !== "code") continue;
        if (filterType === "sessions" && s.mode !== "claude") continue;
        const folderName = s.folderId ? folderMap.get(s.folderId) : undefined;
        if (!matches(s.title, s.summary, folderName, s.prBadge?.label)) continue;
        list.push({
          id: `session-${s.id}`,
          section: "Recents",
          title: s.title,
          subtitle: s.mode === "code" ? folderName : s.updatedAt,
          badge: s.prBadge?.label,
          icon: s.mode === "code" ? "code" : "chat-circle",
          onSelect: () => {
            onNavigate(
              s.mode === "code"
                ? { mode: "code", view: "session", sessionId: s.id }
                : { mode: "claude", view: "chat", sessionId: s.id }
            );
            onClose();
          },
        });
      }
    }

    if (filterType === "all" || filterType === "projects") {
      for (const p of projects) {
        if (!matches(p.name, p.folderPath, p.description)) continue;
        list.push({
          id: `proj-${p.id}`,
          section: "Recents",
          title: p.name,
          subtitle: p.folderPath,
          icon: "stack",
          onSelect: () => {
            onNavigate({ mode: "claude", view: "projects", projectId: p.id });
            onClose();
          },
        });
      }
    }

    if (filterType === "all" || filterType === "artifacts") {
      for (const a of artifacts) {
        if (!matches(a.title, a.sessionTitle)) continue;
        list.push({
          id: `art-${a.id}`,
          section: "Recents",
          title: a.title,
          subtitle: a.sessionTitle,
          icon: "shapes",
          onSelect: () => {
            onNavigate({ mode: "claude", view: "artifacts" });
            onClose();
          },
        });
      }
    }

    if (filterType === "all" || filterType === "scheduled") {
      for (const t of scheduledTasks) {
        if (!matches(t.title, t.description, t.schedule)) continue;
        list.push({
          id: `task-${t.id}`,
          section: "Recents",
          title: t.title,
          subtitle: t.schedule,
          icon: "clock",
          onSelect: () => {
            onNavigate({ mode: "claude", view: "scheduled" });
            onClose();
          },
        });
      }
    }

    if (matches("New session", "New chat")) {
      list.push({
        id: "action-new-session",
        section: "Actions",
        title: "New session",
        icon: "plus",
        onSelect: () => {
          onNavigate({ mode: filterType === "code" ? "code" : "claude", view: "new" });
          onClose();
        },
      });
    }

    return list;
  }, [query, filterType, sessions, projects, artifacts, scheduledTasks, folderMap, onNavigate, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, filterType]);

  const recentRows = rows.filter((r) => r.section === "Recents");
  const actionRows = rows.filter((r) => r.section === "Actions");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (rows.length > 0) setSelectedIndex((prev) => (prev + 1) % rows.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (rows.length > 0) setSelectedIndex((prev) => (prev - 1 + rows.length) % rows.length);
    } else if (e.key === "ArrowRight" && !query) {
      e.preventDefault();
      const idx = FILTER_TABS.findIndex((t) => t.id === filterType);
      setFilterType(FILTER_TABS[(idx + 1) % FILTER_TABS.length].id);
    } else if (e.key === "ArrowLeft" && !query) {
      e.preventDefault();
      const idx = FILTER_TABS.findIndex((t) => t.id === filterType);
      setFilterType(FILTER_TABS[(idx - 1 + FILTER_TABS.length) % FILTER_TABS.length].id);
    } else if (e.key === "Enter" && rows[selectedIndex]) {
      e.preventDefault();
      rows[selectedIndex].onSelect();
    }
  };

  let runningIdx = 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabel="Search"
      alignTop
      maxWidth={672}
      className="cds-command"
      initialFocusRef={inputRef}
    >
      {/* Search input header */}
      <div className="cds-command-input-row">
        <Icon name="magnifying-glass" size={16} className="text-ink-muted shrink-0" />
        <input
          ref={inputRef}
          type="text"
          className="cds-command-input"
          placeholder="Search"
          aria-label="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
          aria-label="Close"
          onClick={onClose}
        >
          <Icon name="x" size={15} />
        </button>
      </div>

      {/* 6 Type filter tabs */}
      <div
        role="tablist"
        aria-label="Type"
        className="flex items-center gap-1 px-3 py-2 border-b border-border-token overflow-x-auto"
      >
        {FILTER_TABS.map((tab) => {
          const active = filterType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cds-btn cds-btn--xs ${
                active
                  ? "cds-btn--secondary font-medium text-ink-primary"
                  : "cds-btn--ghost text-ink-secondary"
              }`}
              onClick={() => setFilterType(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Results listbox */}
      <div
        className="cds-command-list"
        style={{ height: "min(440px, calc(100dvh - 300px))", maxHeight: "none" }}
        role="listbox"
        aria-label="Command palette options"
      >
        {rows.length === 0 ? (
          <div className="cds-empty-state py-10">
            <Icon name="magnifying-glass" size={24} className="text-ink-muted" />
            <div className="cds-empty-title">No matching results</div>
            <p className="cds-empty-hint">Try another keyword or switch category tab.</p>
          </div>
        ) : (
          <>
            {recentRows.length > 0 && (
              <div className="flex flex-col gap-0.5 mb-1.5">
                <div className="cds-sidebar-section">Recents</div>
                {recentRows.map((row) => {
                  const idx = runningIdx++;
                  const selected = idx === selectedIndex;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className="cds-session-row w-full border-0 text-left"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={row.onSelect}
                    >
                      <span className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Icon name={row.icon} size={15} className="text-ink-muted shrink-0" />
                        <span className="truncate text-[13.5px] text-ink-primary">
                          {row.title}
                        </span>
                        {row.subtitle && (
                          <span className="truncate text-[12.5px] text-ink-muted">
                            · {row.subtitle}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        {row.badge && (
                          <span className="text-[11.5px] font-mono text-ink-muted">
                            {row.badge}
                          </span>
                        )}
                        {selected && <Icon name="dots-three" size={15} className="text-ink-secondary" />}
                        {selected && (
                          <kbd className="px-1.5 py-0.5 rounded bg-ink-primary text-surface-1 text-[10.5px] font-mono">
                            ↵
                          </kbd>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {actionRows.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <div className="cds-sidebar-section">Actions</div>
                {actionRows.map((row) => {
                  const idx = runningIdx++;
                  const selected = idx === selectedIndex;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className="cds-session-row w-full border-0 text-left"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={row.onSelect}
                    >
                      <span className="flex items-center gap-2.5 min-w-0 flex-1">
                        <Icon name={row.icon} size={15} className="text-ink-muted shrink-0" />
                        <span className="truncate text-[13.5px] text-ink-primary">
                          {row.title}
                        </span>
                      </span>
                      {selected && (
                        <kbd className="px-1.5 py-0.5 rounded bg-ink-primary text-surface-1 text-[10.5px] font-mono shrink-0">
                          ↵
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer keyboard hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-t border-border-token bg-surface-0 text-[11.5px] text-ink-muted">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1">
            <span>Close</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              Esc
            </kbd>
          </span>
          <span className="inline-flex items-center gap-1">
            <span>Change type</span>
            <kbd className="px-1 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              ←
            </kbd>
            <kbd className="px-1 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              →
            </kbd>
          </span>
          <span className="inline-flex items-center gap-1">
            <span>Filters</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              /
            </kbd>
          </span>
          <span className="inline-flex items-center gap-1">
            <span>Actions</span>
            <kbd className="px-1 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              ⌥
            </kbd>
            <kbd className="px-1 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
              ↵
            </kbd>
          </span>
        </div>
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--xxs text-ink-muted"
          onClick={() => {
            onNavigate({ mode: "claude", view: "new" });
            onClose();
          }}
        >
          <span>Compose</span>
          <kbd className="px-1.5 py-0.5 rounded border border-border-token bg-surface-2 font-mono text-[10.5px]">
            Tab
          </kbd>
        </button>
      </div>
    </Dialog>
  );
}
