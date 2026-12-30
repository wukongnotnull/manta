import { useContext, useRef } from 'react'
import { FileArrowDown as FileDown, DotsThree as MoreHorizontal, X } from '@phosphor-icons/react'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { EditableMonacoContext } from '../../monaco/editable-monaco-context'
import { appStoreActions } from '@/store/actions'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'

type EditorPanelActionsMenuProps = {
  fileLocationActions?: React.ReactNode
  /** Reload from Disk, in its own group after the file-location items. */
  reloadAction?: React.ReactNode
  onClose?: () => void
  isDiffSurface: boolean
  /** Diff-only wrap preference; ignored for normal file tabs. */
  diffWordWrap: boolean
  /** Diff-only whitespace preference; ignored for normal file tabs. */
  diffShowWhitespace: boolean
  editorWordWrap: boolean
  shouldShowMarkdownExportAction: boolean
  canExportMarkdownToPdf: boolean
  canShowMarkdownFrontmatterToggle: boolean
  markdownFrontmatterVisible: boolean
  onToggleDiffWordWrap: () => void
  onToggleDiffWhitespace: () => void
  onToggleEditorWordWrap: () => void
  onToggleMarkdownFrontmatter: () => void
  onExportMarkdownToPdf: () => void
  triggerVariant?: 'ghost' | 'chat-tool'
  triggerSize?: 'icon-xs' | 'icon-sm'
}

export function EditorPanelActionsMenu({
  fileLocationActions,
  reloadAction,
  onClose,
  isDiffSurface,
  diffWordWrap,
  diffShowWhitespace,
  editorWordWrap,
  shouldShowMarkdownExportAction,
  canExportMarkdownToPdf,
  canShowMarkdownFrontmatterToggle,
  markdownFrontmatterVisible,
  onToggleDiffWordWrap,
  onToggleDiffWhitespace,
  onToggleEditorWordWrap,
  onToggleMarkdownFrontmatter,
  onExportMarkdownToPdf,
  triggerVariant = 'ghost',
  triggerSize = 'icon-xs'
}: EditorPanelActionsMenuProps): React.JSX.Element {
  const t = useTranslate()
  const editor = useContext(EditableMonacoContext)?.editor
  const restoreEditorFocus = useRef(false)
  const vimEnabled = useAppStoreKey('settings', (settings) => settings?.editorKeybindings === 'vim')
  const updateSettings = appStoreActions.updateSettings
  const closeShortcut = useOptionalShortcutLabel('tab.close')
  const wordWrapChecked = isDiffSurface ? diffWordWrap : editorWordWrap
  const onToggleWordWrap = isDiffSurface ? onToggleDiffWordWrap : onToggleEditorWordWrap
  const menuLabel = fileLocationActions
    ? t('auto.components.editor.EditorPanelActionsMenu.fileActions', 'File actions')
    : t('auto.components.editor.EditorPanelMarkdownActionsMenu.561251019a', 'More actions')

  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant={triggerVariant}
              size={triggerSize}
              aria-label={menuLabel}
              data-editor-actions-trigger
            >
              <MoreHorizontal className={triggerSize === 'icon-sm' ? 'size-3.5' : undefined} />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {menuLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        onCloseAutoFocus={(event) => {
          if (!event.defaultPrevented && restoreEditorFocus.current && editor) {
            event.preventDefault()
            editor.focus()
          }
          restoreEditorFocus.current = false
        }}
      >
        {fileLocationActions ? (
          <>
            {fileLocationActions}
            <DropdownMenuSeparator />
          </>
        ) : null}
        {reloadAction ? (
          <>
            {reloadAction}
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuCheckboxItem checked={wordWrapChecked} onCheckedChange={onToggleWordWrap}>
          {t('auto.components.editor.EditorPanelMarkdownActionsMenu.1eef809708', 'Word Wrap')}
        </DropdownMenuCheckboxItem>
        {editor && (
          <DropdownMenuCheckboxItem
            checked={vimEnabled}
            onCheckedChange={(checked) => {
              restoreEditorFocus.current = true
              void updateSettings({ editorKeybindings: checked ? 'vim' : 'default' })
            }}
          >
            {t('settings.editorKeybindings.vimMode', 'Vim mode')}
          </DropdownMenuCheckboxItem>
        )}
        {isDiffSurface ? (
          <DropdownMenuCheckboxItem
            checked={diffShowWhitespace}
            onCheckedChange={onToggleDiffWhitespace}
          >
            {t(
              'auto.components.editor.EditorPanelMarkdownActionsMenu.4dedd55efa',
              'Show Whitespace'
            )}
          </DropdownMenuCheckboxItem>
        ) : null}
        {canShowMarkdownFrontmatterToggle ? (
          <DropdownMenuCheckboxItem
            checked={markdownFrontmatterVisible}
            onCheckedChange={onToggleMarkdownFrontmatter}
          >
            {t('auto.components.editor.EditorContent.e4b074749d', 'Front Matter')}
          </DropdownMenuCheckboxItem>
        ) : null}
        {shouldShowMarkdownExportAction ? <DropdownMenuSeparator /> : null}
        {shouldShowMarkdownExportAction ? (
          <DropdownMenuItem
            // Source/Monaco fallbacks have no rendered document DOM to export.
            disabled={!canExportMarkdownToPdf}
            onSelect={onExportMarkdownToPdf}
          >
            <FileDown />
            {t('auto.components.editor.EditorPanelMarkdownActionsMenu.3e0ce48c24', 'Export as PDF')}
          </DropdownMenuItem>
        ) : null}
        {onClose ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onClose}>
              <X />
              {t('auto.components.tab.bar.EditorFileTabContextMenu.1ba8492c5b', 'Close')}
              {closeShortcut ? <DropdownMenuShortcut>{closeShortcut}</DropdownMenuShortcut> : null}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
