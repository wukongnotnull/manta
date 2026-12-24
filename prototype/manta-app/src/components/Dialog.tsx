import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const dialogStack: symbol[] = [];

interface DialogProps {
  open: boolean;
  onClose: () => void;
  role?: "dialog" | "alertdialog";
  ariaLabel?: string;
  ariaLabelledBy?: string;
  alignTop?: boolean;
  nestedOpen?: boolean;
  maxWidth?: number;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  focusDialogOnOpen?: boolean;
  children: ReactNode;
}

export function Dialog({
  open,
  onClose,
  role = "dialog",
  ariaLabel,
  ariaLabelledBy,
  alignTop = false,
  nestedOpen = false,
  maxWidth,
  className = "",
  initialFocusRef,
  focusDialogOnOpen = false,
  children,
}: DialogProps) {
  const idRef = useRef<symbol>(Symbol("cds-dialog"));
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const id = idRef.current;
    dialogStack.push(id);
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = requestAnimationFrame(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
        return;
      }
      if (focusDialogOnOpen) {
        dialogRef.current?.focus();
        return;
      }
      const first = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      first?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== id) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const list = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)];
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", onKeyDown, true);
      const idx = dialogStack.lastIndexOf(id);
      if (idx !== -1) dialogStack.splice(idx, 1);
      previousFocusRef.current?.focus();
    };
  }, [open, initialFocusRef, focusDialogOnOpen]);

  if (!open) return null;

  return createPortal(
    <div
      className="cds-modal-backdrop"
      data-align={alignTop ? "top" : undefined}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={className ? `cds-dialog ${className}` : "cds-dialog"}
        role={role}
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        data-nested-dialog-open={nestedOpen ? "true" : undefined}
        tabIndex={focusDialogOnOpen ? -1 : undefined}
        style={maxWidth ? { maxWidth } : undefined}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
