import React from 'react'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { useRepoSshGate } from '@/lib/workspace/catalog/use-repo-ssh-gate'
import { getRepositoryIconSectionId } from '@/components/settings/repository/repository-settings-targets'
import { WslMoveProjectMenuItem } from '@/components/wsl-move/WslMoveProjectMenuItem'
import type { ProjectGroup } from '../../../../../../shared/project/groups/project-group-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { setProjectHidden } from '../../hidden-projects/set-project-hidden'
import { stopRepoHeaderMenuEvent } from './header-event-guards'
import { getRepoHeaderCreateState } from './repo-header-create-state'
import {
  useCounterLaunchSurface,
  useEffectiveLaunchSurface
} from '@/components/new-session/launch-surface-hooks'
import type { RepoHeaderProjectActions } from './repo-header-project-actions'
import {
  RepoHeaderWindowMenuItems,
  type ResolvedProjectWindowEntry
} from './RepoHeaderWindowMenuItems'

export function RepoHeaderProjectActionsMenuContent({
  repo,
  hostRepos,
  label,
  pinHost = false,
  hostLocalized = false,
  projectGroups,
  actions,
  resolvedWindowEntries,
  align = 'end',
  sideOffset = 6
}: {
  repo: Repo
  hostRepos?: ReadonlyMap<string, Repo>
  label: string
  pinHost?: boolean
  hostLocalized?: boolean
  projectGroups: readonly ProjectGroup[]
  actions: RepoHeaderProjectActions
  resolvedWindowEntries: readonly ResolvedProjectWindowEntry[] | null
  align?: 'start' | 'end'
  sideOffset?: number
}): React.JSX.Element {
  const t = useTranslate()
  const sshGate = useRepoSshGate(repo)
  const counterSurface = useCounterLaunchSurface()
  const effectiveSurface = useEffectiveLaunchSurface()
  const createState = getRepoHeaderCreateState(
    { repo, label, sshGate, surface: effectiveSurface },
    t
  )
  return (
    <DropdownMenuContent
      align={align}
      side="bottom"
      sideOffset={sideOffset}
      // Why: Radix portals keep React bubbling through the project header; block menu events from arming row drag/collapse.
      onPointerDown={stopRepoHeaderMenuEvent}
      onMouseDown={stopRepoHeaderMenuEvent}
      onPointerUp={stopRepoHeaderMenuEvent}
      onMouseUp={stopRepoHeaderMenuEvent}
      onClick={stopRepoHeaderMenuEvent}
      onKeyDown={stopRepoHeaderMenuEvent}
    >
      <DropdownMenuItem
        disabled={createState.disabled}
        onSelect={() =>
          actions.onCreateForRepo(repo, {
            pinHost,
            hostLocalized,
            launchSurface: counterSurface
          })
        }
      >
        {counterSurface === 'terminal'
          ? t('sidebar.projectSessions.newTerminalSession', 'New terminal session')
          : t('sidebar.projectSessions.newChatSession', 'New chat session')}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => actions.onOpenRepoSettings(repo.id)}>
        {t('auto.components.sidebar.WorktreeList.2cdffbc728', 'Project Settings')}
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={() => actions.onOpenRepoSettings(repo.id, getRepositoryIconSectionId(repo.id))}
      >
        {t('auto.components.sidebar.WorktreeList.e82d3589a1', 'Change Project Icon')}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => actions.onCreateGroupFromRepo(repo)}>
        {t('auto.components.sidebar.WorktreeList.cbfd565f83', 'New group from project')}
      </DropdownMenuItem>
      {projectGroups.length > 0 ? (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {t('auto.components.sidebar.WorktreeList.4a08fb55f2', 'Move to group')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {projectGroups.map((group) => (
              <DropdownMenuItem
                key={group.id}
                disabled={repo.projectGroupId === group.id}
                onSelect={() => actions.onMoveProjectToGroup(repo, group.id)}
              >
                <span className="max-w-48 truncate">{group.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      ) : null}
      {repo.projectGroupId ? (
        <DropdownMenuItem onSelect={() => actions.onRemoveProjectFromGroup(repo)}>
          {t('auto.components.sidebar.WorktreeList.64e55f7f01', 'Remove from group')}
        </DropdownMenuItem>
      ) : null}
      <WslMoveProjectMenuItem repo={repo} showIcon={false} />
      <RepoHeaderWindowMenuItems resolvedEntries={resolvedWindowEntries} />
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={() =>
          void setProjectHidden(hostRepos ? [...hostRepos.values()] : [repo], true, label)
        }
      >
        {t('sidebar.hiddenProjects.hideFromSidebar', 'Hide from Sidebar')}
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" onSelect={() => actions.onRemoveProject(repo)}>
        {t('auto.components.sidebar.WorktreeList.c83968f87f', 'Remove Project')}
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}
