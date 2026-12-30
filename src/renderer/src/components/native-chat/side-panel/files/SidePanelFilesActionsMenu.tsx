import type React from 'react'
import {
  CaretRight,
  Copy,
  DotsThree as MoreHorizontal,
  ArrowSquareOut as ExternalLink,
  FileArrowDown as FileDown
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { LocalOnlyMenuHint } from '@/components/ui/local-only-menu-hint'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { exportRenderedMarkdownToPdf } from '@/components/editor/markdown/export/export-active-markdown'
import { useTranslate } from '@/i18n/use-translate'
import { isRevealOrEditorOpenBlocked } from '@/lib/files/os-open/local-path-open-guard'
import {
  getRevealInFileManagerLabel,
  getWorkspaceFileRevealOwner,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
import { getShortcutPlatform } from '@/lib/keyboard/shortcut-platform'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { getConnectionIdFromState } from '@/lib/workspace/ownership/connection-owner-resolution'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { appStoreActions } from '@/store/actions'
import { useAppStoreFieldsWhen, useAppStoreKey } from '@/store/use-app-store-keys'
import {
  EDITOR_TAB_SIZE_OPTIONS,
  resolveEditorTabSize
} from '../../../../../../shared/editor/editor-typography'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import { formatKeybindingList } from '../../../../../../shared/keybindings/formatting'
import {
  resolveSidePanelFileTreePosition,
  type SidePanelFileTreePosition
} from './native-chat-side-panel-files'

export type SidePanelFilesActionFile = {
  filePath: string
  relativePath: string
  worktreeId: string
}

function SidePanelFilesLocationItems({
  file
}: {
  file: SidePanelFilesActionFile
}): React.JSX.Element {
  const t = useTranslate()
  const revealOwner = useAppStoreFieldsWhen(
    true,
    workspaceOwnerKeys,
    (state) =>
      getWorkspaceFileRevealOwner(state, file.worktreeId, {
        connectionId: getConnectionIdFromState(state, file.worktreeId)
      }),
    LOCAL_EXECUTION_HOST_ID
  )
  const revealBlocked = isRevealOrEditorOpenBlocked(revealOwner)

  return (
    <>
      <DropdownMenuItem
        disabled={revealBlocked}
        onSelect={() => void revealInFileManager(file.filePath, revealOwner)}
      >
        <ExternalLink />
        {getRevealInFileManagerLabel(t)}
        {revealBlocked ? <LocalOnlyMenuHint /> : null}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => void window.api.ui.writeClipboardText(file.filePath)}>
        <Copy />
        {t('auto.components.editor.EditorPanelHeader.7c08a1f990', 'Copy Path')}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => void window.api.ui.writeClipboardText(file.relativePath)}>
        <Copy />
        {t('auto.components.editor.EditorPanelHeader.269ce4842b', 'Copy Relative Path')}
      </DropdownMenuItem>
    </>
  )
}

