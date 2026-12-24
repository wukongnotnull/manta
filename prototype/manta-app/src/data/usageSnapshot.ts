// Point-in-time capture (2026-12-23) of the real "Agent 用量" panel,
// observed via computer-use on the local Manta install. No CLI/API exposes
// these numbers, so they do not refresh with npm run sync-data.
export interface UsageBar {
  label: string;
  percent: number;
  /** Real panel renders the track without any fill (Gemini rows). */
  noFill?: boolean;
}

export interface AgentUsageRow {
  id: string;
  name: string;
  badge?: string;
  status?: string;
  statusAction?: string;
  bars: UsageBar[];
  resetIn?: string;
  footnote?: string;
}

export const AGENT_USAGE_SNAPSHOT: AgentUsageRow[] = [
  {
    id: "codex",
    name: "Codex",
    badge: "Free",
    bars: [{ label: "5h", percent: 0 }],
    resetIn: "9天 13小时后重置",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    bars: [
      { label: "Gemini 5h", percent: 100, noFill: true },
      { label: "Gemini 周", percent: 0, noFill: true },
      { label: "Claude/GPT 5h", percent: 100 },
      { label: "Claude/GPT 周", percent: 48 },
    ],
    resetIn: "3天 10小时后重置",
  },
  {
    id: "claude",
    name: "Claude",
    status: "未登录",
    statusAction: "登录",
    bars: [],
  },
  {
    id: "opencode",
    name: "OpenCode",
    status: "API 密钥 · 估算",
    bars: [],
    footnote: "今日 US$0",
  },
  {
    id: "cursor",
    name: "Cursor",
    status: "登录已过期",
    bars: [],
  },
];
