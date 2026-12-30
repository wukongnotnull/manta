import type React from 'react'
import { Copy, ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { LocalOnlyMenuHint } from '@/components/ui/local-only-menu-hint'
import { EditorPanelActionsMenu } from '@/components/editor/panel/header/EditorPanelActionsMenu'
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
  onToggleFrontmatter
}: {
  file?: SidePanelMarkdownActionFile | null
  exportRootRef: React.RefObject<HTMLDivElement | null>
  exportFilePath: string
  canExportMarkdownToPdf: boolean
  canShowFrontmatterToggle: boolean
  frontmatterVisible: boolean
  onToggleFrontmatter: () => void
}): React.JSX.Element {
  const editorWordWrap = useAppStoreKey(
    'settings',
    (settings) => settings?.editorWordWrap !== false
  )

  return (
    <EditorPanelActionsMenu
      triggerVariant="chat-tool"
      triggerSize="icon-sm"
      fileLocationActions={file ? <SidePanelFileLocationMenuItems file={file} /> : undefined}
      isDiffSurface={false}
      diffWordWrap={false}
      diffShowWhitespace={false}
      editorWordWrap={editorWordWrap}
      shouldShowMarkdownExportAction
      canExportMarkdownToPdf={canExportMarkdownToPdf}
      canShowMarkdownFrontmatterToggle={canShowFrontmatterToggle}
      markdownFrontmatterVisible={frontmatterVisible}
      onToggleDiffWordWrap={() => {}}
      onToggleDiffWhitespace={() => {}}
      onToggleEditorWordWrap={() =>
        void appStoreActions.updateSettings({ editorWordWrap: !editorWordWrap })
      }
      onToggleMarkdownFrontmatter={onToggleFrontmatter}
      onExportMarkdownToPdf={() =>
        void exportRenderedMarkdownToPdf({
          filePath: exportFilePath,
          root: exportRootRef.current
        })
      }
    />
  )
}
