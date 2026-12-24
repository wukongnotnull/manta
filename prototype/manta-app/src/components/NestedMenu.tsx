import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./Icons";

export type MenuNode =
  | { type: "separator" }
  | { type: "label"; label: string }
  | {
      type?: "item";
      id: string;
      label: string;
      icon?: IconName;
      /** Single key shown on the right and active while the root menu has focus. */
      shortcut?: string;
      /** Current value or secondary text shown on the right. */
      hint?: string;
      danger?: boolean;
      disabled?: boolean;
      checked?: boolean;
      /** Renders an on/off switch instead of a check mark. */
      switchOn?: boolean;
      /** Renders a leading checkbox (multi-select show / filter items). */
      checkbox?: boolean;
      onSelect?: () => void;
      children?: MenuNode[];
      /** Adds a filter field above `children`. */
      searchPlaceholder?: string;
    };

type MenuItemNode = Extract<MenuNode, { id: string }>;
const isItem = (node: MenuNode): node is MenuItemNode => "id" in node;

export type MenuPlacement = "bottom-start" | "bottom-end" | "top-start" | "right-start" | "point";

interface NestedMenuProps {
  label: string;
  items: MenuNode[];
  /** Viewport rectangle of the trigger, or a point for context menus. */
  anchor: { left: number; top: number; right: number; bottom: number };
  placement?: MenuPlacement;
  header?: string;
  /** Adds a filter field above the root items. */
  searchPlaceholder?: string;
  minWidth?: number;
  onClose: (restoreFocus: boolean) => void;
}

const SHORTCUT_KEYS: Record<string, string> = { "⌫": "Backspace" };

function SubmenuPortal({
  anchor,
  portalId,
  children,
}: {
  anchor: { right: number; top: number };
  portalId: string;
  children: ReactNode;
}) {
  return createPortal(
    <div
      data-menu-portal={portalId}
      style={{
        position: "fixed",
        left: anchor.right,
        top: anchor.top,
        width: 0,
        height: 0,
        zIndex: 80,
      }}
    >
      {children}
    </div>,
    document.body
  );
}

