import type { ReactNode } from "react";
import { Icon } from "./Icons";
import { PopoverMenu } from "./PopoverMenu";

export function SettingRow({
  title,
  badge,
  description,
  control,
}: {
  title: string;
  badge?: string;
  description?: string;
  control: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border-token last:border-b-0">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[13.5px] text-ink-primary">{title}</span>
          {badge && (
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-surface-0 border border-border-token text-ink-muted">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="text-[12.5px] text-ink-secondary mt-0.5 mb-0 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

export function ToggleSwitch({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="cds-switch"
    />
  );
}

export function SelectControl<T extends string>({
  value,
  options,
  ariaLabel,
  filled,
  formatLabel = (v) => v,
  onChange,
}: {
  value: T;
  options: readonly T[];
  ariaLabel: string;
  filled?: boolean;
  formatLabel?: (v: T) => string;
  onChange: (v: T) => void;
}) {
  return (
    <PopoverMenu<T>
      menuLabel={ariaLabel}
      alignRight
      dropDown
      selectedValue={value}
      options={options.map((opt) => ({ value: opt, label: formatLabel(opt) }))}
      onSelect={onChange}
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          ref={triggerRef}
          type="button"
          className={`cds-btn cds-btn--sm ${filled ? "cds-btn--secondary" : "cds-btn--ghost"}`}
          style={{ height: 30, fontSize: 13 }}
          aria-label={ariaLabel}
          onClick={toggle}
          {...ariaProps}
        >
          <span className="truncate">{formatLabel(value)}</span>
          <Icon name="caret-down" size={12} className="text-ink-muted shrink-0" />
        </button>
      )}
    />
  );
}
