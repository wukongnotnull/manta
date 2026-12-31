import React from 'react'
import {
  GitFork,
  GithubLogo as Github,
  GitlabLogo as Gitlab,
  Globe,
  Gear as Settings
} from '@phosphor-icons/react'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type { Repo } from '../../../../../shared/repository/repo-types'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import { buildGitHubRepoUrl } from '../../../../../shared/github/repositories/links'
import { RepositoryIconPicker } from '../../settings/repository/identity/RepositoryIconPicker'
import { RepoMarkTile, useRepoMarkAppearance } from '../RepoMark'
import { getProjectRemoteDisplay, type ProjectRemoteDisplay } from './project-remote-display'
import { appStoreActions } from '@/store/actions'
import { openProjectSettings } from '../open-project-settings'

const REMOTE_ICONS = { github: Github, gitlab: Gitlab, other: Globe } as const

function ExternalLinkLine({
  url,
  label,
  icon: Icon,
  title,
  children
}: {
  url: string | null
  label: string
  icon: React.ComponentType<{ className?: string }>
  title?: string
  children: React.ReactNode
}): React.JSX.Element {
  const content = (
    <>
      <Icon className="size-3 shrink-0" />
      <span className="min-w-0 truncate">{children}</span>
    </>
  )
  if (!url) {
    return (
      <div className="flex min-w-0 items-center gap-1 text-muted-foreground" title={title}>
        {content}
      </div>
    )
  }
  // Reads as a plain link; it opens in the system browser rather than navigating Orca.
  return (
    <a
      href={url}
      onClick={(event) => {
        event.preventDefault()
        openAppHttpLink(url, { event, destination: 'system' })
      }}
      aria-label={label}
      className="flex w-fit max-w-full min-w-0 items-center gap-1 rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:shadow-control-focus"
    >
      {content}
    </a>
  )
}

/** Ellipsizes the owner before the repo name, so `/repo` stays readable next to a long owner. */
function RemoteSlug({ slug }: { slug: string }): React.JSX.Element {
  const slash = slug.lastIndexOf('/')
  if (slash <= 0) {
    return <>{slug}</>
  }
  return (
    <span className="flex min-w-0">
      <span className="min-w-0 truncate">{slug.slice(0, slash)}</span>
      <span className="max-w-[calc(100%-4ch)] shrink-0 truncate">{slug.slice(slash)}</span>
    </span>
  )
}

function RemoteLines({
  repo,
  remote
}: {
  repo: Repo
  remote: ProjectRemoteDisplay | null
}): React.JSX.Element {
  const t = useTranslate()
  const upstream = repo.upstream
  const upstreamSlug = upstream ? `${upstream.owner}/${upstream.repo}` : null
  return (
    <>
      {remote ? (
        <ExternalLinkLine
          url={remote.webUrl}
          icon={REMOTE_ICONS[remote.provider]}
          title={remote.host ? `${remote.host}/${remote.slug}` : remote.slug}
          label={t('auto.components.repo.ProjectPeek.openRemote', 'Open {{value0}} in browser', {
            value0: remote.slug
          })}
        >
          <RemoteSlug slug={remote.slug} />
        </ExternalLinkLine>
      ) : (
        <span className="text-muted-foreground">
          {repo.kind === 'folder'
            ? t('auto.components.repo.ProjectPeek.folderProject', 'Folder · not a git repo')
            : t('auto.components.repo.ProjectPeek.noRemote', 'Local git repo · no remote')}
        </span>
      )}
      {upstream && upstreamSlug && upstreamSlug.toLowerCase() !== remote?.slug.toLowerCase() ? (
        <ExternalLinkLine
          url={buildGitHubRepoUrl(upstream)}
          icon={GitFork}
          label={t('auto.components.repo.ProjectPeek.openUpstream', 'Open {{value0}} in browser', {
            value0: upstreamSlug
          })}
        >
          {t('auto.components.repo.ProjectPeek.forkOf', 'Fork of {{value0}}', {
            value0: upstreamSlug
          })}
        </ExternalLinkLine>
      ) : null}
    </>
  )
}

function ProjectPeekHeader({
  repo,
  remote,
  onOpenSettings
}: {
  repo: Repo
  remote: ProjectRemoteDisplay | null
  onOpenSettings: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const appearance = useRepoMarkAppearance(repo)
  const settingsLabel = t('auto.components.repo.ProjectPeek.openSettings', 'Open Settings')
  return (
    <div className="flex items-center gap-3 px-3 pt-3 pb-2">
      {appearance ? <RepoMarkTile appearance={appearance} /> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="min-w-0 truncate text-sm font-semibold leading-5 text-foreground">
          {repo.displayName}
        </span>
        <RemoteLines repo={repo} remote={remote} />
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="muted-field-icon"
            size="icon-xs"
            aria-label={settingsLabel}
            onClick={onOpenSettings}
          >
            <Settings />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={4}>
          {settingsLabel}
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

export function ProjectPeek({
  repo,
  onRequestClose
}: {
  repo: Repo
  /** Closes the popover, e.g. before navigating to settings. */
  onRequestClose: () => void
}): React.JSX.Element {
  const hostId = getRepoExecutionHostId(repo)
  const openRepoSettings = (): void => {
    onRequestClose()
    openProjectSettings(repo)
  }
  return (
    <div className="text-xs">
      <ProjectPeekHeader
        repo={repo}
        remote={getProjectRemoteDisplay(repo)}
        onOpenSettings={openRepoSettings}
      />
      <div className="px-3 pt-1 pb-3">
        <RepositoryIconPicker
          repo={repo}
          updateRepo={(repoId, updates) => appStoreActions.updateRepo(repoId, updates, { hostId })}
          onClose={onRequestClose}
        />
      </div>
    </div>
  )
}
