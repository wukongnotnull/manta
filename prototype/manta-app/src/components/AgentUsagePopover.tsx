import { ui } from "../i18n/locale";
import { useState } from "react";
import { AGENT_USAGE_SNAPSHOT } from "../data/usageSnapshot";
import { Icon } from "./Icons";

interface AgentUsagePopoverProps {
  onClose: () => void;
  onNotice?: (msg: string) => void;
  onOpenUsageSettings?: () => void;
}

/**
 * Agent 用量 popover — real Manta panel content expressed with claude-classic
 * primitives: popover-item rows, menu-hint status text, quota-track/quota-fill
 * bars, popover separators.
 */
export function AgentUsagePopover({ onClose, onNotice, onOpenUsageSettings }: AgentUsagePopoverProps) {
  const [openRows, setOpenRows] = useState<Record<string, boolean>>({
    codex: true,
    antigravity: true,
    opencode: true,
  });
  const [compact, setCompact] = useState(false);
  const [mode, setMode] = useState<"剩余" | "已用">("剩余");

  return (
    <>
      <div className="cds-usage-backdrop" onClick={onClose} />
      <div className="cds-usage-panel" role="dialog" aria-label={ui("Agent 用量")}>
        <div className="cds-usage-header">
          <span className="text-[13px] font-medium text-ink-primary">{ui("Agent 用量")}</span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-usage-mode-btn"
              aria-label={ui("切换剩余或已用视图")}
              title={ui("切换剩余或已用视图")}
              onClick={() => setMode((m) => (m === "剩余" ? "已用" : "剩余"))}
            >
              {ui(mode)}
              <Icon name="arrows-down-up" size={11} />
            </button>
            <button
              type="button"
              className={`cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon${compact ? " cds-usage-compact-on" : ""}`}
              aria-label={compact ? ui("切换为详细视图") : ui("切换为紧凑视图")}
              title={compact ? ui("切换为详细视图") : ui("切换为紧凑视图")}
              aria-pressed={compact}
              onClick={() => setCompact((v) => !v)}
            >
              <Icon name={compact ? "list-bullets" : "list"} size={13} />
            </button>
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label={ui("刷新速率限制")}
              title={ui("刷新速率限制")}
              disabled
            >
              <Icon name="arrow-clockwise" size={13} />
            </button>
          </div>
        </div>
        <div className="cds-popover-separator" aria-hidden="true" />

        <div className="cds-usage-body">
          {AGENT_USAGE_SNAPSHOT.map((row) => {
            const expandable = row.bars.length > 0 || Boolean(row.footnote);
            const open = !compact && (openRows[row.id] ?? false);
            return (
              <div key={row.id}>
                <button
                  type="button"
                  className="cds-popover-item w-full"
                  aria-expanded={expandable ? open : undefined}
                  onClick={() =>
                    expandable && !compact && setOpenRows((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                  }
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon
                      name="caret-right"
                      size={11}
                      className={`cds-usage-caret ${expandable && open ? "cds-usage-caret-open" : ""}`}
                    />
                    <span className="font-medium">{row.name}</span>
                    {row.badge && <span className="cds-usage-badge">{row.badge}</span>}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {row.status && <span className="cds-menu-hint" style={{ marginLeft: 0 }}>{row.status}</span>}
                    {row.statusAction && (
                      <span
                        className="text-[12px] text-ink-secondary underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNotice?.(ui("原型中不支持登录"));
                        }}
                      >
                        {row.statusAction}
                      </span>
                    )}
                    <span
                      className="cds-usage-row-refresh"
                      role="button"
                      aria-label={ui("刷新 {0}", row.name)}
                      aria-disabled="true"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Icon name="arrow-clockwise" size={11} />
                    </span>
                  </span>
                </button>
                {expandable && open && (
                  <div className="cds-usage-rowbody">
                    {row.bars.map((bar) => {
                      const shown = mode === "剩余" ? bar.percent : 100 - bar.percent;
                      return (
                        <div key={bar.label} className="cds-usage-bar-row">
                          <span className="cds-usage-bar-label">{bar.label}</span>
                          <div className="cds-quota-track flex-1">
                            {!bar.noFill && (
                              <div
                                className="cds-quota-fill cds-usage-quota-fill"
                                style={{ width: `${shown}%` }}
                              />
                            )}
                          </div>
                          <span className="cds-usage-bar-pct">{shown}%</span>
                        </div>
                      );
                    })}
                    {row.footnote && <div className="cds-menu-label" style={{ padding: "2px 0 4px" }}>{row.footnote}</div>}
                    {row.resetIn && <div className="cds-menu-label" style={{ padding: "2px 0 4px" }}>{row.resetIn}</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="cds-popover-separator" aria-hidden="true" />
        <div className="cds-usage-footer">
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm"
            onClick={() => { onClose(); onOpenUsageSettings?.(); }}
          >
            {ui("管理账号")}
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm"
            onClick={() => { onClose(); onOpenUsageSettings?.(); }}
          >
            {ui("查看详细统计")}
          </button>
        </div>
      </div>
    </>
  );
}
