import { useRef, useState } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../../../shared/workspace/identity/floating-workspace-id'
import {
  isSidePanelMarkdownTocSupported,
  NativeChatSidePanelMarkdownEditor,
  type SidePanelMarkdownViewMode
} from './NativeChatSidePanelMarkdownEditor'
import { NativeChatSidePanelMarkdownToolbar } from './NativeChatSidePanelMarkdownToolbar'
import { SidePanelMarkdownActionsMenu } from './SidePanelMarkdownActionsMenu'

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
  initialViewMode = 'rich'
}: {
  initialOpen?: boolean
  initialViewMode?: SidePanelMarkdownViewMode
}): React.JSX.Element {
  const [content, setContent] = useState(SAMPLE_MARKDOWN)
  const [viewMode, setViewMode] = useState<SidePanelMarkdownViewMode>(initialViewMode)
  const [showToc, setShowToc] = useState(initialOpen)
  const [showFrontmatter, setShowFrontmatter] = useState(true)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const tocDisabled = !isSidePanelMarkdownTocSupported(content, viewMode)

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
        workspaceDocs={[]}
        onViewModeChange={setViewMode}
        onToggleTableOfContents={() => setShowToc((open) => !open)}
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
          />
        }
      />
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
        onCloseTableOfContents={() => setShowToc(false)}
        showFrontmatter={showFrontmatter}
        onContentChange={setContent}
        onDirtyStateHint={() => {}}
        onSave={() => {}}
      />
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

export const wideWithToc = defineFixture({
  width: 720,
  render: () => <MarkdownWithTocHarness initialOpen />,
  interact: waitForRichEditor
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
