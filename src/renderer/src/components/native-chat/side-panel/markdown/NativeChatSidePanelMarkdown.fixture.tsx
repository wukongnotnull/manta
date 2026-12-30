import { useRef, useState } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'
import { folderWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import { NativeChatSidePanelFileTree } from '../files/NativeChatSidePanelFileTree'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor,
  type SidePanelMarkdownViewMode
} from './NativeChatSidePanelMarkdownEditor'
import { NativeChatSidePanelMarkdownToolbar } from './NativeChatSidePanelMarkdownToolbar'
import { SidePanelMarkdownActionsMenu } from './SidePanelMarkdownActionsMenu'

const FIXTURE_FOLDER_ID = 'fixture-md-ws'
const FIXTURE_WORKTREE_ID = folderWorkspaceKey(FIXTURE_FOLDER_ID)
const FIXTURE_ROOT = '/Users/demo/workspace'
const FIXTURE_SELECTED_FILE = `${FIXTURE_ROOT}/untitled-5.md`

const FIXTURE_TREE_ENTRIES = [
  { name: 'docs', isDirectory: true, isSymlink: false },
  { name: 'src', isDirectory: true, isSymlink: false },
  { name: 'README.md', isDirectory: false, isSymlink: false },
  { name: 'package.json', isDirectory: false, isSymlink: false },
  { name: 'untitled-5.md', isDirectory: false, isSymlink: false }
]

const SAMPLE_MARKDOWN = `# Product Architecture

Overview of the session side panel Markdown editor.

## Table of Contents

Headings automatically populate the left outline panel and scroll the document into view.

### Docked mode

Panels wider than 560px dock the outline beside the editor with a resize handle.

### Overlay mode

Narrow panels slide the outline over the editor without squeezing prose lines.

## Next Steps

- Verify heading navigation
- Verify source-mode disabled state
`

function MarkdownWithTocHarness({
  initialOpen = true,
  initialViewMode = 'rich',
  initialShowFileTree = false
}: {
  initialOpen?: boolean
  initialViewMode?: SidePanelMarkdownViewMode
  initialShowFileTree?: boolean
}): React.JSX.Element {
  const [content, setContent] = useState(SAMPLE_MARKDOWN)
  const [viewMode, setViewMode] = useState<SidePanelMarkdownViewMode>(initialViewMode)
  const [showToc, setShowToc] = useState(initialOpen)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const [showFileTree, setShowFileTree] = useState(initialShowFileTree)
  const [collapseKey, setCollapseKey] = useState(0)
  const [expandedFolderCount, setExpandedFolderCount] = useState(0)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const tocDisabled = !isSidePanelMarkdownTocSupported(content, viewMode)
  const canCollapseAll = showFileTree && expandedFolderCount > 0

  return (
    <div ref={panelRef} className="flex h-[460px] flex-col bg-chat-canvas">
      <NativeChatSidePanelMarkdownToolbar
        title="untitled-5.md"
        relativeDir=""
        activeWorkspaceFilePath={null}
        hasWorkspace
        isFileBacked
        isDirty={false}
        saving={false}
        justSaved={false}
        creating={false}
        copied={false}
        viewMode={viewMode}
        showTableOfContents={showToc}
        isTableOfContentsDisabled={tocDisabled}
        showFileTree={showFileTree}
        canCollapseAllFolders={canCollapseAll}
        workspaceDocs={[]}
        onViewModeChange={setViewMode}
        onToggleTableOfContents={() => setShowToc((open) => !open)}
        onToggleFileTree={() => setShowFileTree((open) => !open)}
        onCollapseAllFolders={() => setCollapseKey((count) => count + 1)}
        onSave={() => {}}
        onCopy={() => {}}
        onNewDocument={() => {}}
        onOpenLocalFile={() => {}}
        onShowAllDocuments={() => {}}
        onOpenWorkspaceDoc={() => {}}
        actionsMenu={
          <SidePanelMarkdownActionsMenu
            file={{
              kind: 'local',
              filePath: '/Users/demo/workspace/untitled-5.md',
              relativePath: 'untitled-5.md'
            }}
            exportRootRef={panelRef}
            exportFilePath="/Users/demo/workspace/untitled-5.md"
            canExportMarkdownToPdf={!tocDisabled}
            canShowFrontmatterToggle={false}
            frontmatterVisible={showFrontmatter}
            onToggleFrontmatter={() => setShowFrontmatter((open) => !open)}
            hasWorkspace
            treeVisible={showFileTree}
            canCollapseAll={canCollapseAll}
            onToggleTree={() => setShowFileTree((open) => !open)}
            onCollapseAll={() => setCollapseKey((count) => count + 1)}
            tocVisible={showToc}
            tocDisabled={tocDisabled}
            onToggleToc={() => setShowToc((open) => !open)}
          />
        }
      />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <NativeChatSidePanelMarkdownEditor
            fileId="fixture:side-panel-markdown"
            viewStateId="fixture:side-panel-markdown"
            filePath="untitled-5.md"
            worktreeId={FLOATING_TERMINAL_WORKTREE_ID}
            runtimeEnvironmentId={null}
            content={content}
            isDirty={false}
            viewMode={viewMode}
            showTableOfContents={showToc && !tocDisabled}
            fileTreeVisible={showFileTree}
            fileTreeSide="right"
            onCloseTableOfContents={() => setShowToc(false)}
            showFrontmatter={showFrontmatter}
            onContentChange={setContent}
            onDirtyStateHint={() => {}}
            onSave={() => {}}
          />
        </div>
        {showFileTree ? (
          <NativeChatSidePanelFileTree
            worktreeId={FIXTURE_WORKTREE_ID}
            root={FIXTURE_ROOT}
            selectedPath={FIXTURE_SELECTED_FILE}
            collapseKey={collapseKey}
            onExpandedCountChange={setExpandedFolderCount}
            onOpenFile={() => {}}
          />
        ) : null}
      </div>
    </div>
  )
}

