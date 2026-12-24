import { ui } from "../i18n/locale";
import { useEffect, useRef, useState } from "react";
import type {
  AgentModelItem,
  HostItem,
  WorktreeItem,
  AttachmentItem,
  CodeFolderGroup,
  ModelOption,
  PermissionMode,
  ProjectItem,
} from "../types";
import { shouldBlockImeEnter } from "../utils/guards";
import { AttachmentTile } from "./AttachmentTile";
import { Icon } from "./Icons";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import { PopoverMenu } from "./PopoverMenu";

interface ComposerProps {
  variant: "welcome" | "chat" | "code";
  /** Code mode only: the New page uses the tall composer and a shorter footer. */
  stage?: "new" | "session";
  onNotice?: (message: string) => void;
  onNavigatePlugins?: () => void;
  onRequestCreateProject?: () => void;
  onNewSession?: () => void;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  model: ModelOption;
  onModelChange: (model: ModelOption) => void;
  attachments: AttachmentItem[];
  onAddAttachment: (kind: "file" | "screenshot" | "project") => void;
  onRemoveAttachment: (id: string) => void;
  projects?: ProjectItem[];
  selectedProjectId?: string;
  onSelectProject?: (projectId: string | undefined) => void;
  // Code mode props
  activeFolder?: CodeFolderGroup;
  codeFolders?: CodeFolderGroup[];
  onSelectFolder?: (folderId: string) => void;
  environment?: "Local" | "Cloud";
  onEnvironmentChange?: (env: "Local" | "Cloud") => void;
  branch?: string;
  permissionMode?: PermissionMode;
  onPermissionModeChange?: (mode: PermissionMode) => void;
  autoMode?: boolean;
  onAutoModeChange?: (next: boolean) => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  hosts?: HostItem[];
  worktrees?: WorktreeItem[];
  branchesByRepo?: Record<string, { name: string; lastCommitAt: number; remote: boolean }[]>;
  dirtyCounts?: Record<string, number>;
  agentModels?: AgentModelItem[];
}

const PERMISSION_MODES: { id: PermissionMode; label: string; icon: "hand" | "pencil-simple" | "shield-check" | "shield-warning" }[] = [
  { id: "Ask before edits", get label() { return ui("请求批准"); }, icon: "hand" },
  { id: "Accept edits", get label() { return ui("接受编辑"); }, icon: "pencil-simple" },
  { id: "Approve for me", get label() { return ui("替我批准"); }, icon: "shield-check" },
  { id: "Full access", get label() { return ui("完全访问"); }, icon: "shield-warning" },
];

const MODELS: ModelOption[] = [
  "Default model",
  "Claude Opus 4.5",
  "Claude Sonnet 4.5",
  "GPT-5.2",
  "Gemini 3 Pro",
];

