import { ui, useLocale } from "./i18n/locale";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityPanel } from "./components/ActivityPanel";
import { ArtifactsView } from "./components/ArtifactsView";
import { CommandPalette } from "./components/CommandPalette";
import { CreateProjectDialog } from "./components/CreateProjectDialog";
import { Dialog } from "./components/Dialog";
import { Composer } from "./components/Composer";
import { CodeSplitSessionPane, type SplitSidePanelApi } from "./components/CodeSplitSessionPane";
import { Icon, IconSprite, SparkIcon } from "./components/Icons";
import { MessageItem } from "./components/MessageItem";
import { MenuTrigger } from "./components/NestedMenu";
import { MobileView } from "./components/MobileView";
import { PluginsView } from "./components/PluginsView";
import { ProjectsView } from "./components/ProjectsView";
import { RecentsView } from "./components/RecentsView";
import { ScheduledTaskForm } from "./components/ScheduledTaskForm";
import { ScheduledView } from "./components/ScheduledView";
import { SettingsModal } from "./components/SettingsModal";
import { CapabilityLibrary } from "./components/CapabilityLibrary";
import { TasksView } from "./components/TasksView";
import { useSidePanels, type SidePanelKind } from "./components/SidePanel";
import { Sidebar } from "./components/Sidebar";
import { buildProjectMenu, buildSessionMenu, type SessionMenuContext } from "./utils/sessionMenu";
import {
  buildSimulatedReply,
  getActiveThread,
  INITIAL_BOTS,
  INITIAL_CODE_FOLDERS,
  INITIAL_PROJECTS,
  INITIAL_SESSIONS,
  INITIAL_SETTINGS,
  INITIAL_SCHEDULED,
  INITIAL_PLUGINS,
  INITIAL_AGENTS,
  INITIAL_HOSTS,
  INITIAL_TASKS,
  INITIAL_TASK_PROJECTS,
  INITIAL_TASK_INBOX,
  INITIAL_WORKTREES,
  INITIAL_BRANCHES,
  INITIAL_DIRTY_COUNTS,
} from "./data/sourceData";
import type {
  NamedGroup,
  AppMode,
  AppSettingsState,
  ArtifactRecord,
  AttachmentItem,
  ChatSession,
  CodeFolderGroup,
  MessageNode,
  ModelOption,
  NavRoute,
  PermissionMode,
  ProjectItem,
  ResolvedTheme,
  ScheduledTaskItem,
  SearchFilterType,
  SettingsTabId,
} from "./types";
import {
  formatShortTime,
  getGreeting,
  playClassicChime,
  RUNTIME_GUARDS,
} from "./utils/guards";

interface ActiveStream {
  sessionId: string;
  msgId: string;
  intervalId: number;
}

