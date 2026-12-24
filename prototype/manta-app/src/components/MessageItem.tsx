import { ui } from "../i18n/locale";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MessageNode } from "../types";
import { RUNTIME_GUARDS } from "../utils/guards";
import { AttachmentTile } from "./AttachmentTile";
import { Icon, SparkIcon } from "./Icons";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MessageItemProps {
  message: MessageNode;
  siblingCount: number;
  siblingIndex: number;
  onSwitchBranch: (direction: -1 | 1) => void;
  onEditSave: (messageId: string, nextContent: string) => void;
  onRetry: (messageId: string) => void;
  onSpinOff: (message: MessageNode) => void;
  onCopyText: (text: string) => void;
  /** Code sessions use a different action set, shown on hover. */
  codeActions?: { onFork: () => void; onRewind: () => void; onSideChat: () => void };
}

export function MessageItem({
  message,
  siblingCount,
  siblingIndex,
  onSwitchBranch,
  onEditSave,
  onRetry,
  onSpinOff,
  onCopyText,
  codeActions,
}: MessageItemProps) {
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);
  const [copied, setCopied] = useState(false);
  const [chapter, setChapter] = useState(false);
  const [thinkingOpen, setThinkingOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const userContentRef = useRef<HTMLDivElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (message.role !== "user" || editing) return;
    const el = userContentRef.current;
    if (!el) return;
    const measure = () => {
      const prevMax = el.style.maxHeight;
      el.style.maxHeight = "none";
      const naturalHeight = el.scrollHeight;
      el.style.maxHeight = prevMax;
      setIsOverflowing(naturalHeight > RUNTIME_GUARDS.userBlockCollapseThresholdPx);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [message.role, message.content, editing]);

  const handleCopy = () => {
    onCopyText(message.content);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(
      () => setCopied(false),
      RUNTIME_GUARDS.copyCheckDecayMs
    );
  };

  if (message.role === "system-notice") {
    return (
      <article className="my-2 px-1 text-[13px] leading-relaxed text-ink-secondary">
        <div className="text-[12px] font-medium text-ink-muted mb-0.5">System notice</div>
        <p className="m-0">{message.content}</p>
      </article>
    );
  }

  if (message.role === "user") {
    const collapsed = isOverflowing && !expanded;
    return (
      <article className="cds-user-block-wrap">
        <div className="cds-user-block" data-editing={editing ? "true" : undefined}>
          {editing ? (
            <div className="cds-user-edit">
              <textarea
                className="cds-user-edit-input"
                value={editDraft}
                aria-label="Edit message"
                onChange={(e) => setEditDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    setEditing(false);
                    setEditDraft(message.content);
                  } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    if (editDraft.trim()) {
                      onEditSave(message.id, editDraft.trim());
                      setEditing(false);
                    }
                  }
                }}
              />
              <div className="cds-user-edit-actions">
                <button
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--sm"
                  onClick={() => {
                    setEditing(false);
                    setEditDraft(message.content);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="cds-btn cds-btn--strong cds-btn--sm"
                  disabled={!editDraft.trim()}
                  onClick={() => {
                    if (editDraft.trim()) {
                      onEditSave(message.id, editDraft.trim());
                      setEditing(false);
                    }
                  }}
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              {message.attachments && message.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {message.attachments.map((att) => (
                    <AttachmentTile key={att.id} item={att} />
                  ))}
                </div>
              )}

              <div
                ref={userContentRef}
                className="cds-user-block-content whitespace-pre-wrap"
                data-collapsed={collapsed ? "true" : "false"}
              >
                {message.content}
              </div>

              {isOverflowing && (
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs mt-1.5"
                  onClick={() => setExpanded((prev) => !prev)}
                >
                  <span>{expanded ? "Show less" : "Show more"}</span>
                  <Icon name={expanded ? "caret-down" : "caret-right"} size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        {!editing && (
          <div className="cds-message-actions" role="toolbar" aria-label="User message actions">
            {siblingCount > 1 && (
              <div className="cds-branch-nav" aria-label="Message branch navigation">
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xxs cds-btn--icon"
                  aria-label="Previous version"
                  disabled={siblingIndex <= 0}
                  onClick={() => onSwitchBranch(-1)}
                >
                  <Icon name="caret-left" size={12} />
                </button>
                <span className="cds-branch-count">
                  {siblingIndex + 1} / {siblingCount}
                </span>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xxs cds-btn--icon"
                  aria-label="Next version"
                  disabled={siblingIndex >= siblingCount - 1}
                  onClick={() => onSwitchBranch(1)}
                >
                  <Icon name="caret-right" size={12} />
                </button>
              </div>
            )}

            <span className="cds-message-time">{message.timestamp}</span>

            {codeActions && (
              <>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                  aria-label="Fork from here"
                  title="Fork from here"
                  onClick={codeActions.onFork}
                >
                  <Icon name="git-branch" size={14} />
                </button>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                  aria-label="Rewind to here"
                  title="Rewind to here"
                  onClick={codeActions.onRewind}
                >
                  <Icon name="arrow-clockwise" size={14} className="-scale-x-100" />
                </button>
              </>
            )}

            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
              aria-label={codeActions ? "Edit" : "Edit message"}
              title="Edit message"
              onClick={() => {
                setEditDraft(message.content);
                setEditing(true);
              }}
            >
              <Icon name="pencil-simple" size={14} />
            </button>

            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
              aria-label={copied ? "Copied" : codeActions ? "Copy" : "Copy message"}
              title={copied ? "Copied" : "Copy"}
              onClick={handleCopy}
            >
              <Icon name={copied ? "check" : "copy"} size={14} />
            </button>
          </div>
        )}
      </article>
    );
  }

  // Assistant reply (borderless editorial prose)
  const tools = message.tools;
  return (
    <article className="cds-assistant-block">
      {tools && tools.length > 0 && (
        <div className="cds-thinking cds-tools mb-3" data-open={toolsOpen ? "true" : "false"}>
          <button
            type="button"
            className="cds-thinking__trigger"
            aria-expanded={toolsOpen}
            onClick={() => setToolsOpen((prev) => !prev)}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Icon name="wrench" size={14} />
              <span>{ui("使用了")} {tools.length} {ui("个工具")}</span>
              {!toolsOpen && (
                <span className="cds-tools__preview">
                  {tools.slice(0, 3).map((t) => t.name).join("、")}
                  {tools.length > 3 ? "…" : ""}
                </span>
              )}
            </span>
            <Icon name="caret-right" size={13} className="cds-thinking-chevron" />
          </button>
          <div className="cds-thinking__grid">
            <div className="cds-thinking__inner">
              <ul className="cds-tools__list">
                {tools.map((t, i) => (
                  <li key={i} className="cds-tools__item">
                    <Icon
                      name={t.state === "running" ? "clock" : "check"}
                      size={12}
                      className={t.state === "running" ? "cds-tools__state-running" : "cds-tools__state-done"}
                    />
                    <span>{t.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      {message.thinking && (
        <div className="cds-thinking mb-3" data-open={thinkingOpen ? "true" : "false"}>
          <button
            type="button"
            className="cds-thinking__trigger"
            aria-expanded={thinkingOpen}
            onClick={() => setThinkingOpen((prev) => !prev)}
          >
            <span className="flex items-center gap-2">
              <Icon name="sparkle" size={14} />
              <span>Thought for {message.thinkingSeconds ?? 3} seconds</span>
            </span>
            <Icon name="caret-right" size={13} className="cds-thinking-chevron" />
          </button>
          <div className="cds-thinking__grid">
            <div className="cds-thinking__inner">
              <div className="cds-thinking__body">{message.thinking}</div>
            </div>
          </div>
        </div>
      )}

      {message.isStreaming && !message.content ? (
        <div className="flex items-center gap-2.5 py-1 text-[13.5px] text-ink-muted">
          <SparkIcon size={18} generating />
          <span>{ui("处理中…")}</span>
        </div>
      ) : (
        <div className={message.isStreaming ? "cds-streaming-cursor" : undefined}>
          <MarkdownRenderer content={message.content} citations={message.citations} />
        </div>
      )}

      {message.error && (
        <div className="cds-message-error" role="alert">
          <Icon name="warning" size={15} />
          <span>{message.error}</span>
          <button
            type="button"
            className="cds-btn cds-btn--secondary cds-btn--xs"
            onClick={() => onRetry(message.id)}
          >
            Retry
          </button>
        </div>
      )}

      {!message.isStreaming && (
        <div
          className="cds-message-actions mt-2"
          data-visible={codeActions ? undefined : "true"}
          role="toolbar"
          aria-label="Message actions"
        >
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
            aria-label={copied ? "Copied" : "Copy"}
            title={copied ? "Copied" : "Copy"}
            onClick={handleCopy}
          >
            <Icon name={copied ? "check" : "copy"} size={14} />
          </button>

          {codeActions ? (
            <>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                aria-label="Fork from here"
                title="Fork from here"
                onClick={codeActions.onFork}
              >
                <Icon name="git-branch" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                aria-label="Pin as chapter"
                title="Pin as chapter"
                aria-pressed={chapter}
                onClick={() => setChapter((v) => !v)}
              >
                <Icon name={chapter ? "push-pin-fill" : "push-pin"} size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                aria-label="Ask in side chat"
                title="Ask in side chat"
                onClick={codeActions.onSideChat}
              >
                <Icon name="chat-circle" size={14} />
              </button>
            </>
          ) : (
            <>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
            aria-label="Spin off a new task"
            title="Spin off a new task"
            onClick={() => onSpinOff(message)}
          >
            <Icon name="share-network" size={14} />
          </button>

          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
            aria-label="Retry"
            title="Retry"
            onClick={() => onRetry(message.id)}
          >
            <Icon name="arrow-clockwise" size={14} />
          </button>
            </>
          )}

          <span className="cds-message-time">{message.timestamp}</span>
        </div>
      )}
    </article>
  );
}
