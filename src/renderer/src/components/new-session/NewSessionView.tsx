import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FolderPlus, Spinner as Loader2, SidebarSimple as PanelRight } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { useAppStoreEntry, useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { SessionPreflightNotice } from '../onboarding/landing/SessionPreflightNotice'
import { parseExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PaneCard } from '@/components/tab-group/panel/PaneCard'
import {
  normalizeSyntaxColorScheme,
  SyntaxColorSchemeContext
} from '@/lib/syntax-highlighting/syntax-color-scheme'
import { shouldPreserveEditableFocus } from '@/lib/text-input/focus/editable-focus-preservation'
import { HostedAddRepoDialog } from '@/components/new-workspace/composer/composer-lazy-dialogs'
import { useComposerHostedAddProject } from '@/components/new-workspace/project-selection/use-composer-hosted-add-project'
import type { AddProjectMenuAction } from '@/components/sidebar/project-admission/dialog/add-repo-dialog-types'
import { launchAddProjectMenuAction } from '@/components/sidebar/project-admission/menu/launch-add-project-menu-action'
import {
  AddRemoteHostDialog,
  type AddRemoteHostMode
} from '@/components/sidebar/host-admission/ssh/AddRemoteHostDialog'
import { NativeChatComposer } from '@/components/native-chat/composer/NativeChatComposer'
import type { NativeChatComposerHandle } from '@/components/native-chat/composer/native-chat-composer-types'
import type { NativeChatStructuredComposerTransport } from '@/components/native-chat/composer/submit/native-chat-structured-composer-transport'
import { useNativeChatComposerError } from '@/components/native-chat/composer/controls/use-native-chat-composer-notice'
import type { NativeChatComposerNotice } from '@/components/native-chat/composer/controls/native-chat-composer-notice'
import { NativeChatPaneFileDropSurface } from '@/components/native-chat/attachments/intake/NativeChatPaneFileDropSurface'
import { NATIVE_CHAT_APPEARANCE_ROOT_CLASS } from '@/components/native-chat/appearance/native-chat-appearance-style'
import { useNativeChatStoreAppearanceStyle } from '@/components/native-chat/appearance/use-native-chat-store-appearance-style'
import { ChatDockSurface } from '@/components/native-chat/dock-zones/ChatDockSurface'
import { isDockOnScreen } from '@/components/native-chat/dock-zones/chat-dock-layout-state'
import { appStoreActions } from '@/store/actions'
import { ChatHeaderSidebarSpacer } from '@/components/native-chat/dock-zones/chat-dock-leading-corner'
import { NEW_SESSION_DRAFT_SCOPE_KEY, setNewSessionDraftProject } from './new-session-draft-store'
import { NewSessionSelectorBar } from './NewSessionSelectorBar'
import { useNewSessionComposerOptions } from './use-new-session-composer-options'
import { useNewSessionViewState } from './use-new-session-view-state'
import { submitNewSessionDraft } from './submit-new-session-draft'
import { resolveEffectiveAgentSurface } from '@/lib/agent-session/launch/native-chat-provider-choice'

async function runWithSubmittingFlag(
  setSubmitting: (next: boolean) => void,
  task: () => Promise<boolean>
): Promise<boolean> {
  setSubmitting(true)
  try {
    return await task()
  } finally {
    setSubmitting(false)
  }
}

const NO_COMMAND_CAUSES = {
  working: false,
  prompt: false,
  background: false,
  sending: false,
  retry: false
} as const

export default function NewSessionView({
  reserveCollapsedSidebarHeaderSpace
}: {
  reserveCollapsedSidebarHeaderSpace?: boolean
} = {}): React.JSX.Element {
  const t = useTranslate()
  const appearanceStyle = useNativeChatStoreAppearanceStyle()
  const syntaxColorScheme = normalizeSyntaxColorScheme(appearanceStyle.colorScheme)
  const sidebarOpen = useAppStoreKey('sidebarOpen')
  const reserveHeaderSpace = reserveCollapsedSidebarHeaderSpace ?? !sidebarOpen
  const composerRef = useRef<NativeChatComposerHandle>(null)
  const { composerError, reportComposerError } = useNativeChatComposerError(NO_COMMAND_CAUSES)
  const [submitting, setSubmitting] = useState(false)
  const [addRemoteHostMode, setAddRemoteHostMode] = useState<AddRemoteHostMode | null>(null)

  const viewState = useNewSessionViewState()
  const {
    projectLocked,
    selection,
    hostOptions,
    hostConnected,
    connectingHostId,
    projectOptions,
    selectedProjectOption,
    repoWorktrees,
    repoHasNoCommits,
    targetWorktree,
    contextWorktreeId,
    runtimeEnvironmentId
  } = viewState

  const composerOptions = useNewSessionComposerOptions({
    hostId: selection.hostId,
    worktreeId: contextWorktreeId,
    selectedAgent: selection.agent,
    selectedOptions: selection.options,
    selectedModelLabel: selection.modelLabel,
    hostConnected
  })

  // The launch uses the draft's terminal override or falls back to the default surface setting;
  // the Send button's icon previews that same destination.
  const settingsDefaultSurface = useAppStoreKey('settings', (settings) =>
    resolveEffectiveAgentSurface(settings)
  )
  const sendSurface =
    selection.launchSurface !== 'default' ? selection.launchSurface : settingsDefaultSurface

  const selectAddedProjectRepo = useCallback((repoId: string): void => {
    const addedRepo = useAppStore.getState().repos.find((candidate) => candidate.id === repoId)
    if (addedRepo) {
      setNewSessionDraftProject({ kind: 'repo', repoId: addedRepo.id })
    }
  }, [])
  const selectAddedProjectGroup = useCallback((): boolean => false, [])
  const {
    addProjectMounted,
    addProjectController,
    handleOpenAddProject,
    handleOpenAddProjectEntryRequest
  } = useComposerHostedAddProject({
    defaultHostId: selection.hostId,
    selectAddedProjectRepo,
    selectAddedProjectGroup
  })

  const handleAddProjectAction = useCallback(
    (action: AddProjectMenuAction): void => {
      if (action === 'browse' && parseExecutionHostId(selection.hostId)?.kind === 'ssh') {
        handleOpenAddProject()
        return
      }
      void launchAddProjectMenuAction({
        action,
        hostId: selection.hostId,
        onOpenEntryRequest: handleOpenAddProjectEntryRequest
      }).catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : String(error))
      })
    },
    [handleOpenAddProject, handleOpenAddProjectEntryRequest, selection.hostId]
  )

  const sendBlockedReason = useMemo(() => {
    if (submitting) {
      return t('components.newSession.submit.starting', 'Starting session…')
    }
    if (!hostConnected) {
      return t(
        'components.newSession.submit.hostDisconnected',
        'Connect to the selected host before sending'
      )
    }
    if (!selectedProjectOption) {
      return t(
        'components.newSession.submit.projectRequired',
        'Select or add a project before sending'
      )
    }
    return undefined
  }, [hostConnected, selectedProjectOption, submitting, t])

  const transport = useMemo((): NativeChatStructuredComposerTransport => {
    return {
      capturePresentation: () => () => true,
      dispatchCommand: async () => ({ handled: false, accepted: false, error: null }),
      send: async (text, attachments, request) => {
        if (!selectedProjectOption || !hostConnected || submitting) {
          return false
        }
        return runWithSubmittingFlag(setSubmitting, () =>
          submitNewSessionDraft({
            rawText: text,
            attachments,
            requestSkills: request?.skills,
            hostId: selection.hostId,
            projectOption: selectedProjectOption,
            worktreeMode: selection.worktreeMode,
            baseBranch: selection.baseBranch,
            launchSurface: selection.launchSurface,
            agent: composerOptions.agent,
            selectedOptions: composerOptions.selectedOptions,
            selectedModelLabel: composerOptions.selectedModelLabel,
            sessionOptionsSnapshot: composerOptions.snapshot
          })
        )
      },
      ...(sendBlockedReason ? { sendBlockedReason } : {}),
      optionsSurface: composerOptions.surface,
      optionSnapshot: composerOptions.snapshot,
      harnessSwitch: composerOptions.harnessSwitch,
      ...(contextWorktreeId ? { worktreeId: contextWorktreeId } : {}),
      attachmentStagingScope: NEW_SESSION_DRAFT_SCOPE_KEY,
      onError: reportComposerError,
      runtime: selection.hostId === 'local' ? 'local' : 'remote',
      sessionId: NEW_SESSION_DRAFT_SCOPE_KEY,
      runtimeEnvironmentId
    }
  }, [
    composerOptions,
    contextWorktreeId,
    hostConnected,
    reportComposerError,
    runtimeEnvironmentId,
    selectedProjectOption,
    selection.baseBranch,
    selection.hostId,
    selection.launchSurface,
    selection.worktreeMode,
    sendBlockedReason,
    submitting
  ])

  const notices = useMemo(
    (): NativeChatComposerNotice[] =>
      composerError ? [{ key: 'composer-error', kind: 'error', ...composerError }] : [],
    [composerError]
  )

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!shouldPreserveEditableFocus(document.activeElement)) {
        composerRef.current?.focus()
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [selection.launchSurface])

  const selectorBar = (
    <NewSessionSelectorBar
      hosts={hostOptions}
      selectedHostId={selection.hostId}
      projects={projectOptions}
      selectedProjectOption={selectedProjectOption}
      selectedProject={selection.project}
      worktrees={repoWorktrees}
      repoHasNoCommits={repoHasNoCommits}
      targetWorktree={targetWorktree}
      worktreeMode={selection.worktreeMode}
      baseBranch={selection.baseBranch}
      projectLocked={projectLocked}
      connectingHostId={connectingHostId}
      onSelectHost={viewState.handleSelectHost}
      onConnectHost={(host) => void viewState.handleConnectHost(host)}
      onAddRemoteHost={() => setAddRemoteHostMode('ssh')}
      onSelectProject={viewState.handleSelectProject}
      onAddProjectAction={handleAddProjectAction}
      onSelectWorktreeMode={viewState.handleSelectWorktreeMode}
      onSelectBaseBranch={viewState.handleSelectBaseBranch}
    />
  )

  const selectedHostOption = useMemo(
    () => hostOptions.find((host) => host.hostId === selection.hostId) ?? null,
    [hostOptions, selection.hostId]
  )
  const isSelectedHostConnecting =
    selectedHostOption !== null &&
    (selectedHostOption.isConnecting || connectingHostId === selectedHostOption.hostId)
  const draftDockSessionKey = 'new-session'
  const dockLayout = useAppStoreEntry('chatDockLayoutBySessionId', draftDockSessionKey)
  const dockToggleShown = !isDockOnScreen(dockLayout)
  const sidePanelLabel = t('components.native-chat.sidePanel.toggle', 'Side panel')

  return (
    <div data-new-session-view="" className="absolute inset-0 flex min-h-0 flex-col bg-shell-frame">
      <PaneCard>
        <NativeChatPaneFileDropSurface className="relative flex min-h-0 w-full flex-1 flex-col">
          <div
            data-native-chat-root="true"
            className={cn(
              NATIVE_CHAT_APPEARANCE_ROOT_CLASS,
              appearanceStyle.colorScheme === 'dark'
                ? 'nc-d'
                : appearanceStyle.colorScheme === 'light'
                  ? 'nc-l'
                  : undefined,
              'flex min-h-0 w-full flex-1 flex-col bg-chat-pane [container-type:size]'
            )}
            style={appearanceStyle}
            data-native-chat-scheme={appearanceStyle.colorScheme}
          >
            <SyntaxColorSchemeContext.Provider value={syntaxColorScheme}>
              <ChatDockSurface
                sessionKey={draftDockSessionKey}
                worktreeId={contextWorktreeId ?? null}
                reserveCollapsedSidebarHeaderSpace={reserveHeaderSpace}
              >
                <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
                  <div
                    data-pane-window-header=""
                    className="relative z-20 flex h-[var(--orca-pane-title-height)] shrink-0 items-center border-b border-transparent pr-2.5 pl-2"
                  >
                    <ChatHeaderSidebarSpacer reserve={reserveHeaderSpace} />
                    {dockToggleShown ? (
                      <div className="ml-auto flex shrink-0 items-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="chat-tool"
                              size="icon-sm"
                              aria-label={sidePanelLabel}
                              aria-pressed={false}
                              onClick={() =>
                                appStoreActions.setChatDockVisible(draftDockSessionKey, true)
                              }
                            >
                              <PanelRight className="size-4 -scale-x-100" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" sideOffset={4}>
                            {sidePanelLabel}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    ) : null}
                  </div>
                  <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col items-center justify-center-safe overflow-y-auto px-3 pt-3 pb-[calc(var(--orca-pane-title-height)+var(--spacing)*3)] sm:px-6">
                    <div className="w-full max-w-[680px] shrink-0">
                      <div className="mb-5 text-center">
                        <h1 className="font-prose text-[38px] leading-[1.2] font-normal text-balance text-chat-foreground-strong">
                          {t('components.newSession.heading', 'What’s up next?')}
                        </h1>
                        {!hostConnected && selectedHostOption ? (
                          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-chat-foreground-faint">
                            <span>
                              {t(
                                'components.newSession.submit.hostDisconnected',
                                'Connect to the selected host before sending'
                              )}
                            </span>
                            {selectedHostOption.connectAction ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                disabled={isSelectedHostConnecting}
                                onClick={() => void viewState.handleConnectHost(selectedHostOption)}
                              >
                                {isSelectedHostConnecting ? (
                                  <>
                                    <Loader2 className="size-3 animate-spin" aria-hidden />
                                    <span>
                                      {t('components.newSession.host.connecting', 'Connecting…')}
                                    </span>
                                  </>
                                ) : (
                                  <span>{t('components.newSession.host.connect', 'Connect')}</span>
                                )}
                              </Button>
                            ) : null}
                          </div>
                        ) : projectOptions.length === 0 && hostConnected && !projectLocked ? (
                          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-chat-foreground-faint">
                            <span>
                              {t(
                                'components.newSession.emptyHostPrompt',
                                'Add a project on this host to start chatting.'
                              )}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={handleOpenAddProject}
                            >
                              <FolderPlus className="size-3" aria-hidden />
                              <span>
                                {t('components.newSession.project.newProject', 'New project')}
                              </span>
                            </Button>
                          </div>
                        ) : null}
                      </div>
                      <NativeChatComposer
                        ref={composerRef}
                        terminalTabId={NEW_SESSION_DRAFT_SCOPE_KEY}
                        paneKey={NEW_SESSION_DRAFT_SCOPE_KEY}
                        draftScopeKey={NEW_SESSION_DRAFT_SCOPE_KEY}
                        targetPtyId={null}
                        agent={composerOptions.agent}
                        canSend={!submitting}
                        structuredTransport={transport}
                        notices={notices}
                        composerHeader={selectorBar}
                        hideWorkspaceFooter
                        sendSurface={sendSurface}
                      />
                      {hostConnected && <SessionPreflightNotice hostId={selection.hostId} />}
                    </div>
                  </div>
                </div>
              </ChatDockSurface>
            </SyntaxColorSchemeContext.Provider>
          </div>
        </NativeChatPaneFileDropSurface>
      </PaneCard>

      {addProjectMounted ? (
        <Suspense fallback={null}>
          <HostedAddRepoDialog hosted={addProjectController} />
        </Suspense>
      ) : null}

      <AddRemoteHostDialog
        mode={addRemoteHostMode}
        onOpenChange={(nextMode) => setAddRemoteHostMode(nextMode)}
      />
    </div>
  )
}
