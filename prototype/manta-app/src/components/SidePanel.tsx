import { useRef, useState } from "react";
import { Icon, type IconName } from "./Icons";
import { MenuTrigger, NestedMenu, type MenuNode } from "./NestedMenu";

interface SidePanelsOptions {
  /** False hides every group; their tabs and contents are kept. */
  visible: boolean;
  folderName: string;
  branch: string;
  onHide: () => void;
  onNotice: (message: string) => void;
}

// Side panel from local Claude 19.39161.4: a launcher when no tab is open, then one tab
// per tool. "Move to" in a tab's menu moves that tab into a dock around the chat (Left,
// Right, Top, Bottom) or back to the side panel; each place has its own tab group.
// File names, tasks and diff numbers are demo data.
export const SIDE_PANEL_ZONES = ["Left", "Right", "Top", "Bottom", "Side panel"] as const;
export type SidePanelZone = (typeof SIDE_PANEL_ZONES)[number];
type Zone = SidePanelZone;
interface ZoneState {
  tabs: SidePanelKind[];
  active: SidePanelKind | null;
}
const EMPTY_ZONES: Record<Zone, ZoneState> = {
  Left: { tabs: [], active: null },
  Right: { tabs: [], active: null },
  Top: { tabs: [], active: null },
  Bottom: { tabs: [], active: null },
  "Side panel": { tabs: [], active: null },
};
const withoutTab = (state: ZoneState, kind: SidePanelKind): ZoneState => {
  const tabs = state.tabs.filter((t) => t !== kind);
  return { tabs, active: state.active === kind ? (tabs[tabs.length - 1] ?? null) : state.active };
};

export const SIDE_PANEL_KINDS = ["Changes", "Browser", "Files", "Terminal", "Side chat", "Background tasks"] as const;
export type SidePanelKind = (typeof SIDE_PANEL_KINDS)[number];
type Kind = SidePanelKind;
const KINDS = SIDE_PANEL_KINDS;
const KIND_META: Record<Kind, { icon: IconName; shortcut?: string }> = {
  Changes: { icon: "plus-minus", shortcut: "⇧⌘D" },
  Browser: { icon: "globe", shortcut: "⇧⌘P" },
  Files: { icon: "folder", shortcut: "⇧⌘F" },
  Terminal: { icon: "terminal", shortcut: "⌘J" },
  "Side chat": { icon: "chat-circle", shortcut: "⌘;" },
  "Background tasks": { icon: "list-checks" },
};

const CHANGED_FILES = [
  { name: "tokens.css", dir: "src/styles", added: 42, removed: 18, isNew: false },
  { name: "Sidebar.tsx", dir: "src/components", added: 126, removed: 57, isNew: false },
  { name: "parity-check.mjs", dir: "scripts", added: 88, removed: 0, isNew: true },
  { name: "README.md", dir: "", added: 6, removed: 2, isNew: false },
];
export const CHANGES_ADDED = CHANGED_FILES.reduce((n, f) => n + f.added, 0);
export const CHANGES_REMOVED = CHANGED_FILES.reduce((n, f) => n + f.removed, 0);
const FILE_TREE = [
  { name: "scripts", folder: true },
  { name: "src", folder: true },
  { name: "package.json", folder: false },
  { name: "README.md", folder: false },
  { name: "tsconfig.json", folder: false },
];
const FINISHED_TASKS = [
  { name: "Build tokens and Tailwind theme", duration: "1m 12s" },
  { name: "Run preview behaviour checks", duration: "4m 38s" },
  { name: "Typecheck prototype", duration: "26s" },
];

const SEP: MenuNode = { type: "separator" };
const ICON_BTN = "cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon";

export function DiffCount({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="tabular-nums text-[12.5px] whitespace-nowrap">
      <span className="text-success">+{added.toLocaleString("en-US")}</span>
      <span className="text-danger"> −{removed.toLocaleString("en-US")}</span>
    </span>
  );
}

function EmptyState({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 px-6">
      <Icon name={icon} size={22} className="text-ink-secondary mb-1.5" />
      <div className="text-[13.5px] font-medium text-ink-primary">{title}</div>
      {hint && <p className="text-[12.5px] text-ink-secondary m-0 max-w-[240px] leading-relaxed">{hint}</p>}
      {children}
    </div>
  );
}

