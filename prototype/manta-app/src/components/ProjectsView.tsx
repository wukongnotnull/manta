import { useMemo, useState } from "react";
import type { ChatSession, ProjectItem } from "../types";
import { AttachmentTile } from "./AttachmentTile";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import { PopoverMenu } from "./PopoverMenu";

interface ProjectsViewProps {
  projects: ProjectItem[];
  activeProjectId?: string;
  sessions: ChatSession[];
  onSelectProject: (projectId?: string) => void;
  onTogglePinProject: (projectId: string) => void;
  onRequestCreateProject: () => void;
  projectMenu: (project: ProjectItem) => MenuNode[];
  onUpdateInstructions: (projectId: string, text: string) => void;
  onOpenSession: (sessionId: string) => void;
  onStartProjectChat: (projectId: string) => void;
}

export function ProjectsView({
  projects,
  activeProjectId,
  sessions,
  onSelectProject,
  onTogglePinProject,
  onRequestCreateProject,
  projectMenu,
  onUpdateInstructions,
  onOpenSession,
  onStartProjectChat,
}: ProjectsViewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "created" | "name">("recent");
  const [editingInstructions, setEditingInstructions] = useState(false);
  const [instructionsDraft, setInstructionsDraft] = useState("");

  const activeProject = projects.find((p) => p.id === activeProjectId);

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = projects.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.folderPath.toLowerCase().includes(q)
    );
    if (sortBy === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    return filtered;
  }, [projects, query, sortBy]);

  if (activeProject) {
    const projectSessions = sessions.filter(
      (s) => s.mode === "claude" && s.projectId === activeProject.id
    );
    return (
      <div className="flex-1 min-h-0 overflow-y-auto px-8 py-7">
        <div className="max-w-[960px] mx-auto">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm"
                onClick={() => onSelectProject(undefined)}
              >
                <Icon name="caret-left" size={14} />
                <span>Projects</span>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="cds-btn cds-btn--secondary cds-btn--sm"
                onClick={() => onTogglePinProject(activeProject.id)}
              >
                <Icon name={activeProject.pinned ? "push-pin-fill" : "push-pin"} size={14} />
                <span>{activeProject.pinned ? "Pinned" : "Pin"}</span>
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--strong cds-btn--sm"
                onClick={() => onStartProjectChat(activeProject.id)}
              >
                <Icon name="plus" size={14} />
                <span>New chat</span>
              </button>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="font-prose text-[26px] font-medium text-ink-primary m-0">
              {activeProject.name}
            </h1>
            <p className="text-[13px] text-ink-muted font-mono mt-1 mb-2">
              {activeProject.folderPath}
            </p>
            <p className="text-[14px] text-ink-secondary m-0">{activeProject.description}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h2 className="text-[13px] font-semibold text-ink-secondary m-0">
                Project sessions
              </h2>
              {projectSessions.length === 0 ? (
                <div className="p-6 rounded-xl border border-border-token bg-surface-0 text-[13.5px] text-ink-muted">
                  No chats in this project yet.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {projectSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="text-left p-3.5 rounded-xl border border-border-token bg-surface-2 hover:border-border-token-strong transition-colors cursor-pointer"
                      onClick={() => onOpenSession(s.id)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-medium text-ink-primary truncate">
                          {s.title}
                        </span>
                        <span className="text-[12px] text-ink-muted tabular-nums shrink-0">
                          {s.updatedAt}
                        </span>
                      </div>
                      <p className="text-[13px] text-ink-secondary truncate mt-1 mb-0">
                        {s.summary}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <section className="p-4 rounded-xl border border-border-token bg-surface-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[13px] font-semibold text-ink-primary m-0">
                    Instructions
                  </h3>
                  <button
                    type="button"
                    className="cds-btn cds-btn--ghost cds-btn--xs"
                    onClick={() => {
                      setInstructionsDraft(activeProject.customInstructions);
                      setEditingInstructions(true);
                    }}
                  >
                    Edit
                  </button>
                </div>
                <p className="text-[13px] leading-relaxed text-ink-secondary m-0">
                  {activeProject.customInstructions}
                </p>
              </section>

              <section className="p-4 rounded-xl border border-border-token bg-surface-0">
                <h3 className="text-[13px] font-semibold text-ink-primary mt-0 mb-3">
                  Files
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {activeProject.files.map((f) => (
                    <AttachmentTile key={f.id} item={f} />
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>

        <Dialog
          open={editingInstructions}
          onClose={() => setEditingInstructions(false)}
          ariaLabel="Edit project instructions"
          maxWidth={480}
        >
          <div className="cds-dialog-header">
            <h3 className="cds-dialog-title">Project instructions</h3>
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label="Close"
              onClick={() => setEditingInstructions(false)}
            >
              <Icon name="x" size={15} />
            </button>
          </div>
          <div className="cds-dialog-body">
            <textarea
              className="cds-user-edit-input"
              rows={5}
              value={instructionsDraft}
              onChange={(e) => setInstructionsDraft(e.target.value)}
            />
          </div>
          <div className="cds-dialog-footer">
            <button
              type="button"
              className="cds-btn cds-btn--secondary"
              onClick={() => setEditingInstructions(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="cds-btn cds-btn--strong"
              onClick={() => {
                onUpdateInstructions(activeProject.id, instructionsDraft.trim());
                setEditingInstructions(false);
              }}
            >
              Save
            </button>
          </div>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        {/* Header matching local Claude 19.39161.4 Projects page */}
        <div className="flex items-center justify-between gap-4 mb-7">
          <h1 className="font-prose text-[26px] font-medium text-ink-primary m-0">
            Projects
          </h1>

          <div className="flex items-center gap-2">
            {searchOpen ? (
              <input
                type="text"
                className="cds-input"
                style={{ width: 200, height: 32 }}
                placeholder="Search projects..."
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => {
                  if (!query) setSearchOpen(false);
                }}
              />
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label="Search projects"
                title="Search projects"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            )}

            <PopoverMenu<"recent" | "created" | "name">
              menuLabel="Sort projects"
              alignRight
              dropDown
              selectedValue={sortBy}
              options={[
                { value: "recent", label: "Last updated" },
                { value: "created", label: "Date created" },
                { value: "name", label: "Alphabetical" },
              ]}
              onSelect={setSortBy}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Sort projects"
                  title="Sort projects"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="arrows-down-up" size={15} />
                </button>
              )}
            />

            <button
              type="button"
              className="cds-btn cds-btn--strong cds-btn--sm"
              onClick={onRequestCreateProject}
            >
              <span>New project</span>
            </button>
          </div>
        </div>

        {/* Project cards grid matching local Claude 19.39161.4 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" role="list" aria-label="Projects">
          {visibleProjects.map((project) => (
            <div
              key={project.id}
              role="listitem"
              className="group flex items-center gap-3.5 p-3.5 rounded-xl border border-border-token bg-surface-0 hover:border-border-token-strong transition-colors"
            >
              <button
                type="button"
                className="flex items-center gap-3 flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer"
                onClick={() => onSelectProject(project.id)}
              >
                <span className="w-10 h-10 rounded-lg bg-surface-2 border border-border-token flex items-center justify-center shrink-0 text-ink-secondary">
                  <Icon name="stack" size={18} />
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="text-[14px] font-medium text-ink-primary truncate">
                    {project.name}
                  </span>
                  <span className="text-[12px] text-ink-muted truncate mt-0.5 flex items-center gap-1.5">
                    <span>{project.updatedLabel}</span>
                    {project.folderPath && <Icon name="folder" size={12} className="shrink-0" />}
                    <span className="truncate">{project.folderPath}</span>
                  </span>
                </span>
              </button>

              <MenuTrigger
                label={`More options for ${project.name}`}
                items={() => projectMenu(project)}
                placement="bottom-end"
                renderTrigger={({ toggle, triggerRef, ariaProps, open }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className={`cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon shrink-0 ${
                      open ? "" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    }`}
                    aria-label={`More options for ${project.name}`}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="dots-three" size={15} />
                  </button>
                )}
              />
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon shrink-0"
                aria-label={`Pin project, ${project.name}`}
                aria-pressed={project.pinned}
                title={project.pinned ? "Unpin project" : "Pin project"}
                onClick={() => onTogglePinProject(project.id)}
              >
                <Icon name={project.pinned ? "push-pin-fill" : "push-pin"} size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
