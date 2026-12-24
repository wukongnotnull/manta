import { ui } from "../i18n/locale";
import { useState } from "react";
import { DEFAULT_USER } from "../data/mockData";
import { Icon } from "./Icons";
import { MenuTrigger } from "./NestedMenu";
import { SelectControl, SettingRow, ToggleSwitch } from "./SettingsControls";

// Settings groups mirroring local Claude 19.39161.4. Values are demo data.

function SectionTitle({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return (
    <h3 className={`text-[14px] font-semibold text-ink-primary mb-1 ${first ? "mt-0" : "mt-6"}`}>
      {children}
    </h3>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="cds-segmented" role="radiogroup" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          role="radio"
          aria-checked={value === opt}
          aria-selected={value === opt}
          className={`cds-segmented__btn ${value === opt ? "active" : ""}`}
          onClick={() => onChange(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

const AVATAR_FILLS = ["var(--cds-avatar-bg)", "var(--cds-text-secondary)", "var(--cds-text-muted)"];
const WORK_OPTIONS = [
  "Select",
  "Software engineering",
  "Design",
  "Product management",
  "Research",
  "Writing & content",
  "Other",
] as const;

export function AccountPanel() {
  const [avatar, setAvatar] = useState(0);
  const [greet, setGreet] = useState(true);
  const [work, setWork] = useState<(typeof WORK_OPTIONS)[number]>("Select");

  return (
    <div>
      <SectionTitle first>Profile</SectionTitle>
      <SettingRow
        title="Avatar"
        control={
          <button
            type="button"
            className="cds-user-avatar border-0 cursor-pointer"
            style={{ width: 32, height: 32, background: AVATAR_FILLS[avatar] }}
            aria-label="Randomize avatar"
            title="Randomize avatar"
            onClick={() => setAvatar((v) => (v + 1) % AVATAR_FILLS.length)}
          >
            {DEFAULT_USER.initials}
          </button>
        }
      />
      <SettingRow
        title="Greet you by name in this app"
        control={
          <ToggleSwitch checked={greet} label="Greet you by name in this app" onChange={setGreet} />
        }
      />
      <SettingRow
        title="What best describes your work?"
        control={
          <SelectControl
            ariaLabel="What best describes your work?"
            value={work}
            options={WORK_OPTIONS}
            onChange={setWork}
          />
        }
      />
    </div>
  );
}

const USAGE_RANGES = ["This month", "7d", "30d", "90d"] as const;
type UsageRange = (typeof USAGE_RANGES)[number];
const RANGE_SCALE: Record<UsageRange, number> = { "This month": 0.7, "7d": 0.25, "30d": 1, "90d": 2.6 };
const USAGE_BLOCKS = [
  { name: "Chat", input: 1820, output: 2410, cacheRead: 9600, cacheWrite: 1200, searches: 2 },
  { name: "Tasks", input: 444, output: 304, cacheRead: 18013, cacheWrite: 1043, searches: 0 },
  { name: "Code", input: 34280, output: 158370, cacheRead: 2844370, cacheWrite: 247000, searches: 0 },
];
const USAGE_DAYS = [42, 0, 0, 18, 0, 0, 0, 0, 22, 48, 54, 0, 6, 0];
const SERIES_FILL = {
  Chat: "var(--cds-text-muted)",
  Tasks: "var(--cds-text-secondary)",
  Code: "var(--cds-text-primary)",
} as const;

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-US");

export function UsagePanel() {
  const [range, setRange] = useState<UsageRange>("30d");
  const scale = RANGE_SCALE[range];

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-ink-secondary leading-relaxed m-0">
          Token usage on this device across chat and agent workspaces. Costs aren’t shown — your organization is
          billed at its own provider rates.
        </p>
        <div className="shrink-0">
          <Segmented label="Time range" value={range} options={USAGE_RANGES} onChange={setRange} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {USAGE_BLOCKS.map((block) => {
          const rows = [
            ["Input (uncached)", block.input],
            ["Output", block.output],
            ["Cache read", block.cacheRead],
            ["Cache write", block.cacheWrite],
          ] as const;
          return (
            <div key={block.name} className="rounded-xl bg-surface-0 p-3.5">
              <div className="text-[13.5px] text-ink-secondary mb-2">{block.name}</div>
              <div className="text-[12.5px] text-ink-secondary mb-2">
                <span className="text-[14px] font-semibold text-ink-primary tabular-nums">
                  {compact(Math.round((block.input + block.output) * scale))}
                </span>{" "}
                input + output tokens
              </div>
              <dl className="m-0 text-[12.5px] text-ink-secondary">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2 leading-[1.6]">
                    <dt className="flex items-center gap-1">
                      {label}
                      <Icon name="info" size={12} className="text-ink-muted" />
                    </dt>
                    <dd className="m-0 tabular-nums">{Math.round(value * scale).toLocaleString("en-US")}</dd>
                  </div>
                ))}
              </dl>
              <div className="text-[12.5px] text-ink-secondary tabular-nums mt-2">
                {Math.round(block.searches * scale)} web searches
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[12.5px] text-ink-secondary leading-relaxed mt-3 mb-5 max-w-[440px]">
        Your provider’s bill covers your whole organization and charges for cached tokens, so it won’t
        match these totals.
      </p>

      <div className="rounded-xl border border-border-token p-4">
        <div className="text-[14px] font-medium text-ink-primary">Tokens per day</div>
        <div className="text-[12.5px] text-ink-secondary mt-1 mb-3">
          Input and output tokens by tab, {range === "This month" ? "this month" : `last ${range.replace("d", " days")}`}
        </div>
        <div className="flex items-center gap-4 text-[12.5px] text-ink-secondary mb-3">
          {(Object.keys(SERIES_FILL) as (keyof typeof SERIES_FILL)[]).map((name) => (
            <span key={name} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SERIES_FILL[name] }} />
              {name}
            </span>
          ))}
        </div>
        <div
          className="flex items-end gap-2 h-[140px] border-b border-border-token"
          role="img"
          aria-label="Tokens per day bar chart"
        >
          {USAGE_DAYS.map((v, i) => (
            <span
              key={i}
              className="flex-1 rounded-t-sm"
              style={{ height: `${v * 1.8}%`, background: SERIES_FILL.Code }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function YourClaudePanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const [instructions, setInstructions] = useState("");
  const [memory, setMemory] = useState(true);

  return (
    <div>
      <SectionTitle first>Instructions</SectionTitle>
      <label className="block">
        <span className="block text-[13px] text-ink-secondary mt-2 mb-2">
          <span className="sr-only">Instructions for Manta. </span>
          Manta will keep these in mind across chats within your usage guidelines.
        </span>
        <textarea
          className="cds-input w-full resize-none py-2.5 leading-relaxed"
          style={{ height: 72 }}
          aria-label="Instructions for Manta"
          placeholder="e.g. keep explanations brief and to the point"
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </label>

      <SectionTitle>Memory</SectionTitle>
      <SettingRow
        title="Use memory in sessions"
        description="Manta will read and update your memories during sessions."
        control={<ToggleSwitch checked={memory} label="Use memory in sessions" onChange={setMemory} />}
      />
      <SettingRow
        title="Manta’s memory"
        description="View, edit, or delete what’s in memory."
        control={
          <button
            type="button"
            className="cds-btn cds-btn--secondary cds-btn--xs"
            onClick={() => onShowToast("Memory is empty in this prototype")}
          >
            Open
          </button>
        }
      />
    </div>
  );
}

const ALERT_STYLES = ["Banners", "Alerts", "Off"] as const;
type AlertStyle = (typeof ALERT_STYLES)[number];
const SOUND_OPTIONS = ["System sound", "None"] as const;

export function NotificationsPanel({
  soundEnabled,
  onSoundEnabledChange,
}: {
  soundEnabled: boolean;
  onSoundEnabledChange: (enabled: boolean) => void;
}) {
  const [styles, setStyles] = useState<Record<string, AlertStyle>>({});
  const [bounce, setBounce] = useState(true);

  return (
    <div>
      <SectionTitle first>On this computer</SectionTitle>
      {["Permission requests", "Questions", "Task complete"].map((name) => (
        <SettingRow
          key={name}
          title={name}
          control={
            <SelectControl
              ariaLabel={name}
              value={styles[name] ?? "Banners"}
              options={ALERT_STYLES}
              onChange={(v) => setStyles((prev) => ({ ...prev, [name]: v }))}
            />
          }
        />
      ))}
      <SettingRow
        title="Notification sound"
        control={
          <SelectControl
            ariaLabel="Notification sound"
            value={soundEnabled ? "System sound" : "None"}
            options={SOUND_OPTIONS}
            onChange={(v) => onSoundEnabledChange(v === "System sound")}
          />
        }
      />
      <SettingRow
        title="Bounce the Dock icon when an agent needs your attention"
        control={
          <ToggleSwitch
            checked={bounce}
            label="Bounce the Dock icon when an agent needs your attention"
            onChange={setBounce}
          />
        }
      />
    </div>
  );
}

export function PrivacyPanel() {
  return (
    <div className="text-[13.5px] text-ink-primary leading-relaxed">
      <p className="mt-0 mb-4">
        You’re running Manta through your organization’s own inference provider (localhost:8080).
        Your conversations are sent there.
      </p>
      <p className="mt-0 mb-2 text-ink-secondary">
        What the app may send to model providers (configured by your organization)
      </p>
      <ul className="m-0 pl-5 flex flex-col gap-1">
        <li>Crash reports and error diagnostics, so we can fix bugs</li>
        <li>Anonymous usage metrics including usage counts (not conversation content)</li>
        <li>Update-check requests, so the app can stay current</li>
      </ul>
    </div>
  );
}

const PLUGIN_TYPES = ["All", "Connectors", "Skills"] as const;
const TOOL_MODES = ["Default", "Always ask", "Blocked"] as const;
type ToolMode = (typeof TOOL_MODES)[number];
const INCLUDED_SKILLS = [
  "consolidate-memory",
  "context",
  "docx",
  "explain-usage",
  "frontend-design",
  "pdf",
  "pdf-reading",
  "pptx",
  "setup-claude",
  "xlsx",
];

export function PluginsPanel({ onOpenPlugins }: { onOpenPlugins: () => void }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof PLUGIN_TYPES)[number]>("All");
  const [toolModes, setToolModes] = useState<Record<string, ToolMode>>({});

  const q = query.trim().toLowerCase();
  const skills = type === "Connectors" ? [] : INCLUDED_SKILLS.filter((name) => !q || name.includes(q));

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <div className="relative flex-1 min-w-0">
          <Icon
            name="magnifying-glass"
            size={14}
            className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            className="cds-input w-full text-[13px]"
            style={{ height: 32, paddingLeft: 32 }}
            placeholder="Filter your plugins"
            aria-label="Filter your plugins"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Segmented label="Type" value={type} options={PLUGIN_TYPES} onChange={setType} />
      </div>

      <h3 className="sr-only">Your plugins</h3>
      <div className="flex flex-col items-center text-center py-8">
        <Icon name="plug" size={36} className="text-ink-secondary mb-3" />
        <div className="text-[14px] font-medium text-ink-primary">No plugins yet</div>
        <p className="text-[13px] text-ink-secondary mt-1 mb-0">
          You can find and add plugins in{" "}
          <button
            type="button"
            className="bg-transparent border-0 p-0 text-inherit font-inherit underline underline-offset-2 cursor-pointer"
            onClick={onOpenPlugins}
          >
            Plugins
          </button>
          .
        </p>
      </div>

      <div className="text-[12.5px] text-ink-secondary mt-4 mb-1">Built-in tools</div>
      {(["Web search", "Web fetch"] as const).map((tool) => (
        <SettingRow
          key={tool}
          title={tool}
          control={
            <Segmented
              label={tool}
              value={toolModes[tool] ?? "Default"}
              options={TOOL_MODES}
              onChange={(v) => setToolModes((prev) => ({ ...prev, [tool]: v }))}
            />
          }
        />
      ))}
      <p className="text-[13px] text-ink-secondary mt-2 mb-0">
        A task or session that’s already running may not get a change until it next starts.
      </p>

      <SectionTitle>Active</SectionTitle>
      <div className="text-[12.5px] text-ink-secondary mt-3 mb-1">Included</div>
      {skills.length === 0 ? (
        <p className="text-[13px] text-ink-muted my-3">No matching plugins</p>
      ) : (
        skills.map((name) => (
          <div
            key={name}
            className="flex items-center gap-3 py-2.5 border-b border-border-token last:border-b-0"
          >
            <span className="w-7 h-7 rounded-lg border border-border-token flex items-center justify-center text-ink-secondary shrink-0">
              <Icon name="file-text" size={14} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium text-ink-primary truncate">{name}</span>
              <span className="block text-[12.5px] text-ink-secondary">Skill · Built-in</span>
            </span>
            <MenuTrigger
              label={`More actions for ${name}`}
              placement="bottom-end"
              minWidth={120}
              items={[{ id: "remove", label: "Remove", disabled: true }]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label={`More actions for ${name}`}
                  title={`More actions for ${name}`}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="dots-three" size={16} />
                </button>
              )}
            />
          </div>
        ))
      )}
    </div>
  );
}

export function ImportExportPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  return (
    <SettingRow
      title="Import"
      description="To continue chats or work you started in an earlier Manta or Orca setup, import them here. Each import is a one-time copy and won’t stay in sync."
      control={
        <button
          type="button"
          className="cds-btn cds-btn--secondary cds-btn--xs"
          onClick={() => onShowToast("Import is not part of this prototype")}
        >
          Import…
        </button>
      }
    />
  );
}

export function DeveloperPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  return (
    <div>
      <SectionTitle first>Local MCP servers</SectionTitle>
      <p className="text-[13px] text-ink-secondary mt-1 mb-4">
        Add and manage MCP servers that you’re working on.
      </p>
      <div className="rounded-xl border border-border-token flex flex-col items-center gap-3 py-8">
        <span className="text-[13.5px] text-ink-secondary">No servers added</span>
        <button
          type="button"
          className="cds-btn cds-btn--secondary cds-btn--sm"
          onClick={() => onShowToast("Config editing is not part of this prototype")}
        >
          Edit config
        </button>
      </div>
      <a
        className="inline-flex items-center gap-1 text-[13px] text-ink-secondary underline underline-offset-2 mt-4"
        href="https://modelcontextprotocol.io/docs"
        target="_blank"
        rel="noreferrer"
      >
        Developer docs
        <Icon name="arrow-square-out" size={12} />
      </a>
    </div>
  );
}

/** 通用 — mirrors real Manta settings › 通用 (structure captured via computer-use). */
export function MantaGeneralPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    previewTab: true,
    autosave: true,
    confirmPinned: true,
    confirmRunning: true,
    confirmDeleteWorktree: true,
    confirmDeleteAutomation: true,
    confirmDeleteChat: false,
    confirmDeleteArtifact: true,
    confirmForcePush: true,
    cliExternal: true,
  });
  const flip = (k: string) => setToggles((prev) => ({ ...prev, [k]: !prev[k] }));
  const nav = (what: string) => () => onShowToast(ui("{0} — 原型中未复现", what));

  return (
    <div>
      <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">{ui("通用")}</h3>

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("工作区")}</h4>
      <SettingRow
        title={ui("工作区文件夹")}
        description={ui("~/orca/workspaces · 按项目分文件夹")}
        control={
          <button type="button" className="cds-btn cds-btn--secondary cds-btn--xs" onClick={nav(ui("更改工作区文件夹"))}>
            {ui("更改")}
          </button>
        }
      />
      <SettingRow
        title={ui("来自其他工具的工作树")}
        description={ui("Claude Code、GSD 及其他位置")}
        control={
          <span className="text-[12.5px] text-ink-secondary">{ui("全部隐藏")}</span>
        }
      />
      <SettingRow title={ui("打开方式")} description={ui("工作区“打开方式”菜单中的应用")} control={
        <span className="text-[12.5px] text-ink-secondary">VS Code, Cursor</span>
      } />
      <SettingRow
        title={ui("新工作树的默认主机")}
        description={ui("项目在对应主机上可用时，新工作树的默认主机。")}
        control={
          <SelectControl ariaLabel={ui("新工作树的默认主机")} value={ui("自动")} options={[ui("自动"), ui("此电脑")] as const} onChange={() => {}} />
        }
      />

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("标签页")}</h4>
      <SettingRow
        title={ui("标签页顺序")}
        description={ui("按最近使用顺序或位置切换标签页。")}
        control={
          <SelectControl ariaLabel={ui("标签页顺序")} value={ui("最近使用")} options={[ui("最近使用"), ui("位置")] as const} onChange={() => {}} />
        }
      />
      <SettingRow
        title={ui("预览标签页")}
        description={ui("单击时复用预览标签页，直到你编辑或固定它。")}
        control={<ToggleSwitch checked={toggles.previewTab} onChange={() => flip("previewTab")} label={ui("预览标签页")} />}
      />

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("编辑")}</h4>
      <SettingRow
        title={ui("自动保存")}
        description={ui("停止编辑片刻后自动保存")}
        control={<ToggleSwitch checked={toggles.autosave} onChange={() => flip("autosave")} label={ui("自动保存")} />}
      />

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("操作确认")}</h4>
      <SettingRow title={ui("关闭固定的标签页")} control={
        <ToggleSwitch checked={toggles.confirmPinned} onChange={() => flip("confirmPinned")} label={ui("关闭固定的标签页")} />
      } />
      <SettingRow title={ui("关闭运行中的聊天或终端")} description={ui("停止仍在运行的智能体或命令前先询问")} control={
        <ToggleSwitch checked={toggles.confirmRunning} onChange={() => flip("confirmRunning")} label={ui("关闭运行中的聊天或终端")} />
      } />
      <SettingRow title={ui("删除工作区")} control={
        <ToggleSwitch checked={toggles.confirmDeleteWorktree} onChange={() => flip("confirmDeleteWorktree")} label={ui("删除工作区")} />
      } />
      <SettingRow title={ui("删除定时任务")} description={ui("其运行历史记录也会一并删除")} control={
        <ToggleSwitch checked={toggles.confirmDeleteAutomation} onChange={() => flip("confirmDeleteAutomation")} label={ui("删除定时任务")} />
      } />
      <SettingRow title={ui("删除聊天")} control={
        <ToggleSwitch checked={toggles.confirmDeleteChat} onChange={() => flip("confirmDeleteChat")} label={ui("删除聊天")} />
      } />
      <SettingRow title={ui("删除产物")} description={ui("持有其公开链接的人将无法再访问")} control={
        <ToggleSwitch checked={toggles.confirmDeleteArtifact} onChange={() => flip("confirmDeleteArtifact")} label={ui("删除产物")} />
      } />
      <SettingRow title={ui("强制推送分支")} control={
        <ToggleSwitch checked={toggles.confirmForcePush} onChange={() => flip("confirmForcePush")} label={ui("强制推送分支")} />
      } />

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("命令行")}</h4>
      <SettingRow
        title={ui("在其他终端中使用 orca")}
        description={ui("Manta 自带的终端已内置该命令")}
        control={
          <div className="flex items-center gap-2">
            <button type="button" className="cds-btn cds-btn--secondary cds-btn--xs" onClick={nav(ui("刷新 CLI 状态"))}>
              {ui("刷新 CLI 状态")}
            </button>
            <ToggleSwitch checked={toggles.cliExternal} onChange={() => flip("cliExternal")} label={ui("在其他终端中使用 orca")} />
          </div>
        }
      />
      <SettingRow
        title={ui("供智能体使用的 Manta 技能")}
        description={ui("使智能体能够使用 Manta 工作区、终端和进度命令 · 已安装")}
        control={
          <button type="button" className="cds-btn cds-btn--secondary cds-btn--xs" onClick={nav(ui("技能详情"))}>
            {ui("详情")}
          </button>
        }
      />

      <h4 className="text-[13px] font-semibold text-ink-primary mt-5 mb-1">{ui("Manta 更新")}</h4>
      <SettingRow
        title="Manta 0.2.7"
        description={ui("已是最新")}
        control={
          <button type="button" className="cds-btn cds-btn--secondary cds-btn--xs" onClick={() => onShowToast(ui("Manta 0.2.7 已是最新"))}>
            {ui("检查")}
          </button>
        }
      />
      <SettingRow
        title={ui("更新方式")}
        description={ui("下载符合条件的更新，并自动重启以完成安装。")}
        control={
          <SelectControl ariaLabel={ui("更新方式")} value={ui("检查")} options={[ui("关闭"), ui("检查"), ui("安装")] as const} onChange={() => {}} />
        }
      />
      <SettingRow
        title={ui("更新延迟")}
        description={ui("提供新版本前等待的天数。")}
        control={
          <SelectControl ariaLabel={ui("更新延迟")} value={ui("无")} options={[ui("无"), ui("1 天"), ui("3 天"), ui("7 天")] as const} onChange={() => {}} />
        }
      />
    </div>
  );
}

