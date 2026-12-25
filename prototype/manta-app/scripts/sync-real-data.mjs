#!/usr/bin/env node
// Sync real data from the local Manta install (via its bundled orca CLI)
// into src/data/realData.local.ts for the prototype. Safe: read-only CLI calls.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { collectInstalledSkills } from "./sync-skills.mjs";
import { saveCapabilities } from "./capabilities.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ORCA =
  process.env.ORCA_CLI_COMMAND || "/Applications/Manta.app/Contents/Resources/bin/orca";
const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function orcaJson(args) {
  const { stdout } = await run(ORCA, [...args, "--json"], { maxBuffer: 64 * 1024 * 1024 });
  const parsed = JSON.parse(stdout);
  if (!parsed.ok) throw new Error(`orca ${args.join(" ")} failed: ${parsed.error?.message}`);
  return parsed.result;
}

async function gitLines(args, cwd) {
  try {
    const { stdout } = await run("git", args, { cwd, maxBuffer: 16 * 1024 * 1024 });
    return stdout.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

function fmtTime(ms) {
  if (!ms) return "";
  const d = new Date(ms);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (sameDay) return `今天 ${hm}`;
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日${d.getHours() ? ` ${hm}` : ""}`.trim();
}

function stripMd(s) {
  return (s || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*>`\-\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const capText = (s, n) => {
  const t = s || "";
  return t.length > n ? `${t.slice(0, n)}\n\n…（正文过长，原型截断）` : t;
};
const normComments = (list) =>
  (list || []).slice(0, 10).map((c) => ({
    author: c.author?.login || "",
    body: capText(c.body, 2500),
    createdAt: c.createdAt || "",
  }));

function shortBranch(ref) {
  return (ref || "").replace(/^refs\/heads\//, "") || "main";
}

const esc = (s) => JSON.stringify(s ?? "");

function pluginDataRoot() {
  const home = process.env.HOME || process.env.USERPROFILE || "";
  if (process.platform === "darwin") return path.join(home, "Library/Application Support/Manta");
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Manta");
  }
  return path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "Manta");
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

const CATEGORY_TYPE_MAP = {
  themes: "themes",
  terminalThemes: "themes",
  iconThemes: "icons",
  syntaxes: "languages",
  languages: "languages",
  languagePacks: "translations",
  translations: "translations",
  customEditors: "editors",
  newFiles: "editors",
  mcpServers: "integrations",
  hooks: "integrations",
  events: "integrations",
  panels: "commands",
  commands: "commands",
  keybindings: "commands",
  statusBarItems: "commands",
  vmRecipes: "machines",
};

function cleanCategories(values) {
  return [...new Set((values || []).filter((v) => v && v !== "official"))];
}

function categoriesFromContributes(contributes) {
  return cleanCategories((contributes || []).map((c) => CATEGORY_TYPE_MAP[c.kind]).filter(Boolean));
}

function categoriesFromTypes(types) {
  const out = [];
  for (const type of types || []) {
    if (type === "app-theme" || type === "terminal-theme") out.push("themes");
    else if (type === "icon-theme") out.push("icons");
    else if (type === "syntax") out.push("languages");
    else if (type === "interface-language") out.push("translations");
    else if (type === "editor") out.push("editors");
    else if (type === "panel" || type === "worker" || type === "instructions") out.push("commands");
    else if (type === "mcp") out.push("integrations");
  }
  return cleanCategories(out);
}

function capabilityKinds(capabilities) {
  return (capabilities || []).map((c) => (typeof c === "string" ? c : c?.kind)).filter(Boolean);
}

function readPluginCatalog() {
  const dataRoot = pluginDataRoot();
  const snapshotDir = path.join(dataRoot, "plugins-data/marketplaces/snapshots");
  const stats = readJson(path.join(dataRoot, "plugins-data/plugin-install-stats.json"))?.plugins || {};
  if (!existsSync(snapshotDir)) return { entries: [], totalCount: 0 };
  const entries = [];
  for (const file of readdirSync(snapshotDir).filter((f) => f.endsWith(".json"))) {
    const marketplace = readJson(path.join(snapshotDir, file))?.marketplace;
    if (!marketplace?.plugins) continue;
    const source = /official/i.test(marketplace.name || "") ? "official" : "community";
    for (const plugin of marketplace.plugins) {
      const release = plugin.releases?.[0] || {};
      const categories = cleanCategories(plugin.categories);
      entries.push({
        pluginKey: plugin.id,
        name: release.name || plugin.id,
        publisher: plugin.id?.split(".")[0],
        version: release.version ?? undefined,
        description: plugin.description || "",
        source,
        categories: categories.length ? categories : categoriesFromContributes(release.contributes),
        execution: release.execution ?? undefined,
        capabilities: capabilityKinds(release.capabilities),
        installCount: stats[plugin.id]?.installs,
        updatedAt: release.updatedAt ?? undefined,
        repository: release.repository ?? undefined,
        themePreview: release.themePreview ?? undefined,
      });
    }
  }
  return { entries, totalCount: entries.length };
}

function installedSource(plugin, catalog) {
  if (plugin.isDev) return "dev";
  if (plugin.official || catalog?.source === "official") return "official";
  if (catalog || plugin.source?.kind === "marketplace") return "community";
  return "local";
}

function mergePluginData(pluginList, catalogEntries) {
  const catalogByKey = new Map(catalogEntries.map((entry) => [entry.pluginKey, entry]));
  const installed = pluginList.map((p) => {
    const catalog = catalogByKey.get(p.pluginKey);
    return {
      id: `rp-${p.pluginKey}`,
      pluginKey: p.pluginKey,
      name: p.name || catalog?.name || p.pluginKey,
      publisher: p.publisher || catalog?.publisher || undefined,
      version: p.version || catalog?.version || undefined,
      description: p.description || catalog?.description || "",
      installState: "installed",
      source: installedSource(p, catalog),
      categories: catalog?.categories?.length ? catalog.categories : categoriesFromTypes(p.types),
      execution: p.execution || catalog?.execution || undefined,
      capabilities: capabilityKinds(p.capabilities?.length ? p.capabilities : catalog?.capabilities),
      installCount: catalog?.installCount,
      updatedAt: catalog?.updatedAt,
      repository: p.repository || catalog?.repository || undefined,
      themePreview: catalog?.themePreview,
      status: p.status,
      bundled: p.bundled || undefined,
    };
  });
  const installedKeys = new Set(pluginList.map((p) => p.pluginKey));
  const available = catalogEntries
    .filter((entry) => !installedKeys.has(entry.pluginKey))
    .map((entry) => ({
      ...entry,
      id: `cp-${entry.pluginKey}`,
      installState: "available",
    }));
  return [...installed, ...available];
}

async function main() {
  console.log("sync: querying local Manta via", ORCA);
  const [repos, worktrees, agents, plugins, automations, botsResult] = await Promise.all([
    orcaJson(["repo", "list"]),
    orcaJson(["worktree", "list", "--limit", "500"]),
    orcaJson(["agent", "list"]),
    orcaJson(["plugin", "list"]),
    orcaJson(["automations", "list"]).catch(() => ({ automations: [] })),
    orcaJson(["bot", "list"]).catch(() => ({ bots: [] })),
  ]);

  const repoList = repos.repos || [];
  const wtList = worktrees.worktrees || [];
  const agentList = (agents.agents || []).filter((a) => a.title);
  const pluginList = plugins.plugins || [];
  const autoList = automations.automations || [];
  const botList = botsResult.bots || [];
  console.log(
    `sync: ${repoList.length} repos, ${wtList.length} worktrees, ${agentList.length} titled agents, ${pluginList.length} plugins, ${autoList.length} automations`
  );

  const repoById = new Map(repoList.map((r) => [r.id, r]));
  const wtById = new Map(wtList.map((w) => [w.id, w]));

  // Folder per known repo (matches Manta's project list)
  const repoIds = repoList.map((r) => r.id);
  const folders = repoIds.map((repoId, i) => {
    const repo = repoById.get(repoId);
    const repoWts = wtList.filter((w) => w.repoId === repoId);
    const mainWt = repoWts.find((w) => w.isMainWorktree) || repoWts[0];
    return {
      id: `rf-${repoId.slice(0, 8)}`,
      repoId,
      name: repo?.displayName || repoId.slice(0, 8),
      path: (repo?.path || "").replace(/^\/Users\/[^/]+/, "~"),
      branch: shortBranch(mainWt?.branch),
      collapsed: i >= 4,
    };
  });
  const folderByRepoId = new Map(folders.map((f) => [f.repoId, f]));

  // Read transcripts for the most recent chat agents
  const sorted = [...agentList].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const toRead = sorted.slice(0, 14);
  const transcripts = new Map();
  for (const a of toRead) {
    try {
      const r = await orcaJson(["agent", "read", a.orcaSessionId, "--limit", "100"]);
      transcripts.set(a.orcaSessionId, r.entries || []);
    } catch (e) {
      console.error("sync: read failed for", a.orcaSessionId, e.message);
    }
  }
  console.log(`sync: read ${transcripts.size} transcripts`);

  function buildThread(entries, a) {
    const nodes = {};
    const childrenByParent = { __root__: [] };
    const activeChildByParent = {};
    let prevId = null;
    let n = 0;
    const pushNode = (node) => {
      n += 1;
      const id = `m${n}`;
      nodes[id] = { id, parentId: prevId, timestamp: fmtTime(a.updatedAt), ...node };
      const key = prevId ?? "__root__";
      (childrenByParent[key] ||= []).push(id);
      activeChildByParent[key] = id;
      prevId = id;
    };
    const working = a.state === "working";
    let pendingTools = [];
    const flushTools = () => {
      if (!pendingTools.length) return;
      pushNode({ role: "assistant", content: "", tools: pendingTools });
      pendingTools = [];
    };
    for (const e of (entries || []).slice(-60)) {
      if (e.kind === "tool") {
        pendingTools.push({ name: e.name || "tool", state: e.state || "completed" });
      } else if (e.kind === "message" && e.text) {
        flushTools();
        pushNode({
          role: e.role === "user" ? "user" : "assistant",
          content: e.text,
        });
      }
    }
    flushTools();
    if (working) {
      pushNode({ role: "assistant", content: "", isStreaming: true });
    }
    if (n === 0) {
      nodes.m1 = {
        id: "m1",
        parentId: null,
        role: "assistant",
        content: stripMd(a.lastAssistantMessage) || "（该会话没有可读取的结构化消息）",
        timestamp: fmtTime(a.updatedAt),
      };
      childrenByParent.__root__ = ["m1"];
      activeChildByParent.__root__ = "m1";
    }
    return { nodes, childrenByParent, activeChildByParent };
  }

  const botChatsByBot = new Map();
  const botChatIds = new Set();
  for (const bot of botList) {
    const result = await orcaJson(["bot", "chats", "--bot", bot.name]).catch(() => ({ chats: [] }));
    const chats = result.chats || [];
    botChatsByBot.set(bot.id, chats);
    for (const chat of chats) botChatIds.add(chat.id);
  }

  const statePrefix = { working: "正在运行 · ", done: "", sleeping: "已休眠 · " };
  const sessions = [];
  for (const a of sorted) {
    if (botChatIds.has(a.orcaSessionId)) continue;
    const repoId = a.worktreeId?.split("::")[0];
    const folder = folderByRepoId.get(repoId);
    const wt = a.worktreeId ? wtById.get(a.worktreeId) : null;
    const entries = transcripts.get(a.orcaSessionId);
    const thread = buildThread(entries, a);
    const summaryBody = stripMd(a.lastAssistantMessage).slice(0, 70);
    const hostTag = a.hostId && a.hostId !== "local" ? `${a.hostId}` : null;
    sessions.push({
      id: `real-${a.orcaSessionId}`,
      mode: "code",
      title: a.title,
      summary: `${statePrefix[a.state] || ""}${summaryBody}`,
      unread: a.state === "working",
      folderId: folder?.id,
      branch: wt ? shortBranch(wt.branch) : undefined,
      prBadge: wt?.linkedPR ? { label: `PR #${wt.linkedPR.number ?? wt.linkedPR}`, merged: false } : undefined,
      updatedAt: fmtTime(a.updatedAt),
      ...thread,
    });
  }

  const buildBotThread = (chat) => {
    const nodes = {};
    const childrenByParent = { __root__: [] };
    const activeChildByParent = {};
    let prevId = null;
    let n = 0;
    const pushNode = (node) => {
      n += 1;
      const id = `m${n}`;
      nodes[id] = { id, parentId: prevId, timestamp: fmtTime(chat.lastActivityAt), ...node };
      const key = prevId ?? "__root__";
      (childrenByParent[key] ||= []).push(id);
      activeChildByParent[key] = id;
      prevId = id;
    };
    if (chat.lastAsked) pushNode({ role: "user", content: chat.lastAsked });
    if (chat.lastSaid) pushNode({ role: "assistant", content: chat.lastSaid });
    if (n === 0) pushNode({ role: "assistant", content: "（这个 bot 聊天没有可读取的最近消息）" });
    return { nodes, childrenByParent, activeChildByParent };
  };

  const realBots = botList.map((bot) => ({
    id: bot.id,
    name: bot.name,
    agent: bot.agent,
    paused: Boolean(bot.paused),
  }));
  const agentBySessionId = new Map(sorted.map((a) => [a.orcaSessionId, a]));
  const botSessions = [];
  for (const bot of botList) {
    for (const chat of botChatsByBot.get(bot.id) || []) {
      const title = chat.title || (chat.home ? "Home" : "Untitled chat");
      const agent = agentBySessionId.get(chat.id);
      const entries = transcripts.get(chat.id);
      const thread = entries ? buildThread(entries, agent) : buildBotThread(chat);
      botSessions.push({
        id: `real-bot-${chat.id}`,
        mode: "code",
        title,
        summary: stripMd(agent?.lastAssistantMessage || chat.lastSaid || chat.lastAsked || "Bot chat").slice(0, 70),
        unread: agent?.state === "working",
        botId: bot.id,
        updatedAt: fmtTime(chat.lastActivityAt || agent?.updatedAt),
        ...thread,
      });
    }
  }
  console.log(`sync: ${realBots.length} bots, ${botSessions.length} bot chats`);

  const allSessions = [...sessions, ...botSessions];

  const projects = repoList.slice(0, 8).map((r, i) => {
    const count = agentList.filter((a) => a.worktreeId?.startsWith(r.id)).length;
    return {
      id: `rproj-${r.id.slice(0, 8)}`,
      name: r.displayName,
      folderPath: (r.path || "").replace(/^\/Users\/[^/]+/, "~"),
      updatedLabel: fmtTime(Math.max(...agentList.filter((a) => a.worktreeId?.startsWith(r.id)).map((a) => a.updatedAt || 0), 0)),
      pinned: i === 0,
      description: count ? `本机仓库 · ${count} 个 agent 会话` : "本机仓库",
      customInstructions: "",
      files: [],
    };
  });

  const catalog = readPluginCatalog();
  const catalogEntries = catalog.entries;
  const realPlugins = mergePluginData(pluginList, catalogEntries);
  console.log(`sync: ${catalog.totalCount} catalog plugins, ${catalogEntries.length} included, ${pluginList.length} installed`);

  const realScheduled = autoList.map((t) => ({
    id: `ra-${t.id}`,
    title: t.name || t.title || "automation",
    description: t.prompt?.slice(0, 90) || t.description || "",
    schedule: t.schedule?.description || t.scheduleSummary || "",
    icon: "clock",
    enabled: t.enabled !== false,
  }));

  const hostNames = [...new Set(agentList.map((a) => a.hostId).filter(Boolean))];


  // ---- GitHub PRs + issues per remote, and Projects boards (Tasks page) ----
  async function sh(cmd, args, cwd) {
    try {
      const { stdout } = await run(cmd, args, { cwd, maxBuffer: 16 * 1024 * 1024 });
      return stdout.trim();
    } catch {
      return null;
    }
  }
  const ghRepoFull = (url) =>
    (url && url.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/)?.[1]) || null;

  async function ghCount(repoFull, type) {
    const raw = await sh("gh", ["api", "-X", "GET", "search/issues", "-f",
      `q=repo:${repoFull} is:${type} is:open`, "-f", "per_page=1", "--jq", ".total_count"]);
    const n = parseInt(raw ?? "", 10);
    return Number.isFinite(n) ? n : 0;
  }

  const PR_JSON = "number,title,state,url,updatedAt,createdAt,body,comments,author,headRefName,isDraft,assignees,reviewRequests,labels,reactionGroups";
  const ISS_JSON = "number,title,state,url,updatedAt,createdAt,body,comments,author,labels,assignees,reactionGroups";
  const mapReactions = (groups) =>
    (groups ?? [])
      .map((g) => ({ content: g.content, count: g.users?.totalCount ?? 0 }))
      .filter((r) => r.count > 0);
  const mapPr = (p) => ({
    number: p.number,
    title: p.title,
    state: p.state,
    url: p.url,
    updatedAt: p.updatedAt,
    createdAt: p.createdAt || "",
    body: capText(p.body, 8000),
    comments: normComments(p.comments),
    author: p.author?.login || "",
    branch: p.headRefName || "",
    draft: !!p.isDraft,
    assignees: (p.assignees || []).map((a) => a.login || a.name || ""),
    reviewRequests: (p.reviewRequests || []).map((r) => r.login || r.name || ""),
    labels: (p.labels || []).map((l) => ({ name: l.name, color: l.color })),
    reactions: mapReactions(p.reactionGroups),
  });
  const mapIssue = (i) => ({
    number: i.number,
    title: i.title,
    state: i.state,
    url: i.url,
    updatedAt: i.updatedAt,
    createdAt: i.createdAt || "",
    author: i.author?.login || "",
    body: capText(i.body, 8000),
    comments: normComments(i.comments),
    labels: (i.labels || []).map((l) => ({ name: l.name, color: l.color })),
    reactions: mapReactions(i.reactionGroups),
    assignees: (i.assignees || []).map((a) => a.login || a.name || ""),
  });

  async function fetchRemoteData(repoFull) {
    const [rawPrs, rawPrsClosed, rawPrsMerged, rawIssues, rawIssuesClosed,
      openPrCount, openIssueCount, closedPrCount, closedIssueCount] = await Promise.all([
      sh("gh", ["pr", "list", "--repo", repoFull, "--limit", "50", "--state", "open", "--json", PR_JSON]),
      sh("gh", ["pr", "list", "--repo", repoFull, "--limit", "20", "--state", "closed", "--json", PR_JSON]),
      sh("gh", ["pr", "list", "--repo", repoFull, "--limit", "20", "--state", "merged", "--json", PR_JSON]),
      sh("gh", ["issue", "list", "--repo", repoFull, "--limit", "50", "--state", "open", "--json", ISS_JSON]),
      sh("gh", ["issue", "list", "--repo", repoFull, "--limit", "20", "--state", "closed", "--json", ISS_JSON]),
      ghCount(repoFull, "pr"),
      ghCount(repoFull, "issue"),
      (async () => {
        const raw = await sh("gh", ["api", "-X", "GET", "search/issues", "-f",
          `q=repo:${repoFull} is:pr is:closed`, "-f", "per_page=1", "--jq", ".total_count"]);
        const n = parseInt(raw ?? "", 10);
        return Number.isFinite(n) ? n : 0;
      })(),
      (async () => {
        const raw = await sh("gh", ["api", "-X", "GET", "search/issues", "-f",
          `q=repo:${repoFull} is:issue is:closed`, "-f", "per_page=1", "--jq", ".total_count"]);
        const n = parseInt(raw ?? "", 10);
        return Number.isFinite(n) ? n : 0;
      })(),
    ]);
    const parse = (raw) => { try { return JSON.parse(raw ?? ""); } catch { return []; } };
    // Closed and merged samples merge into one recency-ordered non-open tail,
    // deduped by number (gh --state closed can overlap with merged).
    const seen = new Set();
    const nonOpenPrs = [...parse(rawPrsClosed), ...parse(rawPrsMerged)]
      .filter((p) => {
        if (seen.has(p.number)) return false;
        seen.add(p.number);
        return true;
      })
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
      .slice(0, 20);
    const prs = [...parse(rawPrs).map(mapPr), ...nonOpenPrs.map(mapPr)];
    const issues = [...parse(rawIssues).map(mapIssue), ...parse(rawIssuesClosed).map(mapIssue)];
    if (!prs.length && !issues.length) return null;
    return { repoFull, openPrCount, openIssueCount, closedPrCount, closedIssueCount, prs, issues };
  }

  const taskRepos = [];
  for (const repo of repoList) {
    if (!repo.path || repo.kind !== "git") continue;
    const [originUrl, upstreamUrl] = await Promise.all([
      sh("git", ["-C", repo.path, "remote", "get-url", "origin"]),
      sh("git", ["-C", repo.path, "remote", "get-url", "upstream"]),
    ]);
    const originFull = ghRepoFull(originUrl);
    const upstreamFull = ghRepoFull(upstreamUrl);
    if (!originFull && !upstreamFull) continue;
    // Fetch origin and upstream sequentially: gh api search is rate-limited per-user.
    const origin = originFull ? await fetchRemoteData(originFull) : null;
    const upstream = upstreamFull && upstreamFull !== originFull ? await fetchRemoteData(upstreamFull) : null;
    if (!origin && !upstream) continue;
    taskRepos.push({
      repoFull: originFull ?? upstreamFull,
      repoName: repo.displayName || (originFull ?? upstreamFull).split("/")[1],
      origin,
      upstream,
    });
  }
  console.log(`sync: ${taskRepos.length} repos with GitHub remotes`);

  // Owner-level GitHub Projects boards; linked to a repo when the readme or
  // description names one.
  const taskProjects = [];
  const rawProjects = await sh("gh", ["project", "list", "--owner", "@me", "--limit", "30", "--format", "json"]);
  if (rawProjects) {
    try {
      const parsed = JSON.parse(rawProjects);
      for (const p of parsed.projects ?? []) {
        if (p.closed) continue;
        const text = `${p.readme ?? ""}\n${p.shortDescription ?? ""}`;
        const link = text.match(/github\.com\/([^/\s)]+\/[^/\s)]+)/)?.[1]?.replace(/\.git$/, "") ?? null;
        taskProjects.push({
          number: p.number,
          title: p.title || `Project ${p.number}`,
          url: p.url,
          itemCount: p.items?.totalCount ?? 0,
          shortDescription: (p.shortDescription ?? "").slice(0, 120),
          repoFull: link,
        });
      }
    } catch {}
  }
  console.log(`sync: ${taskProjects.length} GitHub project boards`);

  // ---- Inbox for 需要你的: review-requested / authored-open / assigned (global GitHub scope) ----
  async function ghSearchJson(kind, extraArgs, jsonFields) {
    const raw = await sh("gh", ["search", kind, ...extraArgs, "--limit", "30", "--json", jsonFields]);
    try { return JSON.parse(raw ?? "[]"); } catch { return []; }
  }
  const repoOf = (item) => item.repository?.nameWithOwner ?? "";

  async function prChecksState(repoFull, number) {
    const raw = await sh("gh", ["pr", "view", String(number), "--repo", repoFull, "--json", "statusCheckRollup"]);
    try {
      const rollup = JSON.parse(raw ?? "{}").statusCheckRollup ?? [];
      if (!rollup.length) return "none";
      const states = rollup.map((c) => (c.conclusion || c.state || c.status || "").toUpperCase());
      if (states.some((x) => ["FAILURE", "ERROR", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED"].includes(x))) return "failing";
      if (states.some((x) => !["SUCCESS", "NEUTRAL", "SKIPPED"].includes(x))) return "pending";
      return "passing";
    } catch { return "none"; }
  }

  async function ghItemDetail(repoFull, number, kind) {
    const raw = await sh("gh", [kind === "pr" ? "pr" : "issue", "view", String(number),
      "--repo", repoFull, "--json", "body,comments,createdAt,author"]);
    try {
      const d = JSON.parse(raw ?? "{}");
      return {
        body: capText(d.body, 8000),
        createdAt: d.createdAt || "",
        author: d.author?.login || "",
        comments: normComments(d.comments),
      };
    } catch { return { body: "", createdAt: "", author: "", comments: [] }; }
  }

  const viewer = (await sh("gh", ["api", "user", "--jq", ".login"])) ?? "";
  const PR_FIELDS = "number,title,url,updatedAt,repository,author,isDraft";
  const [rawReview, rawAuthored, rawAssignedIssues, rawAssignedPrs] = await Promise.all([
    ghSearchJson("prs", ["--review-requested=@me", "--state=open"], PR_FIELDS),
    ghSearchJson("prs", ["--author=@me", "--state=open"], PR_FIELDS),
    ghSearchJson("issues", ["--assignee=@me", "--state=open"], "number,title,url,updatedAt,repository,labels"),
    ghSearchJson("prs", ["--assignee=@me", "--state=open"], PR_FIELDS),
  ]);
  const basePr = (p) => ({
    number: p.number,
    title: p.title ?? "",
    url: p.url ?? "",
    updatedAt: p.updatedAt ?? "",
    createdAt: "",
    body: "",
    comments: [],
    repoFull: repoOf(p),
    author: p.author?.login ?? "",
    draft: !!p.isDraft,
    checks: "none",
  });
  const review = [];
  for (const p of rawReview.map(basePr)) {
    const det = await ghItemDetail(p.repoFull, p.number, "pr");
    review.push({ ...p, ...det, author: p.author || det.author, checks: "none" });
  }
  const authoring = [];
  for (const p of rawAuthored.map(basePr)) {
    const [checks, det] = await Promise.all([
      prChecksState(p.repoFull, p.number),
      ghItemDetail(p.repoFull, p.number, "pr"),
    ]);
    authoring.push({ ...p, ...det, author: p.author || det.author, checks });
  }
  // Assigned is the residual relationship: self-authored or review-requested
  // rows already live in their own sections.
  const claimedUrls = new Set([...review, ...authoring].map((p) => p.url));
  const assignedBase = [
    ...rawAssignedIssues
      .filter((i) => i.repository)
      .map((i) => ({
        kind: "issue",
        number: i.number,
        title: i.title ?? "",
        url: i.url ?? "",
        updatedAt: i.updatedAt ?? "",
        repoFull: repoOf(i),
        labels: (i.labels ?? []).map((l) => ({ name: l.name ?? "", color: l.color ?? "888888" })),
      })),
    ...rawAssignedPrs
      .filter((p) => p.repository && !claimedUrls.has(p.url))
      .map((p) => ({
        kind: "pr",
        number: p.number,
        title: p.title ?? "",
        url: p.url ?? "",
        updatedAt: p.updatedAt ?? "",
        repoFull: repoOf(p),
        labels: [],
      })),
  ];
  const assigned = [];
  for (const item of assignedBase) {
    const det = await ghItemDetail(item.repoFull, item.number, item.kind);
    assigned.push({ ...item, ...det });
  }
  assigned.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const taskInbox = { viewer, review, authoring, assigned };
  console.log(`sync: inbox review=${review.length} authoring=${authoring.length} assigned=${assigned.length}`);

  // ---- Installed skills (Skills page) ----
  const skills = await collectInstalledSkills(orcaJson);
  saveCapabilities(repoList.filter(r => !r.connectionId && (!r.executionHostId || r.executionHostId === "local")).map(r => r.path));
  console.log(`sync: ${skills.length} installed skills`);

  // ---- Hosts / agents / worktrees for the new-session composer ----
  const hostResult = await orcaJson(["host", "list"]).catch(() => ({ hosts: [] }));
  const hosts = (hostResult.hosts || []).map((h) => ({
    id: h.id,
    name: h.kind === "local" ? "此电脑" : h.name,
    kind: h.kind,
    machineName: h.machineName,
    connected: h.connected,
  }));
  const agentResult = await orcaJson(["agent", "installed"]).catch(() => ({ agents: [] }));
  const modelsResult = await orcaJson(["agent", "models"]).catch(() => []);
  const modelsByAgent = {};
  for (const entry of Array.isArray(modelsResult) ? modelsResult : modelsResult.result || []) {
    modelsByAgent[entry.agent] = entry;
  }
  const EFFORT_ZH = { low: "低", medium: "中", high: "高", xhigh: "极高", max: "最高" };
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const agentModels = (agentResult.agents || []).map((a) => {
    const probe = modelsByAgent[a.id];
    return {
      id: a.id,
      label: cap(a.id),
      isDefault: Boolean(a.default),
      error: probe?.error,
      models: (probe?.models || []).map((m) => ({
        id: typeof m.id === "string" ? m.id : m.label,
        label: m.label,
        description: m.description,
        isDefault: Boolean(m.isDefault),
        defaultEffort: m.defaultEffort,
        efforts: (m.efforts || []).map((e) => ({
          value: e.value,
          label: EFFORT_ZH[e.value] || e.label,
        })),
      })),
    };
  });
  const realWorktrees = wtList.map((w) => ({
    id: w.id,
    repoId: w.repoId,
    name: w.displayName && w.displayName !== "main" ? w.displayName : w.path.split("/").pop(),
    branch: shortBranch(w.branch),
    isMain: Boolean(w.isMainWorktree),
    path: (w.path || "").replace(/^\/Users\/[^/]+/, "~"),
  }));
  // Branches per repo (local + remote, most recent first) and dirty counts per worktree
  const realBranches = {};
  for (const r of repoList) {
    if (!r.path) continue;
    const fmt = "--format=%(refname:short)|%(committerdate:unix)";
    const [localLines, remoteLines] = await Promise.all([
      gitLines(["branch", "--sort=-committerdate", fmt], r.path),
      gitLines(["branch", "-r", "--sort=-committerdate", fmt], r.path),
    ]);
    const branches = [];
    const seen = new Set();
    for (const [lines, remote] of [[localLines, false], [remoteLines, true]]) {
      for (const line of lines) {
        const [name, ts] = line.split("|");
        if (!name || name.endsWith("/HEAD") || seen.has(name)) continue;
        if (remote && !name.includes("/")) continue;
        seen.add(name);
        branches.push({ name, lastCommitAt: Number(ts) * 1000, remote });
      }
    }
    branches.sort((a, b) => b.lastCommitAt - a.lastCommitAt);
    realBranches[r.id] = branches.slice(0, 15);
  }
  const dirtyCounts = {};
  for (const w of wtList) {
    if (!w.path) continue;
    const probe = await gitLines(["rev-parse", "--git-dir"], w.path);
    if (!probe.length) continue;
    const lines = await gitLines(["status", "--porcelain"], w.path);
    dirtyCounts[w.id] = lines.length;
  }
  console.log(`sync: ${hosts.length} hosts, ${agentModels.length} agents, ${realWorktrees.length} worktrees, ${Object.keys(realBranches).length} repo branch sets`);


  const out = `// real-data-schema: 3
// GENERATED by scripts/sync-real-data.mjs at ${new Date().toISOString()}
// Real data snapshot from the local Manta install. Do not edit by hand;
// re-run \`npm run sync-data\` to refresh. This file is gitignored.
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
  syncedAt: ${esc(new Date().toISOString())},
  hosts: ${JSON.stringify(hostNames)},
  agentCount: ${agentList.length},
  worktreeCount: ${wtList.length},
};

export const REAL_BOTS: BotItem[] = ${JSON.stringify(realBots, null, 2)};

export const REAL_CODE_FOLDERS: CodeFolderGroup[] = ${JSON.stringify(folders.map(({ repoId, ...f }) => f), null, 2)};

export const REAL_SESSIONS: ChatSession[] = ${JSON.stringify(allSessions, null, 2)};

export const REAL_PROJECTS: ProjectItem[] = ${JSON.stringify(projects, null, 2)};

export const REAL_PLUGINS: PluginItem[] = ${JSON.stringify(realPlugins, null, 2)};

export const REAL_SCHEDULED: ScheduledTaskItem[] = ${JSON.stringify(realScheduled, null, 2)};

export const REAL_TASKS: TaskRepoGroup[] = ${JSON.stringify(taskRepos, null, 2)};

export const REAL_TASK_PROJECTS: TaskProjectBoard[] = ${JSON.stringify(taskProjects, null, 2)};

export const REAL_TASK_INBOX: TaskInboxData = ${JSON.stringify(taskInbox, null, 2)};

export const REAL_SKILLS: SkillItem[] = ${JSON.stringify(skills, null, 2)};

export const REAL_HOSTS: HostItem[] = ${JSON.stringify(hosts, null, 2)};

export const REAL_AGENTS: AgentModelItem[] = ${JSON.stringify(agentModels, null, 2)};

export const REAL_WORKTREES: WorktreeItem[] = ${JSON.stringify(realWorktrees, null, 2)};

export const REAL_BRANCHES: Record<string, { name: string; lastCommitAt: number; remote: boolean }[]> = ${JSON.stringify(realBranches, null, 2)};

export const REAL_DIRTY_COUNTS: Record<string, number> = ${JSON.stringify(dirtyCounts, null, 2)};
`;

  writeFileSync(path.join(APP_ROOT, "src/data/realData.local.ts"), out);
  console.log("sync: wrote src/data/realData.local.ts", (out.length / 1024).toFixed(1) + "KB");
}

main().catch((e) => {
  console.error("sync failed:", e.message);
  process.exit(1);
});
