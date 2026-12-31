import React, { useCallback, useMemo } from 'react'
import { toast } from 'sonner'

import { hasBoundedCommentBodyText } from '@/lib/source-control/review/comments/comment-body-submit-state'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  jiraGetIssueForTarget,
  jiraUpdateIssueForTarget
} from '@/runtime/jira/runtime-jira-detail-client'
import type { JiraIssue, JiraMutationResult } from '../../../../../../shared/jira/jira-types'
import {
  getTaskSourceCacheScope,
  type TaskSourceContext
} from '../../../../../../shared/work-items/task-source-context'
import { translate } from '@/i18n/i18n'

import { JiraIssueMetadataBar, JiraIssueWorkspaceHeader } from './jira-issue-workspace-chrome'
import { JiraIssueCommentComposer, JiraIssueWorkspaceContent } from './jira-issue-workspace-content'
import { useJiraIssueWorkspaceActions } from './jira-issue-workspace-actions'
import { getJiraReadIdentity } from '@/store/slices/jira/jira-read-coordination'
import { defaultScopeHost } from '@/runtime/hosts/selection/default-creation-host'
import { taskSourceRuntimeTarget } from '@/lib/work-items/task-source-runtime-target'
import { getEnvironmentRuntimeContextKey } from '@/runtime/hosts/observations/provider-runtime-context'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { editedJiraIssueFields } from './jira-issue-workspace-hydration'
import { enqueueJiraIssueMutation, jiraIssueRequestScope } from './jira-issue-mutation-queue'
import { useJiraIssueMutationState } from './use-jira-issue-mutation-state'
import { useJiraIssueWorkspaceData } from './use-jira-issue-workspace-data'
import { useJiraIssueCommentSubmission } from './use-jira-issue-comment-submission'
import { appStoreActions } from '@/store/actions'
type JiraIssueWorkspaceProps = {
  issue: JiraIssue | null
  onUse: (issue: JiraIssue) => void
  onClose: () => void
  sourceContext?: TaskSourceContext | null
}

