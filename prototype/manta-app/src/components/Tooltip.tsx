import { useId, useState, type ReactNode } from "react";

interface TooltipProps {
  label: ReactNode;
  subLabel?: string;
  children: (props: {
    "aria-describedby": string;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onFocus: () => void;
    onBlur: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
  }) => ReactNode;
}

export function Tooltip({ label, subLabel, children }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <span className="cds-tooltip-anchor">
      {children({
        "aria-describedby": id,
        onMouseEnter: () => setOpen(true),
        onMouseLeave: () => setOpen(false),
        onFocus: () => setOpen(true),
        onBlur: () => setOpen(false),
        onKeyDown: (e) => {
          if (e.key === "Escape") setOpen(false);
        },
      })}
      <span id={id} className="cds-tooltip" role="tooltip" data-open={open ? "true" : "false"}>
        {label}
        {subLabel && <span className="cds-tooltip-sub">{subLabel}</span>}
      </span>
    </span>
  );
}
