import { useEffect, useMemo, useState } from "react";
import type { AppMode, ChatSession } from "../types";
import { Icon } from "./Icons";
import { MenuTrigger, type MenuNode } from "./NestedMenu";

interface RecentsViewProps {
  /** "claude" renders the Recents page, "code" the Sessions page reached from View all. */
  mode: AppMode;
  initialTab?: "active" | "archived";
  /** Text shown before the date on each row, e.g. the session's folder in Code mode. */
  metaOf?: (session: ChatSession) => string | undefined;
  onFindMissing?: () => void;
  sessions: ChatSession[];
  onOpenSession: (id: string) => void;
  onNewSession: () => void;
  onSetArchived: (ids: string[], archived: boolean) => void;
  sessionMenu: (session: ChatSession) => MenuNode[];
}

const TABS = [
  { id: "active", label: "Active" },
  { id: "archived", label: "Archived" },
] as const;

export function RecentsView({
  mode,
  initialTab = "active",
  metaOf,
  onFindMissing,
  sessions,
  onOpenSession,
  onNewSession,
  onSetArchived,
  sessionMenu,
}: RecentsViewProps) {
  const [tab, setTab] = useState<"active" | "archived">(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter(
      (s) =>
        s.mode === mode &&
        Boolean(s.archived) === (tab === "archived") &&
        (!q || s.title.toLowerCase().includes(q))
    );
  }, [sessions, mode, tab, query]);

  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h1 className="font-prose text-[26px] font-medium text-ink-primary m-0">
            {mode === "code" ? "Sessions" : "Recents"}
          </h1>
          {onFindMissing && (
            <button type="button" className="cds-btn cds-btn--ghost cds-btn--sm" onClick={onFindMissing}>
              Find missing sessions
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div role="tablist" aria-label="Filter by" className="flex items-center gap-5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`bg-transparent border-0 px-0 pb-1.5 text-[14px] cursor-pointer transition-colors ${
                  tab === t.id ? "text-ink-primary font-medium" : "text-ink-muted hover:text-ink-primary"
                }`}
                style={{
                  borderBottom: `2px solid ${tab === t.id ? "var(--cds-text-primary)" : "transparent"}`,
                }}
                onClick={() => {
                  setTab(t.id);
                  stopSelecting();
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {searchOpen ? (
              <input
                type="text"
                className="cds-input"
                style={{ width: 200, height: 32 }}
                placeholder="Search your activity"
                aria-label="Search your activity"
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
                aria-label="Search your activity"
                title="Search your activity"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            )}
            {mode === "claude" &&
              (selecting ? (
              <>
                <button
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--sm"
                  disabled={selected.length === 0}
                  onClick={() => {
                    onSetArchived(selected, tab === "active");
                    stopSelecting();
                  }}
                >
                  {tab === "active" ? "Archive" : "Unarchive"}
                </button>
                <button type="button" className="cds-btn cds-btn--ghost cds-btn--sm" onClick={stopSelecting}>
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--secondary cds-btn--sm"
                onClick={() => setSelecting(true)}
              >
                Select
              </button>
            ))}
            <button type="button" className="cds-btn cds-btn--strong cds-btn--sm" onClick={onNewSession}>
              New session
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="text-[13.5px] text-ink-muted py-10 text-center m-0">
            {query ? "No matching sessions" : tab === "archived" ? "No archived sessions" : "No sessions yet"}
          </p>
        ) : (
          <table className="w-full table-fixed border-collapse" aria-label={mode === "code" ? "Sessions" : "Recents"}>
            <colgroup>
              {selecting && <col className="w-7" />}
              <col />
              <col className="w-5" />
              {metaOf && <col className="w-32" />}
              <col className="w-24" />
              <col className="w-10" />
            </colgroup>
            <tbody>
              {rows.map((s) => (
                <tr
                  key={s.id}
                  className="group border-b border-border-token last:border-b-0 cursor-pointer text-ink-primary hover:bg-surface-0 transition-colors"
                  onClick={() =>
                    selecting
                      ? setSelected((prev) =>
                          prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                        )
                      : onOpenSession(s.id)
                  }
                >
                  {selecting && (
                    <td className="w-7 py-3 pl-1">
                      <input
                        type="checkbox"
                        aria-label={`Select ${s.title}`}
                        checked={selected.includes(s.id)}
                        readOnly
                        style={{ accentColor: "var(--cds-text-primary)" }}
                      />
                    </td>
                  )}
                  <td className="py-3 text-[14px] truncate">
                    {s.title}
                  </td>
                  <td className="w-px py-3 pl-3">{s.unread && <span className="cds-unread-dot" data-unread="true" role="img" aria-label="Unread" />}</td>
                  {metaOf && (
                    <td className="w-px py-3 pl-3 text-[12.5px] text-ink-secondary text-right truncate">
                      {metaOf(s)}
                    </td>
                  )}
                  <td className="w-px py-3 pl-3 text-[13px] text-ink-secondary text-right tabular-nums truncate">
                    {s.updatedAt.split(",")[0]}
                  </td>
                  <td className="w-8 py-3 pl-2 text-right" onClick={(e) => e.stopPropagation()}>
                    <MenuTrigger
                      label={`More options for ${s.title}`}
                      items={() => sessionMenu(s)}
                      placement="bottom-end"
                      renderTrigger={({ toggle, triggerRef, ariaProps, open }) => (
                        <button
                          ref={triggerRef}
                          type="button"
                          className={`cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon ${
                            open ? "" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                          }`}
                          aria-label={`More options for ${s.title}`}
                          onClick={toggle}
                          {...ariaProps}
                        >
                          <Icon name="dots-three" size={15} />
                        </button>
                      )}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
