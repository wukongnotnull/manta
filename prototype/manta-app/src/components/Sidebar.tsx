import { ui } from "../i18n/locale";
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  BotItem,
  ChatSession,
  CodeFolderGroup,
  NamedGroup,
  NavRoute,
  ProjectItem,
  SettingsTabId,
} from "../types";
import { Dialog } from "./Dialog";
import { LanguageDialog } from "./LanguageDialog";
import { LANGUAGE_OPTIONS } from "../i18n/languages";
import { useMenuLanguage } from "../i18n/useMenuLanguage";
import { AgentUsagePopover } from "./AgentUsagePopover";
import { Icon } from "./Icons";
import { MenuTrigger, NestedMenu, type MenuNode, type MenuPlacement } from "./NestedMenu";

interface SidebarProps {
  route: NavRoute;
  sessions: ChatSession[];
  bots: BotItem[];
  projects: ProjectItem[];
  codeFolders: CodeFolderGroup[];
  collapsed: boolean;
  hoverOpen: boolean;
  width: number;
  canGoBack: boolean;
  canGoForward: boolean;
  onWidthChange: (width: number) => void;
  onToggleCollapse: () => void;
  onHoverOpenChange: (open: boolean) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onNavigate: (route: NavRoute) => void;
  onOpenCodeSession: (sessionId: string, openSplitView?: boolean) => void;
  splitSessionIds?: string[];
  focusedSplitSessionId?: string;
  onOpenSearch: (initialTab?: "all" | "sessions" | "code") => void;
  onOpenSettings: (tab?: SettingsTabId) => void;
  onCreateProject: () => void;
  onCreateScheduledTask: (kind: "claude" | "manual") => void;
  onCreateSection: () => void;
  onShowToast: (message: string) => void;
  onToggleFolderCollapse: (folderId: string) => void;
  onSetAllFoldersCollapsed: (collapsed: boolean) => void;
  onMoveFolder: (folderId: string, direction: -1 | 1) => void;
  onArchiveSessions: (ids: string[]) => void;
  onRequestDeleteSessions: (ids: string[], groupName: string) => void;
  sections: NamedGroup[];
  groups: NamedGroup[];
  sessionMenu: (session: ChatSession) => MenuNode[];
  projectMenu: (project: ProjectItem) => MenuNode[];
  renameRequest: { id: string; nonce: number } | null;
  onRenameSession: (id: string, nextTitle: string) => void;
}

// Nav items the user can pin through "Edit sidebar…"; unpinned ones live under More.
const CODE_NAV_ITEMS = [
  { id: "tasks", get label() { return ui("任务"); }, icon: "list-checks", view: "tasks" },
  { id: "artifacts", get label() { return ui("产物"); }, icon: "copy", view: "artifacts" },
  { id: "skills", get label() { return ui("技能与插件"); }, icon: "book-open", view: "skills" },
  { id: "plugins", get label() { return ui("扩展"); }, icon: "squares-four", view: "plugins" },
  { id: "automations", get label() { return ui("自动化"); }, icon: "clock", view: "scheduled" },
  { id: "mobile", get label() { return ui("Manta 手机端"); }, icon: "device-mobile", view: "mobile" },
] as const;
type CodeNavId = (typeof CODE_NAV_ITEMS)[number]["id"];

const ACTIVITY_WINDOWS = ["1d", "3d", "7d", "30d", "All"] as const;
const CODE_VIEW_DEFAULTS = {
  groupBy: "Folder",
  sortBy: "Last updated",
  lastActivity: "All",
  metadata: true,
  scheduled: true,
  sideChats: true,
  emptyGroups: true,
  listsInFull: false,
};

const BOT_VIEW_DEFAULTS = {
  sortBy: "Last updated",
  lastActivity: "All",
};

/** Submenu of mutually exclusive options that shows the current value on its parent row. */
function choice(
  label: string,
  options: readonly string[],
  current: string,
  onPick: (value: string) => void
): MenuNode {
  return {
    id: label,
    label,
    hint: current,
    children: options.map<MenuNode>((opt) => ({
      id: `${label}-${opt}`,
      label: opt,
      checked: opt === current,
      onSelect: () => onPick(opt),
    })),
  };
}