export function Composer({
  variant,
  stage = "session",
  onNotice,
  onNavigatePlugins,
  onRequestCreateProject,
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  model,
  onModelChange,
  attachments,
  onAddAttachment,
  onRemoveAttachment,
  projects = [],
  selectedProjectId,
  onSelectProject,
  activeFolder,
  codeFolders = [],
  onSelectFolder,
  branch = "main",
  permissionMode = "Accept edits",
  onPermissionModeChange,
  autoMode = false,
  onAutoModeChange,
  textareaRef: externalRef,
  hosts = [],
  worktrees = [],
  branchesByRepo = {},
  dirtyCounts = {},
  agentModels = [],
}: ComposerProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const lastCompositionEndRef = useRef<number>(-1000);
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedHostId, setSelectedHostId] = useState<string | null>(null);
  const [selectedWorktreeId, setSelectedWorktreeId] = useState<string | null>(null);
  const [agentOverride, setAgentOverride] = useState<string | null>(null);
  const [branchOverride, setBranchOverride] = useState<string | null>(null);
  const [modelOverride, setModelOverride] = useState<string | null>(null);
  const [effortOverride, setEffortOverride] = useState<string | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 384)}px`;
  }, [value, textareaRef, variant]);

  const canSend = value.trim().length > 0 || attachments.length > 0;

  // Real-data composer context (new session, code mode)
  const selectedHost = hosts.find((h) => h.id === selectedHostId) ?? hosts[0];
  const folderRepoKey = activeFolder?.id.replace(/^rf-/, "") ?? "";
  const folderWorktrees = worktrees.filter((w) => w.repoId.startsWith(folderRepoKey));
  const selectedWorktree =
    folderWorktrees.find((w) => w.id === selectedWorktreeId) ??
    folderWorktrees.find((w) => w.branch === branch) ??
    folderWorktrees.find((w) => w.isMain) ??
    folderWorktrees[0];
  const truncBranch = (b: string) => (b.length > 20 ? `${b.slice(0, 16)}…` : b);
  const effectiveBranch = branchOverride ?? selectedWorktree?.branch ?? branch;
  const branchLabel = truncBranch(effectiveBranch);
  const defaultAgent = agentModels.find((a) => a.isDefault) ?? agentModels[0];
  const selectedAgent = agentModels.find((a) => a.id === agentOverride) ?? defaultAgent;
  const agentModelList = selectedAgent?.models ?? [];
  const selectedModel =
    agentModelList.find((m) => m.id === modelOverride) ??
    agentModelList.find((m) => m.isDefault) ??
    agentModelList[0] ??
    null;
  const effortValid = selectedModel?.efforts.some((e) => e.value === effortOverride);
  const selectedEffortValue =
    (effortValid ? effortOverride : null) ??
    selectedModel?.defaultEffort ??
    (selectedModel?.efforts.some((e) => e.value === "high") ? "high" : null) ??
    selectedModel?.efforts[0]?.value ??
    null;
  const selectedEffortLabel = selectedModel?.efforts.find((e) => e.value === selectedEffortValue)?.label ?? null;
  const modelButtonLabel = selectedModel
    ? `${selectedModel.label}${selectedEffortLabel ? ` ${selectedEffortLabel}` : ""}`
    : selectedAgent
    ? selectedAgent.label
    : "Default model";
  const pickModel = (agentId: string, modelId: string | null, effort: string | null) => {
    setAgentOverride(agentId);
    setModelOverride(modelId);
    setEffortOverride(effort);
  };

  const placeholder =
    variant === "welcome"
      ? "How can I help you today?"
      : variant === "code"
      ? stage === "new"
        ? ui("随心输入，@ 引用文件，/ 使用命令")
        : ui("有问题尽管问，@ 或 /")
      : "Reply";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (shouldBlockImeEnter(e, lastCompositionEndRef)) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isStreaming) return;
      if (canSend) onSend();
    }
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const tall = variant === "welcome" || variant === "code";
  const notInPrototype = (what: string) => () => onNotice?.(`${what} is not part of this prototype`);
  const SEP: MenuNode = { type: "separator" };

  // "Add" menus as observed in local Claude 19.39161.4 for each composer.
  const addItems = (): MenuNode[] =>
    variant === "code"
      ? [
          { id: "files", label: "Add files or photos", icon: "paperclip", onSelect: () => onAddAttachment("file") },
          { id: "folder", label: "Add folder", icon: "folder", onSelect: () => onAddAttachment("project") },
          ...(stage === "new"
            ? [{ id: "issue", label: "Import GitHub issue", icon: "git-branch", onSelect: notInPrototype("Importing GitHub issues") } as MenuNode]
            : []),
          { id: "slash", label: "Slash commands", icon: "code", onSelect: () => onChange(value.startsWith("/") ? value : `/${value}`) },
          ...(stage === "session"
            ? [{ id: "connectors", label: "Connectors", icon: "plug", onSelect: onNavigatePlugins } as MenuNode]
            : []),
          { id: "plugins", label: "Plugins", icon: "plug", onSelect: onNavigatePlugins },
          {
            id: "permission",
            label: "Permission mode",
            icon: "shield",
            hint: autoMode ? "Auto" : permissionMode,
            children: PERMISSION_MODES.map<MenuNode>((pm) => ({
              id: pm.id,
              label: pm.label,
              icon: pm.icon,
              checked: !autoMode && permissionMode === pm.id,
              onSelect: () => {
                onAutoModeChange?.(false);
                onPermissionModeChange?.(pm.id);
              },
            })),
          },
        ]
      : [
          { id: "upload", label: "Upload", icon: "arrow-up", onSelect: () => onAddAttachment("file") },
          { id: "files", label: "Add files", icon: "paperclip", onSelect: () => onAddAttachment("file") },
          { id: "folder", label: "Add folder", icon: "folder", onSelect: () => onAddAttachment("project") },
          SEP,
          { id: "plugins", label: "Plugins", icon: "plug", onSelect: onNavigatePlugins },
          ...(variant === "welcome"
            ? [SEP, { id: "memory", label: "Memory", icon: "globe", onSelect: notInPrototype("Memory") } as MenuNode]
            : []),
        ];

  const addButton = (
    <MenuTrigger
      label="Add files, connectors, and more"
      items={addItems}
      placement={tall ? "bottom-start" : "top-start"}
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          ref={triggerRef}
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon shrink-0"
          aria-label={variant === "code" ? "Add" : "Add files, connectors, and more"}
          title={variant === "code" ? "Add" : "Add files, connectors, and more"}
          onClick={toggle}
          {...ariaProps}
        >
          <Icon name="plus" size={16} />
        </button>
      )}
    />
  );


  return (
    <div className="w-full flex flex-col gap-2">
      {/* Main 20px classic composer */}
      <div
        className="cds-composer"
        style={tall ? undefined : { padding: 0 }}
        data-dragover={isDragOver ? "true" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          onAddAttachment("file");
        }}
      >
        {attachments.length > 0 && (
          <div className="cds-attachments-row">
            {attachments.map((item) => (
              <AttachmentTile key={item.id} item={item} onRemove={onRemoveAttachment} />
            ))}
          </div>
        )}

        {tall ? (
          <>
            {variant === "code" && (
              <div className="cds-composer-chain flex items-center flex-wrap gap-0.5 px-2 pt-1 pb-0.5 text-[12.5px]">
                {hosts.length > 0 && (
                  <MenuTrigger
                    label={ui("选择主机")}
                    placement="bottom-start"
                    items={() => [
                      ...hosts.map<MenuNode>((h) => ({
                        id: h.id,
                        label: h.name,
                        icon: h.kind === "local" ? "laptop" : "desktop",
                        hint: h.connected === false ? ui("未连接") : h.kind === "local" ? undefined : h.machineName,
                        checked: h.id === selectedHost?.id,
                        onSelect: () => setSelectedHostId(h.id),
                      })),
                      SEP,
                      {
                        id: "add-remote-host",
                        label: ui("添加远程主机"),
                        icon: "plus",
                        onSelect: () => onNotice?.(ui("原型中不支持添加远程主机")),
                      },
                    ]}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs"
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <Icon name="laptop" size={13} />
                        <span>{selectedHost?.name ?? ui("此电脑")}</span>
                        <Icon name="caret-down" size={11} className="text-ink-muted" />
                      </button>
                    )}
                  />
                )}
                <MenuTrigger
                  label={ui("选择仓库")}
                  placement="bottom-start"
                  searchPlaceholder={ui("搜索项目…")}
                  items={() => [
                    ...codeFolders.map<MenuNode>((f) => ({
                      id: f.id,
                      label: f.name,
                      icon: "folder",
                      checked: f.id === activeFolder?.id,
                      onSelect: () => {
                        onSelectFolder?.(f.id);
                        setSelectedWorktreeId(null);
                      },
                    })),
                    SEP,
                    {
                      id: "browse-folder",
                      label: ui("浏览文件夹"),
                      icon: "folder",
                      onSelect: () => onNotice?.(ui("原型中不支持浏览文件夹")),
                    },
                    {
                      id: "clone-url",
                      label: ui("从 URL 克隆"),
                      icon: "globe",
                      onSelect: () => onNotice?.(ui("原型中不支持从 URL 克隆")),
                    },
                    {
                      id: "create-project",
                      label: ui("创建新项目"),
                      icon: "plus",
                      onSelect: () => onNotice?.(ui("原型中不支持创建新项目")),
                    },
                  ]}
                  renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                    <button
                      ref={triggerRef}
                      type="button"
                      className="cds-btn cds-btn--ghost cds-btn--xs"
                      onClick={toggle}
                      {...ariaProps}
                    >
                      <Icon name="folder" size={13} />
                      <span>{activeFolder?.name ?? ui("选择仓库")}</span>
                      <Icon name="caret-down" size={11} className="text-ink-muted" />
                    </button>
                  )}
                />
                {folderWorktrees.length > 0 && (
                  <MenuTrigger
                    label={ui("选择工作区")}
                    placement="bottom-start"
                    searchPlaceholder={ui("搜索工作区")}
                    items={() => [
                      {
                        id: "local-checkout",
                        label: ui("本地检出"),
                        icon: "laptop",
                        onSelect: () => onNotice?.(ui("原型中不支持本地检出")),
                      },
                      {
                        id: "new-worktree",
                        label: ui("新建工作区树"),
                        icon: "git-branch",
                        onSelect: () => onNotice?.(ui("原型中不支持新建工作区树")),
                      },
                      SEP,
                      { type: "label", label: ui("已有工作区树") } as MenuNode,
                      ...folderWorktrees.map<MenuNode>((w) => ({
                        id: w.id,
                        label: w.name,
                        hint: w.branch,
                        checked: w.id === selectedWorktree?.id,
                        onSelect: () => setSelectedWorktreeId(w.id),
                      })),
                    ]}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs"
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <Icon name="git-branch" size={13} />
                        <span>{selectedWorktree?.name ?? ui("工作区")}</span>
                        <Icon name="caret-down" size={11} className="text-ink-muted" />
                      </button>
                    )}
                  />
                )}
                {(() => {
                  const repoBranches = branchesByRepo[selectedWorktree?.repoId ?? ""] ?? [];
                  const dirty = dirtyCounts[selectedWorktree?.id ?? ""] ?? 0;
                  const relTime = (ts: number) => {
                    const days = Math.floor((Date.now() - ts) / 86400000);
                    if (days <= 0) return ui("今天");
                    if (days === 1) return ui("昨天");
                    return ui("{0}天前", days);
                  };
                  if (repoBranches.length === 0) {
                    return (
                      <span className="cds-btn cds-btn--ghost cds-btn--xs pointer-events-none text-ink-secondary">
                        <Icon name="git-branch" size={13} />
                        <span className="font-mono text-[12px]">{branchLabel}</span>
                      </span>
                    );
                  }
                  const sorted = [...repoBranches].sort((a, b) =>
                    a.name === effectiveBranch ? -1 : b.name === effectiveBranch ? 1 : 0
                  );
                  return (
                    <MenuTrigger
                      label={ui("切换分支")}
                      placement="bottom-start"
                      searchPlaceholder={ui("搜索分支")}
                      items={() => [
                        ...(dirty > 0
                          ? [{
                              id: "dirty-banner",
                              label: ui("切换分支前，请提交或放弃 {0} 个已更改的文件", dirty),
                              icon: "info",
                              disabled: true,
                            } as MenuNode]
                          : []),
                        ...sorted.map<MenuNode>((b) => ({
                          id: `branch-${b.name}`,
                          label: b.name,
                          hint: b.remote ? ui("远程") : relTime(b.lastCommitAt),
                          checked: b.name === effectiveBranch,
                          onSelect: () => setBranchOverride(b.name),
                        })),
                      ]}
                      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                        <button
                          ref={triggerRef}
                          type="button"
                          className="cds-btn cds-btn--ghost cds-btn--xs"
                          onClick={toggle}
                          {...ariaProps}
                        >
                          <Icon name="git-branch" size={13} />
                          <span className="font-mono text-[12px]">{branchLabel}</span>
                          <Icon name="caret-down" size={11} className="text-ink-muted" />
                        </button>
                      )}
                    />
                  );
                })()}
              </div>
            )}
            <textarea
              ref={textareaRef}
              className="cds-composer-textarea"
              aria-label={variant === "code" ? "Prompt" : "Write your prompt to Manta"}
              placeholder={placeholder}
              rows={2}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onCompositionEnd={(e) => {
                lastCompositionEndRef.current = e.timeStamp;
              }}
              onKeyDown={handleKeyDown}
            />
            <div className="cds-composer-toolbar">
              <div className="cds-composer-group">
                {addButton}
                {variant === "code" && onPermissionModeChange && (
                  <MenuTrigger
                    label={ui("权限模式")}
                    placement="bottom-start"
                    items={() => [
                      ...PERMISSION_MODES.map<MenuNode>((pm) => ({
                        id: pm.id,
                        label: pm.label,
                        icon: pm.icon,
                        checked: pm.id === permissionMode,
                        onSelect: () => onPermissionModeChange(pm.id),
                      })),
                    ]}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                        aria-label={ui("权限模式")}
                        title={ui("权限模式")}
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <Icon name={PERMISSION_MODES.find((pm) => pm.id === permissionMode)?.icon ?? "shield"} size={15} />
                      </button>
                    )}
                  />
                )}
              </div>

              <div className="cds-composer-group">
                {variant === "code" && agentModels.length > 0 && (
                  <MenuTrigger
                    label={ui("选择模型")}
                    placement="bottom-end"
                    items={() => [
                      { type: "label", label: "Agent" } as MenuNode,
                      ...agentModels.map<MenuNode>((a) => {
                        const models = a.models ?? [];
                        if (models.length === 0) {
                          return {
                            id: a.id,
                            label: a.label,
                            hint: a.error ? ui("未登录") : undefined,
                            checked: a.id === selectedAgent?.id && !selectedModel,
                            onSelect: () => pickModel(a.id, null, null),
                          };
                        }
                        return {
                          id: a.id,
                          label: a.label,
                          searchPlaceholder: ui("搜索模型…"),
                          children: models.map<MenuNode>((m) => {
                            if (m.efforts.length === 0) {
                              return {
                                id: `${a.id}/${m.id}`,
                                label: m.label,
                                checked: a.id === selectedAgent?.id && m.id === selectedModel?.id,
                                onSelect: () => pickModel(a.id, m.id, null),
                              };
                            }
                            return {
                              id: `${a.id}/${m.id}`,
                              label: m.label,
                              children: [
                                { type: "label", label: `Reasoning · ${m.label}` } as MenuNode,
                                ...m.efforts.map<MenuNode>((e) => ({
                                  id: `${a.id}/${m.id}/${e.value}`,
                                  label: e.label,
                                  checked:
                                    a.id === selectedAgent?.id &&
                                    m.id === selectedModel?.id &&
                                    e.value === selectedEffortValue,
                                  onSelect: () => pickModel(a.id, m.id, e.value),
                                })),
                              ],
                            };
                          }),
                        };
                      }),
                    ]}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs"
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <span>{modelButtonLabel}</span>
                        <Icon name="caret-down" size={11} className="text-ink-muted" />
                      </button>
                    )}
                  />
                )}
                {variant === "code" && (
                  <button
                    type="button"
                    className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                    aria-label={ui("语音输入")}
                    title={ui("语音输入")}
                    onClick={() => onNotice?.(ui("原型中不支持语音输入"))}
                  >
                    <Icon name="microphone" size={15} />
                  </button>
                )}
                {isStreaming ? (
                  <button
                    type="button"
                    className="cds-send-btn cds-btn-squish"
                    data-action="stop"
                    aria-label="Stop response"
                    onClick={onStop}
                  >
                    <Icon name="stop-fill" size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cds-send-btn cds-btn-squish"
                    aria-label="Send message"
                    disabled={!canSend}
                    onClick={onSend}
                  >
                    <Icon name="arrow-up" size={16} />
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Compact single-row reply / Code command input inside 20px composer */
          <div className="flex items-end gap-2 px-2 py-[5px]">
            {addButton}

            <textarea
              ref={textareaRef}
              className="cds-composer-textarea flex-1 min-w-0"
              style={{ minHeight: 30, padding: "4px 2px", lineHeight: "22px" }}
              aria-label="Write your prompt to Manta"
              placeholder={placeholder}
              rows={1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onCompositionEnd={(e) => {
                lastCompositionEndRef.current = e.timeStamp;
              }}
              onKeyDown={handleKeyDown}
            />

            {isStreaming ? (
              <button
                type="button"
                className="cds-btn cds-btn--primary cds-btn--sm cds-btn--icon cds-btn-squish shrink-0"
                aria-label="Stop response"
                onClick={onStop}
              >
                <Icon name="stop-fill" size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--primary cds-btn--sm cds-btn--icon cds-btn-squish shrink-0"
                aria-label="Send message"
                disabled={!canSend}
                onClick={onSend}
              >
                <Icon name="arrow-up" size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom outside metadata bar — strictly matching local Claude 19.39161.4 */}
      {variant === "welcome" && (
        <div className="flex items-center justify-between px-1.5 text-[12.5px] text-ink-secondary">
          <MenuTrigger
            label="Project or folder"
            searchPlaceholder="Search projects"
            placement="bottom-start"
            items={() => [
              { id: "filter", label: "Filter and sort", icon: "funnel-simple", onSelect: notInPrototype("Filtering this list") },
              SEP,
              ...(projects.some((p) => p.pinned) ? [{ type: "label", label: "Pinned" } as MenuNode] : []),
              ...[...projects]
                .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                .map<MenuNode>((p) => ({
                  id: p.id,
                  label: p.name,
                  hint: p.folderPath,
                  checked: p.id === selectedProjectId,
                  onSelect: () => onSelectProject?.(p.id === selectedProjectId ? undefined : p.id),
                })),
              SEP,
              { id: "new-project", label: "New project", icon: "plus", onSelect: onRequestCreateProject },
              { id: "add-folder", label: "Add folder", icon: "folder", onSelect: notInPrototype("Adding folders") },
            ]}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-primary"
                aria-label="Project or folder"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{selectedProject ? selectedProject.name : "Project or folder"}</span>
                <Icon name="caret-down" size={12} className="text-ink-muted" />
              </button>
            )}
          />

          <PopoverMenu<ModelOption>
            menuLabel="Select model"
            alignRight
            selectedValue={model}
            options={MODELS.map((m) => ({ value: m, label: m }))}
            onSelect={onModelChange}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-muted"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{model}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

      {variant === "chat" && (
        <div className="flex items-center justify-between px-1.5 text-[12px] text-ink-muted">
          <span>Manta is AI and can make mistakes.</span>
          <PopoverMenu<ModelOption>
            menuLabel="Select model"
            alignRight
            selectedValue={model}
            options={MODELS.map((m) => ({ value: m, label: m }))}
            onSelect={onModelChange}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-muted"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{model}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

    </div>
  );
}