async function waitForRichEditor(frame: HTMLElement): Promise<void> {
  const deadline = Date.now() + 3000
  while (Date.now() < deadline) {
    if (frame.querySelector('.rich-markdown-editor')) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

async function waitForFileTree(frame: HTMLElement): Promise<void> {
  const deadline = Date.now() + 3000
  while (Date.now() < deadline) {
    if (frame.querySelector('[role="treeitem"]')) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

export const wideWithToc = defineFixture({
  width: 720,
  render: () => <MarkdownWithTocHarness initialOpen />,
  interact: waitForRichEditor
})

export const wideWithRightToc = defineFixture({
  width: 720,
  store: {
    settings: {
      ...getDefaultSettings('/tmp'),
      uiLanguage: 'en' as const,
      markdownTocPosition: 'right' as const
    }
  },
  render: () => <MarkdownWithTocHarness initialOpen />,
  interact: waitForRichEditor
})

export const wideWithFileTree = defineFixture({
  width: 720,
  store: {
    folderWorkspaces: [
      makeFolderWorkspace({
        id: FIXTURE_FOLDER_ID,
        folderPath: FIXTURE_ROOT
      })
    ]
  },
  setup: () => {
    window.api.fs.readDir = async () => FIXTURE_TREE_ENTRIES
  },
  render: () => <MarkdownWithTocHarness initialOpen={false} initialShowFileTree />,
  interact: async (frame) => {
    await waitForRichEditor(frame)
    await waitForFileTree(frame)
  }
})

export const narrowOverlayToc = defineFixture({
  width: 460,
  render: () => <MarkdownWithTocHarness initialOpen />,
  interact: waitForRichEditor
})

export const sourceModeDisabledToc = defineFixture({
  width: 640,
  render: () => <MarkdownWithTocHarness initialOpen initialViewMode="source" />
})

export const moreActionsMenuOpen = defineFixture({
  width: 520,
  render: () => <MarkdownWithTocHarness initialOpen={false} />,
  interact: async (frame) => {
    await waitForRichEditor(frame)
    frame
      .querySelector<HTMLButtonElement>('[data-editor-actions-trigger]')
      ?.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })
      )
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
})
