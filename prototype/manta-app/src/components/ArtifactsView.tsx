import { ui } from "../i18n/locale";
import { useMemo, useState } from "react";
import type { ArtifactRecord } from "../types";
import { Icon } from "./Icons";

interface ArtifactsViewProps {
  artifacts: ArtifactRecord[];
  onCreateArtifact: (title: string) => void;
}

export function ArtifactsView({ artifacts, onCreateArtifact }: ArtifactsViewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artifacts.filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.sessionTitle.toLowerCase().includes(q)
    );
  }, [artifacts, query]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        {/* Header matching local Claude 19.39161.4 Artifacts page */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <h1 className="font-prose text-[26px] font-medium text-ink-primary m-0">
            {ui("产物")}
          </h1>

          <div className="flex items-center gap-2">
            {searchOpen ? (
              <input
                type="text"
                className="cds-input"
                style={{ width: 200, height: 32 }}
                placeholder={ui("搜索产物…")}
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
                aria-label="Search your artifacts"
                title="Search your artifacts"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            )}

            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label={layout === "grid" ? "List view" : "Grid view"}
              title={layout === "grid" ? "List view" : "Grid view"}
              onClick={() => setLayout((v) => (v === "grid" ? "list" : "grid"))}
            >
              <Icon name={layout === "grid" ? "list-bullets" : "squares-four"} size={15} />
            </button>

            <button
              type="button"
              className="cds-btn cds-btn--strong cds-btn--sm"
              onClick={() => onCreateArtifact("Untitled artifact")}
            >
              <span>{ui("新建产物")}</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Icon name="folder" size={56} className="text-ink-primary mb-4" />
            <p className="text-[14.5px] font-medium text-ink-primary mt-0 mb-3">
              {ui("还没有产物")}
            </p>
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--sm"
              onClick={() => onCreateArtifact(ui("从会话发布你的第一个产物"))}
            >
              <Icon name="shapes" size={14} />
              <span>{ui("从会话发布你的第一个产物")}</span>
            </button>
          </div>
        ) : (
          <div
            className={
              layout === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                : "flex flex-col gap-2.5"
            }
          >
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-border-token bg-surface-0 hover:border-border-token-strong transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="shapes" size={15} className="text-ink-secondary shrink-0" />
                    <span className="text-[14px] font-medium text-ink-primary truncate">
                      {item.title}
                    </span>
                  </div>
                  <span className="text-[11.5px] text-ink-muted shrink-0 tabular-nums">
                    {item.updatedAt}
                  </span>
                </div>
                <p className="text-[13px] text-ink-secondary leading-relaxed m-0">
                  {item.previewText}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
