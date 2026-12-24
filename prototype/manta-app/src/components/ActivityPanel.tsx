import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AppMode, ChatSession, CodeFolderGroup } from "../types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import { splitFilenameForMidTruncate } from "../utils/guards";
import { CHANGES_ADDED, CHANGES_REMOVED, DiffCount, type SidePanelKind } from "./SidePanel";

const SECTIONS = ["Environment", "Outputs", "Changes"] as const;
type SectionName = (typeof SECTIONS)[number];

function ActivitySection({
  name,
  expanded,
  onToggle,
  onMove,
  onDragStart,
  children,
}: {
  name: SectionName;
  expanded: boolean;
  onToggle: () => void;
  onMove: (delta: number) => void;
  onDragStart: (e: React.PointerEvent) => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={name}
      data-activity-section={name}
      className="cds-panel-section"
    >
      <div className="cds-panel-section-head">
        <button
          type="button"
          className="cds-panel-section-toggle"
          aria-expanded={expanded}
          aria-label={name}
          onClick={onToggle}
        >
          <span>{name}</span>
          <Icon name={expanded ? "caret-down" : "caret-right"} size={11} className="text-ink-muted" />
        </button>
        <button
          type="button"
          className="cds-panel-section-handle"
          aria-label={`Reorder ${name}`}
          title="Drag to reorder, or use the arrow keys"
          onPointerDown={onDragStart}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              onMove(e.key === "ArrowUp" ? -1 : 1);
            }
          }}
        >
          <Icon name="dots-six-vertical" size={13} />
        </button>
      </div>
      {expanded && children}
    </section>
  );
}

// Demo outputs; the section structure follows local Claude 19.39161.4.
const OUTPUT_FILES = ["README.md", "notes.md", "src", "package.json"];

interface ActivityPanelProps {
  mode: AppMode;
  session?: ChatSession;
  folder?: CodeFolderGroup;
  savedEnvironment: boolean;
  onSaveEnvironment: () => void;
  onOpenMemorySettings: () => void;
  onNotice: (message: string) => void;
  onOpenSidePanel: (kind: SidePanelKind) => void;
  /** Shown as a popover under its toggle when the chat is too narrow for a column. */
  onUpdateSession: (patch: Partial<ChatSession>) => void;
  floating?: boolean;
  onDismiss?: () => void;
}

