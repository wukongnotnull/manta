import { useEffect, useEffectEvent, useState } from 'react'
import { Warning as AlertTriangle, ArrowSquareOut as ExternalLink, X } from '@phosphor-icons/react'
import { pageViewKeys, selectPageView } from '@/lib/workspace/visible-app-view'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import {
  parseRoutableExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../../shared/repository/repo-types'
import {
  dismissPreflightIssue,
  githubProjectKeys,
  isPreflightIssueDismissed
} from './landing-preflight-dismissal'
import { useTranslate } from '@/i18n/use-translate'
import type { PreflightIssue } from './landing-preflight-issues'
import { useLandingPreflightRuntime } from './landing-preflight-runtime'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'

export function SessionPreflightNotice({
  hostId
}: {
  hostId: ExecutionHostId
}): React.JSX.Element | null {
  const emptyWorkspace = useAppStoreFields(pageViewKeys, selectPageView) === 'terminal'
  const host = parseRoutableExecutionHostId(hostId)
  return emptyWorkspace && host && host.kind !== 'ssh' ? (
    <HostPreflightNotice environmentId={host.kind === 'runtime' ? host.environmentId : null} />
  ) : null
}

function HostPreflightNotice({
  environmentId
}: {
  environmentId: string | null
}): React.JSX.Element | null {
  const repos = useAppStoreKey('repos')
  const { preflightIssues } = useLandingPreflightRuntime(environmentId)
  const matchesHost = useAppStoreKey(
    'preflightStatusHost',
    (host) => host !== null && runtimeTargetEnvironmentId(host.target) === environmentId
  )
  return matchesHost && preflightIssues.length ? (
    <PreflightBanner issues={preflightIssues} repos={repos} />
  ) : null
}

function dismissedPreflightIssueIds(issues: PreflightIssue[], repos: readonly Repo[]): Set<string> {
  return new Set(
    issues
      .filter((issue) => issue.dismissible && isPreflightIssueDismissed(issue.id, repos))
      .map((issue) => issue.id)
  )
}

function PreflightBanner({
  issues,
  repos
}: {
  issues: PreflightIssue[]
  repos: readonly Repo[]
}): React.JSX.Element | null {
  const t = useTranslate()
  // Recheck dismissals when the GitHub project set changes so expired nudges can reappear.
  const githubKey = githubProjectKeys(repos).join('|')
  const [dismissed, setDismissed] = useState<Set<string>>(() =>
    dismissedPreflightIssueIds(issues, repos)
  )

  // Reseed only when GitHub projects change; issues identity is stable and would reset transient dismissals each render.
  const reseedDismissed = useEffectEvent(() =>
    setDismissed(dismissedPreflightIssueIds(issues, repos))
  )
  useEffect(() => {
    reseedDismissed()
  }, [githubKey])

  const visibleIssues = issues.filter((issue) => !dismissed.has(issue.id))
  if (visibleIssues.length === 0) {
    return null
  }

  const dismiss = (issue: PreflightIssue): void => {
    dismissPreflightIssue(issue.id, repos)
    setDismissed((prev) => new Set(prev).add(issue.id))
  }

  return (
    // Keep setup nudges narrow and muted; the styleguide reserves warning/error framing for actual problems.
    <div className="mx-auto mt-4 w-full max-w-sm space-y-2 rounded-xl border border-border bg-card p-4 text-card-foreground">
      {visibleIssues.map((issue) => (
        <div
          key={issue.id}
          className="flex items-start gap-3 rounded-md px-1 py-1.5 first:pt-0 last:pb-0"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-warning-text" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-footnote font-medium leading-snug">{issue.title}</p>
            <p className="text-xs leading-snug text-muted-foreground">{issue.description}</p>
            <button
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline cursor-pointer"
              onClick={(event) => openAppHttpLink(issue.fixUrl, { event })}
            >
              {issue.fixLabel}
              <ExternalLink className="size-3" />
            </button>
          </div>
          {issue.dismissible && (
            <button
              className="-mr-1 -mt-0.5 shrink-0 rounded p-1 text-muted-foreground/70 transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
              onClick={() => dismiss(issue)}
              aria-label={t('auto.components.Landing.preflightDismiss', 'Dismiss')}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