export default function JiraIssueWorkspace({
  issue,
  onUse,
  onClose,
  sourceContext
}: JiraIssueWorkspaceProps): React.JSX.Element {
  const settings = useAppStoreKey('settings')
  const owner = useMemo(
    () => (sourceContext ? taskSourceRuntimeTarget(sourceContext) : defaultScopeHost(settings)),
    [settings, sourceContext]
  )
  const runtimeContextKey = getEnvironmentRuntimeContextKey(runtimeTargetEnvironmentId(owner))
  const mutationContextKey = getJiraReadIdentity(settings, sourceContext).contextKey
  const patchJiraIssue = appStoreActions.patchJiraIssue
  const requestKey = jiraIssueRequestScope(issue, sourceContext, settings)
  const {
    comments,
    setComments,
    commentsLoading,
    commentsError,
    loadComments,
    transitions,
    transitionsLoading,
    transitionsError,
    loadTransitions,
    editedFieldsRef,
    fullIssue,
    issueLoading,
    labelsDraft,
    optimisticCommentsRef,
    pendingField,
    priorities,
    requestIdRef,
    commentDraft,
    commentSubmitting,
    setCommentDraft,
    setCommentSubmitting,
    setFullIssue,
    setLabelsDraft,
    setPendingField,
    setTitleDraft,
    titleDraft
  } = useJiraIssueWorkspaceData({ issue, owner, requestKey })
  const displayed = fullIssue ?? issue
  const siteId = displayed?.siteId ?? undefined
  const metadataKey = JSON.stringify([
    sourceContext ? getTaskSourceCacheScope(sourceContext) : owner,
    siteId,
    displayed?.key
  ])
  const handleSubmitComment = useJiraIssueCommentSubmission({
    commentDraft,
    commentSubmitting,
    displayed,
    optimisticCommentsRef,
    owner,
    requestIdRef,
    setCommentDraft,
    setCommentSubmitting,
    setComments
  })
  useJiraIssueMutationState({
    scope: requestKey,
    issue,
    displayed,
    editedFieldsRef,
    setFullIssue,
    setTitleDraft,
    setLabelsDraft,
    onStatusSettled: () => displayed && void loadTransitions(displayed, requestIdRef.current),
    onCommentsChanged: () => displayed && void loadComments(displayed, requestIdRef.current)
  })
  const mutateIssue = useCallback(
    async (
      field: string,
      updates: Parameters<typeof jiraUpdateIssueForTarget>[2],
      optimistic?: Partial<JiraIssue>
    ): Promise<JiraMutationResult> => {
      if (!displayed || pendingField || !requestKey) {
        return {
          ok: false,
          error: translate(
            'components.JiraIssueWorkspace.pendingChange',
            'Another issue change is in progress.'
          )
        }
      }
      setPendingField(field)
      const previous = displayed
      const requestId = requestIdRef.current
      for (const editable of optimistic ? editedJiraIssueFields(optimistic) : []) {
        editedFieldsRef.current.add(editable)
      }
      try {
        await enqueueJiraIssueMutation({
          scope: requestKey,
          previous,
          optimistic: optimistic ?? {},
          commentsChanged: Boolean(updates.transitionComment?.trim()),
          update: () => jiraUpdateIssueForTarget(owner, previous.key, updates, siteId),
          refresh: () => jiraGetIssueForTarget(owner, previous.key, previous.siteId),
          patchIssue: (patch) =>
            patchJiraIssue(previous.key, patch, {
              sourceContext,
              siteId: previous.siteId,
              contextKey: mutationContextKey
            })
        })
        return { ok: true }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : translate(
                'auto.components.JiraIssueWorkspace.ea21952aa3',
                'Failed to update Jira issue.'
              )
        if (field !== 'transition') {
          toast.error(message)
        }
        return { ok: false, error: message }
      } finally {
        if (requestId === requestIdRef.current) {
          setPendingField(null)
        }
      }
    },
    [
      displayed,
      editedFieldsRef,
      patchJiraIssue,
      pendingField,
      mutationContextKey,
      owner,
      requestIdRef,
      requestKey,
      setPendingField,
      siteId,
      sourceContext
    ]
  )
  const { handleSaveTitle, handleSaveLabels, actionItems } = useJiraIssueWorkspaceActions({
    displayed,
    titleDraft,
    labelsDraft,
    setTitleDraft,
    mutateIssue
  })

  return (
    <>
      {displayed ? (
        <div className="mx-auto flex h-full min-h-0 w-full max-w-[760px] flex-col overflow-hidden bg-background">
          <JiraIssueWorkspaceHeader
            displayed={displayed}
            issueLoading={issueLoading}
            onUse={onUse}
            onClose={onClose}
          />

          <JiraIssueMetadataBar
            key={metadataKey}
            displayed={displayed}
            pendingField={pendingField}
            transitions={transitions}
            transitionsLoading={transitionsLoading}
            transitionsError={transitionsError}
            reloadTransitions={() => void loadTransitions(displayed, requestIdRef.current)}
            priorities={priorities}
            sourceContext={sourceContext}
            owner={owner}
            runtimeContextKey={runtimeContextKey}
            mutateIssue={mutateIssue}
          />

          <JiraIssueWorkspaceContent
            displayed={displayed}
            imageTarget={owner}
            titleDraft={titleDraft}
            setTitleDraft={setTitleDraft}
            labelsDraft={labelsDraft}
            setLabelsDraft={setLabelsDraft}
            handleSaveTitle={handleSaveTitle}
            handleSaveLabels={handleSaveLabels}
            pendingField={pendingField}
            comments={comments}
            commentsError={commentsError}
            commentsLoading={commentsLoading}
            retryComments={() => void loadComments(displayed, requestIdRef.current)}
            onUse={onUse}
            actionItems={actionItems}
          />

          <JiraIssueCommentComposer
            commentDraft={commentDraft}
            setCommentDraft={setCommentDraft}
            commentSubmitting={commentSubmitting}
            canSubmitComment={hasBoundedCommentBodyText(commentDraft)}
            handleSubmitComment={() => void handleSubmitComment()}
          />
        </div>
      ) : null}
    </>
  )
}