function Panel({
  label,
  items,
  header,
  searchPlaceholder,
  isRoot,
  portalId,
  onClose,
  onBack,
}: {
  label: string;
  items: MenuNode[];
  header?: string;
  searchPlaceholder?: string;
  isRoot?: boolean;
  portalId: string;
  onClose: (restoreFocus: boolean) => void;
  onBack?: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [openAnchor, setOpenAnchor] = useState<{ right: number; top: number } | null>(null);
  const [query, setQuery] = useState("");
  const [flip, setFlip] = useState(false);
  const [shiftY, setShiftY] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const q = query.trim().toLowerCase();
  const visible = searchPlaceholder
    ? items.filter(
        (node) =>
          !isItem(node) ||
          !q ||
          node.label.toLowerCase().includes(q) ||
          node.hint?.toLowerCase().includes(q)
      )
    : items;

  useLayoutEffect(() => {
    if (isRoot || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    setFlip(rect.right > window.innerWidth - 8);
    setShiftY(Math.min(0, window.innerHeight - 8 - rect.bottom));
  }, [isRoot]);

  const focusables = () =>
    Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        ":scope > input, :scope > .cds-menu-scroll > .cds-menu-row > [role^='menuitem']:not(:disabled)"
      ) ?? []
    );

  useEffect(() => {
    if (!isRoot) focusables()[0]?.focus();
  }, []);

  const openSubmenu = (node: MenuItemNode, anchorEl: HTMLElement) => {
    const rect = anchorEl.getBoundingClientRect();
    setOpenAnchor({ right: rect.right, top: rect.top });
    setOpenId(node.id);
  };
  const closeSubmenu = () => {
    setOpenAnchor(null);
    setOpenId(null);
  };

  const activate = (node: MenuItemNode, anchorEl: HTMLElement) => {
    if (node.children) {
      openSubmenu(node, anchorEl);
      return;
    }
    node.onSelect?.();
    if (node.switchOn === undefined && node.checkbox === undefined) onClose(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const list = focusables();
    const current = list.indexOf(document.activeElement as HTMLElement);
    const typing = document.activeElement instanceof HTMLInputElement;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === "ArrowDown" ? 1 : -1;
      list[(current + delta + list.length) % list.length]?.focus();
    } else if (e.key === "ArrowLeft" && onBack && !typing) {
      e.preventDefault();
      e.stopPropagation();
      onBack();
    } else if (e.key === "ArrowRight" && !typing) {
      const id = (document.activeElement as HTMLElement | null)?.dataset.menuId;
      const node = visible.find((n) => isItem(n) && n.id === id);
      if (node && isItem(node) && node.children && document.activeElement instanceof HTMLElement) {
        e.preventDefault();
        e.stopPropagation();
        openSubmenu(node, document.activeElement);
      }
    } else if (isRoot && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const hit = items.find(
        (n) =>
          isItem(n) &&
          n.shortcut &&
          !n.disabled &&
          (SHORTCUT_KEYS[n.shortcut] ?? n.shortcut).toLowerCase() === e.key.toLowerCase()
      );
      if (hit && isItem(hit) && e.target instanceof HTMLElement && e.target.closest("[data-menu-root]") === panelRef.current) {
        e.preventDefault();
        const hitAnchor = panelRef.current?.querySelector<HTMLElement>(`[data-menu-id="${hit.id}"]`);
        activate(hit, hitAnchor ?? e.target);
      }
    }
  };

  return (
    <div
      ref={panelRef}
      className={isRoot ? "cds-popover-menu" : "cds-popover-menu cds-menu-sub"}
      data-floating="true"
      data-flip={!isRoot && flip ? "true" : undefined}
      data-menu-root={isRoot ? "true" : undefined}
      role="menu"
      aria-label={label}
      style={
        isRoot
          ? { position: "static" }
          : {
              top: -4 + shiftY,
              minWidth: searchPlaceholder ? 320 : undefined,
            }
      }
      onKeyDown={handleKeyDown}
    >
      {header && (
        <div className="cds-menu-label" role="presentation">
          {header}
        </div>
      )}
      {searchPlaceholder && (
        <>
          <input
            type="text"
            className="cds-menu-search"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="cds-popover-separator" role="separator" />
        </>
      )}
      <div
        className="cds-menu-scroll"
        style={searchPlaceholder ? { maxHeight: Math.min(420, window.innerHeight - 160), overflowY: "auto" } : undefined}
      >
        {visible.map((node, i) => {
          if (!isItem(node)) {
            return node.type === "separator" ? (
              <div key={`sep-${i}`} className="cds-popover-separator" role="separator" />
            ) : (
              <div key={`label-${i}`} className="cds-menu-label" role="presentation">
                {node.label}
              </div>
            );
          }
          const hasChildren = Boolean(node.children);
          const role =
            node.switchOn !== undefined || node.checkbox !== undefined
              ? "menuitemcheckbox"
              : node.checked !== undefined
                ? "menuitemradio"
                : "menuitem";
          return (
            <div key={node.id} className="cds-menu-row">
              <button
                type="button"
                role={role}
                className="cds-popover-item"
                data-menu-id={node.id}
                data-danger={node.danger ? "true" : undefined}
                data-open={openId === node.id ? "true" : undefined}
                aria-haspopup={hasChildren ? "menu" : undefined}
                aria-expanded={hasChildren ? openId === node.id : undefined}
                aria-checked={node.switchOn ?? node.checkbox ?? node.checked}
                disabled={node.disabled}
                tabIndex={-1}
                onPointerEnter={(e) => (hasChildren ? openSubmenu(node, e.currentTarget) : closeSubmenu())}
                onClick={(e) => activate(node, e.currentTarget)}
              >
                <span className="cds-popover-item-label">
                  {node.checkbox !== undefined && (
                    <span className="cds-menu-checkbox" aria-hidden="true">
                      <Icon name="check" size={10} />
                    </span>
                  )}
                  {node.icon && <Icon name={node.icon} size={14} className="shrink-0" />}
                  <span className="truncate">{node.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 ml-auto text-ink-muted">
                  {node.hint && <span className="cds-menu-hint">{node.hint}</span>}
                  {node.shortcut && (
                    <span className="cds-menu-hint text-[11px] w-3 text-center">{node.shortcut}</span>
                  )}
                  {node.checked && <Icon name="check" size={13} className="text-ink-primary" />}
                  {node.switchOn !== undefined && (
                    <span className="cds-menu-switch" aria-hidden="true" />
                  )}
                  {hasChildren && <Icon name="caret-right" size={11} />}
                </span>
              </button>
              {hasChildren && openId === node.id && openAnchor && (
                <SubmenuPortal anchor={openAnchor} portalId={portalId}>
                  <Panel
                    label={node.label}
                    items={node.children!}
                    searchPlaceholder={node.searchPlaceholder}
                    portalId={portalId}
                    onClose={onClose}
                    onBack={() => {
                      closeSubmenu();
                      panelRef.current
                        ?.querySelector<HTMLElement>(`[data-menu-id="${node.id}"]`)
                        ?.focus();
                    }}
                  />
                </SubmenuPortal>
              )}
            </div>
          );
        })}
        {searchPlaceholder && visible.filter(isItem).length === 0 && (
          <div className="px-2 py-2 text-[12.5px] text-ink-muted">No matches</div>
        )}
      </div>
    </div>
  );
}

/** Floating menu with nested submenus, value hints, shortcuts and filterable lists. */
export function NestedMenu({
  label,
  items,
  anchor,
  placement = "bottom-start",
  header,
  searchPlaceholder,
  minWidth = 168,
  onClose,
}: NestedMenuProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const portalId = useId();
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    let left = anchor.left;
    let top = anchor.bottom + 4;
    if (placement === "bottom-end") left = anchor.right - width;
    else if (placement === "top-start") top = anchor.top - height - 6;
    else if (placement === "right-start") {
      left = anchor.right + 6;
      top = anchor.top - 4;
    } else if (placement === "point") {
      left = anchor.left;
      top = anchor.top;
    }
    setPos({
      left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
      top: Math.max(8, Math.min(top, window.innerHeight - height - 8)),
    });
  }, [anchor.left, anchor.top, anchor.right, anchor.bottom, placement]);

  const placed = pos !== null;
  useEffect(() => {
    // The root is hidden until it is placed, and hidden elements cannot take focus.
    if (placed) {
      wrapRef.current?.querySelector<HTMLElement>("input, [role^='menuitem']:not(:disabled)")?.focus();
    }
  }, [placed]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current?.contains(e.target as Node)) return;
      const portal = e.target instanceof Element ? e.target.closest("[data-menu-portal]") : null;
      if (portal?.getAttribute("data-menu-portal") === portalId) return;
      onClose(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose(true);
      } else if (e.key === "Tab") onClose(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={wrapRef}
      style={{
        position: "fixed",
        zIndex: 80,
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        minWidth,
        visibility: pos ? "visible" : "hidden",
      }}
    >
      <Panel
        label={label}
        items={items}
        header={header}
        searchPlaceholder={searchPlaceholder}
        isRoot
        portalId={portalId}
        onClose={onClose}
      />
    </div>,
    document.body
  );
}

