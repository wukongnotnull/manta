import { getLocale, ui } from "../i18n/locale";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { PluginItem } from "../types";
import { Icon } from "./Icons";
import type { IconName } from "./Icons";
import { MenuTrigger } from "./NestedMenu";

interface PluginsViewProps {
  plugins: PluginItem[];
  onCreateWithClaude: () => void;
  onShowToast: (message: string) => void;
}

type ScopeFilter = "all" | "installed" | "available";
type SourceFilter = "all" | "builtin" | PluginItem["source"];

const SCOPES: { id: ScopeFilter; label: string }[] = [
  { id: "all", get label() { return ui("全部"); } },
  { id: "installed", get label() { return ui("已安装"); } },
  { id: "available", get label() { return ui("可安装"); } },
];

type CategoryFilter =
  | "all"
  | "themes"
  | "editors"
  | "commands"
  | "languages"
  | "icons"
  | "translations"
  | "machines"
  | "games"
  | "integrations";

const CATEGORY_GROUPS: { id: CategoryFilter; label: string; aliases: string[] }[] = [
  { id: "all", get label() { return ui("全部类型"); }, aliases: [] },
  { id: "themes", get label() { return ui("主题"); }, aliases: ["themes", "app-themes", "terminal-themes"] },
  { id: "editors", get label() { return ui("编辑器"); }, aliases: ["editors", "file-viewers"] },
  { id: "commands", get label() { return ui("面板/命令"); }, aliases: ["panels", "commands", "keybindings"] },
  { id: "languages", get label() { return ui("语言"); }, aliases: ["syntax", "syntaxes", "languages"] },
  { id: "icons", get label() { return ui("图标"); }, aliases: ["icons", "icon-themes"] },
  {
    id: "translations",
    get label() { return ui("翻译"); },
    aliases: ["language-packs", "translations", "interface-language", "localization", "i18n"],
  },
  { id: "machines", get label() { return ui("远程/VM"); }, aliases: ["vm-recipes", "machines", "recipes"] },
  { id: "games", get label() { return ui("游戏"); }, aliases: ["games"] },
  { id: "integrations", get label() { return ui("集成"); }, aliases: ["integrations"] },
];

const SOURCES: { id: PluginItem["source"]; label: string; icon: IconName }[] = [
  { id: "official", get label() { return ui("Orca 官方"); }, icon: "shield-check" },
  { id: "community", get label() { return ui("社区"); }, icon: "share-network" },
  { id: "local", get label() { return ui("本地"); }, icon: "user" },
  { id: "dev", get label() { return ui("开发"); }, icon: "code" },
];


const INITIAL_VISIBLE_AVAILABLE = 60;

const EXECUTION_LABELS: Record<NonNullable<PluginItem["execution"]>, string> = {
  get data() { return ui("内容包"); },
  get declarative() { return ui("声明式"); },
  get "sandboxed-ui"() { return ui("沙盒界面"); },
  get "trusted-worker"() { return ui("完整权限"); },
};

function categoriesMatch(plugin: PluginItem, filter: CategoryFilter) {
  if (filter === "all") return true;
  const group = CATEGORY_GROUPS.find((g) => g.id === filter);
  return plugin.categories.some((category) => group?.aliases.includes(category));
}

function categoryLabel(category: string) {
  return CATEGORY_GROUPS.find((group) => group.aliases.includes(category))?.label;
}

function formatInstalls(count?: number) {
  if (!count) return null;
  if (getLocale() === "en-US") return `${count.toLocaleString("en-US", { notation: "compact" })} installs`;
  if (count >= 10000) return ui("{0} 万安装", (count / 10000).toFixed(1).replace(/\.0$/, ""));
  if (count >= 1000) return ui("{0}k 安装", (count / 1000).toFixed(1).replace(/\.0$/, ""));
  return ui("{0} 安装", count);
}

