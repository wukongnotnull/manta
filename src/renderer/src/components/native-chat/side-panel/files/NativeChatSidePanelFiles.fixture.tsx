import { useState } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { makeFolderWorkspace } from '@/store/folder-workspaces/folder-workspace.test-fixture'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import { folderWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import { NativeChatSidePanelFiles } from './NativeChatSidePanelFiles'

const FIXTURE_FOLDER_ID = 'fixture-files-ws'
const FIXTURE_WORKTREE_ID = folderWorkspaceKey(FIXTURE_FOLDER_ID)
const FIXTURE_ROOT = '/Users/demo/workspace'

const DIR_ENTRIES: Record<string, { name: string; isDirectory: boolean; isSymlink: boolean }[]> = {
  [FIXTURE_ROOT]: [
    { name: '.agents', isDirectory: true, isSymlink: false },
    { name: '.github', isDirectory: true, isSymlink: false },
    { name: 'docs', isDirectory: true, isSymlink: false },
    { name: 'scripts', isDirectory: true, isSymlink: false },
    { name: '.gitignore', isDirectory: false, isSymlink: false },
    { name: 'LICENSE', isDirectory: false, isSymlink: false },
    { name: 'README.md', isDirectory: false, isSymlink: false }
  ],
  [`${FIXTURE_ROOT}/.github`]: [{ name: 'workflows', isDirectory: true, isSymlink: false }],
  [`${FIXTURE_ROOT}/.github/workflows`]: [
    { name: 'release.yml', isDirectory: false, isSymlink: false }
  ]
}

const SAMPLE_YAML = `name: Release
on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v4
      - run: pnpm build
`

function FilesTabHarness({
  initialPreviewPath = null,
  dockZone = 'side',
  expanded = true
}: {
  initialPreviewPath?: string | null
  dockZone?: 'left' | 'right' | 'side' | 'top' | 'bottom'
  expanded?: boolean
}): React.JSX.Element {
  const [previewPath, setPreviewPath] = useState<string | null>(initialPreviewPath)
  return (
    <div className="flex h-[520px] flex-col bg-chat-canvas">
      <NativeChatSidePanelFiles
        worktreeId={FIXTURE_WORKTREE_ID}
        previewPath={previewPath}
        dockZone={dockZone}
        expanded={expanded}
        onOpenFile={setPreviewPath}
      />
    </div>
  )
}

function setupFixtureFs(): void {
  window.api.fs.readDir = async ({ dirPath }) => DIR_ENTRIES[dirPath] ?? []
  window.api.fs.readFile = async () => ({
    content: SAMPLE_YAML,
    isBinary: false,
    isImage: false
  })
}

async function waitForSelector(
  root: ParentNode,
  selector: string,
  timeoutMs = 3000
): Promise<HTMLElement | null> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const found = root.querySelector<HTMLElement>(selector)
    if (found) {
      return found
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  return null
}

async function expandGithubWorkflows(frame: HTMLElement): Promise<void> {
  await waitForSelector(frame, '[role="treeitem"]')
  const githubBtn = Array.from(frame.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')).find(
    (el) => el.textContent?.trim() === '.github'
  )
  githubBtn?.click()
  await waitForSelector(frame, '[title="workflows"]')
  const workflowsBtn = frame.querySelector<HTMLButtonElement>('[title="workflows"]')
  workflowsBtn?.click()
  await waitForSelector(frame, '[title="release.yml"]')
}

const baseStore = (overrides?: Partial<GlobalSettings>) => ({
  folderWorkspaces: [
    makeFolderWorkspace({
      id: FIXTURE_FOLDER_ID,
      folderPath: FIXTURE_ROOT,
      executionHostId: 'local'
    })
  ],
  settings: {
    ...getDefaultSettings('/tmp'),
    uiLanguage: 'en' as const,
    editorWordWrap: true,
    editorAutoSave: true,
    editorTabSize: 4 as const,
    sidePanelFileTreePosition: 'left' as const,
    ...overrides
  }
})

export const emptyWithLeftTree = defineFixture({
  width: 780,
  store: baseStore({ sidePanelFileTreePosition: 'left' }),
  setup: setupFixtureFs,
  render: () => <FilesTabHarness />,
  interact: async (frame) => {
    await expandGithubWorkflows(frame)
  }
})

export const moreMenuOpen = defineFixture({
  width: 780,
  store: baseStore({ sidePanelFileTreePosition: 'left' }),
  setup: setupFixtureFs,
  render: () => <FilesTabHarness />,
  interact: async (frame) => {
    await expandGithubWorkflows(frame)
    frame
      .querySelector<HTMLButtonElement>('[data-side-panel-files-actions-trigger]')
      ?.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })
      )
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
})

export const openCodeFileRightTree = defineFixture({
  width: 780,
  store: baseStore({ sidePanelFileTreePosition: 'right' }),
  setup: setupFixtureFs,
  render: () => (
    <FilesTabHarness
      initialPreviewPath={`${FIXTURE_ROOT}/.github/workflows/release.yml`}
      dockZone="side"
      expanded={false}
    />
  ),
  interact: async (frame) => {
    await expandGithubWorkflows(frame)
  }
})

export const rowContextMenuOpen = defineFixture({
  width: 780,
  store: baseStore({ sidePanelFileTreePosition: 'left', uiLanguage: 'zh' }),
  setup: setupFixtureFs,
  render: () => <FilesTabHarness />,
  interact: async (frame) => {
    await waitForSelector(frame, '[title="README.md"]')
    const row = frame.querySelector<HTMLButtonElement>('[title="README.md"]')
    const rect = row?.getBoundingClientRect()
    row?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: rect ? rect.left + 80 : 120,
        clientY: rect ? rect.top + 14 : 200
      })
    )
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
})