export function useSidePanels({ visible, folderName, branch, onHide, onNotice }: SidePanelsOptions) {
  const zoneRefs = useRef<Partial<Record<Zone, HTMLElement | null>>>({});
  const [zones, setZones] = useState(EMPTY_ZONES);
  const [expandedZone, setExpandedZone] = useState<Zone | null>(null);
  const [sizes, setSizes] = useState<Partial<Record<Zone, number>>>({});
  const [tabMenu, setTabMenu] = useState<{ zone: Zone; kind: Kind; x: number; y: number } | null>(null);
  const [fileKept, setFileKept] = useState(false);
  const [fileView, setFileView] = useState<"Preview" | "Code">("Preview");
  const [showTree, setShowTree] = useState(true);
  const [scope, setScope] = useState("working tree");
  const [showFiles, setShowFiles] = useState(true);
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [sideBySide, setSideBySide] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [hideWhitespace, setHideWhitespace] = useState(false);
  const [treeFilter, setTreeFilter] = useState("");
  const [previewFile, setPreviewFileRaw] = useState<string | null>(null);
  // A newly opened file starts as a preview tab (italic title) until "Keep open".
  const setPreviewFile = (path: string | null) => {
    setPreviewFileRaw(path);
    setFileKept(false);
  };
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [terminalInput, setTerminalInput] = useState("");
  const [chat, setChat] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [tasks, setTasks] = useState(FINISHED_TASKS);

  const notInPrototype = (what: string) => () => onNotice(`${what} is not part of this prototype`);
  const fileName = previewFile?.split("/").pop() ?? null;
  const fileDir = previewFile?.includes("/") ? previewFile.slice(0, previewFile.lastIndexOf("/")) : "";
  const tabLabel = (kind: Kind) => (kind === "Files" && fileName ? fileName : kind);
  const tabName = (kind: Kind) =>
    kind === "Files" && fileName && !fileKept ? `${fileName}, preview` : tabLabel(kind);
  const copy = (text: string, message: string) => () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotice(message);
  };
  const prompt = `alex@Mac ${folderName} %`;

  /** Opens `kind` in `zone`, moving it there if it is open somewhere else. */
  const openIn = (zone: Zone, kind: Kind) =>
    setZones((prev) => {
      const next = { ...prev };
      for (const z of SIDE_PANEL_ZONES) {
        if (z !== zone && prev[z].tabs.includes(kind)) next[z] = withoutTab(prev[z], kind);
      }
      const tabs = prev[zone].tabs.includes(kind) ? prev[zone].tabs : [...prev[zone].tabs, kind];
      next[zone] = { tabs, active: kind };
      return next;
    });
  /** Focuses `kind` where it is already open, otherwise opens it in the side panel. */
  const open = (kind: Kind) =>
    openIn(SIDE_PANEL_ZONES.find((z) => zones[z].tabs.includes(kind)) ?? "Side panel", kind);
  const closeIn = (zone: Zone, kind: Kind) => {
    if (kind === "Files") setPreviewFile(null);
    setZones((prev) => ({ ...prev, [zone]: withoutTab(prev[zone], kind) }));
  };

  const expanded =
    visible && expandedZone && (expandedZone === "Side panel" || zones[expandedZone].tabs.length > 0)
      ? expandedZone
      : null;
  // The group in the window's top-right corner carries the hide button.
  const cornerZone: Zone = zones.Top.tabs.length ? "Top" : zones.Right.tabs.length ? "Right" : "Side panel";

  // Tab context menus as read from the local app (tool tab vs. file tab).
  const tabMenuItems = (zone: Zone, kind: Kind): MenuNode[] => {
    const { tabs } = zones[zone];
    const index = tabs.indexOf(kind);
    const several = tabs.length > 1;
    const isFile = kind === "Files" && Boolean(previewFile);
    const move = (delta: number) => () =>
      setZones((prev) => {
        const next = [...prev[zone].tabs];
        [next[index], next[index + delta]] = [next[index + delta], next[index]];
        return { ...prev, [zone]: { ...prev[zone], tabs: next } };
      });
    // Moving the side panel's only tab to the Right dock is not offered in the local app.
    const targets = SIDE_PANEL_ZONES.filter(
      (z) => z !== zone && !(zone === "Side panel" && !several && z === "Right")
    );
    return [
      { id: "close", label: "Close tab", onSelect: () => closeIn(zone, kind) },
      ...(isFile && !fileKept ? [{ id: "keep", label: "Keep open", onSelect: () => setFileKept(true) } as MenuNode] : []),
      ...(several
        ? ([
            {
              id: "close-others",
              label: "Close other tabs",
              onSelect: () => setZones((prev) => ({ ...prev, [zone]: { tabs: [kind], active: kind } })),
            },
            {
              id: "close-all",
              label: "Close all tabs",
              onSelect: () => setZones((prev) => ({ ...prev, [zone]: { tabs: [], active: null } })),
            },
          ] as MenuNode[])
        : []),
      SEP,
      ...(isFile
        ? ([
            { id: "attach", label: "Attach as context", onSelect: () => onNotice(`Attached ${fileName}`) },
            {
              id: "copy",
              label: "Copy",
              children: [
                { id: "abs", label: "Absolute path", onSelect: copy(`~/Workspace/${folderName}/${previewFile}`, "Path copied") },
                { id: "rel", label: "Relative path", onSelect: copy(previewFile ?? "", "Path copied") },
                { id: "name", label: "Filename", onSelect: copy(fileName ?? "", "Filename copied") },
                { id: "contents", label: "File contents", onSelect: copy("", "File contents copied") },
              ],
            },
            SEP,
            {
              id: "open-in",
              label: "Open in",
              children: [{ id: "default", label: "Default app", onSelect: notInPrototype("Opening other apps") }],
            },
            { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing files in Finder") },
            { id: "tree", label: "Show in file tree", onSelect: () => setShowTree(true) },
            SEP,
            { id: "find", label: "Find in file", hint: "⌘F", onSelect: notInPrototype("Find in file") },
            { id: "reload", label: "Reload file", onSelect: () => onNotice("File reloaded") },
          ] as MenuNode[])
        : [{ id: "refresh", label: "Refresh", onSelect: () => onNotice(`${kind} refreshed`) } as MenuNode]),
      SEP,
      ...(several
        ? [
            {
              id: "reorder",
              label: "Reorder",
              children: [
                { id: "left", label: "Move left", disabled: index === 0, onSelect: move(-1) },
                { id: "right", label: "Move right", disabled: index === tabs.length - 1, onSelect: move(1) },
              ],
            } as MenuNode,
          ]
        : []),
      {
        id: "move-to",
        label: "Move to",
        children: targets.map<MenuNode>((z) => ({ id: z, label: z, onSelect: () => openIn(z, kind) })),
      },
      { id: "new-window", label: "Move to new window", onSelect: notInPrototype("Separate windows") },
    ];
  };

  const renderZone = (zone: Zone) => {
    const { tabs, active } = zones[zone];
    const isSide = zone === "Side panel";
    if (!visible || (!isSide && tabs.length === 0) || (expanded && expanded !== zone)) return null;
    const horizontal = zone !== "Top" && zone !== "Bottom";
    const size = sizes[zone];
    const isExpanded = expanded === zone;
    const setActive = (kind: Kind) => setZones((prev) => ({ ...prev, [zone]: { ...prev[zone], active: kind } }));
    const launcherItems = (): MenuNode[] =>
      KINDS.flatMap<MenuNode>((kind) => [
        ...(kind === "Side chat" ? [SEP] : []),
        {
          id: kind,
          label: kind,
          icon: KIND_META[kind].icon,
          hint: KIND_META[kind].shortcut,
          onSelect: () => openIn(zone, kind),
        },
      ]);
    const dockAttr = ({ Left: "left", Right: "right", Top: "top", Bottom: "bottom", "Side panel": "side" } as const)[
      zone
    ];
    const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const rect = zoneRefs.current[zone]?.getBoundingClientRect();
      if (!rect) return;
      const resizerEl = e.currentTarget;
      const startCoord = horizontal ? e.clientX : e.clientY;
      let dragging = false;
      const onMove = (ev: PointerEvent) => {
        const coord = horizontal ? ev.clientX : ev.clientY;
        if (!dragging && Math.abs(coord - startCoord) <= 4) return;
        if (!dragging) {
          dragging = true;
          resizerEl.setAttribute("data-dragging", "true");
          document.documentElement.setAttribute("data-pane-dragging", "true");
        }
        const raw =
          zone === "Left"
            ? ev.clientX - rect.left
            : zone === "Top"
              ? ev.clientY - rect.top
              : zone === "Bottom"
                ? rect.bottom - ev.clientY
                : rect.right - ev.clientX;
        const max = horizontal ? window.innerWidth - 640 : window.innerHeight - 220;
        setSizes((prev) => ({ ...prev, [zone]: Math.max(horizontal ? 280 : 160, Math.min(raw, max)) }));
      };
      const onUp = () => {
        resizerEl.removeAttribute("data-dragging");
        document.documentElement.removeAttribute("data-pane-dragging");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

  return (
    <aside
      key={zone}
      ref={(el) => {
        zoneRefs.current[zone] = el;
      }}
      data-dock={dockAttr}
      data-expanded={isExpanded ? "true" : undefined}
      aria-label={isSide ? "Side panel" : `${zone} dock`}
      className="cds-dock"
      style={{
        minWidth: horizontal && !isExpanded ? 200 : undefined,
        flex: isExpanded
          ? "1 1 100%"
          : size
            ? `0 1 ${size}px`
            : isSide
              ? "0 1 66%"
              : horizontal
                ? "0 1 34%"
                : "0 1 45%",
      }}
    >
      {!isExpanded && (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation={horizontal ? "vertical" : "horizontal"}
          aria-label={
            isSide ? `Resize Chat and ${active ? tabLabel(active) : "side panel"}` : `Resize ${zone} dock`
          }
          className="cds-dock-resizer"
          onPointerDown={startResize}
          onDoubleClick={() => setSizes((prev) => ({ ...prev, [zone]: undefined }))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              setSizes((prev) => ({ ...prev, [zone]: undefined }));
            } else if (horizontal && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
              e.preventDefault();
              const cur = zoneRefs.current[zone]?.getBoundingClientRect().width ?? 320;
              const delta = e.key === "ArrowLeft" ? -16 : 16;
              const next = cur + (zone === "Left" ? delta : -delta);
              setSizes((prev) => ({ ...prev, [zone]: Math.max(280, Math.min(next, window.innerWidth - 640)) }));
            } else if (!horizontal && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
              e.preventDefault();
              const cur = zoneRefs.current[zone]?.getBoundingClientRect().height ?? 240;
              const delta = e.key === "ArrowUp" ? -16 : 16;
              const next = cur + (zone === "Top" ? delta : -delta);
              setSizes((prev) => ({ ...prev, [zone]: Math.max(160, Math.min(next, window.innerHeight - 220)) }));
            }
          }}
        />
      )}
      <div
        className="cds-dock-bar cds-desktop-drag-strip"
        role="toolbar"
        aria-label="Side panel controls"
      >
        <div className="flex items-center gap-1 min-w-0 cds-no-drag">
          <div
            role="tablist"
            aria-label="Side panel tabs"
            className="cds-tabstrip"
            onKeyDown={(e) => {
              const target = e.target as HTMLElement;
              if (target.getAttribute("role") !== "tab" || tabs.length === 0 || !active) return;
              const idx = tabs.indexOf(active);
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
                setActive(next);
                const list = e.currentTarget;
                requestAnimationFrame(() =>
                  list.querySelectorAll<HTMLElement>('[role="tab"]')[tabs.indexOf(next)]?.focus()
                );
              } else if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                closeIn(zone, active);
              }
            }}
          >
            {tabs.map((kind) => {
              const isPreview = kind === "Files" && Boolean(fileName) && !fileKept;
              return (
                <span
                  key={kind}
                  data-preview={isPreview ? "true" : undefined}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setTabMenu({ zone, kind, x: e.clientX, y: e.clientY });
                  }}
                  className="cds-tab"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active === kind}
                    data-preview={isPreview ? "true" : undefined}
                    aria-label={tabName(kind)}
                    onClick={() => setActive(kind)}
                  >
                    <Icon name={kind === "Files" && fileName ? "file" : KIND_META[kind].icon} size={14} className="shrink-0" />
                    <span className="truncate">{tabLabel(kind)}</span>
                  </button>
                  <button
                    type="button"
                    className="cds-tab-close"
                    aria-label={`Close tab ${tabName(kind)}`}
                    onClick={() => closeIn(zone, kind)}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </span>
              );
            })}
          </div>
          <MenuTrigger
            label="New tab"
            items={launcherItems}
            minWidth={240}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button ref={triggerRef} type="button" className={ICON_BTN} aria-label="New tab" title="New tab" onClick={toggle} {...ariaProps}>
                <Icon name="plus" size={16} />
              </button>
            )}
          />
        </div>

        <div className="flex items-center gap-0.5 cds-no-drag">
          {active === "Background tasks" && (
            <button type="button" className={ICON_BTN} aria-label="Clear finished tasks" title="Clear finished tasks" onClick={() => setTasks([])}>
              <Icon name="trash" size={15} />
            </button>
          )}
          {(active === "Side chat" || active === "Terminal") && (
            <button type="button" className={ICON_BTN} aria-label="Minimize" title="Minimize" onClick={onHide}>
              <Icon name="minus" size={15} />
            </button>
          )}
          <button
            type="button"
            className={ICON_BTN}
            aria-label="Expand"
            title={isExpanded ? "Restore" : "Expand"}
            aria-pressed={isExpanded}
            onClick={() => setExpandedZone(isExpanded ? null : zone)}
          >
            <Icon name={isExpanded ? "arrows-in-simple" : "arrows-out-simple"} size={15} />
          </button>
          {zone === cornerZone && (
            <button type="button" className={ICON_BTN} aria-label="Side panel" title="Hide side panel" aria-pressed onClick={onHide}>
              <Icon name="sidebar-simple" size={16} className="-scale-x-100" />
            </button>
          )}
        </div>
      </div>

      {active === null && (
        <div className="cds-dock-body">
          <div role="group" aria-label="Open in side panel" className="cds-launcher">
            {KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className="cds-session-row w-full border-0 text-left text-ink-primary"
                style={{ height: 38 }}
                onClick={() => openIn(zone, kind)}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon name={KIND_META[kind].icon} size={16} className="shrink-0" />
                  <span className="truncate text-[14px]">{kind}</span>
                  {kind === "Changes" && <DiffCount added={CHANGES_ADDED} removed={CHANGES_REMOVED} />}
                </span>
                <span aria-hidden="true" className="cds-menu-hint">
                  {KIND_META[kind].shortcut}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {active === "Changes" && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-border-token shrink-0" role="toolbar" aria-label="Changes controls">
            <MenuTrigger
              label="Diff scope"
              items={[
                { id: "all", label: "All changes vs main", checked: scope === "all changes", onSelect: () => setScope("all changes") },
                { id: "uncommitted", label: "Uncommitted changes", checked: scope === "working tree", onSelect: () => setScope("working tree") },
                SEP,
                { id: "compare", label: "Compare against main", onSelect: notInPrototype("Comparing branches") },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs min-w-0"
                  aria-label={`Diff scope: ${folderName} ${branch} → ${scope}`}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span className="text-ink-secondary truncate">{folderName}</span>
                  <span className="text-ink-primary whitespace-nowrap">
                    {branch} → {scope}
                  </span>
                  <Icon name="caret-down" size={11} className="text-ink-muted" />
                </button>
              )}
            />
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className={ICON_BTN}
                aria-label="Show files"
                title="Show files"
                aria-pressed={showFiles}
                onClick={() => setShowFiles((v) => !v)}
              >
                <Icon name="list-bullets" size={15} />
              </button>
              <MenuTrigger
                label="Changes settings"
                placement="bottom-end"
                minWidth={220}
                items={() => [
                  { id: "show-files", label: "Show files", checked: showFiles, onSelect: () => setShowFiles((v) => !v) },
                  {
                    id: "position",
                    label: "File list position",
                    hint: "Automatic",
                    children: ["Automatic", "Left", "Top"].map<MenuNode>((p) => ({ id: p, label: p, checked: p === "Automatic" })),
                  },
                  SEP,
                  { id: "goto", label: "Go to file", onSelect: notInPrototype("Go to file") },
                  { id: "find", label: "Find in changes", onSelect: notInPrototype("Find in changes") },
                  { id: "collapse", label: "Collapse all files", disabled: openFiles.length === 0, onSelect: () => setOpenFiles([]) },
                  {
                    id: "expand",
                    label: "Expand all files",
                    disabled: openFiles.length === CHANGED_FILES.length,
                    onSelect: () => setOpenFiles(CHANGED_FILES.map((f) => f.name)),
                  },
                  SEP,
                  { id: "side", label: "Side by side", checked: sideBySide, onSelect: () => setSideBySide((v) => !v) },
                  { id: "wrap", label: "Word wrap", checked: wordWrap, onSelect: () => setWordWrap((v) => !v) },
                  { id: "ws", label: "Hide whitespace changes", checked: hideWhitespace, onSelect: () => setHideWhitespace((v) => !v) },
                  { id: "more", label: "More settings", onSelect: notInPrototype("More diff settings") },
                  SEP,
                  { id: "refresh", label: "Refresh", onSelect: () => onNotice("Changes refreshed") },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button ref={triggerRef} type="button" className={ICON_BTN} aria-label="Changes settings" title="Changes settings" onClick={toggle} {...ariaProps}>
                    <Icon name="dots-three" size={16} />
                  </button>
                )}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {showFiles &&
              CHANGED_FILES.map((file) => {
                const isOpen = openFiles.includes(file.name);
                const path = file.dir ? `${file.dir}/${file.name}` : file.name;
                return (
                  <div key={file.name} className="border-b border-border-token">
                    <div className="flex items-center gap-2 pl-2 pr-1.5 h-9 bg-surface-0 overflow-hidden">
                      <button
                        type="button"
                        className="flex items-center gap-2 flex-1 min-w-0 overflow-hidden bg-transparent border-0 p-0 cursor-pointer text-left font-inherit"
                        aria-expanded={isOpen}
                        aria-label={`${file.name} ${file.dir}${file.isNew ? " New file" : ""} ${file.added} added, ${file.removed} removed`}
                        onClick={() =>
                          setOpenFiles((prev) => (isOpen ? prev.filter((n) => n !== file.name) : [...prev, file.name]))
                        }
                      >
                        <Icon name={isOpen ? "caret-down" : "caret-right"} size={11} className="text-ink-muted shrink-0" />
                        <Icon name="file-text" size={13} className="text-ink-secondary shrink-0" />
                        <span className={`text-[13px] whitespace-nowrap ${file.isNew ? "text-success" : "text-ink-primary"}`}>
                          {file.name}
                        </span>
                        <span className="text-[12px] text-ink-muted truncate">{file.dir}</span>
                      </button>
                      {file.isNew ? (
                        <span className="tabular-nums text-[12.5px] text-success whitespace-nowrap">A +{file.added}</span>
                      ) : (
                        <DiffCount added={file.added} removed={file.removed} />
                      )}
                      <button
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                        aria-label="Open file"
                        title="Open file"
                        onClick={() => {
                          setPreviewFile(path);
                          open("Files");
                        }}
                      >
                        <Icon name="arrow-up-right" size={13} />
                      </button>
                      <MenuTrigger
                        label="More actions"
                        placement="bottom-end"
                        items={[
                          { id: "attach", label: "Attach as context", onSelect: () => onNotice(`Attached ${file.name}`) },
                          {
                            id: "copy",
                            label: "Copy",
                            children: [
                              { id: "path", label: "Copy path", onSelect: () => onNotice("Path copied") },
                              { id: "name", label: "Copy file name", onSelect: () => onNotice("File name copied") },
                            ],
                          },
                          SEP,
                          {
                            id: "open",
                            label: "Open file",
                            onSelect: () => {
                              setPreviewFile(path);
                              open("Files");
                            },
                          },
                          {
                            id: "open-in",
                            label: "Open in",
                            children: [
                              { id: "finder", label: "Finder", onSelect: notInPrototype("Opening Finder") },
                              { id: "terminal", label: "Terminal", onSelect: notInPrototype("Opening Terminal") },
                            ],
                          },
                          { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing files in Finder") },
                        ]}
                        renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                          <button
                            ref={triggerRef}
                            type="button"
                            className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                            aria-label="More actions"
                            onClick={toggle}
                            {...ariaProps}
                          >
                            <Icon name="dots-three" size={14} />
                          </button>
                        )}
                      />
                    </div>
                    {isOpen && (
                      <pre
                        className="m-0 px-4 py-2.5 font-mono text-[12px] leading-relaxed text-ink-secondary overflow-x-auto"
                        style={{ whiteSpace: wordWrap ? "pre-wrap" : "pre" }}
                      >
                        <span className="text-danger">{`- // previous line in ${file.name}\n`}</span>
                        <span className="text-success">{`+ // updated line in ${file.name}`}</span>
                      </pre>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {active === "Browser" && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-end gap-0.5 px-2 h-10 shrink-0" role="toolbar" aria-label="Browser controls">
            <button type="button" className={ICON_BTN} aria-label="Go back" disabled>
              <Icon name="caret-left" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Go forward" disabled>
              <Icon name="caret-right" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Reload" disabled>
              <Icon name="arrow-clockwise" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Dev servers" onClick={notInPrototype("Dev servers")}>
              <Icon name="desktop" size={15} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Browser settings" onClick={notInPrototype("Browser settings")}>
              <Icon name="dots-three" size={16} />
            </button>
          </div>
          <EmptyState icon="globe" title="Preview your app" hint="Start a dev server to see your app here.">
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--sm mt-2"
              onClick={() => onNotice("No dev server found in this prototype")}
            >
              Detect dev server
            </button>
          </EmptyState>
        </div>
      )}

      {active === "Files" && (
        <div className="flex-1 min-h-0 flex flex-col">
          {previewFile && (
            <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-border-token shrink-0" role="toolbar" aria-label="Files controls">
              <div className="flex items-center gap-1.5 min-w-0 text-[12.5px]">
                {fileDir && <span className="text-ink-secondary truncate">{fileDir}</span>}
                <span className="text-ink-primary font-medium truncate">{fileName}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <div className="cds-segmented" role="radiogroup" aria-label="File view mode">
                  {(["Preview", "Code"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={fileView === mode}
                      aria-selected={fileView === mode}
                      aria-label={mode}
                      title={mode}
                      className={`cds-segmented__btn px-2 ${fileView === mode ? "active" : ""}`}
                      onClick={() => setFileView(mode)}
                    >
                      <Icon name={mode === "Preview" ? "eye" : "code"} size={14} />
                    </button>
                  ))}
                </div>
                <button type="button" className={ICON_BTN} aria-label="Copy file contents" title="Copy file contents" onClick={copy("", "File contents copied")}>
                  <Icon name="copy" size={15} />
                </button>
                <button
                  type="button"
                  className={ICON_BTN}
                  aria-label="Show file tree"
                  title="Show file tree"
                  aria-pressed={showTree}
                  onClick={() => setShowTree((v) => !v)}
                >
                  <Icon name="list-bullets" size={15} />
                </button>
              </div>
            </div>
          )}
          <div className="flex-1 min-h-0 flex">
            {previewFile ? (
              <div className="flex-1 min-w-0 p-4 overflow-y-auto">
                {fileView === "Preview" ? (
                  <>
                    <h3 className="font-prose text-[20px] font-medium text-ink-primary mt-0 mb-2">{fileName}</h3>
                    <p className="text-[13px] text-ink-secondary m-0">File contents are not part of this prototype.</p>
                  </>
                ) : (
                  <pre className="m-0 font-mono text-[12.5px] text-ink-secondary leading-relaxed">{`// ${previewFile}\n// File contents are not part of this prototype.`}</pre>
                )}
              </div>
            ) : (
              <EmptyState
                icon="folder"
                title="Open files appear here"
                hint="Pick a file in the tree, or click a file path in the conversation."
              />
            )}
            {(showTree || !previewFile) && (
              <div className="w-[220px] shrink-0 border-l border-border-token p-2 flex flex-col gap-1.5">
                <input
                  type="text"
                  className="cds-input text-[12.5px]"
                  style={{ height: 28 }}
                  placeholder="Filter, or ? to search"
                  aria-label="Filter files"
                  value={treeFilter}
                  onChange={(e) => setTreeFilter(e.target.value)}
                />
                <div role="tree" aria-label="Project files" className="flex flex-col gap-0.5">
                  {FILE_TREE.filter((n) => n.name.toLowerCase().includes(treeFilter.trim().toLowerCase())).map((node) => (
                    <button
                      key={node.name}
                      type="button"
                      role="treeitem"
                      aria-selected={previewFile === node.name}
                      aria-label={node.name}
                      className="cds-session-row w-full border-0 text-left justify-start gap-2"
                      style={{ height: 28, fontSize: 12.5 }}
                      onClick={() => (node.folder ? onNotice("Folders do not expand in this prototype") : setPreviewFile(node.name))}
                    >
                      <Icon name={node.folder ? "caret-right" : "file"} size={12} className="text-ink-muted shrink-0" />
                      <span className="truncate">{node.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {active === "Terminal" && (
        <form
          className="flex-1 min-h-0 overflow-y-auto p-3 font-mono text-[12.5px] text-ink-primary leading-relaxed"
          onSubmit={(e) => {
            e.preventDefault();
            const cmd = terminalInput.trim();
            setTerminalLines((prev) => [
              ...prev,
              `${prompt} ${cmd}`,
              ...(cmd ? ["Commands do not run in this prototype."] : []),
            ]);
            setTerminalInput("");
          }}
        >
          <div aria-label="Terminal output">
            {terminalLines.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap">
                {line}
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="whitespace-nowrap truncate min-w-0 shrink">{prompt}</span>
            <input
              type="text"
              className="flex-1 min-w-[60px] bg-transparent border-0 outline-none p-0 font-mono text-[12.5px] text-ink-primary"
              aria-label="Terminal input"
              autoFocus
              value={terminalInput}
              onChange={(e) => setTerminalInput(e.target.value)}
            />
          </label>
        </form>
      )}

      {active === "Side chat" && (
        <div className="flex-1 min-h-0 flex flex-col">
          {chat.length === 0 ? (
            <EmptyState icon="chat-circle" title="No messages yet" />
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-3 text-[13.5px]">
              {chat.map((m, i) => (
                <div
                  key={i}
                  className={m.role === "user" ? "self-end max-w-[85%] px-3 py-2 rounded-bubble bg-surface-user" : "text-ink-primary"}
                >
                  {m.text}
                </div>
              ))}
            </div>
          )}
          <form
            className="m-2.5 cds-composer"
            style={{ padding: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              const text = chatInput.trim();
              if (!text) return;
              setChat((prev) => [
                ...prev,
                { role: "user", text },
                { role: "assistant", text: "Side chat replies are not part of this prototype." },
              ]);
              setChatInput("");
            }}
          >
            <div className="flex items-center gap-2 px-2 py-[5px]">
              <button type="button" className={`${ICON_BTN} shrink-0`} aria-label="Add" onClick={notInPrototype("Attachments in side chat")}>
                <Icon name="plus" size={16} />
              </button>
              <input
                type="text"
                className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-ink-primary placeholder:text-ink-muted"
                style={{ height: 30 }}
                placeholder="Ask a quick question"
                aria-label="Side chat prompt"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button type="submit" className="cds-btn cds-btn--primary cds-btn--sm cds-btn--icon cds-btn-squish shrink-0" aria-label="Send" disabled={!chatInput.trim()}>
                <Icon name="arrow-up" size={16} />
              </button>
            </div>
          </form>
        </div>
      )}

      {active === "Background tasks" && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          <h3 className="text-[12.5px] font-normal text-ink-secondary tabular-nums mt-0 mb-2.5">Finished {tasks.length}</h3>
          {tasks.length === 0 ? (
            <p className="text-[13px] text-ink-muted m-0">No background tasks.</p>
          ) : (
            <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
              {tasks.map((task) => (
                <li key={task.name}>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-3 px-3 h-9 rounded-lg bg-surface-0 border-0 cursor-pointer text-left font-inherit text-[13px] text-ink-primary"
                    onClick={notInPrototype("Task output")}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{task.name}</span>
                      <Icon name="caret-right" size={11} className="text-ink-muted shrink-0" />
                    </span>
                    <span className="tabular-nums text-[12.5px] text-ink-secondary">{task.duration}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tabMenu && tabMenu.zone === zone && (
        <NestedMenu
          label={`Tab options for ${tabLabel(tabMenu.kind)}`}
          items={tabMenuItems(zone, tabMenu.kind)}
          anchor={{ left: tabMenu.x, top: tabMenu.y, right: tabMenu.x, bottom: tabMenu.y }}
          placement="point"
          minWidth={200}
          onClose={() => setTabMenu(null)}
        />
      )}
    </aside>
  );
  };

  return { zone: renderZone, open, expanded };
}