function formatUpdated(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (getLocale() === "en-US") return `Updated ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  const now = new Date();
  if (date.getFullYear() === now.getFullYear()) {
    return ui("更新于 {0} 月 {1} 日", date.getMonth() + 1, date.getDate());
  }
  return ui("更新于 {0} 年 {1} 月", date.getFullYear(), date.getMonth() + 1);
}

function pluginSearchText(plugin: PluginItem) {
  return [
    plugin.name,
    plugin.publisher,
    plugin.pluginKey,
    plugin.description,
    SOURCES.find(source => source.id === plugin.source)?.label,
    plugin.execution ? EXECUTION_LABELS[plugin.execution] : undefined,
    plugin.repository,
    ...(plugin.capabilities ?? []),
    ...plugin.categories.map((category) => categoryLabel(category) || category),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function PluginThumbnail({ plugin }: { plugin: PluginItem }) {
  const previews = plugin.themePreview?.slice(0, 3);
  if (previews?.length) {
    return (
      <div className="w-[64px] h-[48px] rounded-lg overflow-hidden flex shrink-0 bg-[var(--cds-fill-secondary)]">
        {previews.map((preview) => (
          <div
            key={preview.label}
            title={preview.label}
            className="flex-1 min-w-0 flex flex-col"
            style={{ background: preview.background }}
          >
            <div
              className="w-4 h-[3px] rounded-full mt-2 ml-1.5"
              style={{ background: preview.accent }}
            />
            <div
              className="w-5 h-[2px] rounded-full mt-1 ml-1.5"
              style={{ background: `color-mix(in srgb, ${preview.foreground} 70%, transparent)` }}
            />
            <div className="h-[10px] mt-auto" style={{ background: preview.surface }} />
          </div>
        ))}
      </div>
    );
  }

  const icon: IconName = plugin.categories.some((c) => ["editors"].includes(c))
    ? "file-text"
    : plugin.categories.some((c) => ["icons"].includes(c))
      ? "squares-four"
      : plugin.categories.some((c) => ["language-packs", "translations", "interface-language"].includes(c))
        ? "globe"
        : plugin.categories.some((c) => ["vm-recipes", "machines"].includes(c))
          ? "desktop"
          : plugin.categories.some((c) => ["games"].includes(c))
            ? "shapes"
            : plugin.categories.some((c) => ["panels", "commands", "keybindings"].includes(c))
              ? "terminal"
              : "plug";

  return (
    <div className="w-[64px] h-[48px] rounded-lg bg-[var(--cds-fill-secondary)] flex items-center justify-center shrink-0">
      <Icon name={icon} size={20} className="text-ink-secondary" />
    </div>
  );
}

function MetaBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "trust" | "warning";
}) {
  const toneClass =
    tone === "trust"
      ? "text-success bg-success/10"
      : tone === "warning"
        ? "text-warning bg-warning/10"
        : "text-ink-secondary bg-[var(--cds-fill-secondary)]";
  return (
    <span
      className={`inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-[11px] font-medium tabular-nums ${toneClass}`}
    >
      {children}
    </span>
  );
}

function PluginCard({
  plugin,
  onShowToast,
}: {
  plugin: PluginItem;
  onShowToast: (message: string) => void;
}) {
  const installed = plugin.installState === "installed";
  const installs = formatInstalls(plugin.installCount);
  const updated = formatUpdated(plugin.updatedAt);
  const labels = [...new Set(plugin.categories.map(categoryLabel).filter(Boolean))].slice(0, 3);
  const source = SOURCES.find((item) => item.id === plugin.source);

  return (
    <article className="rounded-xl bg-surface-2">
      <div className="flex gap-3 p-3.5">
        <PluginThumbnail plugin={plugin} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-[14px] font-semibold text-ink-primary truncate m-0">
                  {plugin.name}
                </h3>
                {plugin.source === "official" && (
                  <Icon name="shield-check" size={14} className="text-success shrink-0" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-1 text-[11.5px] text-ink-muted tabular-nums">
                {plugin.publisher && <span>{plugin.publisher}</span>}
                {plugin.version && <span>· v{plugin.version}</span>}
                {installs && <span>· {installs}</span>}
                {updated && <span>· {updated}</span>}
              </div>
            </div>
            {installed ? (
              <span className="inline-flex items-center h-[24px] px-2 rounded-full bg-success/10 text-success text-[11px] font-medium shrink-0">
                {ui("已安装")}
              </span>
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--xs cds-btn--secondary shrink-0"
                onClick={() => onShowToast(ui("原型不执行真实安装：{0}", plugin.name))}
              >
                {ui("安装")}
              </button>
            )}
          </div>

          <p className="text-[12.5px] leading-relaxed text-ink-secondary line-clamp-2 mt-2 mb-2.5">
            {plugin.description || ui("（目录未提供简介）")}
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <MetaBadge tone={plugin.source === "official" ? "trust" : "neutral"}>
              {source && <Icon name={source.icon} size={11} />}
              {source?.label}
            </MetaBadge>
            {plugin.execution && (
              <MetaBadge tone={plugin.execution === "trusted-worker" ? "warning" : "neutral"}>
                {EXECUTION_LABELS[plugin.execution]}
                {plugin.capabilities?.length ? ui(" · {0} 项权限", plugin.capabilities.length) : ""}
              </MetaBadge>
            )}
            {labels.map((label) => (
              <MetaBadge key={label}>{label}</MetaBadge>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function PluginSection({
  title,
  detail,
  plugins,
  emptyLabel,
  onShowToast,
}: {
  title: string;
  detail: string;
  plugins: PluginItem[];
  emptyLabel: string;
  onShowToast: (message: string) => void;
}) {
  return (
    <section className="mt-7" aria-label={title}>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="text-[15px] font-semibold text-ink-primary m-0">{title}</h2>
        <span className="text-[12px] text-ink-muted tabular-nums">{detail}</span>
      </div>
      {plugins.length ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {plugins.map((plugin) => (
            <PluginCard key={plugin.id} plugin={plugin} onShowToast={onShowToast} />
          ))}
        </div>
      ) : (
        <div className="py-3 text-[12.5px] text-ink-muted">
          {emptyLabel}
        </div>
      )}
    </section>
  );
}

export function PluginsView({
  plugins,
  onCreateWithClaude,
  onShowToast,
}: PluginsViewProps) {
  const [scope, setScope] = useState<ScopeFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [source, setSource] = useState<SourceFilter>("all");
  const [query, setQuery] = useState("");
  const locale = getLocale();
  const [visibleAvailableCount, setVisibleAvailableCount] = useState(INITIAL_VISIBLE_AVAILABLE);

  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plugins.filter((plugin) => {
      if (scope !== "all" && plugin.installState !== scope) return false;
      if (source !== "all" && (source === "builtin" ? !plugin.bundled : plugin.source !== source)) return false;
      return !q || pluginSearchText(plugin).includes(q);
    });
  }, [plugins, query, scope, source, locale]);

  const categoryCounts = useMemo(
    () =>
      Object.fromEntries(
        CATEGORY_GROUPS.map((group) => [
          group.id,
          baseFiltered.filter((plugin) => categoriesMatch(plugin, group.id)).length,
        ]),
      ) as Record<CategoryFilter, number>,
    [baseFiltered],
  );

  const filtered = useMemo(
    () => baseFiltered.filter((plugin) => categoriesMatch(plugin, category)),
    [baseFiltered, category],
  );

  const scopeCounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchesOtherFilters = plugins.filter((plugin) => {
      if (source !== "all" && (source === "builtin" ? !plugin.bundled : plugin.source !== source)) return false;
      if (!categoriesMatch(plugin, category)) return false;
      return !q || pluginSearchText(plugin).includes(q);
    });
    return {
      all: matchesOtherFilters.length,
      installed: matchesOtherFilters.filter((plugin) => plugin.installState === "installed").length,
      available: matchesOtherFilters.filter((plugin) => plugin.installState === "available").length,
    } satisfies Record<ScopeFilter, number>;
  }, [plugins, query, source, category, locale]);

  const installed = useMemo(
    () =>
      filtered
        .filter((plugin) => plugin.installState === "installed")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [filtered],
  );
  const available = useMemo(
    () =>
      filtered
        .filter((plugin) => plugin.installState === "available")
        .sort(
          (a, b) => (b.installCount || 0) - (a.installCount || 0) || a.name.localeCompare(b.name),
        ),
    [filtered],
  );

  const shownAvailable = available.slice(0, visibleAvailableCount);
  const hiddenAvailableCount = Math.max(0, available.length - shownAvailable.length);
  const hasFilters =
    scope !== "all" || category !== "all" || source !== "all" || query.trim().length > 0;
  const resetVisibleAvailable = () => setVisibleAvailableCount(INITIAL_VISIBLE_AVAILABLE);
  const updateScope = (value: ScopeFilter) => {
    setScope(value);
    resetVisibleAvailable();
  };
  const updateCategory = (value: CategoryFilter) => {
    setCategory(value);
    resetVisibleAvailable();
  };
  const updateSource = (value: SourceFilter) => {
    setSource(value);
    resetVisibleAvailable();
  };
  const resetFilters = () => {
    setScope("all");
    setCategory("all");
    setSource("all");
    setQuery("");
    resetVisibleAvailable();
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 pt-2 pb-8">
      <div className="max-w-[1120px] mx-auto">
        <div className="mb-5">
          <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-1">{ui("扩展")}</h1>
        </div>

        <div className="mb-5">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <div className="relative flex-1 min-w-[240px]">
              <Icon
                name="magnifying-glass"
                size={14}
                className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                className="cds-input w-full"
                style={{ paddingLeft: 32 }}
                placeholder={ui("搜索名称、发布者、简介或类型")}
                aria-label={ui("搜索扩展")}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  resetVisibleAvailable();
                }}
              />
            </div>
            <span className="text-[12px] text-ink-muted whitespace-nowrap tabular-nums">
              {filtered.length} / {plugins.length} {ui("个结果")}
            </span>
            {hasFilters && (
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs"
                onClick={resetFilters}
              >
                {ui("清除筛选")}
              </button>
            )}
            <MenuTrigger
              label={ui("添加扩展")}
              placement="bottom-end"
              items={[
                { id: "upload", label: ui("上传扩展（仅演示）"), onSelect: () => onShowToast(ui("原型不上传文件，未安装扩展")) },
                { type: "separator" },
                { id: "create", label: ui("创建扩展（仅演示）"), onSelect: () => onShowToast(ui("原型不创建扩展，安装清单未更改")) },
                { id: "claude", label: ui("用 Manta 创建"), onSelect: onCreateWithClaude },
                { type: "separator" },
                {
                  id: "marketplace",
                  label: ui("添加扩展市场"),
                  onSelect: () => onShowToast(ui("扩展市场管理不在此原型范围内")),
                },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--strong cds-btn--sm"
                  aria-label={ui("添加扩展")}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span>{ui("添加")}</span>
                  <Icon name="caret-down" size={12} />
                </button>
              )}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3 min-h-[30px]">
              <span className="w-[52px] shrink-0 text-[11.5px] font-medium text-ink-muted">
                {ui("来源")}
              </span>
              <div className="cds-segmented cds-segmented--wrap" role="group" aria-label={ui("扩展来源")}>
                <button
                  type="button"
                  aria-pressed={source === "all"}
                  className={`cds-segmented__btn ${source === "all" ? "active" : ""}`}
                  onClick={() => updateSource("all")}
                >
                  {ui("全部")}
                </button>
                {plugins.some(p => p.bundled) && <button type="button" aria-pressed={source === "builtin"} className={`cds-segmented__btn ${source === "builtin" ? "active" : ""}`} onClick={() => updateSource("builtin")}>{ui("内置")}</button>}
                {SOURCES.filter(s => plugins.some(p => p.source === s.id)).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={source === option.id}
                    className={`cds-segmented__btn ${source === option.id ? "active" : ""}`}
                    onClick={() => updateSource(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 min-h-[30px]">
              <span className="w-[52px] shrink-0 text-[11.5px] font-medium text-ink-muted">
                {ui("类型")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="cds-segmented cds-segmented--wrap" role="group" aria-label={ui("扩展类型")}>
                  {CATEGORY_GROUPS.filter(g => g.id === "all" || plugins.some(p => categoriesMatch(p, g.id))).map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      aria-pressed={category === group.id}
                      className={`cds-segmented__btn whitespace-nowrap ${category === group.id ? "active" : ""}`}
                      onClick={() => updateCategory(group.id)}
                    >
                      {group.label}
                      <span className="text-ink-muted tabular-nums"> {categoryCounts[group.id] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 min-h-[30px]">
              <span className="w-[52px] shrink-0 text-[11.5px] font-medium text-ink-muted">
                {ui("状态")}
              </span>
              <div className="cds-segmented cds-segmented--wrap" role="group" aria-label={ui("安装状态")}>
                {SCOPES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={scope === option.id}
                    className={`cds-segmented__btn ${scope === option.id ? "active" : ""}`}
                    onClick={() => updateScope(option.id)}
                  >
                    {option.label}
                    <span className="text-ink-muted tabular-nums"> {scopeCounts[option.id]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="cds-empty-state max-w-[430px] mx-auto py-16">
            <Icon name="plug" size={22} />
            <div className="cds-empty-state__title">{ui("没有符合当前筛选的扩展")}</div>
            <div className="cds-empty-state__hint mb-3">
              {ui("可以单独使用搜索，也可以组合状态、类型和来源。可以清除筛选，回到完整目录。")}
            </div>
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--sm"
              onClick={resetFilters}
            >
              {ui("清除筛选")}
            </button>
          </div>
        ) : (
          <>
            {scope !== "available" && (
              <PluginSection
                title={ui("本机已安装")}
                detail={ui("{0} 个", installed.length)}
                plugins={installed}
                emptyLabel={ui("没有符合当前类型、来源或搜索条件的已安装扩展。")}
                onShowToast={onShowToast}
              />
            )}
            {scope !== "installed" && (
              <PluginSection
                title={ui("可安装目录")}
                detail={ui("{0} 个 · 按安装量排序", available.length)}
                plugins={shownAvailable}
                emptyLabel={ui("没有符合当前类型、来源或搜索条件的目录扩展。")}
                onShowToast={onShowToast}
              />
            )}
            {scope !== "installed" && hiddenAvailableCount > 0 && (
              <div className="flex justify-center mt-4">
                <button
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--sm"
                  onClick={() => setVisibleAvailableCount((count) => count + INITIAL_VISIBLE_AVAILABLE)}
                >
                  {ui("再显示")} {Math.min(INITIAL_VISIBLE_AVAILABLE, hiddenAvailableCount)} {ui("个 · 剩余")} {hiddenAvailableCount} {ui("个")}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
