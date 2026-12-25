export type AppMode = "claude" | "code";
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
export type FontMode = "default" | "system" | "dyslexic";
export type TranscriptWidth = "narrow" | "wide";
export type TranscriptViewMode = "normal" | "focus" | "thinking" | "verbose";
export type ModelOption = "Default model" | "Claude Opus 4.5" | "Claude Sonnet 4.5" | "GPT-5.2" | "Gemini 3 Pro";
export type PermissionMode = "Ask before edits" | "Accept edits" | "Approve for me" | "Full access";

export type NavRoute =
  | { mode: "claude"; view: "new" }
  | { mode: "claude"; view: "chat"; sessionId: string }
  | { mode: AppMode; view: "projects"; projectId?: string }
  | { mode: AppMode; view: "artifacts" }
  | { mode: AppMode; view: "scheduled" }
  | { mode: AppMode; view: "scheduled-new" }
  | { mode: "claude"; view: "plugins" }
  | { mode: "claude"; view: "recents" }
  | { mode: "code"; view: "new"; folderId?: string }
  | { mode: "code"; view: "session"; sessionId: string }
  | { mode: "code"; view: "plugins" }
  | { mode: "code"; view: "tasks" }
  | { mode: "code"; view: "skills" }
  | { mode: "code"; view: "mobile" }
  | { mode: "code"; view: "sessions"; tab?: "active" | "archived"; source?: "bots" };

export type SearchFilterType =
  | "all"
  | "artifacts"
  | "sessions"
  | "code"
  | "projects"
  | "scheduled";

export type SettingsTabId =
  | "general"
  | "usage-account"
  | "appearance"
  | "notifications"
  | "privacy"
  | "plugins"
  | "agents"
  | "provider-accounts"
  | "bots"
  | "chat-voice"
  | "orchestration"
  | "automations-settings"
  | "browser-computer"
  | "skills-mcp"
  | "remote-hosts"
  | "mobile"
  | "integrations"
  | "sharing"
  | "workspace-input"
  | "terminal"
  | "git-review"
  | "shortcuts"
  | "project"
  | "account"
  | "usage"
  | "your-claude"
  | "code"
  | "desktop-app"
  | "import-export"
  | "developer";

export interface AttachmentItem {
  id: string;
  name: string;
  kind: "pdf" | "md" | "ts" | "png" | "txt";
  sizeLabel: string;
  previewImage?: boolean;
}

export interface CitationSource {
  id: number;
  title: string;
  domain: string;
  url: string;
}

export interface MessageNode {
  id: string;
  parentId: string | null;
  role: "user" | "assistant" | "system-notice";
  content: string;
  tools?: { name: string; state: string }[];
  timestamp: string;
  attachments?: AttachmentItem[];
  thinking?: string;
  thinkingSeconds?: number;
  isStreaming?: boolean;
  citations?: CitationSource[];
  error?: string;
}

export interface ChatSession {
  id: string;
  mode: AppMode;
  title: string;
  summary: string;
  pinned?: boolean;
  archived?: boolean;
  unread?: boolean;
  keepAwake?: boolean;
  parentSessionId?: string;
  sectionId?: string;
  groupId?: string;
  projectId?: string;
  folderId?: string;
  botId?: string;
  branch?: string;
  environment?: "Local" | "Cloud";
  prBadge?: { label: string; merged?: boolean };
  updatedAt: string;
  nodes: Record<string, MessageNode>;
  childrenByParent: Record<string, string[]>;
  activeChildByParent: Record<string, string>;
}

export interface NamedGroup {
  id: string;
  name: string;
}

export interface CodeFolderGroup {
  id: string;
  name: string;
  path: string;
  branch: string;
  collapsed?: boolean;
}

export interface BotItem {
  id: string;
  name: string;
  agent: string;
  paused?: boolean;
}

export interface ProjectItem {
  id: string;
  name: string;
  folderPath: string;
  updatedLabel: string;
  pinned: boolean;
  archived?: boolean;
  description: string;
  customInstructions: string;
  files: AttachmentItem[];
}

export interface ArtifactRecord {
  id: string;
  title: string;
  kind: "document" | "code" | "diagram";
  updatedAt: string;
  sessionTitle: string;
  previewText: string;
}

export interface ScheduledTaskItem {
  id: string;
  title: string;
  description: string;
  schedule: string;
  icon: "sun-horizon" | "envelope-open" | "calendar-blank" | "list-checks" | "lightbulb" | "binoculars" | "clock";
  enabled?: boolean;
  isTemplate?: boolean;
}

export interface TaskComment {
  author: string;
  body: string;
  createdAt: string;
}

export interface TaskIssue {
  number: number;
  title: string;
  state: string;
  url: string;
  updatedAt: string;
  createdAt: string;
  author: string;
  body: string;
  comments: TaskComment[];
  labels: { name: string; color: string }[];
  assignees: string[];
  reactions?: { content: string; count: number }[];
}

export interface TaskPullRequest {
  number: number;
  title: string;
  state: string;
  url: string;
  updatedAt: string;
  createdAt: string;
  body: string;
  comments: TaskComment[];
  author: string;
  branch: string;
  draft: boolean;
  assignees: string[];
  reviewRequests: string[];
  labels: { name: string; color: string }[];
  reactions?: { content: string; count: number }[];
}