/** 用量与账户 — real stats captured 2026-12-23 from the local Manta install. */
export function MantaUsageAccountPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  return (
    <div>
      <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">{ui("Manta 账户")}</h3>
      <p className="text-[12.5px] text-ink-secondary mt-0 mb-3">
        {ui("登录以使用产物、Manta Relay 和其他云功能。")}
      </p>
      <div className="mb-4">
        <button type="button" className="cds-btn cds-btn--primary cds-btn--sm" onClick={() => onShowToast(ui("原型中不支持登录"))}>
          {ui("登录 Manta")}
        </button>
      </div>
      <div className="flex flex-col gap-1.5 mb-6 text-[12.5px] text-ink-secondary">
        <div><span className="text-ink-primary font-medium">{ui("产物分享")}</span> {ui("— 发布 HTML 和 Markdown 文件，然后在 Manta 中管理所有分享链接")}</div>
        <div><span className="text-ink-primary font-medium">Manta Relay</span> {ui("— 通过蜂窝网络或任意 Wi-Fi 将 Manta Mobile 连接到此桌面")}</div>
        <div><span className="text-ink-primary font-medium">{ui("技能分享")}</span> {ui("— 通过不公开列出的链接共享技能，并在其他设备上安装。")}</div>
      </div>

      <h3 className="text-[14px] font-semibold text-ink-primary mt-5 mb-1">{ui("统计和使用情况")}</h3>
      <p className="text-[12.5px] text-ink-muted mt-0 mb-3">{ui("自 2026年12月8日 起跟踪")}</p>
      <div className="flex gap-3 mb-6">
        {[
          { value: "648", label: ui("已启动智能体") },
          { value: "2d 3h", label: ui("智能体工作时间") },
          { value: "16", label: ui("已创建 PR") },
        ].map((stat) => (
          <div key={stat.label} className="cds-mcp-card" style={{ minWidth: 110, padding: "12px 14px" }}>
            <span className="text-[20px] font-semibold text-ink-primary">{stat.value}</span>
            <span className="text-[11.5px] text-ink-muted">{stat.label}</span>
          </div>
        ))}
      </div>

      <h3 className="text-[14px] font-semibold text-ink-primary mt-5 mb-1">{ui("使用情况分析")}</h3>
      <p className="text-[12.5px] text-ink-muted mt-0 mb-3">{ui("提供商：概览 · 更新于 2026/12/23 21:03")}</p>
      <div className="flex gap-3 flex-wrap">
        {[
          { value: "201.6M", label: ui("Token 总数") },
          { value: "$58.11", label: ui("预计成本") },
          { value: "6", label: ui("活跃天数") },
          { value: "99%", label: ui("缓存共享") },
        ].map((stat) => (
          <div key={stat.label} className="cds-mcp-card" style={{ minWidth: 100, padding: "12px 14px" }}>
            <span className="text-[20px] font-semibold text-ink-primary">{stat.value}</span>
            <span className="text-[11.5px] text-ink-muted">{stat.label}</span>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-muted mt-4">
        {ui("每日强度热图与分提供商明细在原型中未复现。")}
      </p>
    </div>
  );
}

/** Placeholder for settings pages not yet reproduced in the prototype. */
export function MantaPlaceholderPanel({ title }: { title: string }) {
  return (
    <div>
      <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">{title}</h3>
      <p className="text-[12.5px] text-ink-muted">{ui("此设置页在原型中暂未复现。")}</p>
    </div>
  );
}