function groupSessions(list: ChatSession[], labelOf: (s: ChatSession) => string) {
  const groups: { label: string; items: ChatSession[] }[] = [];
  for (const s of list) {
    const label = labelOf(s);
    const group = groups.find((g) => g.label === label);
    if (group) group.items.push(s);
    else groups.push({ label, items: [s] });
  }
  return groups;
}

interface FloatingMenuState {
  kind: "session" | "project" | "group";
  id: string;
  anchor: { left: number; top: number; right: number; bottom: number };
  placement: MenuPlacement;
  groupLabel?: string;
  groupItems?: MenuNode[];
}

export function Sidebar({
  route,
  sessions,
  bots,
  projects,
  codeFolders,
  collapsed,
  hoverOpen,
  width,
  canGoBack,
  canGoForward,
  onWidthChange,
  onToggleCollapse,
  onHoverOpenChange,
  onGoBack,
  onGoForward,
  onNavigate,
  onOpenCodeSession,
  splitSessionIds = [],
  focusedSplitSessionId,
  onOpenSearch,
  onOpenSettings,
  onCreateSection,
  onShowToast,
  onToggleFolderCollapse,
  onSetAllFoldersCollapsed,
  onMoveFolder,
  onArchiveSessions,
  onRequestDeleteSessions,
  sections,
  sessionMenu,
  projectMenu,
  renameRequest,
  onRenameSession,
}: SidebarProps) {
  const [codeView, setCodeView] = useState(CODE_VIEW_DEFAULTS);
  const [botView, setBotView] = useState(BOT_VIEW_DEFAULTS);
  const [codeNav, setCodeNav] = useState<Record<CodeNavId, boolean>>({ tasks: true, artifacts: true, skills: true, plugins: true, automations: true, mobile: true });
  const [editSidebarOpen, setEditSidebarOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const language = useMenuLanguage();
  const { t } = language;
  const [menuState, setMenuState] = useState<FloatingMenuState | null>(null);
  const [botCollapsed, setBotCollapsed] = useState<Record<string, boolean>>({});
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const renameInputRef = useRef<HTMLInputElement | null>(null);

  const NAV_VIEW: Record<CodeNavId, string> = {
    tasks: "tasks",
    artifacts: "artifacts",
    skills: "skills",
    plugins: "plugins",
    automations: "scheduled",
    mobile: "mobile",
  };
  const codeNavActive = (id: CodeNavId) =>
    route.mode === "code" &&
    (id === "automations"
      ? route.view === "scheduled" || route.view === "scheduled-new"
      : route.view === NAV_VIEW[id]);
  // An unpinned page that is open takes over the More row, as in the local app.
  const morePage = CODE_NAV_ITEMS.find((item) => !codeNav[item.id] && codeNavActive(item.id))?.label ?? null;

  const codeSessions = useMemo(() => {
    const list = sessions.filter((s) => s.mode === "code" && !s.archived && !s.botId);
    return codeView.sortBy === "Name" ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [sessions, codeView.sortBy]);

  const codeSessionsByFolder = useMemo(() => {
    const map = new Map<string, ChatSession[]>();
    for (const f of codeFolders) map.set(f.id, []);
    for (const s of codeSessions) {
      if (s.sectionId) continue;
      const key = s.folderId || codeFolders[0]?.id;
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [codeSessions, codeFolders]);

  const botSessionsByBot = useMemo(() => {
    const map = new Map<string, ChatSession[]>();
    for (const bot of bots) map.set(bot.id, []);
    for (const s of sessions) {
      if (s.mode !== "code" || s.archived || !s.botId) continue;
      if (!map.has(s.botId)) map.set(s.botId, []);
      map.get(s.botId)!.push(s);
    }
    if (botView.sortBy === "Name") {
      for (const list of map.values()) list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return map;
  }, [sessions, bots, botView.sortBy]);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [renamingId]);

  const openFloatingMenu = (kind: "session" | "project", id: string, x: number, y: number) =>
    setMenuState({ kind, id, anchor: { left: x, top: y, right: x, bottom: y }, placement: "point" });

  const openMenuFromRow = (kind: "session" | "project", id: string, targetEl: HTMLElement) =>
    setMenuState({ kind, id, anchor: targetEl.getBoundingClientRect(), placement: "bottom-end" });

  const openGroupMenu = (
    e: React.MouseEvent,
    target: {
      label: string;
      list: ChatSession[];
      folderId?: string;
      folderIndex?: number;
    }
  ) => {
    e.preventDefault();
    const count = target.list.length;
    const movable = target.folderId !== undefined && target.folderIndex !== undefined;
    const items: MenuNode[] = [
      {
        id: "new-session",
        label: "New session",
        onSelect: () =>
          onNavigate(
            target.folderId
              ? { mode: "code", view: "new", folderId: target.folderId }
              : { mode: "code", view: "new" }
          ),
      },
      { type: "separator" },
      {
        id: "move-up",
        label: "Move up",
        disabled: !movable || target.folderIndex === 0,
        onSelect: () => target.folderId && onMoveFolder(target.folderId, -1),
      },
      {
        id: "move-down",
        label: "Move down",
        disabled: !movable || target.folderIndex === codeFolders.length - 1,
        onSelect: () => target.folderId && onMoveFolder(target.folderId, 1),
      },
      { type: "separator" },
      { id: "select-all", label: "Select all", disabled: true },
      { type: "separator" },
      {
        id: "archive-all",
        label: `Archive all (${count})`,
        disabled: count === 0,
        onSelect: () => onArchiveSessions(target.list.map((s) => s.id)),
      },
      {
        id: "delete-all",
        label: `Delete all sessions (${count})`,
        danger: true,
        disabled: count === 0,
        onSelect: () => onRequestDeleteSessions(target.list.map((s) => s.id), target.label),
      },
    ];
    setMenuState({
      kind: "group",
      id: target.label,
      anchor: { left: e.clientX, top: e.clientY, right: e.clientX, bottom: e.clientY },
      placement: "point",
      groupLabel: target.label,
      groupItems: items,
    });
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (collapsed) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(236, Math.min(380, Math.round(startW + (ev.clientX - startX))));
      onWidthChange(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startRename = (s: ChatSession) => {
    setMenuState(null);
    setRenamingId(s.id);
    setRenameDraft(s.title);
  };

  useEffect(() => {
    const target = renameRequest && sessions.find((x) => x.id === renameRequest.id);
    if (target) startRename(target);
    // Only a new request should start a rename, not later session updates.
  }, [renameRequest]);

  const commitRename = () => {
    if (!renamingId) return;
    const trimmed = renameDraft.trim();
    if (trimmed) onRenameSession(renamingId, trimmed);
    setRenamingId(null);
  };

  const activeMenuSession =
    menuState?.kind === "session"
      ? sessions.find((s) => s.id === menuState.id) ?? null
      : null;
  const activeMenuProject =
    menuState?.kind === "project"
      ? projects.find((p) => p.id === menuState.id) ?? null
      : null;

  const codeViewMenu = (): MenuNode[] => {
    const set = (key: "groupBy" | "sortBy" | "lastActivity") => (value: string) =>
      setCodeView((prev) => ({ ...prev, [key]: value }));
    const toggle = (key: "metadata" | "scheduled" | "sideChats" | "emptyGroups" | "listsInFull", label: string): MenuNode => ({
      id: key,
      label,
      checkbox: codeView[key],
      onSelect: () => setCodeView((prev) => ({ ...prev, [key]: !prev[key] })),
    });
    const isDefault = JSON.stringify(codeView) === JSON.stringify(CODE_VIEW_DEFAULTS);
    return [
      choice("Group by", ["Date", "Status", "Folder", "Environment", "None"], codeView.groupBy, set("groupBy")),
      choice("Sort by", ["Last updated", "Name"], codeView.sortBy, set("sortBy")),
      choice("Last activity", ACTIVITY_WINDOWS, codeView.lastActivity, set("lastActivity")),
      {
        id: "show",
        label: "Show",
        children: [
          toggle("metadata", "Metadata"),
          { type: "separator" },
          toggle("scheduled", "Scheduled"),
          toggle("sideChats", "Side chats"),
          toggle("emptyGroups", "Empty groups"),
          toggle("listsInFull", "Lists in full"),
          ...(sections.length
            ? [
                { type: "separator" } as MenuNode,
                { type: "label", label: "Sections" } as MenuNode,
                ...sections.map<MenuNode>((sec) => ({ id: `sec-${sec.id}`, label: sec.name, checkbox: true })),
              ]
            : []),
        ],
      },
      { type: "separator" },
      {
        id: "collapse-all",
        label: "Collapse all",
        disabled: codeView.groupBy !== "Folder" || codeFolders.every((f) => f.collapsed),
        onSelect: () => onSetAllFoldersCollapsed(true),
      },
      {
        id: "expand-all",
        label: "Expand all",
        disabled: codeView.groupBy !== "Folder" || codeFolders.every((f) => !f.collapsed),
        onSelect: () => onSetAllFoldersCollapsed(false),
      },
      { type: "separator" },
      { id: "new-section", label: "New section", onSelect: onCreateSection },
      { type: "separator" },
      {
        id: "reset",
        label: "Reset to defaults",
        disabled: isDefault,
        onSelect: () => setCodeView(CODE_VIEW_DEFAULTS),
      },
      {
        id: "view-all",
        label: "View all",
        onSelect: () => onNavigate({ mode: "code", view: "sessions", tab: "active" }),
      },
      {
        id: "view-archived",
        label: "View archived",
        onSelect: () => onNavigate({ mode: "code", view: "sessions", tab: "archived" }),
      },
    ];
  };

  const botViewMenu = (): MenuNode[] => {
    const set = (key: "sortBy" | "lastActivity") => (value: string) =>
      setBotView((prev) => ({ ...prev, [key]: value }));
    const allCollapsed = bots.every((bot) => botCollapsed[bot.id] ?? true);
    const allExpanded = bots.every((bot) => !(botCollapsed[bot.id] ?? true));
    const isDefault =
      JSON.stringify(botView) === JSON.stringify(BOT_VIEW_DEFAULTS) &&
      bots.every((bot) => (botCollapsed[bot.id] ?? true) === true);
    const setAllCollapsed = (collapsed: boolean) =>
      setBotCollapsed(Object.fromEntries(bots.map((bot) => [bot.id, collapsed])));
    return [
      choice("Sort by", ["Last updated", "Name"], botView.sortBy, set("sortBy")),
      choice("Last activity", ACTIVITY_WINDOWS, botView.lastActivity, set("lastActivity")),
      { type: "separator" },
      {
        id: "bots-collapse-all",
        label: "Collapse all",
        disabled: allCollapsed,
        onSelect: () => setAllCollapsed(true),
      },
      {
        id: "bots-expand-all",
        label: "Expand all",
        disabled: allExpanded,
        onSelect: () => setAllCollapsed(false),
      },
      { type: "separator" },
      {
        id: "bots-reset",
        label: "Reset to defaults",
        disabled: isDefault,
        onSelect: () => {
          setBotView(BOT_VIEW_DEFAULTS);
          setBotCollapsed({});
        },
      },
      {
        id: "bots-view-all",
        label: "View all",
        onSelect: () => onNavigate({ mode: "code", view: "sessions", tab: "active", source: "bots" }),
      },
      {
        id: "bots-view-archived",
        label: "View archived",
        onSelect: () => onNavigate({ mode: "code", view: "sessions", tab: "archived", source: "bots" }),
      },
    ];
  };

  const funnelButton = (items: () => MenuNode[], suffix = "") => (
    <MenuTrigger
      label="Group and sort"
      items={items}
      placement="right-start"
      anchorClosest=".cds-session-row"
      edgeClosest="aside"
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          ref={triggerRef}
          type="button"
          className="cds-session-more"
          aria-label={`Group and sort${suffix}`}
          title="Group and sort"
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          {...ariaProps}
        >
          <Icon name="funnel-simple" size={13} />
        </button>
      )}
    />
  );

  const groupAndSortButton = (suffix = "") => funnelButton(codeViewMenu, suffix);
  const botGroupAndSortButton = () => funnelButton(botViewMenu, " for bots");

  const [usageOpen, setUsageOpen] = useState(false);
  const notInPrototype = (what: string) => () => onShowToast(`${what} is not part of this prototype`);

  // Children follow their parent so nested (forked or "Nest under") sessions stay together.
  const orderNested = (list: ChatSession[]) => {
    const ids = new Set(list.map((x) => x.id));
    const walk = (parent: ChatSession, depth: number): { session: ChatSession; depth: number }[] => [
      { session: parent, depth },
      ...list.filter((x) => x.parentSessionId === parent.id).flatMap((x) => walk(x, depth + 1)),
    ];
    return list
      .filter((x) => !x.parentSessionId || !ids.has(x.parentSessionId))
      .flatMap((top) => walk(top, 0));
  };

  const renderCodeSession = ({ session: s, depth }: { session: ChatSession; depth: number }) => {
    // In split view every session open in a pane stays filled, but the focused
    // pane's row carries the strong active treatment while the others stay lighter,
    // so the focus target reads at a glance (user decision 2026-12-22).
    const inSplit = splitSessionIds.length > 1;
    const splitOpen = inSplit && splitSessionIds.includes(s.id);
    const splitFocused = splitOpen && s.id === focusedSplitSessionId;
    const isActive = inSplit
      ? splitFocused
      : route.mode === "code" && route.view === "session" && route.sessionId === s.id;
    const isMenuOpen = menuState?.kind === "session" && menuState.id === s.id;
    const isRenaming = renamingId === s.id;
    const nested = depth > 0;
    const hasNested = sessions.some((x) => x.parentSessionId === s.id && !x.archived);
    return (
      <div
        key={s.id}
        className="cds-session-row items-start py-2"
        style={{ height: "auto", marginLeft: depth * 20 || undefined }}
        data-nested={nested ? "true" : undefined}
        data-active={isActive ? "true" : undefined}
        data-split-focused={splitFocused ? "true" : undefined}
        data-split-open={splitOpen && !splitFocused ? "true" : undefined}
        data-menu-open={isMenuOpen ? "true" : undefined}
        onClick={(e) => {
          if (!isRenaming) onOpenCodeSession(s.id, e.altKey);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          openFloatingMenu("session", s.id, e.clientX, e.clientY);
        }}
      >
        <div className="flex flex-col min-w-0 flex-1 gap-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {isRenaming ? (
              <input
                ref={renameInputRef}
                type="text"
                className="cds-session-rename"
                value={renameDraft}
                aria-label="Rename session"
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setRenameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitRename();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setRenamingId(null);
                  }
                }}
                onBlur={commitRename}
              />
            ) : (
              <span className="truncate text-[13px] text-ink-primary font-medium">{s.title}</span>
            )}
            {hasNested && <Icon name="caret-right" size={11} className="shrink-0 text-ink-muted" />}
            {s.prBadge && (
              <span
                className={`cds-badge shrink-0 ${s.prBadge.merged ? "cds-badge--success" : ""}`}
                style={{ height: 18, fontSize: 10.5, padding: "0 6px" }}
              >
                {s.prBadge.label}
              </span>
            )}
          </div>
          {codeView.metadata && (
            <span className="truncate text-[12px] text-ink-muted">{s.summary}</span>
          )}
        </div>
        {s.unread && <span className="cds-unread-dot mt-1.5" data-unread="true" role="img" aria-label="Unread" />}
        <button
          type="button"
          className="cds-session-more mt-0.5"
          aria-label={`More options for ${s.title}`}
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          onClick={(e) => {
            e.stopPropagation();
            openMenuFromRow("session", s.id, e.currentTarget);
          }}
        >
          <Icon name="dots-three" size={14} />
        </button>
      </div>
    );
  };

  return (
    <>
      {collapsed && (
        <div
          className="cds-sidebar-edge-trigger"
          aria-hidden="true"
          onMouseEnter={() => onHoverOpenChange(true)}
        />
      )}

      <aside
        className="cds-sidebar"
        aria-label="Sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        data-hover-open={collapsed && hoverOpen ? "true" : "false"}
        style={!collapsed ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
        onMouseEnter={() => {
          if (collapsed && hoverOpen) onHoverOpenChange(true);
        }}
        onMouseLeave={() => {
          if (collapsed && hoverOpen) onHoverOpenChange(false);
        }}
      >
        <div className="cds-sidebar-inner">
          {/* Top bar: traffic-light spacer + hide sidebar + back/forward + Claude/Code switcher */}
          <div className="cds-sidebar-top cds-desktop-drag-strip gap-1">
            <div className="flex items-center gap-0.5 min-w-0">
              <div className="cds-traffic-light-slot" aria-hidden="true" />
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label={collapsed ? "Pin sidebar open" : "Hide sidebar"}
                title={collapsed ? "Pin sidebar open" : "Hide sidebar"}
                onClick={onToggleCollapse}
              >
                <Icon name="sidebar-simple" size={16} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label="Back"
                title="Back"
                disabled={!canGoBack}
                onClick={onGoBack}
              >
                <Icon name="caret-left" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label="Forward"
                title="Forward"
                disabled={!canGoForward}
                onClick={onGoForward}
              >
                <Icon name="caret-right" size={14} />
              </button>
            </div>

            
          </div>

          {/* Scrollable sidebar body */}
          <div className="cds-sidebar-scroll">
              <>
                <nav aria-label="Navigation" className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "code" && route.view === "new" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "code", view: "new" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="plus" size={15} className="shrink-0" />
                      <span className="truncate">{ui("新建会话")}</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘N</span>
                  </button>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    onClick={() => onOpenSearch("code")}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="magnifying-glass" size={15} className="shrink-0" />
                      <span className="truncate">{ui("搜索")}</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘K</span>
                  </button>

                  {CODE_NAV_ITEMS.filter((item) => codeNav[item.id]).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="cds-session-row w-full border-0 text-left"
                      data-active={codeNavActive(item.id) ? "true" : undefined}
                      onClick={() => onNavigate({ mode: "code", view: item.view })}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon name={item.icon} size={15} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                    </button>
                  ))}

                  <MenuTrigger
                    label="More navigation items"
                    placement="right-start"
                    items={() => {
                      const hidden = CODE_NAV_ITEMS.filter((item) => !codeNav[item.id]);
                      return [
                        ...hidden.map<MenuNode>((item) => ({
                          id: item.id,
                          label: item.label,
                          icon: item.icon,
                          onSelect: () => onNavigate({ mode: "code", view: item.view }),
                        })),
                        ...(hidden.length ? [{ type: "separator" } as MenuNode] : []),
                        { id: "edit-sidebar", label: "Edit sidebar…", onSelect: () => setEditSidebarOpen(true) },
                      ];
                    }}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-session-row w-full border-0 text-left"
                        data-active={morePage ? "true" : undefined}
                        aria-label={morePage ?? ui("更多")}
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon name="dots-three" size={15} className="shrink-0" />
                          <span className="truncate">{morePage ?? ui("更多")}</span>
                        </span>
                      </button>
                    )}
                  />
                </nav>

                {bots.length > 0 && (
                  <>
                    <div className="cds-session-row shrink-0 mt-4 mb-1" style={{ height: 28 }}>
                      <h2 className="truncate flex-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted opacity-80 m-0">
                        {ui("机器人")}
                      </h2>
                      {botGroupAndSortButton()}
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {bots.map((bot) => {
                        const list = botSessionsByBot.get(bot.id) ?? [];
                        const isCollapsed = botCollapsed[bot.id] ?? true;
                        return (
                          <div key={bot.id} className="flex flex-col gap-0.5">
                            <div
                              className="cds-session-row"
                              style={{ height: 28 }}
                              onContextMenu={(e) => openGroupMenu(e, { label: bot.name, list })}
                            >
                              <button
                                type="button"
                                className="flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer flex-1 min-w-0 text-left text-[11.5px] font-medium text-ink-muted"
                                onClick={() => setBotCollapsed((prev) => ({ ...prev, [bot.id]: !isCollapsed }))}
                                aria-expanded={!isCollapsed}
                              >
                                <span className="truncate">{bot.name}</span>
                                <Icon
                                  name={isCollapsed ? "caret-right" : "caret-down"}
                                  size={11}
                                  className="shrink-0"
                                />
                              </button>
                              {isCollapsed && list.some((x) => x.unread) && <span className="cds-unread-dot" data-unread="true" role="img" aria-label="Unread" />}
                            </div>
                            {!isCollapsed && orderNested(list).map(renderCodeSession)}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Code sessions, grouped as chosen in Group and sort */}
                <div className="cds-session-row shrink-0 mt-4 mb-1" style={{ height: 28 }}>
                  <h2 className="truncate flex-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted opacity-80 m-0">
                    {ui("项目")}
                  </h2>
                  {groupAndSortButton()}
                </div>
                <div className="flex flex-col gap-2.5">
                  {sections.map((section) => (
                    <div key={section.id} className="flex flex-col gap-0.5">
                      <div
                        className="cds-session-row"
                        style={{ height: 28 }}
                        onContextMenu={(e) =>
                          openGroupMenu(e, {
                            label: section.name,
                            list: codeSessions.filter((x) => x.sectionId === section.id),
                          })
                        }
                      >
                        <span className="truncate flex-1 text-[11.5px] font-medium text-ink-muted">
                          {section.name}
                        </span>
                      </div>
                      {orderNested(codeSessions.filter((x) => x.sectionId === section.id)).map(
                        renderCodeSession
                      )}
                    </div>
                  ))}

                  {codeView.groupBy === "Folder"
                    ? codeFolders.map((folder, folderIndex) => {
                        const list = codeSessionsByFolder.get(folder.id) ?? [];
                        const isCollapsed = Boolean(folder.collapsed);
                        if (!list.length && !codeView.emptyGroups) return null;
                        return (
                          <div key={folder.id} className="flex flex-col gap-0.5">
                            <div
                              className="cds-session-row"
                              style={{ height: 28 }}
                              onContextMenu={(e) =>
                                openGroupMenu(e, { label: folder.name, list, folderId: folder.id, folderIndex })
                              }
                            >
                              <button
                                type="button"
                                className="flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer flex-1 min-w-0 text-left text-[11.5px] font-medium text-ink-muted"
                                onClick={() => onToggleFolderCollapse(folder.id)}
                                aria-expanded={!isCollapsed}
                              >
                                <span className="truncate">{folder.name}</span>
                                <Icon
                                  name={isCollapsed ? "caret-right" : "caret-down"}
                                  size={11}
                                  className="shrink-0"
                                />
                              </button>
                              {isCollapsed && list.some((x) => x.unread) && <span className="cds-unread-dot" data-unread="true" role="img" aria-label="Unread" />}
                              <button
                                type="button"
                                className="cds-session-more"
                                aria-label={`New session in ${folder.name}`}
                                title={`New session in ${folder.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onNavigate({ mode: "code", view: "new", folderId: folder.id });
                                }}
                              >
                                <Icon name="plus" size={13} />
                              </button>
                            </div>
                            {!isCollapsed && orderNested(list).map(renderCodeSession)}
                          </div>
                        );
                      })
                    : groupSessions(
                        codeSessions.filter((x) => !x.sectionId),
                        (x) =>
                          codeView.groupBy === "Date"
                            ? x.updatedAt.split(",")[0]
                            : codeView.groupBy === "Status"
                              ? x.prBadge
                                ? x.prBadge.merged
                                  ? "Merged"
                                  : "In review"
                                : "No pull request"
                              : codeView.groupBy === "Environment"
                                ? (x.environment ?? "Local")
                                : ""
                      ).map((group) => (
                        <div key={group.label} className="flex flex-col gap-0.5">
                          <div
                            className="cds-session-row"
                            style={{ height: 28 }}
                            onContextMenu={(e) =>
                              openGroupMenu(e, { label: group.label || "Sessions", list: group.items })
                            }
                          >
                            <span className="truncate flex-1 text-[11.5px] font-medium text-ink-muted">
                              {group.label || "Sessions"}
                            </span>
                          </div>
                          {orderNested(group.items).map(renderCodeSession)}
                        </div>
                      ))}
                </div>
              </>
          </div>

          {/* Footer strip — mirrors real Manta: settings / help / agent usage / locate session */}
          <div className="cds-sidebar-footer">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label={ui("设置")}
                title={ui("设置")}
                onClick={() => onOpenSettings("general")}
              >
                <Icon name="gear" size={16} />
              </button>
              <MenuTrigger
                label={t("Help")}
                placement="top-start"
                items={() => [
                  { id: "shortcuts", label: t("Keyboard shortcuts"), onSelect: () => onShowToast(ui("⌘N 新建 · ⌘K 搜索 · ⌘, 设置")) },
                  { id: "language", label: t("Language"), hint: LANGUAGE_OPTIONS.find(option => option.code === language.locale)?.localName, onSelect: () => requestAnimationFrame(() => setLanguageOpen(true)) },
                  { type: "separator" },
                  { id: "feedback", label: t("Feedback"), onSelect: notInPrototype("Sending feedback") },
                  { id: "onboarding", label: t("Onboarding"), onSelect: notInPrototype("Onboarding") },
                  { id: "docs", label: t("Docs"), onSelect: notInPrototype("Documentation") },
                  { id: "changelog", label: t("View changelog"), onSelect: notInPrototype("The changelog") },
                  { type: "separator" },
                  { id: "github", label: "GitHub", onSelect: () => window.open("https://github.com/wukongnotnull/manta", "_blank") },
                  { id: "discord", label: "Discord", onSelect: notInPrototype("Discord") },
                  { id: "x", label: "X", onSelect: notInPrototype("X") },
                  { type: "separator" },
                  { id: "check-update", label: t("Updates"), onSelect: () => onShowToast(ui("Manta 0.2.7 已是最新")) },
                  { type: "separator" },
                  { id: "restart", label: t("Restart"), onSelect: notInPrototype("Restarting") },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                    aria-label={t("Help")}
                    title={t("Help")}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="question" size={16} />
                  </button>
                )}
              />
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-usage-btn"
                aria-label={ui("Agent 用量（即将耗尽）")}
                title={ui("Agent 用量（即将耗尽）")}
                aria-expanded={usageOpen}
                onClick={() => setUsageOpen((v) => !v)}
              >
                <Icon name="gauge" size={16} />
                <span className="cds-usage-dot" aria-hidden="true" />
              </button>
              {usageOpen && (
                <AgentUsagePopover onClose={() => setUsageOpen(false)} onNotice={onShowToast} onOpenUsageSettings={() => onOpenSettings("usage-account")} />
              )}
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label={ui("定位当前会话")}
                title={ui("定位当前会话")}
                onClick={() => {
                  document
                    .querySelector(".cds-session-row[data-active='true'], .cds-session-row[aria-current]")
                    ?.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
              >
                <Icon name="crosshair" size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Resizable sidebar splitter */}
        {!collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            className="absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize"
            onPointerDown={handleResizePointerDown}
            onDoubleClick={() => onWidthChange(288)}
          />
        )}
      </aside>

      <LanguageDialog {...language} open={languageOpen} onClose={() => setLanguageOpen(false)} />
      <Dialog
        open={editSidebarOpen}
        onClose={() => setEditSidebarOpen(false)}
        ariaLabel="Edit sidebar"
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Edit sidebar</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setEditSidebarOpen(false)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-2.5">
          {CODE_NAV_ITEMS.map((item) => (
            <label key={item.id} className="flex items-center gap-3 text-[13.5px] text-ink-primary cursor-pointer">
              <input
                type="checkbox"
                checked={codeNav[item.id]}
                style={{ accentColor: "var(--cds-text-primary)", width: 16, height: 16 }}
                onChange={(e) => setCodeNav((prev) => ({ ...prev, [item.id]: e.target.checked }))}
              />
              <Icon name={item.icon} size={15} className="text-ink-secondary" />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--strong cds-btn--sm"
            onClick={() => setEditSidebarOpen(false)}
          >
            Done
          </button>
        </div>
      </Dialog>

      {/* Floating menu for a session, pinned project, or session group */}
      {menuState && (activeMenuSession || activeMenuProject || menuState.kind === "group") && (
        <NestedMenu
          label={`More options for ${menuState.kind === "group" ? menuState.groupLabel : activeMenuSession?.title ?? activeMenuProject?.name}`}
          items={
            menuState.kind === "group"
              ? (menuState.groupItems ?? [])
              : activeMenuSession
                ? sessionMenu(activeMenuSession)
                : projectMenu(activeMenuProject!)
          }
          anchor={menuState.anchor}
          placement={menuState.placement}
          onClose={() => setMenuState(null)}
        />
      )}
    </>
  );
}
