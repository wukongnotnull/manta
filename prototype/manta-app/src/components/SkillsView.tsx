import { useMemo, useState } from "react";
import type { SkillItem } from "../types";
import { Icon } from "./Icons";

interface SkillsViewProps {
  skills: SkillItem[];
  onShowToast: (message: string) => void;
}

const SOURCE_LABEL: Record<SkillItem["source"], string> = {
  personal: "个人",
  devin: "Devin 全局",
  project: "项目",
};

export function SkillsView({ skills, onShowToast }: SkillsViewProps) {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | SkillItem["source"]>("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((sk) => {
      if (sourceFilter !== "all" && sk.source !== sourceFilter) return false;
      return !q || sk.name.toLowerCase().includes(q) || sk.description.toLowerCase().includes(q);
    });
  }, [skills, query, sourceFilter]);

  const sources = [...new Set(skills.map((s) => s.source))];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-1">技能</h1>
        <p className="text-[13px] text-ink-muted mb-5">
          {skills.length} 个已安装技能，agent 会话中可按需调用
        </p>

        <div className="flex flex-wrap items-center gap-2.5 mb-6">
          <div className="relative flex-1 min-w-[220px]">
            <Icon
              name="magnifying-glass"
              size={14}
              className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              className="cds-input w-full"
              style={{ paddingLeft: 32, height: 34 }}
              placeholder="搜索技能"
              aria-label="搜索技能"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="cds-segmented" role="radiogroup" aria-label="来源">
            <button
              type="button"
              role="radio"
              aria-checked={sourceFilter === "all"}
              className={`cds-segmented__btn ${sourceFilter === "all" ? "active" : ""}`}
              onClick={() => setSourceFilter("all")}
            >
              全部
            </button>
            {sources.map((src) => (
              <button
                key={src}
                type="button"
                role="radio"
                aria-checked={sourceFilter === src}
                className={`cds-segmented__btn ${sourceFilter === src ? "active" : ""}`}
                onClick={() => setSourceFilter(src)}
              >
                {SOURCE_LABEL[src]}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 && (
          <div className="text-center py-16 text-ink-muted text-[13.5px]">没有匹配的技能</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((sk) => (
            <button
              key={sk.id}
              type="button"
              className="text-left rounded-xl border border-border-token bg-surface-0 p-4 cursor-pointer hover:bg-surface-2 transition-colors"
              onClick={() => onShowToast("原型中不打开技能详情")}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <span className="w-8 h-8 rounded-lg bg-surface-2 border border-border-token flex items-center justify-center text-ink-secondary shrink-0">
                  <Icon name="book-open" size={15} />
                </span>
                <span className="font-mono text-[13.5px] text-ink-primary truncate">{sk.name}</span>
                <span className="cds-badge shrink-0 ml-auto">{SOURCE_LABEL[sk.source]}</span>
              </div>
              <p className="text-[12.5px] text-ink-secondary leading-relaxed line-clamp-3 mb-2">
                {sk.description || "（无描述）"}
              </p>
              <span className="text-[11px] text-ink-muted font-mono truncate block">{sk.path}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
