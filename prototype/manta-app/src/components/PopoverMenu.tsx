import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icons";

export interface PopoverMenuOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: IconName;
  danger?: boolean;
  separatorBefore?: boolean;
}

interface PopoverMenuProps<T extends string = string> {
  menuLabel: string;
  options: PopoverMenuOption<T>[];
  mode?: "radio" | "action";
  selectedValue?: T;
  onSelect: (value: T) => void;
  alignRight?: boolean;
  dropDown?: boolean;
  block?: boolean;
  renderTrigger: (props: {
    open: boolean;
    toggle: () => void;
    triggerRef: React.RefObject<HTMLButtonElement | null>;
    ariaProps: {
      "aria-haspopup": "menu";
      "aria-expanded": boolean;
    };
  }) => ReactNode;
}

export function PopoverMenu<T extends string = string>({
  menuLabel,
  options,
  mode = "radio",
  selectedValue,
  onSelect,
  alignRight = false,
  dropDown = false,
  block = false,
  renderTrigger,
}: PopoverMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!open) return;
    const targetIdx =
      mode === "radio"
        ? Math.max(
            0,
            options.findIndex((o) => o.value === selectedValue)
          )
        : 0;
    const raf = requestAnimationFrame(() => {
      itemRefs.current[targetIdx]?.focus();
    });

    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, mode, options, selectedValue]);

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const count = options.length;
    if (count === 0) return;
    const currentIdx = itemRefs.current.findIndex((el) => el === document.activeElement);

    if (e.key === "ArrowDown") {
      e.preventDefault();
      itemRefs.current[(currentIdx + 1) % count]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      itemRefs.current[(currentIdx - 1 + count) % count]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      itemRefs.current[count - 1]?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  const menuClasses = [
    "cds-popover-menu",
    alignRight ? "align-right" : "",
    dropDown ? "drop-down" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`cds-popover-wrap${block ? " flex w-full" : ""}`} ref={wrapRef}>
      {renderTrigger({
        open,
        toggle: () => setOpen((prev) => !prev),
        triggerRef,
        ariaProps: {
          "aria-haspopup": "menu",
          "aria-expanded": open,
        },
      })}
      <div
        className={menuClasses}
        role="menu"
        aria-label={menuLabel}
        hidden={!open}
        onKeyDown={handleMenuKeyDown}
      >
        {options.map((opt, idx) => {
          const isSelected = mode === "radio" && opt.value === selectedValue;
          return (
            <div key={opt.value} className="contents">
              {opt.separatorBefore && <div className="cds-popover-separator" role="separator" />}
              <button
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                className="cds-popover-item"
                role={mode === "radio" ? "menuitemradio" : "menuitem"}
                aria-checked={mode === "radio" ? isSelected : undefined}
                data-selected={isSelected ? "true" : undefined}
                data-danger={opt.danger ? "true" : undefined}
                tabIndex={-1}
                onClick={() => {
                  onSelect(opt.value);
                  close(true);
                }}
              >
                <span className="cds-popover-item-label">
                  {opt.icon && <Icon name={opt.icon} size={15} />}
                  <span className="flex flex-col">
                    <span>{opt.label}</span>
                    {opt.description && (
                      <span className="text-[11px] text-ink-muted font-normal">
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                {mode === "radio" && (
                  <span className="cds-popover-check">
                    <Icon name="check" size={13} />
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
