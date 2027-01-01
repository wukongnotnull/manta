import { SidePanelFileLocationMenuItems } from '../SidePanelFileLocationMenuItems'
import type React from 'react'
import { FileArrowDown as FileDown, DotsThree as MoreHorizontal } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { exportRenderedMarkdownToPdf } from '@/components/editor/markdown/export/export-active-markdown'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { SidePanelFileTreeMenuItems } from '../files/SidePanelFileTreeMenuItems'
import { SidePanelTocMenuItems } from './SidePanelTocMenuItems'

export type SidePanelMarkdownActionFile = {
  kind: 'workspace' | 'local'
  filePath: string
  relativePath: string
  worktreeId?: string | null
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
            <SidePanelFileLocationMenuItems
              file={file}
              worktreeId={file.kind === 'workspace' ? file.worktreeId || null : null}
            />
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
