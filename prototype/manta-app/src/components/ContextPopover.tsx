import { useEffect, useRef, useState } from "react";

// Demo numbers; the structure follows the Context popover in local Claude 19.39161.4.
const TOTAL = 272;
const ROWS = [
  { label: "Memory files", tokens: 12.9 },
  { label: "Skills", tokens: 9.9 },
  { label: "System tools", tokens: 9.1 },
  { label: "System prompt", tokens: 6.4 },
  { label: "MCP tools", tokens: 6.1 },
];
const USED = ROWS.reduce((sum, r) => sum + r.tokens, 0);
const BUFFER = 33;
const pct = (tokens: number) => `${((tokens / TOTAL) * 100).toFixed(1)}%`;
const SHADES = ["var(--cds-text-primary)", "var(--cds-text-secondary)", "var(--cds-text-muted)"];

export function ContextPopover() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const usedPct = Math.round((USED / TOTAL) * 100);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span ref={wrapRef} className="relative inline-flex">
      <button
        type="button"
        className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
        aria-label={`Context ${USED.toFixed(1)}K / ${TOTAL}K (${usedPct}%)`}
        title="Context"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span
          className="inline-block w-3 h-3 rounded-full border border-border-token-strong"
          style={{
            background: `conic-gradient(var(--cds-text-secondary) ${usedPct * 3.6}deg, transparent 0deg)`,
          }}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Context"
          className="absolute right-0 bottom-[calc(100%+8px)] z-50 w-[340px] rounded-xl bg-surface-popover shadow-popover p-4 text-[12.5px] text-ink-secondary"
        >
          <div className="text-[13.5px] font-medium text-ink-primary mb-2.5">Context</div>
          <div className="flex items-baseline justify-between text-ink-primary">
            <span>{usedPct}% used</span>
            <span className="tabular-nums text-ink-secondary">
              {USED.toFixed(1)}K / {TOTAL}K
            </span>
          </div>
          <div className="h-1 rounded-full bg-surface-0 mt-1.5 mb-3 overflow-hidden">
            <div className="h-full" style={{ width: `${usedPct}%`, background: "var(--cds-text-secondary)" }} />
          </div>
          <div className="flex items-baseline justify-between text-ink-primary">
            <span>Auto-compact at</span>
            <span className="tabular-nums">{TOTAL}K</span>
          </div>
          <p className="mt-1 mb-3 leading-relaxed">
            Lower uses fewer tokens. Manta summarizes older messages sooner.
          </p>
          <dl className="m-0 flex flex-col gap-1">
            {[
              ...ROWS,
              { label: "Autocompact buffer", tokens: BUFFER },
              { label: "Free space", tokens: TOTAL - USED - BUFFER },
            ].map((row, i) => (
              <div key={row.label} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: SHADES[i % SHADES.length] }} />
                <dt className="flex-1">{row.label}</dt>
                <dd className="m-0 tabular-nums w-14 text-right">{row.tokens.toFixed(1)}K</dd>
                <dd className="m-0 tabular-nums w-12 text-right text-ink-primary">{pct(row.tokens)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </span>
  );
}