export default function App() {
  const interfaceLocale = useLocale();
  useEffect(() => { document.documentElement.lang = interfaceLocale; }, [interfaceLocale]);
  const [settings, setSettings] = useState<AppSettingsState>(INITIAL_SETTINGS);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false
  );
  const [windowFocused, setWindowFocused] = useState(true);

  // Atomic navigation history stack (prevents index/entries desync on repeated clicks)
  const [navState, setNavState] = useState<{ entries: NavRoute[]; index: number }>({
    entries: [
      {
        mode: "code",
        view: "session",
        sessionId: (INITIAL_SESSIONS.find((x) => x.mode === "code") ?? INITIAL_SESSIONS[0]).id,
      },
    ],
    index: 0,
  });
  const route = navState.entries[navState.index] ?? navState.entries[0];
  const mode: AppMode = route.mode;

  // Data state (100% sanitized local prototype data)
  const [sessions, setSessions] = useState<ChatSession[]>(INITIAL_SESSIONS);
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [codeFolders, setCodeFolders] = useState<CodeFolderGroup[]>(INITIAL_CODE_FOLDERS);
  const [artifacts, setArtifacts] = useState<ArtifactRecord[]>([]);
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTaskItem[]>(INITIAL_SCHEDULED);
  const [sections, setSections] = useState<NamedGroup[]>([]);
  const [groups, setGroups] = useState<NamedGroup[]>([]);
  const [renameRequest, setRenameRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ ids: string[]; title: string } | null>(null);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // Layout & panels
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const [manualCollapsed, setManualCollapsed] = useState(false);
  const [narrowCollapsed, setNarrowCollapsed] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(`(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx - 1}px)`).matches
      : false
  );
  const [sidebarHoverOpen, setSidebarHoverOpen] = useState(false);
  // Closing the hover-open drawer is deferred and cancellable: slipping past the
  // overlay edge or moving into the window title strip (which visually continues
  // the same control band) must not slam it shut before the user can click.
  const sidebarHoverCloseTimer = useRef<number | null>(null);
  const cancelSidebarHoverClose = useCallback(() => {
    if (sidebarHoverCloseTimer.current != null) {
      clearTimeout(sidebarHoverCloseTimer.current);
      sidebarHoverCloseTimer.current = null;
    }
  }, []);
  const scheduleSidebarHoverClose = useCallback(() => {
    cancelSidebarHoverClose();
    sidebarHoverCloseTimer.current = window.setTimeout(() => {
      sidebarHoverCloseTimer.current = null;
      setSidebarHoverOpen(false);
    }, 350);
  }, [cancelSidebarHoverClose]);
  useEffect(() => cancelSidebarHoverClose, [cancelSidebarHoverClose]);
  const handleSidebarHoverOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        cancelSidebarHoverClose();
        setSidebarHoverOpen(true);
      } else {
        scheduleSidebarHoverClose();
      }
    },
    [cancelSidebarHoverClose, scheduleSidebarHoverClose]
  );
  const [activityPanelOpen, setActivityPanelOpen] = useState(true);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [splitPaneIds, setSplitPaneIds] = useState<string[]>([]);
  const [focusedSplitPaneIndex, setFocusedSplitPaneIndex] = useState(0);
  const [expandedSplitPaneIndex, setExpandedSplitPaneIndex] = useState<number | null>(null);
  const [splitActivityOpen, setSplitActivityOpen] = useState<Record<string, boolean>>({});
  // In split view every pane owns its side panel; shortcuts target the focused pane
  // through this registry instead of the window-level panel.
  const [splitColumnSizes, setSplitColumnSizes] = useState<Record<string, number>>({});
  const splitPanelApis = useRef(new Map<string, SplitSidePanelApi>());
  const registerSplitPanelApi = useCallback((sessionId: string, api: SplitSidePanelApi | null) => {
    if (api) splitPanelApis.current.set(sessionId, api);
    else if (splitPanelApis.current.get(sessionId) === api || api === null) splitPanelApis.current.delete(sessionId);
  }, []);

  // Split column widths are stored as fractions of the row width, so resized columns
  // keep their ratio when the window resizes instead of leaving a gap or overflowing.
  const MIN_SPLIT_COLUMN_WIDTH = 320;
  const startSplitColumnResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, leftId: string, rightId: string) => {
      e.preventDefault();
      const resizerEl = e.currentTarget;
      const leftEl = resizerEl.previousElementSibling as HTMLElement | null;
      const rightEl = resizerEl.nextElementSibling as HTMLElement | null;
      if (!leftEl || !rightEl) return;
      const startX = e.clientX;
      const startLeft = leftEl.getBoundingClientRect().width;
      const startRight = rightEl.getBoundingClientRect().width;
      let dragging = false;
      const onMove = (ev: PointerEvent) => {
        const delta = ev.clientX - startX;
        if (!dragging && Math.abs(delta) <= 4) return;
        if (!dragging) {
          dragging = true;
          resizerEl.setAttribute("data-dragging", "true");
          document.documentElement.setAttribute("data-pane-dragging", "true");
        }
        const clamped = Math.max(
          MIN_SPLIT_COLUMN_WIDTH - startLeft,
          Math.min(delta, startRight - MIN_SPLIT_COLUMN_WIDTH)
        );
        const rowWidth = resizerEl.parentElement?.getBoundingClientRect().width ?? startLeft + startRight;
        setSplitColumnSizes((prev) => ({
          ...prev,
          [leftId]: (startLeft + clamped) / rowWidth,
          [rightId]: (startRight - clamped) / rowWidth,
        }));
      };
      const onUp = () => {
        resizerEl.removeAttribute("data-dragging");
        document.documentElement.removeAttribute("data-pane-dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    []
  );

  const stepSplitColumnResize = useCallback((resizerEl: HTMLElement, leftId: string, rightId: string, delta: number) => {
    const leftEl = resizerEl.previousElementSibling as HTMLElement | null;
    const rightEl = resizerEl.nextElementSibling as HTMLElement | null;
    if (!leftEl || !rightEl) return;
    const startLeft = leftEl.getBoundingClientRect().width;
    const startRight = rightEl.getBoundingClientRect().width;
    const clamped = Math.max(
      MIN_SPLIT_COLUMN_WIDTH - startLeft,
      Math.min(delta, startRight - MIN_SPLIT_COLUMN_WIDTH)
    );
    const rowWidth = resizerEl.parentElement?.getBoundingClientRect().width ?? startLeft + startRight;
    setSplitColumnSizes((prev) => ({
      ...prev,
      [leftId]: (startLeft + clamped) / rowWidth,
      [rightId]: (startRight - clamped) / rowWidth,
    }));
  }, []);

  const resetSplitColumnSizes = useCallback((leftId: string, rightId: string) => {
    setSplitColumnSizes((prev) => {
      if (!(leftId in prev) && !(rightId in prev)) return prev;
      const next = { ...prev };
      delete next[leftId];
      delete next[rightId];
      return next;
    });
  }, []);
  // The panels hook is created further down (it needs the active folder); shortcuts and
  // the Activity panel reach it through this ref.
  const chatColumnRef = useRef<HTMLDivElement | null>(null);
  const [chatColumnWidth, setChatColumnWidth] = useState(Number.POSITIVE_INFINITY);
  useEffect(() => {
    const el = chatColumnRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setChatColumnWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const openPanelTabRef = useRef<(kind: SidePanelKind) => void>(() => {});
  const openSidePanelTab = useCallback((kind: SidePanelKind) => {
    setSidePanelOpen(true);
    openPanelTabRef.current(kind);
  }, []);
  const [savedEnvs, setSavedEnvs] = useState<Record<string, boolean>>({});

  // Composer state
  const [composerText, setComposerText] = useState("");
  const [composerAttachments, setComposerAttachments] = useState<AttachmentItem[]>([]);
  const [model, setModel] = useState<ModelOption>("Default model");
  const [welcomeProjectId, setWelcomeProjectId] = useState<string | undefined>(undefined);
  const [selectedFolderId, setSelectedFolderId] = useState<string>((INITIAL_CODE_FOLDERS.find((f) => f.name === "manta") ?? INITIAL_CODE_FOLDERS[0]).id);
  const [codeEnvironment, setCodeEnvironment] = useState<"Local" | "Cloud">("Local");
  const [permissionMode, setPermissionMode] = useState<PermissionMode>("Accept edits");
  const [autoMode, setAutoMode] = useState(false);

  // Modals & search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialTab, setSearchInitialTab] = useState<SearchFilterType>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("general");

  // Streaming & toast
  const [streamTick, setStreamTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeStreamsRef = useRef<Map<string, ActiveStream>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const chatStreamRef = useRef<HTMLDivElement | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastUserScrollInputAtRef = useRef(0);
  const isScrollPinnedRef = useRef(true);

  const sidebarCollapsed = manualCollapsed || narrowCollapsed;

  const resolvedTheme: ResolvedTheme =
    settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const updateSetting = useCallback(
    <K extends keyof AppSettingsState>(key: K, value: AppSettingsState[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // System dark media listener
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync theme, font, window active, and Electron native theme
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-mode", resolvedTheme);
    root.classList.toggle("dark", resolvedTheme === "dark");
    window.claudeDesktop?.setTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", settings.responseFont);
  }, [settings.responseFont]);

  useEffect(() => {
    const effectiveActive = windowFocused && settings.windowActiveOverride;
    document.documentElement.setAttribute("data-window-active", String(effectiveActive));
  }, [windowFocused, settings.windowActiveOverride]);

  // Electron macOS desktop shell sync
  useEffect(() => {
    const desktop = window.claudeDesktop;
    const root = document.documentElement;
    if (!desktop?.isElectron) {
      root.setAttribute("data-platform", "web");
      return;
    }

    root.setAttribute("data-platform", desktop.platform);
    let isFullScreen = false;

    const syncTrafficSpacer = () => {
      if (desktop.platform !== "macos-desktop") return;
      if (isFullScreen) {
        root.style.setProperty("--cds-traffic-light-spacer", "0px");
        return;
      }
      const zoom = desktop.getZoomFactor?.() || 1;
      const spacer = Math.round(74 / Math.min(zoom, 1));
      root.style.setProperty("--cds-traffic-light-spacer", `${spacer}px`);
    };

    void desktop.getState().then((state) => {
      setWindowFocused(state.isFocused);
      isFullScreen = state.isFullScreen;
      syncTrafficSpacer();
    });

    const offFocus = desktop.onFocusChange((focused) => setWindowFocused(focused));
    const offFullScreen = desktop.onFullScreenChange((fs) => {
      isFullScreen = fs;
      syncTrafficSpacer();
    });
    window.addEventListener("resize", syncTrafficSpacer);

    return () => {
      offFocus();
      offFullScreen();
      window.removeEventListener("resize", syncTrafficSpacer);
      root.style.removeProperty("--cds-traffic-light-spacer");
    };
  }, []);

  // Responsive <900px auto-collapse (preserving manual collapse)
  useEffect(() => {
    const mq = window.matchMedia(
      `(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx - 1}px)`
    );
    const onChange = (e: MediaQueryListEvent) => setNarrowCollapsed(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Navigation helper with atomic Back/Forward history stack
  const navigate = useCallback((next: NavRoute) => {
    setNavState((prev) => {
      const sliced = prev.entries.slice(0, prev.index + 1);
      const current = sliced[sliced.length - 1];
      if (JSON.stringify(current) === JSON.stringify(next)) {
        return prev;
      }
      const nextEntries = [...sliced, next];
      return { entries: nextEntries, index: nextEntries.length - 1 };
    });
    setSidebarHoverOpen(false);
  }, []);

  const focusSplitPane = useCallback(
    (index: number) => {
      const bounded = Math.max(0, Math.min(index, splitPaneIds.length - 1));
      setFocusedSplitPaneIndex(bounded);
      const id = splitPaneIds[bounded];
      if (id) navigate({ mode: "code", view: "session", sessionId: id });
    },
    [splitPaneIds, navigate]
  );

  const toggleSplitPaneExpand = useCallback(
    (index: number) => {
      if (index < 0 || index >= splitPaneIds.length) return;
      focusSplitPane(index);
      setExpandedSplitPaneIndex((current) => (current === index ? null : index));
    },
    [splitPaneIds.length, focusSplitPane]
  );

  const toggleSplitPaneActivity = useCallback((sessionId: string) => {
    setSplitActivityOpen((prev) => ({ ...prev, [sessionId]: !prev[sessionId] }));
  }, []);

  const openSessionInSplit = useCallback(
    (id: string) => {
      const target = sessions.find((s) => s.id === id && s.mode === "code");
      if (!target) return;
      const currentId =
        route.mode === "code" && route.view === "session" ? route.sessionId : undefined;
      if (!currentId) {
        navigate({ mode: "code", view: "session", sessionId: id });
        return;
      }

      setExpandedSplitPaneIndex(null);
      const base = splitPaneIds.length > 1 ? [...splitPaneIds] : [currentId];
      const existingIndex = base.indexOf(id);
      if (existingIndex >= 0) {
        if (base.length === 1) {
          showToast("Choose another session for split view");
          return;
        }
        setFocusedSplitPaneIndex(existingIndex);
        navigate({ mode: "code", view: "session", sessionId: id });
        return;
      }

      const next = [...base, id];
      setSplitPaneIds(next);
      setFocusedSplitPaneIndex(next.length - 1);
      navigate({ mode: "code", view: "session", sessionId: id });
    },
    [sessions, route, splitPaneIds, navigate, showToast]
  );

  const openCodeSession = useCallback(
    (id: string, openSplitView = false) => {
      if (openSplitView) {
        openSessionInSplit(id);
        return;
      }

      const inCodeSession = route.mode === "code" && route.view === "session";
      if (!inCodeSession || splitPaneIds.length < 2) {
        navigate({ mode: "code", view: "session", sessionId: id });
        return;
      }

      setExpandedSplitPaneIndex(null);
      const existingIndex = splitPaneIds.indexOf(id);
      if (existingIndex >= 0) {
        setFocusedSplitPaneIndex(existingIndex);
        navigate({ mode: "code", view: "session", sessionId: id });
        return;
      }

      const targetIndex = Math.max(0, Math.min(focusedSplitPaneIndex, splitPaneIds.length - 1));
      const next = [...splitPaneIds];
      next[targetIndex] = id;
      setSplitPaneIds(next);
      setFocusedSplitPaneIndex(targetIndex);
      navigate({ mode: "code", view: "session", sessionId: id });
    },
    [route, splitPaneIds, focusedSplitPaneIndex, openSessionInSplit, navigate]
  );

  const closeSplitPane = useCallback(
    (index: number) => {
      if (index < 0 || index >= splitPaneIds.length) return;
      const remaining = splitPaneIds.filter((_, i) => i !== index);
      if (remaining.length <= 1) {
        setSplitPaneIds([]);
        setFocusedSplitPaneIndex(0);
        setExpandedSplitPaneIndex(null);
        if (remaining[0]) navigate({ mode: "code", view: "session", sessionId: remaining[0] });
        return;
      }

      setExpandedSplitPaneIndex((current) => {
        if (current === null || current === index) return null;
        return index < current ? current - 1 : current;
      });
      let nextFocus = focusedSplitPaneIndex;
      if (index < focusedSplitPaneIndex) nextFocus -= 1;
      if (index === focusedSplitPaneIndex) nextFocus = Math.min(index, remaining.length - 1);
      nextFocus = Math.max(0, Math.min(nextFocus, remaining.length - 1));
      setSplitPaneIds(remaining);
      setFocusedSplitPaneIndex(nextFocus);
      navigate({ mode: "code", view: "session", sessionId: remaining[nextFocus] });
    },
    [splitPaneIds, focusedSplitPaneIndex, navigate]
  );

  const exitSplitView = useCallback(() => {
    if (splitPaneIds.length < 2) return;
    const index = Math.max(0, Math.min(focusedSplitPaneIndex, splitPaneIds.length - 1));
    const id = splitPaneIds[index] ?? splitPaneIds[0];
    setSplitPaneIds([]);
    setFocusedSplitPaneIndex(0);
    setExpandedSplitPaneIndex(null);
    if (id) navigate({ mode: "code", view: "session", sessionId: id });
  }, [splitPaneIds, focusedSplitPaneIndex, navigate]);

  // Global shortcuts: Cmd+K Search, Cmd+N New, Cmd+, Settings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === "w" && e.metaKey && e.ctrlKey && splitPaneIds.length > 1) {
        e.preventDefault();
        exitSplitView();
        return;
      }
      // Side panel tabs, as listed in the local app's New tab menu.
      const inSession = route.view === "chat" || route.view === "session";
      const tab: SidePanelKind | undefined = e.shiftKey
        ? ({ d: "Changes", p: "Browser", f: "Files" } as const)[key as "d" | "p" | "f"]
        : ({ j: "Terminal", ";": "Side chat" } as const)[key as "j" | ";"];
      if (tab && inSession) {
        e.preventDefault();
        if (splitPaneIds.length > 1) {
          const idx = Math.max(0, Math.min(focusedSplitPaneIndex, splitPaneIds.length - 1));
          const api = splitPanelApis.current.get(splitPaneIds[idx]);
          if (api) {
            api.open(tab);
            return;
          }
        }
        openSidePanelTab(tab);
        return;
      }
      if (key === "k") {
        e.preventDefault();
        setSearchInitialTab("all");
        setSearchOpen((prev) => !prev);
      } else if (key === "n") {
        e.preventDefault();
        navigate({ mode, view: "new" });
      } else if (key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, navigate, route.view, openSidePanelTab, splitPaneIds, focusedSplitPaneIndex, exitSplitView]);

  useEffect(() => {
    if (splitPaneIds.length === 0) return;
    const inCodeSession = route.mode === "code" && route.view === "session";
    const valid = splitPaneIds.filter((id) =>
      sessions.some((s) => s.id === id && s.mode === "code")
    );
    if (
      !inCodeSession ||
      valid.length < 2 ||
      (route.view === "session" && !valid.includes(route.sessionId))
    ) {
      setSplitPaneIds([]);
      setFocusedSplitPaneIndex(0);
      setExpandedSplitPaneIndex(null);
      return;
    }
    if (valid.length !== splitPaneIds.length) setSplitPaneIds(valid);
    if (focusedSplitPaneIndex >= valid.length) setFocusedSplitPaneIndex(valid.length - 1);
    if (expandedSplitPaneIndex !== null && expandedSplitPaneIndex >= valid.length) {
      setExpandedSplitPaneIndex(null);
    }
  }, [route, sessions, splitPaneIds, focusedSplitPaneIndex, expandedSplitPaneIndex]);

  const activeSession = useMemo(() => {
    if (route.mode === "claude" && route.view === "chat") {
      return sessions.find((s) => s.id === route.sessionId) ?? null;
    }
    if (route.mode === "code" && route.view === "session") {
      return sessions.find((s) => s.id === route.sessionId) ?? null;
    }
    return null;
  }, [route, sessions]);

  const activeThread = useMemo(
    () => (activeSession ? getActiveThread(activeSession) : []),
    [activeSession]
  );

  const activeFolder = useMemo(() => {
    const fid =
      activeSession?.folderId ??
      (route.mode === "code" && route.view === "new" ? route.folderId : undefined) ??
      selectedFolderId;
    return codeFolders.find((f) => f.id === fid) ?? codeFolders[0];
  }, [activeSession, route, selectedFolderId, codeFolders]);

  // Stop streaming helper
  const stopStreaming = useCallback((sessionId?: string) => {
    const currents = (
      sessionId
        ? [activeStreamsRef.current.get(sessionId)]
        : [...activeStreamsRef.current.values()]
    ).filter((stream): stream is ActiveStream => Boolean(stream));
    if (currents.length === 0) return;

    for (const current of currents) {
      window.clearInterval(current.intervalId);
      activeStreamsRef.current.delete(current.sessionId);
    }

    setSessions((prev) =>
      prev.map((s) => {
        const stopped = currents.filter((current) => current.sessionId === s.id);
        if (stopped.length === 0) return s;
        const nodes = { ...s.nodes };
        for (const current of stopped) {
          const node = nodes[current.msgId];
          if (node) nodes[current.msgId] = { ...node, isStreaming: false };
        }
        return { ...s, nodes };
      })
    );
  }, []);

  useEffect(() => () => stopStreaming(), [stopStreaming]);

  const activeSessionIsStreaming = useMemo(
    () =>
      activeSession
        ? Object.values(activeSession.nodes).some((node) => node.isStreaming)
        : false,
    [activeSession]
  );

  // Streaming scroll pinning (150ms cooldown + 40px tolerance; only auto-pin while streaming)
  useEffect(() => {
    if (!activeSessionIsStreaming || !settings.scrollToBottomOnSend) return;
    const el = chatStreamRef.current;
    if (!el || !isScrollPinnedRef.current) return;
    if (performance.now() - lastUserScrollInputAtRef.current < RUNTIME_GUARDS.scrollPinCooldownMs) {
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [activeSessionIsStreaming, activeThread.length, streamTick, settings.scrollToBottomOnSend]);

  const startSimulatedResponse = useCallback(
    (sessionId: string, parentMsgId: string, prompt: string, sessionMode: AppMode) => {
      stopStreaming(sessionId);
      const assistantId = `msg-a-${Date.now()}`;
      const fullReply = buildSimulatedReply(prompt, sessionMode);
      const chunks = fullReply.match(/\S+\s*/g) ?? [fullReply];

      const assistantNode: MessageNode = {
        id: assistantId,
        parentId: parentMsgId,
        role: "assistant",
        content: "",
        timestamp: formatShortTime(),
        isStreaming: true,
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const siblings = s.childrenByParent[parentMsgId] ?? [];
          return {
            ...s,
            summary: fullReply.replace(/[#`*>\n]+/g, " ").trim().slice(0, 72),
            updatedAt: formatShortTime(),
            nodes: { ...s.nodes, [assistantId]: assistantNode },
            childrenByParent: {
              ...s.childrenByParent,
              [parentMsgId]: [...siblings, assistantId],
            },
            activeChildByParent: {
              ...s.activeChildByParent,
              [parentMsgId]: assistantId,
            },
          };
        })
      );

      isScrollPinnedRef.current = true;

      let cursor = 0;
      const intervalId = window.setInterval(() => {
        cursor = Math.min(chunks.length, cursor + 3);
        const partial = chunks.slice(0, cursor).join("");
        const done = cursor >= chunks.length;

        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const node = s.nodes[assistantId];
            if (!node) return s;
            return {
              ...s,
              nodes: {
                ...s.nodes,
                [assistantId]: {
                  ...node,
                  content: partial,
                  isStreaming: !done,
                },
              },
            };
          })
        );
        setStreamTick((t) => t + 1);

        if (done) {
          window.clearInterval(intervalId);
          if (activeStreamsRef.current.get(sessionId)?.intervalId === intervalId) {
            activeStreamsRef.current.delete(sessionId);
          }
          if (settings.soundEnabled) playClassicChime("complete");
        }
      }, 36);

      activeStreamsRef.current.set(sessionId, { sessionId, msgId: assistantId, intervalId });
    },
    [stopStreaming, settings.soundEnabled]
  );

  const sendMessageToSession = useCallback(
    (targetSession: ChatSession, content: string, attachments: AttachmentItem[]) => {
      if (settings.soundEnabled) playClassicChime("send");

      const userMsgId = `msg-u-${Date.now()}`;
      const thread = getActiveThread(targetSession);
      const lastId = thread.length > 0 ? thread[thread.length - 1].id : "__root__";
      const userNode: MessageNode = {
        id: userMsgId,
        parentId: lastId === "__root__" ? null : lastId,
        role: "user",
        content,
        timestamp: formatShortTime(),
        attachments: attachments.length > 0 ? [...attachments] : undefined,
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== targetSession.id) return s;
          const siblings = s.childrenByParent[lastId] ?? [];
          return {
            ...s,
            nodes: { ...s.nodes, [userMsgId]: userNode },
            childrenByParent: {
              ...s.childrenByParent,
              [lastId]: [...siblings, userMsgId],
            },
            activeChildByParent: {
              ...s.activeChildByParent,
              [lastId]: userMsgId,
            },
          };
        })
      );
      startSimulatedResponse(targetSession.id, userMsgId, userNode.content, targetSession.mode);
    },
    [settings.soundEnabled, startSimulatedResponse]
  );

  const handleSend = useCallback(() => {
    const trimmed = composerText.trim();
    if (!trimmed && composerAttachments.length === 0) return;

    if (activeSession) {
      sendMessageToSession(
        activeSession,
        trimmed || "Attached files for review.",
        composerAttachments
      );
      setComposerText("");
      setComposerAttachments([]);
      return;
    }

    if (settings.soundEnabled) playClassicChime("send");

    const userMsgId = `msg-u-${Date.now()}`;
    const userNode: MessageNode = {
      id: userMsgId,
      parentId: null,
      role: "user",
      content: trimmed || "Attached files for review.",
      timestamp: formatShortTime(),
      attachments: composerAttachments.length > 0 ? [...composerAttachments] : undefined,
    };

    // Create new session in current mode
    const newId = `${mode}-session-${Date.now()}`;
    const title = (trimmed || "New conversation").slice(0, 42);
    const newSession: ChatSession = {
      id: newId,
      mode,
      title,
      summary: "Thinking…",
      projectId: mode === "claude" ? welcomeProjectId : undefined,
      folderId: mode === "code" ? activeFolder?.id : undefined,
      branch: mode === "code" ? activeFolder?.branch ?? "main" : undefined,
      environment: mode === "code" ? codeEnvironment : undefined,
      updatedAt: formatShortTime(),
      nodes: { [userMsgId]: userNode },
      childrenByParent: { __root__: [userMsgId] },
      activeChildByParent: { __root__: userMsgId },
    };

    setSessions((prev) => [newSession, ...prev]);
    setComposerText("");
    setComposerAttachments([]);
    navigate({ mode: "code", view: "session", sessionId: newId });
    startSimulatedResponse(newId, userMsgId, userNode.content, mode);
  }, [
    composerText,
    composerAttachments,
    settings.soundEnabled,
    activeSession,
    sendMessageToSession,
    mode,
    welcomeProjectId,
    activeFolder,
    codeEnvironment,
    navigate,
    startSimulatedResponse,
  ]);

  const handleAddAttachment = (kind: "file" | "screenshot" | "project") => {
    const sample: AttachmentItem =
      kind === "screenshot"
        ? {
            id: `att-${Date.now()}`,
            name: "desktop_window_capture_2026_12_21.png",
            kind: "png",
            sizeLabel: "248 KB",
            previewImage: true,
          }
        : kind === "project"
        ? {
            id: `att-${Date.now()}`,
            name: "upstream-sync.md",
            kind: "md",
            sizeLabel: "18 KB",
          }
        : {
            id: `att-${Date.now()}`,
            name: "dependency-audit-notes.txt",
            kind: "txt",
            sizeLabel: "14 KB",
          };
    setComposerAttachments((prev) => [...prev, sample]);
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast("Copied to clipboard");
  };

  const handleSpinOff = (msg: MessageNode) => {
    const newId = `claude-spinoff-${Date.now()}`;
    const seedNode: MessageNode = {
      id: `msg-u-${Date.now()}`,
      parentId: null,
      role: "user",
      content: `Continue from previous response:\n\n> ${msg.content.slice(0, 160)}`,
      timestamp: formatShortTime(),
    };
    const nextSession: ChatSession = {
      id: newId,
      mode: "code",
      folderId: activeSession?.folderId,
      branch: activeSession?.branch,
      title: `Follow-up: ${activeSession?.title ?? "Task"}`,
      summary: "Spun off from previous message",
      updatedAt: formatShortTime(),
      nodes: { [seedNode.id]: seedNode },
      childrenByParent: { __root__: [seedNode.id] },
      activeChildByParent: { __root__: seedNode.id },
    };
    setSessions((prev) => [nextSession, ...prev]);
    navigate({ mode: "code", view: "session", sessionId: newId });
    startSimulatedResponse(newId, seedNode.id, seedNode.content, "code");
  };

  const editMessageInSession = (sessionId: string, messageId: string, nextContent: string) => {
    const sourceSession = sessions.find((s) => s.id === sessionId);
    const orig = sourceSession?.nodes[messageId];
    if (!sourceSession || !orig) return;
    const parentKey = orig.parentId ?? "__root__";
    const branchId = `msg-u-${Date.now()}`;
    const branchNode: MessageNode = {
      ...orig,
      id: branchId,
      content: nextContent,
      timestamp: formatShortTime(),
    };
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const siblings = s.childrenByParent[parentKey] ?? [];
        return {
          ...s,
          nodes: { ...s.nodes, [branchId]: branchNode },
          childrenByParent: {
            ...s.childrenByParent,
            [parentKey]: [...siblings, branchId],
          },
          activeChildByParent: {
            ...s.activeChildByParent,
            [parentKey]: branchId,
          },
        };
      })
    );
    startSimulatedResponse(sessionId, branchId, nextContent, sourceSession.mode);
  };

  const handleEditSave = (messageId: string, nextContent: string) => {
    if (activeSession) editMessageInSession(activeSession.id, messageId, nextContent);
  };

  const switchBranchInSession = (sessionId: string, parentKey: string, direction: -1 | 1) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const siblings = s.childrenByParent[parentKey] ?? [];
        const currentId = s.activeChildByParent[parentKey] ?? siblings[siblings.length - 1];
        const idx = siblings.indexOf(currentId);
        const nextIdx = Math.max(0, Math.min(siblings.length - 1, idx + direction));
        return {
          ...s,
          activeChildByParent: {
            ...s.activeChildByParent,
            [parentKey]: siblings[nextIdx],
          },
        };
      })
    );
  };

  const handleSwitchBranch = (parentKey: string, direction: -1 | 1) => {
    if (activeSession) switchBranchInSession(activeSession.id, parentKey, direction);
  };

  const retryMessageInSession = (sessionId: string, assistantMsgId: string) => {
    const sourceSession = sessions.find((s) => s.id === sessionId);
    const node = sourceSession?.nodes[assistantMsgId];
    if (!sourceSession || !node || !node.parentId) return;
    const parentUser = sourceSession.nodes[node.parentId];
    if (!parentUser) return;
    startSimulatedResponse(sessionId, parentUser.id, parentUser.content, sourceSession.mode);
  };

  const handleRetry = (assistantMsgId: string) => {
    if (activeSession) retryMessageInSession(activeSession.id, assistantMsgId);
  };

  const handleDeleteSessions = (ids: string[]) => {
    setSessions((prev) => prev.filter((s) => !ids.includes(s.id)));
    if (activeSession && ids.includes(activeSession.id)) {
      navigate({ mode, view: "new" });
    }
    showToast(ids.length === 1 ? "Conversation deleted" : `${ids.length} conversations deleted`);
  };

  const archiveSessions = (ids: string[]) => {
    setSessions((prev) => prev.map((s) => (ids.includes(s.id) ? { ...s, archived: true } : s)));
    if (activeSession && ids.includes(activeSession.id)) navigate({ mode, view: "new" });
    showToast(ids.length === 1 ? "Session archived" : `${ids.length} sessions archived`);
  };

  const visibleProjects = useMemo(() => projects.filter((p) => !p.archived), [projects]);

  const updateSession = (id: string, patch: Partial<ChatSession>) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    if (patch.archived && activeSession?.id === id) navigate({ mode, view: "new" });
  };

  const sessionMenuContext: SessionMenuContext = {
    sessions,
    projects: visibleProjects,
    codeFolders,
    sections,
    groups,
    update: updateSession,
    fork: (id) => {
      const source = sessions.find((s) => s.id === id);
      if (!source) return;
      const forkId = `${source.mode}-fork-${Date.now()}`;
      setSessions((prev) => {
        const at = prev.findIndex((s) => s.id === id);
        const fork: ChatSession = {
          ...source,
          id: forkId,
          title: `${source.title} (fork)`,
          parentSessionId: source.id,
          pinned: false,
          unread: false,
          prBadge: undefined,
        };
        return [...prev.slice(0, at + 1), fork, ...prev.slice(at + 1)];
      });
      navigate(
        source.mode === "code"
          ? { mode: "code", view: "session", sessionId: forkId }
          : { mode: "code", view: "session", sessionId: forkId }
      );
    },
    requestRename: (id) => setRenameRequest({ id, nonce: Date.now() }),
    requestDelete: (id) => {
      const target = sessions.find((s) => s.id === id);
      setDeleteTarget(target ? { ids: [id], title: target.title } : null);
    },
    moveToNewSection: (id) => {
      const section = { id: `section-${Date.now()}`, name: `Section ${sections.length + 1}` };
      setSections((prev) => [...prev, section]);
      updateSession(id, { sectionId: section.id });
    },
    moveToNewGroup: (id) => {
      const group = { id: `group-${Date.now()}`, name: `Group ${groups.length + 1}` };
      setGroups((prev) => [...prev, group]);
      updateSession(id, { groupId: group.id });
    },
    addToNewProject: (id) => {
      const project: ProjectItem = {
        id: `proj-${Date.now()}`,
        name: "Untitled project",
        folderPath: "~/Workspace/untitled-project",
        updatedLabel: "Just now",
        pinned: false,
        description: "",
        customInstructions: "",
        files: [],
      };
      setProjects((prev) => [project, ...prev]);
      updateSession(id, { projectId: project.id });
      showToast("Added to a new project");
    },
    copyText: (text, message) => {
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast(message);
    },
    openSplitView: openSessionInSplit,
    toast: showToast,
  };
  const sessionMenu = (s: ChatSession) => buildSessionMenu(s, sessionMenuContext);
  const projectMenu = (p: ProjectItem) =>
    buildProjectMenu(p, {
      togglePin: () =>
        setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, pinned: !x.pinned } : x))),
      editDetails: () => navigate({ mode, view: "projects", projectId: p.id }),
      archive: () => {
        setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, archived: true } : x)));
        showToast(`Archived “${p.name}”`);
      },
      remove: () => {
        setProjects((prev) => prev.filter((x) => x.id !== p.id));
        showToast(`Deleted “${p.name}”`);
      },
    });

  const handleCreateScheduledTask = (kind: "claude" | "manual") => {
    if (kind === "manual") {
      navigate({ mode, view: "scheduled-new" });
      return;
    }
    setComposerText("Help me set up a scheduled task.");
    navigate({ mode, view: "new" });
  };

  const handleCreateProject = (name: string, description: string, folderPath?: string) => {
    const project: ProjectItem = {
      id: `proj-${Date.now()}`,
      name,
      folderPath: folderPath ?? "",
      updatedLabel: "Just now",
      pinned: false,
      description,
      customInstructions: "",
      files: [],
    };
    setProjects((prev) => [project, ...prev]);
    showToast(`Created project “${name}”`);
    navigate({ mode, view: "projects" });
  };

  const canGoBack = navState.index > 0;
  const canGoForward = navState.index < navState.entries.length - 1;
  const maxProseWidth = settings.transcriptWidth === "wide" ? "920px" : "740px";

  const isSessionView =
    (route.mode === "claude" && route.view === "chat") ||
    (route.mode === "code" && route.view === "session");
  const isWelcomeView =
    (route.mode === "claude" && route.view === "new") ||
    (route.mode === "code" && route.view === "new");
  const sessionsInitialTab =
    route.mode === "code" && route.view === "sessions" ? (route.tab ?? "active") : "active";
  const sessionsSource = route.mode === "code" && route.view === "sessions" ? route.source : undefined;
  const sessionsForRecents = sessionsSource === "bots" ? sessions.filter((s) => s.botId) : sessions;

  const splitSessions = useMemo(
    () =>
      splitPaneIds.flatMap((id) => {
        const session = sessions.find((s) => s.id === id && s.mode === "code");
        return session ? [session] : [];
      }),
    [splitPaneIds, sessions]
  );
  const normalizedSplitColumnSizes = useMemo(() => {
    const n = splitSessions.length;
    if (n === 0) return {};
    const explicit = splitSessions.filter((pane) => splitColumnSizes[pane.id] != null);
    if (explicit.length === 0) return {};
    const fair = 1 / n;
    const budget = Math.max(0, 1 - (n - explicit.length) * fair);
    const explicitSum = explicit.reduce((acc, pane) => acc + splitColumnSizes[pane.id], 0);
    const scale = explicitSum > 0 ? budget / explicitSum : 0;
    return Object.fromEntries(
      splitSessions.map((pane) => [
        pane.id,
        splitColumnSizes[pane.id] != null ? splitColumnSizes[pane.id] * scale : fair,
      ])
    );
  }, [splitSessions, splitColumnSizes]);

  const splitViewActive =
    route.mode === "code" && route.view === "session" && splitSessions.length > 1;

  const panels = useSidePanels({
    visible: (isSessionView || isWelcomeView) && sidePanelOpen && !splitViewActive,
    folderName: activeFolder?.name ?? "workspace",
    branch: activeSession?.branch ?? activeFolder?.branch ?? "main",
    onHide: () => setSidePanelOpen(false),
    onNotice: showToast,
  });
  openPanelTabRef.current = panels.open;
  const activityPanelShown = isSessionView && activityPanelOpen && !splitViewActive;
  // The local app floats the panel at a chat width of about 715px and keeps it inline at 950px.
  const activityPanelFloating = chatColumnWidth < 760;

  return (
    <div className="cds-app-shell">
      <IconSprite />

      <Sidebar
        route={route}
        sessions={sessions}
        bots={INITIAL_BOTS}
        splitSessionIds={splitViewActive ? splitPaneIds : undefined}
        focusedSplitSessionId={
          splitViewActive
            ? splitPaneIds[Math.max(0, Math.min(focusedSplitPaneIndex, splitPaneIds.length - 1))]
            : undefined
        }
        projects={visibleProjects}
        codeFolders={codeFolders}
        collapsed={sidebarCollapsed}
        hoverOpen={sidebarHoverOpen}
        width={sidebarWidth}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onWidthChange={setSidebarWidth}
        onToggleCollapse={() => {
          setManualCollapsed((v) => !v);
          setSidebarHoverOpen(false);
        }}
        onHoverOpenChange={handleSidebarHoverOpenChange}
        onGoBack={() =>
          setNavState((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }))
        }
        onGoForward={() =>
          setNavState((prev) => ({
            ...prev,
            index: Math.min(prev.entries.length - 1, prev.index + 1),
          }))
        }
        onNavigate={navigate}
        onOpenCodeSession={openCodeSession}
        onOpenSearch={(tab) => {
          setSearchInitialTab(tab ?? "all");
          setSearchOpen(true);
        }}
        onOpenSettings={(tab) => {
          setSettingsTab(tab ?? "appearance");
          setSettingsOpen(true);
        }}
        onCreateProject={() => setCreateProjectOpen(true)}
        onCreateScheduledTask={handleCreateScheduledTask}
        onCreateSection={() =>
          setSections((prev) => [...prev, { id: `section-${Date.now()}`, name: `Section ${prev.length + 1}` }])
        }
        onShowToast={showToast}
        onToggleFolderCollapse={(folderId) =>
          setCodeFolders((prev) =>
            prev.map((f) => (f.id === folderId ? { ...f, collapsed: !f.collapsed } : f))
          )
        }
        onSetAllFoldersCollapsed={(collapsed) =>
          setCodeFolders((prev) => prev.map((f) => ({ ...f, collapsed })))
        }
        onMoveFolder={(folderId, direction) =>
          setCodeFolders((prev) => {
            const index = prev.findIndex((f) => f.id === folderId);
            const nextIndex = index + direction;
            if (index < 0 || nextIndex < 0 || nextIndex >= prev.length) return prev;
            const next = [...prev];
            [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
            return next;
          })
        }
        onArchiveSessions={archiveSessions}
        onRequestDeleteSessions={(ids, groupName) =>
          setDeleteTarget({
            ids,
            title: ids.length === 1 ? (sessions.find((s) => s.id === ids[0])?.title ?? groupName) : `${ids.length} conversations in ${groupName}`,
          })
        }
        sections={sections}
        groups={groups}
        sessionMenu={sessionMenu}
        projectMenu={projectMenu}
        renameRequest={renameRequest}
        onRenameSession={(id, title) =>
          setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)))
        }
      />

      {/* Primary pane */}
      <main className="cds-dock-layout flex-1">
        {panels.zone("Top")}
        <div
          className="cds-dock-row"
          style={{ display: panels.expanded === "Top" || panels.expanded === "Bottom" ? "none" : "flex" }}
        >
        {panels.zone("Left")}
        <div
          ref={chatColumnRef}
          className="cds-dock-main"
          style={{
            display: panels.expanded ? "none" : "flex",
            minWidth: 320,
          }}
        >
        {/* Top bar (session tools / collapsed desktop traffic-light spacer) */}
        {!splitViewActive && (
        <header
          className={`cds-chat-header cds-desktop-drag-strip ${
            isSessionView || route.view === "scheduled-new" ? "border-b border-border-token" : ""
          }`}
          onMouseEnter={() => {
            if (sidebarCollapsed && sidebarHoverOpen) cancelSidebarHoverClose();
          }}
          onMouseLeave={() => {
            if (sidebarCollapsed && sidebarHoverOpen) scheduleSidebarHoverClose();
          }}
        >
          <div className="cds-chat-header-left">
            {sidebarCollapsed && (
              <>
                <div className="cds-traffic-light-slot" aria-hidden="true" />
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                  aria-label="Expand sidebar"
                  onClick={() => setManualCollapsed(false)}
                >
                  <Icon name="sidebar-simple" size={16} />
                </button>
              </>
            )}

            {route.view === "scheduled-new" && (
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-[13.5px] cds-no-drag">
                <button
                  type="button"
                  className="bg-transparent border-0 p-0 cursor-pointer text-ink-secondary hover:text-ink-primary font-inherit"
                  onClick={() => navigate({ mode, view: "scheduled" })}
                >
                  Scheduled tasks
                </button>
                <span aria-hidden="true" className="text-ink-muted">/</span>
                <span className="text-ink-primary truncate" aria-current="page">
                  New local scheduled task
                </span>
              </nav>
            )}

            {isSessionView && activeSession && (
              <div className="flex items-center gap-1 min-w-0 cds-no-drag">
                <h1 className="cds-chat-header-title m-0">{activeSession.title}</h1>
                <MenuTrigger
                  label={`More options for ${activeSession.title}`}
                  items={() => sessionMenu(activeSession)}
                  renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                    <button
                      ref={triggerRef}
                      type="button"
                      className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                      aria-label={`More options for ${activeSession.title}`}
                      onClick={toggle}
                      {...ariaProps}
                    >
                      <Icon name="dots-three" size={15} />
                    </button>
                  )}
                />
              </div>
            )}
          </div>

          {(isSessionView || isWelcomeView) && (
            <div className="flex items-center gap-1 cds-no-drag" role="toolbar" aria-label="Page tools">
              {isSessionView && (
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Activity panel"
                  aria-pressed={activityPanelOpen}
                  aria-expanded={activityPanelShown}
                  title="Activity panel"
                  onClick={() => setActivityPanelOpen((v) => !v)}
                >
                  <Icon name="list-bullets" size={16} />
                </button>
              )}
              {!sidePanelOpen && (
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Side panel"
                  aria-pressed={false}
                  title="Side panel"
                  onClick={() => setSidePanelOpen(true)}
                >
                  <Icon name="sidebar-simple" size={16} className="-scale-x-100" />
                </button>
              )}
            </div>
          )}
        </header>
        )}

        {/* Main view body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {splitViewActive && (
            <div className="cds-session-split-row">
              {splitSessions.map((paneSession, index) => {
                const paneFolder = codeFolders.find((f) => f.id === paneSession.folderId);
                const leftNeighbor = index > 0 ? splitSessions[index - 1] : null;
                return (
                  <Fragment key={paneSession.id}>
                  {leftNeighbor && expandedSplitPaneIndex === null && (
                    <div
                      role="separator"
                      tabIndex={0}
                      aria-orientation="vertical"
                      aria-label="Resize pane columns"
                      className="cds-session-split-resizer"
                      onPointerDown={(e) => startSplitColumnResize(e, leftNeighbor.id, paneSession.id)}
                      onDoubleClick={() => resetSplitColumnSizes(leftNeighbor.id, paneSession.id)}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                          e.preventDefault();
                          stepSplitColumnResize(
                            e.currentTarget,
                            leftNeighbor.id,
                            paneSession.id,
                            e.key === "ArrowRight" ? 16 : -16
                          );
                        } else if (e.key === "Enter") {
                          e.preventDefault();
                          resetSplitColumnSizes(leftNeighbor.id, paneSession.id);
                        }
                      }}
                    />
                  )}
                  <CodeSplitSessionPane
                    widthFraction={normalizedSplitColumnSizes[paneSession.id]}
                    session={paneSession}
                    folder={paneFolder}
                    codeFolders={codeFolders}
                    focused={index === focusedSplitPaneIndex}
                    expanded={expandedSplitPaneIndex === index}
                    hidden={expandedSplitPaneIndex !== null && expandedSplitPaneIndex !== index}
                    hiddenCount={splitSessions.length - 1}
                    activityOpen={Boolean(splitActivityOpen[paneSession.id])}
                    menuItems={sessionMenu(paneSession)}
                    maxProseWidth={maxProseWidth}
                    savedEnvironment={Boolean(paneFolder && savedEnvs[paneFolder.id])}
                    onFocus={() => focusSplitPane(index)}
                    onClose={() => closeSplitPane(index)}
                    onToggleExpand={() => toggleSplitPaneExpand(index)}
                    onToggleActivity={() => toggleSplitPaneActivity(paneSession.id)}
                    registerSidePanelApi={registerSplitPanelApi}
                    onOpenMemorySettings={() => {
                      setSettingsTab("code");
                      setSettingsOpen(true);
                    }}
                    onUpdateSession={(patch) => updateSession(paneSession.id, patch)}
                    onNotice={showToast}
                    onNavigatePlugins={() => navigate({ mode: "code", view: "plugins" })}
                    onNewSession={() => navigate({ mode: "code", view: "new" })}
                    onSend={(content, attachments) =>
                      sendMessageToSession(paneSession, content, attachments)
                    }
                    onStop={() => stopStreaming(paneSession.id)}
                    onSelectFolder={(folderId) => updateSession(paneSession.id, { folderId })}
                    onEnvironmentChange={(environment) =>
                      updateSession(paneSession.id, { environment })
                    }
                    onSaveEnvironment={() => {
                      if (!paneFolder) return;
                      setSavedEnvs((prev) => ({ ...prev, [paneFolder.id]: true }));
                      showToast(`Saved ${paneFolder.name} as environment`);
                    }}
                    onSwitchBranch={(parentKey, direction) =>
                      switchBranchInSession(paneSession.id, parentKey, direction)
                    }
                    onEditSave={(messageId, nextContent) =>
                      editMessageInSession(paneSession.id, messageId, nextContent)
                    }
                    onRetry={(messageId) => retryMessageInSession(paneSession.id, messageId)}
                    onCopyText={handleCopyText}
                    onFork={() => sessionMenuContext.fork(paneSession.id)}
                  />
                  </Fragment>
                );
              })}
            </div>
          )}

          {!splitViewActive && (
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {isWelcomeView && (
              <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-6 pb-16">
                <div className="w-full" style={{ maxWidth: 680 }}>
                  <div className="flex items-center justify-center gap-3 mb-7">
                    {mode === "claude" && <SparkIcon size={32} />}
                    <h1 className="font-prose text-[34px] font-normal tracking-tight text-ink-primary m-0">
                      {mode === "code" ? "What’s up next?" : getGreeting()}
                    </h1>
                  </div>

                  <Composer
                    variant={mode === "code" ? "code" : "welcome"}
                    stage="new"
                    onNotice={showToast}
                    onNavigatePlugins={() => navigate({ mode, view: "plugins" })}
                    onRequestCreateProject={() => setCreateProjectOpen(true)}
                    onNewSession={() => navigate({ mode, view: "new" })}
                    value={composerText}
                    onChange={setComposerText}
                    onSend={handleSend}
                    onStop={stopStreaming}
                    isStreaming={activeSessionIsStreaming}
                    model={model}
                    onModelChange={setModel}
                    attachments={composerAttachments}
                    onAddAttachment={handleAddAttachment}
                    onRemoveAttachment={(id) =>
                      setComposerAttachments((prev) => prev.filter((a) => a.id !== id))
                    }
                    projects={visibleProjects}
                    selectedProjectId={welcomeProjectId}
                    onSelectProject={setWelcomeProjectId}
                    activeFolder={activeFolder}
                    codeFolders={codeFolders}
                    onSelectFolder={setSelectedFolderId}
                    environment={codeEnvironment}
                    onEnvironmentChange={setCodeEnvironment}
                    branch={activeFolder?.branch ?? "main"}
                    permissionMode={permissionMode}
                    onPermissionModeChange={setPermissionMode}
                    autoMode={autoMode}
                    onAutoModeChange={setAutoMode}
                    textareaRef={composerTextareaRef}
                    hosts={INITIAL_HOSTS}
                    worktrees={INITIAL_WORKTREES}
                    branchesByRepo={INITIAL_BRANCHES}
                    dirtyCounts={INITIAL_DIRTY_COUNTS}
                    agentModels={INITIAL_AGENTS}
                  />
                </div>
              </div>
            )}

            {isSessionView && activeSession && (
              <>
                <div
                  ref={chatStreamRef}
                  className="cds-chat-stream flex-1 min-h-0 overflow-y-auto px-6 py-6"
                  onWheel={() => {
                    lastUserScrollInputAtRef.current = performance.now();
                  }}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
                    isScrollPinnedRef.current =
                      dist <= RUNTIME_GUARDS.scrollPinBottomTolerancePx;
                  }}
                >
                  <div
                    className="mx-auto flex flex-col gap-5 pb-16"
                    style={{ maxWidth: maxProseWidth }}
                  >
                    {activeSession.mode === "code" && activeFolder && (
                      <div className="flex items-center gap-2 text-[12.5px] text-ink-muted pb-2">
                        <span>Started in {activeFolder.name}</span>
                        <span>·</span>
                        <button
                          type="button"
                          className="bg-transparent border-0 p-0 text-[12.5px] text-ink-secondary underline cursor-pointer"
                          onClick={() => {
                            setSavedEnvs((prev) => ({ ...prev, [activeFolder.id]: true }));
                            showToast(`Saved ${activeFolder.name} as environment`);
                          }}
                        >
                          {savedEnvs[activeFolder.id]
                            ? "Saved as environment"
                            : "Save as environment"}
                        </button>
                      </div>
                    )}

                    {activeThread.map((msg) => {
                      const parentKey = msg.parentId ?? "__root__";
                      const siblings = activeSession.childrenByParent[parentKey] ?? [msg.id];
                      const siblingIndex = Math.max(0, siblings.indexOf(msg.id));
                      return (
                        <MessageItem
                          key={msg.id}
                          message={msg}
                          siblingCount={siblings.length}
                          siblingIndex={siblingIndex}
                          onSwitchBranch={(dir) => handleSwitchBranch(parentKey, dir)}
                          onEditSave={handleEditSave}
                          onRetry={handleRetry}
                          onSpinOff={handleSpinOff}
                          onCopyText={handleCopyText}
                          codeActions={
                            mode === "code"
                              ? {
                                  onFork: () => sessionMenuContext.fork(activeSession.id),
                                  onRewind: () => showToast("Rewinding is not part of this prototype"),
                                  onSideChat: () => setSidePanelOpen(true),
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Bottom composer dock */}
                <div className="shrink-0 px-6 pt-2 pb-4 bg-surface-1">
                  <div className="mx-auto" style={{ maxWidth: maxProseWidth }}>
                    <Composer
                      variant={activeSession.mode === "code" ? "code" : "chat"}
                      onNotice={showToast}
                      onNavigatePlugins={() => navigate({ mode, view: "plugins" })}
                      onRequestCreateProject={() => setCreateProjectOpen(true)}
                      onNewSession={() => navigate({ mode, view: "new" })}
                      value={composerText}
                      onChange={setComposerText}
                      onSend={handleSend}
                      onStop={() => stopStreaming(activeSession?.id)}
                      isStreaming={activeSessionIsStreaming}
                      model={model}
                      onModelChange={setModel}
                      attachments={composerAttachments}
                      onAddAttachment={handleAddAttachment}
                      onRemoveAttachment={(id) =>
                        setComposerAttachments((prev) => prev.filter((a) => a.id !== id))
                      }
                      activeFolder={activeFolder}
                      codeFolders={codeFolders}
                      onSelectFolder={(fid) => {
                        setSelectedFolderId(fid);
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === activeSession.id ? { ...s, folderId: fid } : s
                          )
                        );
                      }}
                      environment={activeSession.environment ?? codeEnvironment}
                      onEnvironmentChange={(env) => {
                        setCodeEnvironment(env);
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === activeSession.id ? { ...s, environment: env } : s
                          )
                        );
                      }}
                      branch={activeSession.branch ?? activeFolder?.branch ?? "main"}
                      permissionMode={permissionMode}
                      onPermissionModeChange={setPermissionMode}
                      autoMode={autoMode}
                      onAutoModeChange={setAutoMode}
                      hosts={INITIAL_HOSTS}
                      worktrees={INITIAL_WORKTREES}
                      branchesByRepo={INITIAL_BRANCHES}
                      dirtyCounts={INITIAL_DIRTY_COUNTS}
                      agentModels={INITIAL_AGENTS}
                      textareaRef={composerTextareaRef}
                    />
                  </div>
                </div>
              </>
            )}

            {route.view === "projects" && (
              <ProjectsView
                projects={visibleProjects}
                activeProjectId={route.projectId}
                sessions={sessions}
                onSelectProject={(projectId) =>
                  navigate({ mode, view: "projects", projectId })
                }
                onTogglePinProject={(projectId) =>
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === projectId ? { ...p, pinned: !p.pinned } : p
                    )
                  )
                }
                onRequestCreateProject={() => setCreateProjectOpen(true)}
                projectMenu={projectMenu}
                onUpdateInstructions={(projectId, text) => {
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === projectId ? { ...p, customInstructions: text } : p
                    )
                  );
                  showToast("Project instructions saved");
                }}
                onOpenSession={(sessionId) =>
                  navigate({ mode: "code", view: "session", sessionId })
                }
                onStartProjectChat={(projectId) => {
                  setWelcomeProjectId(projectId);
                  navigate({ mode: "code", view: "new" });
                }}
              />
            )}

            {((route.mode === "claude" && route.view === "recents") ||
              (route.mode === "code" && route.view === "sessions")) && (
              <RecentsView
                key={mode}
                mode={mode}
                initialTab={sessionsInitialTab}
                metaOf={
                  mode === "code"
                    ? (s) =>
                        sessionsSource === "bots"
                          ? INITIAL_BOTS.find((bot) => bot.id === s.botId)?.name
                          : codeFolders.find((f) => f.id === s.folderId)?.name
                    : undefined
                }
                onFindMissing={
                  mode === "code" ? () => showToast("Finding missing sessions is not part of this prototype") : undefined
                }
                sessions={sessionsForRecents}
                onOpenSession={(sessionId) =>
                  navigate(
                    mode === "code"
                      ? { mode: "code", view: "session", sessionId }
                      : { mode: "code", view: "session", sessionId }
                  )
                }
                onNewSession={() => navigate({ mode, view: "new" })}
                sessionMenu={sessionMenu}
                onSetArchived={(ids, archived) =>
                  setSessions((prev) =>
                    prev.map((s) => (ids.includes(s.id) ? { ...s, archived } : s))
                  )
                }
              />
            )}

            {route.view === "artifacts" && (
              <ArtifactsView
                artifacts={artifacts}
                onCreateArtifact={(title) => {
                  const next: ArtifactRecord = {
                    id: `art-${Date.now()}`,
                    title,
                    kind: "document",
                    updatedAt: formatShortTime(),
                    sessionTitle: "New session",
                    previewText:
                      ui("交互原型内生成的产物摘要，数据取自 manta-desktop 工作区模型。"),
                  };
                  setArtifacts((prev) => [next, ...prev]);
                  showToast(`Created artifact “${title}”`);
                }}
              />
            )}

            {route.view === "scheduled" && (
              <ScheduledView
                tasks={scheduledTasks}
                onAddTask={(task) => {
                  setScheduledTasks((prev) => [
                    { ...task, id: `task-${Date.now()}` },
                    ...prev,
                  ]);
                  showToast(`Scheduled “${task.title}”`);
                }}
                onToggleTask={(id) =>
                  setScheduledTasks((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
                  )
                }
                onDeleteTask={(id) => {
                  setScheduledTasks((prev) => prev.filter((t) => t.id !== id));
                  showToast("Scheduled task removed");
                }}
                onNewTask={handleCreateScheduledTask}
              />
            )}

            {route.view === "scheduled-new" && (
              <ScheduledTaskForm
                folders={codeFolders.map((f) => f.name)}
                onCancel={() => navigate({ mode, view: "scheduled" })}
                onCreate={(task) => {
                  setScheduledTasks((prev) => [{ ...task, id: `task-${Date.now()}` }, ...prev]);
                  showToast(`Scheduled “${task.title}”`);
                  navigate({ mode, view: "scheduled" });
                }}
              />
            )}

            {route.mode === "code" && route.view === "tasks" && (
              <TasksView taskRepos={INITIAL_TASKS} taskProjects={INITIAL_TASK_PROJECTS} taskInbox={INITIAL_TASK_INBOX} onShowToast={showToast} />
            )}

            {route.mode === "code" && route.view === "skills" && (
              <CapabilityLibrary onShowToast={showToast} />
            )}

            {route.mode === "code" && route.view === "mobile" && (
              <MobileView onShowToast={showToast} />
            )}
            {route.mode === "code" && route.view === "plugins" && (
              <PluginsView
                plugins={INITIAL_PLUGINS}
                onShowToast={showToast}
                onCreateWithClaude={() => {
                  setComposerText(ui("帮我创建一个 Manta 扩展。"));
                  navigate({ mode, view: "new" });
                }}
              />
            )}
          </div>
          )}

          {/* Right Activity panel (shown in Code mode by default, toggleable in any session) */}
          {activityPanelShown && (
            <ActivityPanel
              mode={mode}
              session={activeSession ?? undefined}
              folder={activeFolder}
              savedEnvironment={Boolean(activeFolder && savedEnvs[activeFolder.id])}
              onSaveEnvironment={() => {
                if (!activeFolder) return;
                setSavedEnvs((prev) => ({ ...prev, [activeFolder.id]: true }));
                showToast(`Saved ${activeFolder.name} as environment`);
              }}
              onOpenMemorySettings={() => {
                setSettingsTab("code");
                setSettingsOpen(true);
              }}
              onNotice={showToast}
              onOpenSidePanel={openSidePanelTab}
              onUpdateSession={(patch) => activeSession && updateSession(activeSession.id, patch)}
              floating={activityPanelFloating}
              onDismiss={() => setActivityPanelOpen(false)}
            />
          )}

          {/* Optional right Side panel */}
        </div>
        </div>

        {panels.zone("Side panel")}
        {panels.zone("Right")}
        </div>
        {panels.zone("Bottom")}
      </main>

      {/* Modals */}
      <CommandPalette
        open={searchOpen}
        initialTab={searchInitialTab}
        sessions={sessions}
        projects={visibleProjects}
        artifacts={artifacts}
        scheduledTasks={scheduledTasks}
        codeFolders={codeFolders}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        settings={settings}
        onUpdate={updateSetting}
        onClose={() => setSettingsOpen(false)}
        onShowToast={showToast}
        onOpenPlugins={() => {
          setSettingsOpen(false);
          navigate({ mode, view: "plugins" });
        }}
      />

      <CreateProjectDialog
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        role="alertdialog"
        ariaLabel="Delete conversation"
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Delete conversation?</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDeleteTarget(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body">
          <p className="m-0 text-[13.5px] leading-relaxed text-ink-secondary">
            This removes <strong className="text-ink-primary">{deleteTarget?.title}</strong> from
            this local prototype session.
          </p>
        </div>
        <div className="cds-dialog-footer">
          <button type="button" className="cds-btn cds-btn--secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--danger"
            onClick={() => {
              if (deleteTarget) handleDeleteSessions(deleteTarget.ids);
              setDeleteTarget(null);
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>

      {/* Toast feedback */}
      <div
        className={`cds-toast ${toastMsg ? "show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </div>
  );
}