export function SidePanelFilesActionsMenu({
  treeVisible,
  canCollapseAll,
  file,
  isEditableMarkdown,
  exportRootRef,
  canExportMarkdownToPdf,
  canShowFrontmatterToggle,
  frontmatterVisible,
  onGoToFile,
  onToggleTree,
  onCollapseAll,
  onToggleFrontmatter
}: {
  treeVisible: boolean
  canCollapseAll: boolean
  file: SidePanelFilesActionFile | null
  isEditableMarkdown: boolean
  exportRootRef: React.RefObject<HTMLDivElement | null>
  canExportMarkdownToPdf: boolean
  canShowFrontmatterToggle: boolean
  frontmatterVisible: boolean
  onGoToFile: () => void
  onToggleTree: () => void
  onCollapseAll: () => void
  onToggleFrontmatter: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const editorWordWrap = useAppStoreKey(
    'settings',
    (settings) => settings?.editorWordWrap !== false
  )
  const editorAutoSave = useAppStoreKey('settings', (settings) => settings?.editorAutoSave === true)
  const editorTabSize = useAppStoreKey('settings', (settings) =>
    resolveEditorTabSize(settings?.editorTabSize)
  )
  const fileTreePosition = useAppStoreKey('settings', (settings) =>
    resolveSidePanelFileTreePosition(settings?.sidePanelFileTreePosition)
  )

  const quickOpenShortcut = useOptionalShortcutLabel('worktree.quickOpen')
  const toggleTreeShortcut = formatKeybindingList(['Mod+Shift+Y'], getShortcutPlatform())

  const moreActionsLabel = t(
    'auto.components.editor.EditorPanelMarkdownActionsMenu.561251019a',
    'More actions'
  )

  const positionLabels: Record<SidePanelFileTreePosition, string> = {
    auto: t('components.native-chat.sidePanel.fileTreePositionAuto', 'Automatic'),
    left: t('components.native-chat.sidePanel.fileTreePositionLeft', 'Left'),
    right: t('components.native-chat.sidePanel.fileTreePositionRight', 'Right')
  }

  const handleToggleAutoSave = (): void => {
    const next = !editorAutoSave
    void appStoreActions.updateSettings({
      editorAutoSave: next,
      markdownAutoSave: next
    })
  }

  const handleOpenMoreSettings = (): void => {
    appStoreActions.openSettingsTarget({
      pane: 'general',
      repoId: null,
      sectionId: 'general-editor-settings'
    })
    appStoreActions.openSettingsPage()
  }

  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={moreActionsLabel}
              data-side-panel-files-actions-trigger
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {moreActionsLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={4} className="min-w-56">
        <DropdownMenuItem onSelect={onGoToFile}>
          {t('components.native-chat.sidePanel.goToFileOrSearch', 'Go to file or search')}
          {quickOpenShortcut ? (
            <DropdownMenuShortcut>{quickOpenShortcut}</DropdownMenuShortcut>
          ) : null}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={treeVisible} onCheckedChange={onToggleTree}>
          <span>{t('components.native-chat.sidePanel.showFileTree', 'Show file tree')}</span>
          <DropdownMenuShortcut>{toggleTreeShortcut}</DropdownMenuShortcut>
        </DropdownMenuCheckboxItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger hideChevron>
            <span>
              {t('components.native-chat.sidePanel.fileTreePosition', 'File tree position')}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-4 text-muted-foreground">
              <span>{positionLabels[fileTreePosition]}</span>
              <CaretRight className="size-3" />
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={fileTreePosition}
              onValueChange={(value) => {
                if (value === 'auto' || value === 'left' || value === 'right') {
                  void appStoreActions.updateSettings({ sidePanelFileTreePosition: value })
                }
              }}
            >
              <DropdownMenuRadioItem value="auto">{positionLabels.auto}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="left">{positionLabels.left}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="right">{positionLabels.right}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={!canCollapseAll} onSelect={onCollapseAll}>
          {t('components.native-chat.sidePanel.collapseAllFolders', 'Collapse all folders')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={editorWordWrap}
          onCheckedChange={() =>
            void appStoreActions.updateSettings({ editorWordWrap: !editorWordWrap })
          }
        >
          {t('components.native-chat.sidePanel.wordWrap', 'Word wrap')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem checked={editorAutoSave} onCheckedChange={handleToggleAutoSave}>
          {t('components.native-chat.sidePanel.autoSave', 'Auto save')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger hideChevron>
            <span>{t('components.native-chat.sidePanel.tabSize', 'Tab size')}</span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-4 text-muted-foreground">
              <span>{editorTabSize}</span>
              <CaretRight className="size-3" />
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="min-w-28">
            <DropdownMenuRadioGroup
              value={String(editorTabSize)}
              onValueChange={(value) => {
                const parsed = Number(value)
                if (parsed === 2 || parsed === 4 || parsed === 8) {
                  void appStoreActions.updateSettings({ editorTabSize: parsed })
                }
              }}
            >
              {EDITOR_TAB_SIZE_OPTIONS.map((size) => (
                <DropdownMenuRadioItem key={size} value={String(size)}>
                  {size}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={handleOpenMoreSettings}>
          <span>{t('components.native-chat.sidePanel.moreSettings', 'More settings')}</span>
          <CaretRight className="ml-auto size-3 text-muted-foreground" />
        </DropdownMenuItem>
        {file ? (
          <>
            <DropdownMenuSeparator />
            <SidePanelFilesLocationItems file={file} />
            {isEditableMarkdown && canShowFrontmatterToggle ? (
              <DropdownMenuCheckboxItem
                checked={frontmatterVisible}
                onCheckedChange={onToggleFrontmatter}
              >
                {t('auto.components.editor.EditorContent.e4b074749d', 'Front Matter')}
              </DropdownMenuCheckboxItem>
            ) : null}
            {isEditableMarkdown ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={!canExportMarkdownToPdf}
                  onSelect={() =>
                    void exportRenderedMarkdownToPdf({
                      filePath: file.filePath,
                      root: exportRootRef.current
                    })
                  }
                >
                  <FileDown />
                  {t(
                    'auto.components.editor.EditorPanelMarkdownActionsMenu.3e0ce48c24',
                    'Export as PDF'
                  )}
                </DropdownMenuItem>
              </>
            ) : null}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