export interface TaskRemoteData {
  repoFull: string;
  openPrCount: number;
  openIssueCount: number;
  closedPrCount: number;
  closedIssueCount: number;
  prs: TaskPullRequest[];
  issues: TaskIssue[];
}

export interface TaskProjectBoard {
  number: number;
  title: string;
  url: string;
  itemCount: number;
  shortDescription: string;
  repoFull: string | null;
}

export interface TaskRepoGroup {
  repoFull: string;
  repoName: string;
  origin: TaskRemoteData | null;
  upstream: TaskRemoteData | null;
}

export type TaskChecksState = "passing" | "failing" | "pending" | "none";

export interface TaskInboxPr {
  number: number;
  title: string;
  url: string;
  updatedAt: string;
  createdAt: string;
  body: string;
  comments: TaskComment[];
  repoFull: string;
  author: string;
  draft: boolean;
  checks: TaskChecksState;
}

export interface TaskInboxAssigned {
  kind: "pr" | "issue";
  number: number;
  title: string;
  url: string;
  updatedAt: string;
  createdAt: string;
  body: string;
  comments: TaskComment[];
  author: string;
  repoFull: string;
  labels: { name: string; color: string }[];
}

export interface TaskInboxData {
  viewer: string;
  review: TaskInboxPr[];
  authoring: TaskInboxPr[];
  assigned: TaskInboxAssigned[];
}

export interface HostItem {
  id: string;
  name: string;
  kind: string;
  machineName?: string;
  connected?: boolean;
}

export interface WorktreeItem {
  id: string;
  repoId: string;
  name: string;
  branch: string;
  isMain: boolean;
  path: string;
}

export interface BranchItem {
  name: string;
  lastCommitAt: number;
  remote: boolean;
}

export interface ModelEffort {
  value: string;
  label: string;
}

export interface AgentModel {
  id: string;
  label: string;
  description?: string;
  isDefault?: boolean;
  efforts: ModelEffort[];
  defaultEffort?: string;
}

export interface AgentModelItem {
  id: string;
  label: string;
  isDefault?: boolean;
  models?: AgentModel[];
  error?: string;
}

export type SkillProvider = "codex" | "claude" | "agent-skills";
export type SkillSourceKind = "home" | "repo" | "bundled" | "plugin";

export interface SkillItem {
  id: string;
  name: string;
  description: string;
  sourceKind: SkillSourceKind;
  sourceLabel: string;
  providers: SkillProvider[];
}

export type PluginInstallState = "installed" | "available";
export type PluginSourceKind = "official" | "community" | "local" | "dev";
export type PluginExecutionKind = "data" | "declarative" | "sandboxed-ui" | "trusted-worker";

export interface PluginThemePreview {
  label: string;
  base: "dark" | "light";
  background: string;
  foreground: string;
  accent: string;
  surface: string;
}

export interface PluginItem {
  id: string;
  pluginKey?: string;
  name: string;
  publisher?: string;
  version?: string;
  description: string;
  installState: PluginInstallState;
  source: PluginSourceKind;
  categories: string[];
  execution?: PluginExecutionKind;
  capabilities?: string[];
  installCount?: number;
  updatedAt?: string;
  repository?: string;
  themePreview?: PluginThemePreview[];
  status?: "running" | "idle" | "pending" | "disabled" | "errored" | "invalid";
  bundled?: boolean;
  kind?: "connector" | "skill";
}

export interface AppSettingsState {
  theme: ThemePreference;
  interfaceFont: "Default · System" | "Warm Sans";
  responseFont: FontMode;
  transcriptWidth: TranscriptWidth;
  zoom: "90%" | "100%" | "110%" | "125%";
  motion: "System" | "Reduced";
  contrast: "System" | "Higher";
  popups: "Auto-dismiss" | "Stay open";
  virtualization: boolean;
  scrollToBottomOnSend: boolean;
  singleKeyShortcuts: boolean;
  lightCodeTheme: "Manta Light" | "Paper Minimal";
  darkCodeTheme: "Manta Dark" | "Warm Charcoal";
  codeFontFamily: string;
  codeFontSize: "12 px" | "Default · 13 px" | "14 px";
  switchModelsOnFlag: boolean;
  soundEnabled: boolean;
  windowActiveOverride: boolean;
  // Code settings
  autoMemory: boolean;
  outputStyle: "Default" | "Concise" | "Explanatory";
  branchPrefix: string;
  defaultTranscriptView: TranscriptViewMode;
  dynamicWorkflows: boolean;
  promptSuggestions: boolean;
  summaryAndNextSteps: boolean;
  unrelatedTaskBehavior: "Ask me" | "Start new session" | "Stay here";
  switchModelsInCode: boolean;
  autoFixPRs: boolean;
  autoArchiveAfterPR: boolean;
  builtInBrowser: boolean;
  autoOpenWrittenFiles: boolean;
  keepCookies: "Until quit" | "Session only" | "Always";
  allowBypassPermissions: boolean;
  archiveInactive: "Never" | "After 7 days" | "After 30 days";
  worktreeLocation: "Inside project" | "Sibling directory";
  strictSandbox: boolean;
  keepAwakeForCode: "While working" | "Always" | "Never";
  // Desktop app settings
  runOnStartup: boolean;
  messageAnywhereShortcut: "Tap Option twice" | "Option + Space" | "Off";
  showInMenuBar: boolean;
  keepComputerAwake: boolean;
  pauseDownloadsLowData: boolean;
  askWhereToSaveDownloads: boolean;
  storageFolder: string;
}
