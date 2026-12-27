import {
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuContent
} from '@/components/ui/context-menu'
import { useAppStore } from '@/store/index'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { restoreFocusOnClose } from '@/lib/overlay-interaction/overlay-focus-ownership'
import type { OpenFile } from '../../../store/slices/editor/types/open-file'
import { useTranslate } from '@/i18n/use-translate'
import { LocalOnlyMenuHint } from '@/components/ui/local-only-menu-hint'
import {
  getRevealInFileManagerLabel,
  getWorkspaceFileRevealOwner,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
import { isRevealOrEditorOpenBlocked } from '@/lib/files/os-open/local-path-open-guard'
import { formatClipboardFilePath } from '@/lib/clipboard/clipboard-file-path'
import { TabWorkspaceLayoutMenuSection } from '../pane-actions/TabWorkspaceLayoutMenuSection'
import { CopyTabIdMenuItem } from '../pane-actions/CopyTabIdMenuItem'
import { isVirtualEditorFile } from '@/store/slices/editor/tabs/editor-tab-content-type'
import { CloseSplitPaneMenuItem } from '../pane-actions/CloseSplitPaneMenuItem'
import { OpenInContextSubmenu } from '@/components/file-actions/OpenInContextSubmenu'

type EditorFileTabContextMenuProps = {
  file: OpenFile & { tabId?: string }
  unifiedTabId: string
  groupId: string
  isPinned: boolean
  isRenaming: boolean
  hasTabsToRight: boolean
  hasTabsToLeft: boolean
  tabCount: number
  canRename: boolean
  canShowMarkdownPreview: boolean
  resolvedLanguage: string
  repoConnectionId: string | null
  skipMenuFocusRestoreRef: React.MutableRefObject<boolean>
  onActivate: () => void
  onOpenRenameInput: () => void
  onTogglePin: () => void
  onClose: () => void
  onCloseOthers: () => void
  onCloseAll: () => void
  onCloseToRight: () => void
  onCloseToLeft: () => void
  onCloseSplitPane?: () => void
  onOpenMarkdownPreview: (
    file: {
      filePath: string
      relativePath: string
      worktreeId: string
      runtimeEnvironmentId?: string | null
      language: string
    },
    options: { sourceFileId: string }
  ) => void
}

export function EditorFileTabContextMenu({
  file,
  unifiedTabId,
  groupId,
  isPinned,
  isRenaming,
  tabCount,
  canRename,
  canShowMarkdownPreview,
  resolvedLanguage,
  repoConnectionId,
  skipMenuFocusRestoreRef,
  onActivate,
  onOpenRenameInput,
  onTogglePin,
  onClose,
  onCloseOthers,
  onCloseAll,
  onCloseSplitPane,
  onOpenMarkdownPreview
}: EditorFileTabContextMenuProps): React.JSX.Element {
  const t = useTranslate()
  const renameShortcut = useOptionalShortcutLabel('tab.rename')
  const closeShortcut = useOptionalShortcutLabel('tab.close')
  const closeAllShortcut = useOptionalShortcutLabel('tab.closeAll')
  const revealOwner = useAppStore((s) =>
    getWorkspaceFileRevealOwner(s, file.worktreeId, {
      connectionId: file.externalSshTargetId ?? repoConnectionId,
      runtimeEnvironmentId: file.runtimeEnvironmentId
    })
  )
  const revealBlocked = isRevealOrEditorOpenBlocked(revealOwner)
  const fileName = file.relativePath.split('/').pop() ?? file.relativePath

  return (
    <ContextMenuContent
      animation="none"
      className="min-w-[13rem] max-w-[calc(100vw-1rem)] whitespace-nowrap"
      onCloseAutoFocus={(event) => {
        if (!skipMenuFocusRestoreRef.current) {
          return
        }
        skipMenuFocusRestoreRef.current = false
        restoreFocusOnClose(event, () => {
          onActivate()
          onOpenRenameInput()
        })
      }}
    >
      <ContextMenuItem onSelect={onClose}>
        {t('auto.components.tab.bar.EditorFileTabContextMenu.1ba8492c5b', 'Close')}
        {closeShortcut ? <ContextMenuShortcut>{closeShortcut}</ContextMenuShortcut> : null}
      </ContextMenuItem>
      <ContextMenuItem onSelect={onCloseOthers} disabled={tabCount <= 1}>
        {t('components.tab.bar.EditorFileTabContextMenu.closeOthers', 'Close Others')}
      </ContextMenuItem>
      <ContextMenuItem onSelect={onCloseAll}>
        {t('auto.components.tab.bar.EditorFileTabContextMenu.ba1369dd24', 'Close All Editor Tabs')}
        {closeAllShortcut ? <ContextMenuShortcut>{closeAllShortcut}</ContextMenuShortcut> : null}
      </ContextMenuItem>
      <CloseSplitPaneMenuItem menuKind="context" onCloseSplitPane={onCloseSplitPane} />
      <ContextMenuSeparator />
      <ContextMenuItem
        disabled={!canRename || isRenaming}
        onSelect={() => {
          skipMenuFocusRestoreRef.current = true
        }}
      >
        {t('auto.components.tab.bar.EditorFileTabContextMenu.68cc610e7f', 'Rename')}
        {renameShortcut ? <ContextMenuShortcut>{renameShortcut}</ContextMenuShortcut> : null}
      </ContextMenuItem>
      <ContextMenuItem onSelect={onTogglePin}>
        {isPinned
          ? t('auto.components.tab.bar.EditorFileTabContextMenu.8e9d603a09', 'Unpin Tab')
          : t('auto.components.tab.bar.EditorFileTabContextMenu.fdd29eb669', 'Pin Tab')}
      </ContextMenuItem>
      {canShowMarkdownPreview ? (
        <ContextMenuItem
          onSelect={() => {
            onActivate()
            onOpenMarkdownPreview(
              {
                filePath: file.filePath,
                relativePath: file.relativePath,
                worktreeId: file.worktreeId,
                runtimeEnvironmentId: file.runtimeEnvironmentId,
                language: resolvedLanguage
              },
              { sourceFileId: file.id }
            )
          }}
        >
          {t(
            'auto.components.tab.bar.EditorFileTabContextMenu.bfd5797ef4',
            'Open Markdown Preview'
          )}
        </ContextMenuItem>
      ) : null}
      {!isVirtualEditorFile(file) && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.attachAsContext', 'Attach as context')}
          </ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              {t('components.tab.bar.EditorFileTabContextMenu.copySubmenu', 'Copy')}
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-52">
              <ContextMenuItem
                onSelect={() => {
                  void window.api.ui.writeClipboardText(
                    formatClipboardFilePath(file.filePath, revealOwner)
                  )
                }}
              >
                {t('components.tab.bar.EditorFileTabContextMenu.copyAbsolutePath', 'Absolute path')}
              </ContextMenuItem>
              <ContextMenuItem
                onSelect={() => {
                  void window.api.ui.writeClipboardText(file.relativePath)
                }}
              >
                {t('components.tab.bar.EditorFileTabContextMenu.copyRelativePath', 'Relative path')}
              </ContextMenuItem>
              <ContextMenuItem
                onSelect={() => {
                  void window.api.ui.writeClipboardText(fileName)
                }}
              >
                {t('components.tab.bar.EditorFileTabContextMenu.copyFilename', 'Filename')}
              </ContextMenuItem>
              <ContextMenuItem disabled>
                {t('components.tab.bar.EditorFileTabContextMenu.copyFileContents', 'File contents')}
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <OpenInContextSubmenu
            path={file.filePath}
            workspaceId={file.worktreeId}
            owner={revealOwner}
          />
          <ContextMenuItem
            disabled={revealBlocked}
            onSelect={() => void revealInFileManager(file.filePath, revealOwner)}
          >
            {getRevealInFileManagerLabel(t)}
            {revealBlocked ? <LocalOnlyMenuHint /> : null}
          </ContextMenuItem>
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.showInFileTree', 'Show in file tree')}
          </ContextMenuItem>
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.findInFile', 'Find in file')}
          </ContextMenuItem>
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.reloadFile', 'Reload file')}
          </ContextMenuItem>
        </>
      )}
      <ContextMenuSeparator />
      <ContextMenuSub>
        <ContextMenuSubTrigger disabled>
          {t('components.tab.bar.EditorFileTabContextMenu.reorderSubmenu', 'Reorder')}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="w-52">
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.moveLeft', 'Move left')}
          </ContextMenuItem>
          <ContextMenuItem disabled>
            {t('components.tab.bar.EditorFileTabContextMenu.moveRight', 'Move right')}
          </ContextMenuItem>
        </ContextMenuSubContent>
      </ContextMenuSub>
      <CopyTabIdMenuItem
        menuKind="context"
        reference={{
          unifiedTabId,
          kind: 'editor',
          // Virtual tabs (check details, git graph) hold a synthetic id, not an on-disk path.
          filePath: isVirtualEditorFile(file)
            ? null
            : formatClipboardFilePath(file.filePath, revealOwner)
        }}
      />
      <ContextMenuSeparator />
      <TabWorkspaceLayoutMenuSection
        unifiedTabId={unifiedTabId}
        groupId={groupId}
        trailingSeparator={false}
      />
    </ContextMenuContent>
  )
}
