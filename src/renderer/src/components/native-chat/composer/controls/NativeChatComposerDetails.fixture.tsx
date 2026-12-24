import { defineFixture } from '../../../../component-fixtures/component-fixture'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import { getDefaultSettings } from '../../../../../../shared/orca-profiles/constants'
import { useAppStore } from '@/store'
import { nativeChatAppearanceStyle } from '../../appearance/native-chat-appearance-style'
import { NativeChatComposerField } from '../editor/NativeChatComposerField'
import { NativeChatComposerDetails } from './NativeChatComposerDetails'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'
import {
  claudeSnapshot,
  noopOption,
  sampleEntries
} from '../../session/options/controls/NativeChatHarnessSwitcher.fixture-shared'

const TAB = 'composer-details-tab'
const noop = () => {}
const ime = { isComposing: () => false, ownsKeyDown: () => false, reset: noop, setComposing: noop }

function ComposerHeaderShellPreview(): React.JSX.Element {
  return (
    <div
      data-native-chat-root=""
      className="native-chat-appearance flex h-56 flex-col justify-end bg-chat-canvas"
      style={nativeChatAppearanceStyle({})}
    >
      <p className="px-4 pb-2 text-sm text-chat-foreground">
        The onboarding checklist now opens on first launch.
      </p>
      <NativeChatComposerField
        draftScopeKey="fixture:composer-details"
        textareaRef={{ current: null }}
        draft=""
        disabled={false}
        hasPty
        canSend
        autocomplete={{ mode: 'none' }}
        mentionFiles={{ files: [], loading: false, failed: false }}
        activeSuggestion={0}
        notices={[]}
        imageAttachments={[]}
        sendButtonDisabled
        isWorking={false}
        hasDraft={false}
        attachDisabled={false}
        dictationDisabled={false}
        isDictating={false}
        isDictationHoldMode={false}
        imeEnterGesture={ime}
        onDraftChange={noop}
        onTextareaSelect={noop}
        onKeyDown={noop}
        onImeSettled={noop}
        onPaste={noop}
        pickerListboxId="fixture-composer-details-picker"
        onChoosePickerItem={noop}
        onRetrySkills={noop}
        onChooseMentionFile={noop}
        onRemoveImageAttachment={noop}
        onAttach={noop}
        onDictationToggle={noop}
        onDictationHoldStart={noop}
        onDictationHoldEnd={noop}
        onSend={noop}
        sessionOptionsSurface={{
          getSnapshot: () => claudeSnapshot,
          subscribe: () => () => {},
          setOption: noopOption,
          invokeAction: noopOption
        }}
        sessionOptionsSnapshot={claudeSnapshot}
        harnessSwitch={{
          activeAgent: 'claude',
          pendingSwitch: null,
          selectedAgent: 'claude',
          switching: false,
          entries: sampleEntries,
          switchTo: async () => true
        }}
        agent="claude"
        composerHeader={<NativeChatComposerWorkspace terminalTabId={TAB} />}
        workspaceFooter={<NativeChatComposerDetails />}
      />
    </div>
  )
}

function checkLayout(frame: HTMLElement): void {
  const field = frame.querySelector<HTMLElement>('[data-composer-field]')
  const shell = frame.querySelector<HTMLElement>('[data-native-chat-composer-shell]')
  const header = frame.querySelector<HTMLElement>('[data-native-chat-workspace-header]')
  const extras = frame.querySelector<HTMLElement>('[data-native-chat-composer-footer-extras]')
  if (!field || !shell || !header) {
    throw new Error('The composer header shell and workspace header must render')
  }
  if (extras && extras.getBoundingClientRect().height > 0) {
    throw new Error('The empty footer extras row must collapse to zero height')
  }
  const gap = field.getBoundingClientRect().bottom - shell.getBoundingClientRect().bottom
  if (Math.abs(gap - 16) > 1) {
    throw new Error(
      `No band may stay under the composer shell when footer extras are empty (gap ${gap}px)`
    )
  }
}

function detailsFixture(width: number, folder = false) {
  const repo: Repo = {
    id: 'composer-details',
    path: '/preview/my-app',
    displayName: 'my-app',
    badgeColor: '',
    addedAt: 1,
    kind: folder ? 'folder' : 'git',
    executionHostId: 'local'
  }
  const workspace: Worktree = {
    id: `${repo.id}::${repo.path}`,
    repoId: repo.id,
    hostId: 'local',
    instanceId: 'composer-details-instance',
    path: repo.path,
    displayName: folder ? 'my-app' : 'worktree',
    branch: folder ? '' : 'feat/onboarding',
    head: folder ? '' : 'a1b2c3d4e5f6',
    isBare: false,
    isMainWorktree: folder,
    comment: '',
    linkedIssue: null,
    linkedPR: null,
    linkedLinearIssue: null,
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 1
  }
  return defineFixture({
    width,
    store: {
      repos: [repo],
      worktreesByRepo: { [repo.id]: [workspace] },
      unifiedTabsByWorktree: {
        [workspace.id]: [
          {
            id: TAB,
            entityId: 'composer-details-session',
            contentType: 'agent-session',
            agentSessionAgent: 'codex',
            worktreeId: workspace.id,
            groupId: 'preview',
            executionHostId: 'local',
            label: 'Chat',
            customLabel: null,
            color: null,
            sortOrder: 0,
            createdAt: 1
          }
        ]
      }
    },
    setup: () => {
      useAppStore.setState((state) => ({
        settings: {
          ...getDefaultSettings('/home/fixture'),
          ...state.settings,
          machineName: 'Studio Mac'
        }
      }))
    },
    render: () => <ComposerHeaderShellPreview />,
    interact: async (frame) => {
      checkLayout(frame)
    }
  })
}

export const git260 = detailsFixture(260)
export const git320 = detailsFixture(320)
export const git390 = detailsFixture(390)
export const git640 = detailsFixture(640)
export const git720 = detailsFixture(720)
export const folder640 = detailsFixture(640, true)
