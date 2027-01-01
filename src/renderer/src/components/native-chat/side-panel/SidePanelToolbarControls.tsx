import {
  ArrowsInLineVertical,
  Check,
  Copy,
  ListBullets,
  ListDashes,
  SpinnerGap as LoaderCircle,
  FloppyDisk as Save
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

function ToolbarButton({
  label,
  pressed,
  disabled,
  onClick,
  children
}: {
  label: string
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const button = (
    <Button
      type="button"
      variant="chat-tool"
      size="icon-sm"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {disabled ? <span className="inline-flex">{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

export function SidePanelDocumentPath({
  relativeDir,
  title
}: {
  relativeDir: string
  title: string
}): React.JSX.Element {
  return (
    <>
      {relativeDir ? (
        <>
          <span className="path-display-prefix text-chat-hint">{relativeDir}</span>
          <span aria-hidden="true" className="shrink-0 px-1 text-chat-hint/60">
            /
          </span>
        </>
      ) : null}
      <span className="path-display-file font-medium text-chat-foreground-strong">{title}</span>
    </>
  )
}

export function UnsavedChangesDot({ className }: { className?: string }): React.JSX.Element {
  const t = useTranslate()
  const label = t('components.native-chat.sidePanel.unsavedChanges', 'Unsaved changes')
  return (
    <span
      className={cn('size-1.5 shrink-0 rounded-full bg-primary', className)}
      title={label}
      aria-label={label}
    />
  )
}

export function SidePanelDocumentActions({
  isDirty,
  saving,
  justSaved,
  onSave,
  showTableOfContents,
  isTableOfContentsDisabled,
  onToggleTableOfContents,
  copied,
  canCopy = true,
  onCopy,
  children
}: {
  isDirty: boolean
  saving: boolean
  justSaved: boolean
  onSave?: () => void
  showTableOfContents: boolean
  isTableOfContentsDisabled: boolean
  onToggleTableOfContents?: () => void
  copied: boolean
  canCopy?: boolean
  onCopy: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const copyLabel = copied
    ? t('components.native-chat.copyMessage.copied', 'Copied')
    : t('components.native-chat.sidePanel.copyFileContents', 'Copy file contents')
  const saveLabel = saving
    ? t('components.native-chat.sidePanel.savingFile', 'Saving…')
    : justSaved && !isDirty
      ? t('components.native-chat.sidePanel.savedFile', 'Saved')
      : t('components.native-chat.sidePanel.saveFile', 'Save file')
  const tocLabel = isTableOfContentsDisabled
    ? t(
        'auto.components.editor.EditorPanelHeader.146cb5473c',
        'Table of Contents is available in rich or preview mode'
      )
    : t('auto.components.editor.EditorPanelHeader.5447c4f68f', 'Table of Contents')

  return (
    <>
      {onSave ? (
        <ToolbarButton label={saveLabel} disabled={saving || !isDirty} onClick={onSave}>
          {saving ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : justSaved && !isDirty ? (
            <Check className="size-3.5" />
          ) : (
            <Save className="size-3.5" />
          )}
        </ToolbarButton>
      ) : null}

      {children}
      {onToggleTableOfContents ? (
        <ToolbarButton
          label={tocLabel}
          pressed={showTableOfContents && !isTableOfContentsDisabled}
          disabled={isTableOfContentsDisabled}
          onClick={onToggleTableOfContents}
        >
          <ListDashes className="size-3.5" />
        </ToolbarButton>
      ) : null}
      <ToolbarButton label={copyLabel} disabled={!canCopy} onClick={onCopy}>
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </ToolbarButton>
    </>
  )
}

export function SidePanelTreeActions({
  canCollapseAllFolders,
  onCollapseAllFolders,
  showFileTree,
  onToggleFileTree
}: {
  canCollapseAllFolders: boolean
  onCollapseAllFolders?: () => void
  showFileTree: boolean
  onToggleFileTree?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const collapseAllLabel = t(
    'components.native-chat.sidePanel.collapseAllFolders',
    'Collapse all folders'
  )
  const treeLabel = t('components.native-chat.sidePanel.showFileTree', 'Show file tree')

  return (
    <>
      {onCollapseAllFolders ? (
        <ToolbarButton
          label={collapseAllLabel}
          disabled={!canCollapseAllFolders}
          onClick={onCollapseAllFolders}
        >
          <ArrowsInLineVertical className="size-3.5" />
        </ToolbarButton>
      ) : null}
      {onToggleFileTree ? (
        <ToolbarButton label={treeLabel} pressed={showFileTree} onClick={onToggleFileTree}>
          <ListBullets className="size-3.5" />
        </ToolbarButton>
      ) : null}
    </>
  )
}
