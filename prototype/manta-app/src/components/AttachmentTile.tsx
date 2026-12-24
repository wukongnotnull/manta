import type { AttachmentItem } from "../types";
import { splitFilenameForMidTruncate } from "../utils/guards";
import { Icon } from "./Icons";

interface AttachmentTileProps {
  item: AttachmentItem;
  onRemove?: (id: string) => void;
  onPreview?: (item: AttachmentItem) => void;
}

export function AttachmentTile({ item, onRemove, onPreview }: AttachmentTileProps) {
  const { stem, ext } = splitFilenameForMidTruncate(item.name);

  return (
    <div
      className={item.previewImage && onPreview ? "cds-attachment-tile cursor-pointer" : "cds-attachment-tile"}
      onClick={() => {
        if (item.previewImage && onPreview) onPreview(item);
      }}
      role={item.previewImage && onPreview ? "button" : undefined}
      tabIndex={item.previewImage && onPreview ? 0 : undefined}
      onKeyDown={(e) => {
        if (item.previewImage && onPreview && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onPreview(item);
        }
      }}
    >
      {onRemove && (
        <button
          type="button"
          className="cds-attachment-remove"
          aria-label={`Remove ${item.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(item.id);
          }}
        >
          <Icon name="x" size={10} />
        </button>
      )}

      {item.previewImage ? (
        <div
          className="h-[54px] rounded-[7px] flex items-center justify-center text-[11px] font-semibold"
          style={{
            background:
              "linear-gradient(135deg, var(--cds-surface-2) 0%, var(--cds-bg-user-message) 55%, var(--cds-clay-light) 100%)",
            color: "var(--cds-text-primary)",
          }}
        >
          IMG · Preview
        </div>
      ) : (
        <span className="font-mono text-[10px] font-semibold uppercase text-ink-secondary">
          {item.kind}
        </span>
      )}

      <div>
        <div className="cds-mid-truncate" title={item.name}>
          <span className="cds-mid-truncate__stem">{stem}</span>
          {ext && <span className="cds-mid-truncate__ext">{ext}</span>}
        </div>
        <div className="cds-tabular-nums text-[10.5px] text-ink-muted mt-0.5">
          {item.sizeLabel}
        </div>
      </div>
    </div>
  );
}