interface MenuTriggerProps {
  label: string;
  items: MenuNode[] | (() => MenuNode[]);
  placement?: MenuPlacement;
  header?: string;
  searchPlaceholder?: string;
  minWidth?: number;
  /** Position against the trigger's closest ancestor matching this selector instead of the trigger. */
  anchorClosest?: string;
  /** Take the horizontal edges from this ancestor, e.g. to open beside the whole sidebar. */
  edgeClosest?: string;
  renderTrigger: (props: {
    open: boolean;
    toggle: () => void;
    triggerRef: React.RefObject<HTMLButtonElement | null>;
    ariaProps: { "aria-haspopup": "menu"; "aria-expanded": boolean };
  }) => ReactNode;
}

/** Button-anchored NestedMenu. */
export function MenuTrigger({
  label,
  items,
  placement,
  header,
  searchPlaceholder,
  minWidth,
  anchorClosest,
  edgeClosest,
  renderTrigger,
}: MenuTriggerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closedAtRef = useRef(-Infinity);
  const anchorEl = anchorClosest ? triggerRef.current?.closest(anchorClosest) : triggerRef.current;
  const base = open ? (anchorEl ?? triggerRef.current)?.getBoundingClientRect() : undefined;
  const edge = open && edgeClosest ? triggerRef.current?.closest(edgeClosest)?.getBoundingClientRect() : undefined;
  const rect = base && { left: edge?.left ?? base.left, right: edge?.right ?? base.right, top: base.top, bottom: base.bottom };

  return (
    <>
      {renderTrigger({
        open,
        // The outside-press handler closes first; ignore the click that follows it.
        toggle: () => setOpen((v) => (!v && performance.now() - closedAtRef.current < 250 ? v : !v)),
        triggerRef,
        ariaProps: { "aria-haspopup": "menu", "aria-expanded": open },
      })}
      {open && rect && (
        <NestedMenu
          label={label}
          items={typeof items === "function" ? items() : items}
          anchor={rect}
          placement={placement}
          header={header}
          searchPlaceholder={searchPlaceholder}
          minWidth={minWidth}
          onClose={(restoreFocus) => {
            if (!restoreFocus) closedAtRef.current = performance.now();
            setOpen(false);
            if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
          }}
        />
      )}
    </>
  );
}
