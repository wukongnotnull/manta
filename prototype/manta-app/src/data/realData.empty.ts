// real-data-schema: 3
import type {
  BotItem,
  ChatSession,
  CodeFolderGroup,
  PluginItem,
  ProjectItem,
  ScheduledTaskItem,
  AgentModelItem,
  HostItem,
  SkillItem,
  TaskRepoGroup,
  TaskProjectBoard,
  TaskInboxData,
  WorktreeItem,
} from "../types";

export const SYNC_META = {
  syncedAt: "",
  hosts: [] as string[],
  agentCount: 0,
  worktreeCount: 0,
};

export const REAL_BOTS: BotItem[] = [];
export const REAL_CODE_FOLDERS: CodeFolderGroup[] = [];
export const REAL_SESSIONS: ChatSession[] = [];
export const REAL_PROJECTS: ProjectItem[] = [];
export const REAL_PLUGINS: PluginItem[] = [];
export const REAL_SCHEDULED: ScheduledTaskItem[] = [];
export const REAL_TASKS: TaskRepoGroup[] = [];
export const REAL_TASK_PROJECTS: TaskProjectBoard[] = [];
export const REAL_TASK_INBOX: TaskInboxData = {
  viewer: "",
  review: [],
  authoring: [],
  assigned: [],
};
export const REAL_SKILLS: SkillItem[] = [];
export const REAL_HOSTS: HostItem[] = [];
export const REAL_AGENTS: AgentModelItem[] = [];
export const REAL_WORKTREES: WorktreeItem[] = [];
export const REAL_BRANCHES: Record<string, { name: string; lastCommitAt: number; remote: boolean }[]> = {};
export const REAL_DIRTY_COUNTS: Record<string, number> = {};