export function ActivityPanel({
  mode,
  session,
  folder,
  savedEnvironment,
  onSaveEnvironment,
  onOpenMemorySettings,
  onNotice,
  onOpenSidePanel,
  onUpdateSession,
  floating = false,
  onDismiss,
}: ActivityPanelProps) {
  const asideRef = useRef<HTMLElement | null>(null);
  const sectionsRef = useRef<HTMLDivElement | null>(null);
  const [order, setOrder] = useState<SectionName[]>(["Environment", "Outputs", "Changes"]);
  const [liveStatus, setLiveStatus] = useState("");
  const [collapsed, setCollapsed] = useState<SectionName[]>([]);
  const [showAllOutputs, setShowAllOutputs] = useState(false);
  const [dialog, setDialog] = useState<"instructions" | "memory" | "environment" | null>(null);
  const [envNames, setEnvNames] = useState<Record<string, string>>({});
  const [envDraft, setEnvDraft] = useState("");
  const [envWorktree, setEnvWorktree] = useState(false);
  const [autoArchive, setAutoArchive] = useState(false);
  const [scope, setScope] = useState<"Everyone on this project" | "Only me">("Everyone on this project");
  const [instructions, setInstructions] = useState("");
  const folderName = folder?.name ?? "workspace";
  const envName = envNames[folder?.id ?? ""] ?? folderName;
  const folderPath = folder?.path ?? "~/Workspace";
  const branch = session?.branch ?? folder?.branch ?? "main";
  const notInPrototype = (what: string) => () => onNotice(`${what} is not part of this prototype`);
  const copy = (text: string, message: string) => () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotice(message);
  };
  const SEP: MenuNode = { type: "separator" };

  const moveSection = (name: SectionName, delta: number) =>
    setOrder((prev) => {
      const from = prev.indexOf(name);
      const to = Math.max(0, Math.min(prev.length - 1, from + delta));
      if (from === to) return prev;
      const next = prev.filter((n) => n !== name);
      next.splice(to, 0, name);
      setLiveStatus(`${name} moved to position ${to + 1} of ${next.length}`);
      return next;
    });

  // Dragging a section's handle drops it before the first section whose middle is below the pointer.
  const startDrag = (name: SectionName) => (e: React.PointerEvent) => {
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      const others = Array.from(
        sectionsRef.current?.querySelectorAll<HTMLElement>("[data-activity-section]") ?? []
      ).filter((el) => el.dataset.activitySection !== name);
      const index = others.filter((el) => {
        const rect = el.getBoundingClientRect();
        return ev.clientY > rect.top + rect.height / 2;
      }).length;
      setOrder((prev) => {
        const next = prev.filter((n) => n !== name);
        next.splice(index, 0, name);
        return next.join() === prev.join() ? prev : next;
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  useEffect(() => {
    if (!floating || !onDismiss) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      // Menus and dialogs opened from the panel render outside it; the toggle closes it itself.
      if (
        asideRef.current?.contains(target) ||
        target.closest('[role="menu"], [role="dialog"], [role="alertdialog"], [aria-label="Activity panel"]')
      ) {
        return;
      }
      onDismiss();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      onDismiss();
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-label="Activity panel"]')?.focus()
      );
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [floating, onDismiss]);

  if (mode === "claude") {
    return (
      <aside
        aria-label="Session activity panel"
        className="cds-side-panel items-center text-center px-8 pt-16"
        style={{ width: 290 }}
      >
        <Icon name="shapes" size={44} className="text-ink-secondary mb-4" />
        <h2 className="text-[14px] font-medium text-ink-primary m-0">Nothing here yet</h2>
        <p className="text-[13px] text-ink-secondary leading-relaxed mt-1.5 mb-0">
          Files agents make and tools they use will show up here.
        </p>
      </aside>
    );
  }

  const sectionBodies: Record<SectionName, ReactNode> = {
    Environment: (
            <div className="flex flex-col gap-2.5 pt-1 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 min-w-0 text-ink-primary">
                  <Icon name={savedEnvironment ? "cube" : "laptop"} size={15} className="text-ink-secondary shrink-0" />
                  <span className="truncate">{savedEnvironment ? envName : (session?.environment ?? "Local")}</span>
                </span>
                {savedEnvironment ? (
                  <button
                    type="button"
                    className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                    aria-label="Edit environment"
                    title="Edit environment"
                    onClick={() => {
                      setEnvDraft(envName);
                      setDialog("environment");
                    }}
                  >
                    <Icon name="gear" size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cds-btn cds-btn--ghost cds-btn--xs text-ink-secondary underline"
                    onClick={onSaveEnvironment}
                  >
                    Save
                  </button>
                )}
              </div>

              <MenuTrigger
                label={`${folderName} ${folderPath}`}
                items={[
                  { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing folders in Finder") },
                  { id: "github", label: "Open repository on GitHub", onSelect: notInPrototype("Opening GitHub") },
                  SEP,
                  { id: "copy-path", label: "Copy path", onSelect: copy(folderPath, "Path copied") },
                  { id: "change", label: "Change folder…", onSelect: notInPrototype("Changing the folder here") },
                  { id: "add", label: "Add folder…", onSelect: notInPrototype("Adding folders") },
                  SEP,
                  { id: "terminal-pane", label: "Open in terminal pane", onSelect: notInPrototype("The terminal pane") },
                  SEP,
                  {
                    id: "open-in",
                    label: "Open in",
                    children: [
                      { id: "finder2", label: "Finder", onSelect: notInPrototype("Opening Finder") },
                      { id: "terminal", label: "Terminal", onSelect: notInPrototype("Opening Terminal") },
                    ],
                  },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="flex items-center gap-2 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit"
                    aria-label={`${folderName} ${folderPath}`}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="folder" size={15} className="text-ink-secondary shrink-0" />
                    <span className="truncate font-medium">{folderName}</span>
                    <span className="truncate text-ink-muted text-[12.5px]">· {folderPath}</span>
                  </button>
                )}
              />

              <MenuTrigger
                label={branch}
                items={[
                  { id: "copy", label: "Copy branch name", onSelect: copy(branch, "Branch name copied") },
                  SEP,
                  { id: "terminal", label: "Open in terminal", onSelect: notInPrototype("Opening Terminal") },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-mono text-[12.5px]"
                    aria-label={branch}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="git-branch" size={14} className="text-ink-secondary shrink-0" />
                    <span>{branch}</span>
                  </button>
                )}
              />

              <button
                type="button"
                className="flex items-center justify-between gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit"
                aria-label="Instructions Add"
                onClick={() => setDialog("instructions")}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon name="file-text" size={15} className="text-ink-secondary" />
                  <span>Instructions</span>
                </span>
                <span className="text-[12px] text-ink-secondary">{instructions ? "Edit" : "Add"}</span>
              </button>

              <button
                type="button"
                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary hover:text-ink-secondary"
                onClick={() => setDialog("memory")}
              >
                <Icon name="globe" size={15} className="text-ink-secondary" />
                <span>Memory</span>
              </button>
            </div>
          
    ),
    Outputs: (
            <div className="flex flex-col gap-2 pt-1 text-[13px]">
              {OUTPUT_FILES.slice(0, showAllOutputs ? undefined : 3).map((name) => {
                const { stem, ext } = splitFilenameForMidTruncate(name);
                return (
                  <button
                    key={name}
                    type="button"
                    className="flex items-center gap-2 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit hover:text-ink-secondary"
                    onClick={() => onOpenSidePanel("Files")}
                  >
                    <Icon name="file-text" size={15} className="text-ink-secondary shrink-0" />
                    <span className="cds-mid-truncate text-[13px]" title={name}>
                      <span className="cds-mid-truncate__stem">{stem}</span>
                      {ext && <span className="cds-mid-truncate__ext">{ext}</span>}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className="self-start bg-transparent border-0 p-0 cursor-pointer text-[12.5px] text-ink-secondary font-inherit hover:text-ink-primary"
                onClick={() => setShowAllOutputs((v) => !v)}
              >
                {showAllOutputs ? "Show less" : "Show more"}
              </button>
            </div>
          
    ),
    Changes: session?.prBadge ? (
      <ul
        aria-label="Repository and pull request controls"
        className="list-none m-0 p-0 pt-1 flex flex-col gap-2 text-[13px]"
      >
        <li className="group/pr flex items-start gap-2">
          <Icon
            name={session.prBadge.merged ? "git-merge" : "git-pull-request"}
            size={15}
            className="text-ink-secondary shrink-0 mt-0.5"
          />
          <span className="flex flex-col min-w-0 flex-1">
            <span className="truncate text-ink-primary">{session.title}</span>
            <span className="text-[12px] text-ink-muted">
              {session.prBadge.label.match(/#\d+/)?.[0] ?? "#128"}
            </span>
          </span>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--xxs cds-btn--icon opacity-0 group-hover/pr:opacity-100 focus-visible:opacity-100"
            aria-label="Archive session"
            title="Archive session"
            onClick={() => onUpdateSession({ archived: true })}
          >
            <Icon name="archive" size={13} />
          </button>
          <MenuTrigger
            label={`More options for ${session.title}`}
            placement="bottom-end"
            items={[
              { id: "github", label: "Open on GitHub", onSelect: notInPrototype("Opening GitHub") },
              { id: "copy", label: "Copy link", onSelect: copy(`https://github.com/example/${folderName}/pull/128`, "Link copied") },
              SEP,
              {
                id: "auto",
                label: "Auto-archive on merge or close",
                checked: autoArchive,
                onSelect: () => setAutoArchive((v) => !v),
              },
              SEP,
              { id: "dismiss", label: "Dismiss", onSelect: () => onUpdateSession({ prBadge: undefined }) },
            ]}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xxs cds-btn--icon"
                aria-label={`More options for ${session.title}`}
                onClick={toggle}
                {...ariaProps}
              >
                <Icon name="dots-three" size={14} />
              </button>
            )}
          />
        </li>
      </ul>
    ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer font-inherit"
                aria-label={`Open changes, ${CHANGES_ADDED} added, ${CHANGES_REMOVED} removed`}
                onClick={() => onOpenSidePanel("Changes")}
              >
                <Icon name="plus-minus" size={15} className="text-ink-secondary" />
                <DiffCount added={CHANGES_ADDED} removed={CHANGES_REMOVED} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--secondary cds-btn--xs"
                onClick={() => onNotice("Committing is not part of this prototype")}
              >
                Commit changes
              </button>
            </div>
          
    ),
  };

  return (
    <aside
      ref={asideRef}
      aria-label="Activity panel"
      data-floating={floating ? "true" : undefined}
      className="cds-side-panel"
      style={
        floating
          ? { width: "fit-content", maxWidth: "calc(100% - 12px)", maxHeight: "calc(100% - var(--cds-titlebar-height) - 116px)" }
          : { width: 320 }
      }
    >
      <div ref={sectionsRef} className="p-4 flex flex-col gap-3">
        {order.map((name) => (
          <ActivitySection
            key={name}
            name={name}
            expanded={!collapsed.includes(name)}
            onToggle={() =>
              setCollapsed((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]))
            }
            onMove={(delta) => moveSection(name, delta)}
            onDragStart={startDrag(name)}
          >
            {sectionBodies[name]}
          </ActivitySection>
        ))}
      </div>
      <div className="cds-sr-only" aria-live="polite">
        {liveStatus}
      </div>

      <Dialog
        open={dialog === "instructions"}
        onClose={() => setDialog(null)}
        ariaLabel={`Instructions for ${folderName}`}
        maxWidth={680}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Instructions for {folderName}</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDialog(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-2.5">
          <div className="cds-segmented self-start" role="radiogroup" aria-label="Who these instructions apply to">
            {(["Everyone on this project", "Only me"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={scope === opt}
                aria-selected={scope === opt}
                className={`cds-segmented__btn ${scope === opt ? "active" : ""}`}
                onClick={() => setScope(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
          <p className="text-[12.5px] text-ink-secondary m-0">
            {scope === "Only me" ? "Kept on this computer." : "Shared with teammates once committed."}
          </p>
          <div className="relative">
            <textarea
              className="cds-input w-full resize-none py-2.5 leading-relaxed"
              style={{ height: 220 }}
              aria-label="Instructions"
              placeholder="What should Manta always know about this project?"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--xs absolute right-2.5 bottom-3"
              onClick={() =>
                setInstructions("Keep changes small and explain trade-offs. Run the checks before saying a task is done.")
              }
            >
              Draft for me
            </button>
          </div>
          <div className="flex items-center justify-between text-[12px] text-ink-secondary">
            <span>
              <span className="font-mono">CLAUDE.md</span>
              <span className="ml-2">Created when you save</span>
            </span>
            <span className="inline-flex items-center gap-1">Personal instructions <Icon name="caret-right" size={10} /></span>
          </div>
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--strong cds-btn--sm"
            disabled={!instructions.trim()}
            onClick={() => {
              setDialog(null);
              onNotice("Instructions saved");
            }}
          >
            Save
          </button>
        </div>
      </Dialog>

      <Dialog open={dialog === "environment"} onClose={() => setDialog(null)} ariaLabel="Edit environment" maxWidth={520}>
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Edit environment</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDialog(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-3.5 text-[13.5px] text-ink-primary">
          <label className="flex flex-col gap-2">
            <span>Name</span>
            <span className="relative">
              <Icon name="laptop" size={15} className="text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                className="cds-input"
                style={{ paddingLeft: 36, height: 36 }}
                value={envDraft}
                onChange={(e) => setEnvDraft(e.target.value)}
              />
            </span>
          </label>
          <div className="flex items-center justify-between">
            <span>Folders</span>
            <button type="button" className="cds-btn cds-btn--ghost cds-btn--xs" onClick={notInPrototype("Adding folders")}>
              <Icon name="plus" size={13} />
              <span>Add</span>
            </button>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-border-token px-3.5 py-2.5">
            <Icon name="folder" size={15} className="text-ink-secondary shrink-0" />
            <span className="flex flex-col min-w-0 flex-1">
              <span className="truncate">{folderName}</span>
              <span className="inline-flex items-center gap-1 text-[12px] text-ink-secondary">AGENTS.md <Icon name="caret-right" size={10} /></span>
            </span>
            <label className="flex items-center gap-2 text-[12.5px] text-ink-secondary">
              <input
                type="checkbox"
                checked={envWorktree}
                style={{ accentColor: "var(--cds-text-primary)" }}
                onChange={(e) => setEnvWorktree(e.target.checked)}
              />
              Worktree
            </label>
          </div>
          {[
            { title: "Memory", hint: "Saved by Manta", onClick: () => setDialog("memory") },
            { title: "Environment variables", hint: "None for this environment", onClick: notInPrototype("Environment variables") },
          ].map((row) => (
            <button
              key={row.title}
              type="button"
              className="flex items-center justify-between gap-3 rounded-xl border border-border-token bg-transparent px-3.5 py-2.5 cursor-pointer text-left font-inherit text-ink-primary"
              onClick={row.onClick}
            >
              <span className="flex flex-col">
                <span>{row.title}</span>
                <span className="text-[12px] text-ink-secondary">{row.hint}</span>
              </span>
              <Icon name="caret-right" size={12} className="text-ink-muted" />
            </button>
          ))}
        </div>
        <div className="cds-dialog-footer">
          <button type="button" className="cds-btn cds-btn--secondary" onClick={() => setDialog(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--strong"
            disabled={!envDraft.trim()}
            onClick={() => {
              setEnvNames((prev) => ({ ...prev, [folder?.id ?? ""]: envDraft.trim() }));
              setDialog(null);
              onNotice("Environment saved");
            }}
          >
            Save
          </button>
        </div>
      </Dialog>

      <Dialog open={dialog === "memory"} onClose={() => setDialog(null)} ariaLabel="Memory" maxWidth={520}>
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Memory</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDialog(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body text-[13px] text-ink-secondary" style={{ minHeight: 260 }}>
          <p className="mt-0 mb-5 leading-relaxed">
            Shared with agents in your terminal and IDE for this folder or repository.
          </p>
          <div className="text-[12px] mb-1.5">Saved by Manta</div>
          <p className="m-0 text-ink-primary leading-relaxed">
            Notes appear here as agents work. You can also ask them to remember something.
          </p>
        </div>
        <div className="cds-dialog-footer justify-start text-[12px] text-ink-secondary">
          <span>
            Auto memory is on.{" "}
            <button
              type="button"
              className="bg-transparent border-0 p-0 underline underline-offset-2 cursor-pointer text-inherit font-inherit"
              onClick={() => {
                setDialog(null);
                onOpenMemorySettings();
              }}
            >
              Change in Settings
            </button>
          </span>
        </div>
      </Dialog>
    </aside>
  );
}
