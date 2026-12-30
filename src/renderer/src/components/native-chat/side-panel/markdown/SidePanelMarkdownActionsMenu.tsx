import type React from 'react'
import {
  Copy,
  ArrowSquareOut as ExternalLink,
  FileArrowDown as FileDown,
  DotsThree as MoreHorizontal
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { getConnectionIdFromState } from '@/lib/workspace/ownership/connection-owner-resolution'
import { workspaceOwnerKeys } from '@/lib/workspace/ownership/worktree-runtime-owner-state'
import { appStoreActions } from '@/store/actions'
import { useAppStoreFieldsWhen, useAppStoreKey } from '@/store/use-app-store-keys'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../../shared/execution-host/execution-host'
import { SidePanelFileTreeMenuItems } from '../files/SidePanelFileTreeMenuItems'
import { SidePanelTocMenuItems } from './SidePanelTocMenuItems'

export type SidePanelMarkdownActionFile = {
  kind: 'workspace' | 'local'
  filePath: string
  relativePath: string
  worktreeId?: string | null
}

function SidePanelFileLocationMenuItems({
  file
}: {
  file: SidePanelMarkdownActionFile
}): React.JSX.Element {
  const t = useTranslate()
  const isWorkspaceFile = file.kind === 'workspace' && Boolean(file.worktreeId)
  const revealOwner = useAppStoreFieldsWhen(
    isWorkspaceFile,
    workspaceOwnerKeys,
    (state) =>
      getWorkspaceFileRevealOwner(state, file.worktreeId ?? null, {
        connectionId: getConnectionIdFromState(state, file.worktreeId ?? null)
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

export function SidePanelMarkdownActionsMenu({
  file,
  exportRootRef,
  exportFilePath,
  canExportMarkdownToPdf,
  canShowFrontmatterToggle,
  frontmatterVisible,
  onToggleFrontmatter,
  hasWorkspace = false,
  treeVisible = false,
  canCollapseAll = false,
  onToggleTree,
  onCollapseAll,
  tocVisible = false,
  tocDisabled = false,
  onToggleToc
}: {
  file?: SidePanelMarkdownActionFile | null
  exportRootRef: React.RefObject<HTMLDivElement | null>
  exportFilePath: string
  canExportMarkdownToPdf: boolean
  canShowFrontmatterToggle: boolean
  frontmatterVisible: boolean
  onToggleFrontmatter: () => void
  hasWorkspace?: boolean
  treeVisible?: boolean
  canCollapseAll?: boolean
  onToggleTree?: () => void
  onCollapseAll?: () => void
  tocVisible?: boolean
  tocDisabled?: boolean
  onToggleToc?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const editorWordWrap = useAppStoreKey(
    'settings',
    (settings) => settings?.editorWordWrap !== false
  )
  const globalAutoSave = useAppStoreKey('settings', (settings) => settings?.editorAutoSave === true)
  const markdownAutoSave = useAppStoreKey(
    'settings',
    (settings) => settings?.markdownAutoSave !== false
  )
  const autoSaveEnabled = globalAutoSave || markdownAutoSave
  const handleToggleAutoSave = (): void => {
    if (autoSaveEnabled) {
      void appStoreActions.updateSettings({
        markdownAutoSave: false,
        ...(globalAutoSave ? { editorAutoSave: false } : {})
      })
      return
    }
    void appStoreActions.updateSettings({ markdownAutoSave: true })
  }
  const menuLabel = file
    ? t('auto.components.editor.EditorPanelActionsMenu.fileActions', 'File actions')
    : t('auto.components.editor.EditorPanelMarkdownActionsMenu.561251019a', 'More actions')

  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={menuLabel}
              data-editor-actions-trigger
            >
              <MoreHorizontal className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {menuLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={4} className="min-w-56">
        {hasWorkspace && onToggleTree && onCollapseAll ? (
          <>
            <SidePanelFileTreeMenuItems
              treeVisible={treeVisible}
              canCollapseAll={canCollapseAll}
              onToggleTree={onToggleTree}
              onCollapseAll={onCollapseAll}
            />
            <DropdownMenuSeparator />
          </>
        ) : null}
        {onToggleToc ? (
          <>
            <SidePanelTocMenuItems
              tocVisible={tocVisible}
              tocDisabled={tocDisabled}
              onToggleToc={onToggleToc}
            />
            <DropdownMenuSeparator />
          </>
        ) : null}
        {file ? (
          <>
            <SidePanelFileLocationMenuItems file={file} />
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuCheckboxItem
          checked={editorWordWrap}
          onSelect={(event) => event.preventDefault()}
          onCheckedChange={() =>
            void appStoreActions.updateSettings({ editorWordWrap: !editorWordWrap })
          }
        >
          {t('auto.components.editor.EditorPanelMarkdownActionsMenu.1eef809708', 'Word Wrap')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuCheckboxItem
          checked={autoSaveEnabled}
          onSelect={(event) => event.preventDefault()}
          onCheckedChange={handleToggleAutoSave}
        >
          {t('components.native-chat.sidePanel.autoSave', 'Auto save')}
        </DropdownMenuCheckboxItem>
        {canShowFrontmatterToggle ? (
          <DropdownMenuCheckboxItem
            checked={frontmatterVisible}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={onToggleFrontmatter}
          >
            {t('auto.components.editor.EditorContent.e4b074749d', 'Front Matter')}
          </DropdownMenuCheckboxItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={!canExportMarkdownToPdf}
          onSelect={() =>
            void exportRenderedMarkdownToPdf({
              filePath: exportFilePath,
              root: exportRootRef.current
            })
          }
        >
          <FileDown />
          {t('auto.components.editor.EditorPanelMarkdownActionsMenu.3e0ce48c24', 'Export as PDF')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
