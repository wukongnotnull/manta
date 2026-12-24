import { useMemo, useState } from "react";
import type { PluginItem } from "../types";
import { Icon } from "./Icons";
import { MenuTrigger } from "./NestedMenu";

interface PluginsViewProps {
  plugins: PluginItem[];
  onAddPlugin: (kind: "connector" | "skill") => void;
  onCreateWithClaude: () => void;
  onShowToast: (message: string) => void;
}

export function PluginsView({
  plugins,
  onAddPlugin,
  onCreateWithClaude,
  onShowToast,
}: PluginsViewProps) {
  // Every plugin in this prototype is user-created; the organization provides none.
  const [sources, setSources] = useState({ org: true, you: true });
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "connector" | "skill">("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plugins.filter((p) => {
      if (!sources.you) return false;
      if (typeFilter !== "all" && p.kind !== typeFilter) return false;
      return (
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [plugins, query, typeFilter, sources.you]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-5">
          插件
        </h1>

        {/* Search + All/Connectors/Skills segmented + Filter + Add matching local Claude 19.39161.4 */}
        <div className="flex flex-wrap items-center gap-2.5 mb-8">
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
              placeholder="Search"
              aria-label="Search plugins"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="cds-segmented" role="radiogroup" aria-label="Type">
            {(
              [
                { id: "all", label: "All" },
                { id: "connector", label: "Connectors" },
                { id: "skill", label: "Skills" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={typeFilter === opt.id}
                aria-selected={typeFilter === opt.id}
                className={`cds-segmented__btn ${typeFilter === opt.id ? "active" : ""}`}
                onClick={() => setTypeFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <MenuTrigger
            label="Filter"
            placement="bottom-end"
            items={[
              { id: "org", label: "From your organization", checked: sources.org, onSelect: () => setSources((v) => ({ ...v, org: !v.org })) },
              { id: "you", label: "Created by you", checked: sources.you, onSelect: () => setSources((v) => ({ ...v, you: !v.you })) },
            ]}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label="Filter"
                title="Filter"
                onClick={toggle}
                {...ariaProps}
              >
                <Icon name="funnel-simple" size={15} />
              </button>
            )}
          />

          <MenuTrigger
            label="Add"
            placement="bottom-end"
            items={[
              { id: "upload", label: "Upload plugin", onSelect: () => onAddPlugin("connector") },
              { type: "separator" },
              { id: "create", label: "Create a plugin", onSelect: () => onAddPlugin("skill") },
              { id: "claude", label: "Create with Manta", onSelect: onCreateWithClaude },
              { type: "separator" },
              { id: "marketplace", label: "Add marketplace", onSelect: () => onShowToast("Marketplaces are not part of this prototype") },
            ]}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--strong cds-btn--sm"
                aria-label="Add"
                onClick={toggle}
                {...ariaProps}
              >
                <span>Add</span>
                <Icon name="caret-down" size={12} />
              </button>
            )}
          />
        </div>

        <section aria-label="Your organization">
          <h2 className="text-[14px] font-semibold text-ink-primary mt-0 mb-5">
            Your organization
          </h2>

          {visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center max-w-[420px] mx-auto">
              <Icon name="plug" size={22} className="text-ink-secondary mb-3" />
              <p className="text-[14px] font-medium text-ink-primary mt-0 mb-2 leading-snug">
                Your organization hasn’t provided plugins. Contact your organization
                administrator to add them.
              </p>
              <p className="text-[12.5px] text-ink-muted m-0 leading-relaxed">
                If they already have, you can see what the app found in Help → Troubleshooting →
                Generate Diagnostic Report.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {visible.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-border-token bg-surface-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Icon
                        name={p.kind === "connector" ? "link" : "sparkle"}
                        size={15}
                        className="text-ink-secondary shrink-0"
                      />
                      <span className="text-[14px] font-medium text-ink-primary truncate">
                        {p.name}
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-secondary mt-1 mb-0">
                      {p.description}
                    </p>
                  </div>
                  <span className="cds-badge cds-badge--success shrink-0">{p.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
