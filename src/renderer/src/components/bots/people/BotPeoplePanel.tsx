// A shared agent's People tab, built like Connectors: who has access, each opening their own workspace
// here, and who was asked; your row brings your own tabs back. Unshared, it offers the Share dialog.
// A teammate sees the same people by name and opens their workspaces as the owner does; asking and
// removing people is the owner's alone.
import { useMemo, useState } from 'react'
import { ArrowRight, MagnifyingGlass as Search, Trash as Trash2 } from '@phosphor-icons/react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Input } from '@/components/ui/input'
import { useBotHostOrcaAccount } from '@/lib/bot-host-orca-account'
import { botTarget } from '@/lib/bot-hosts'
import type { Bot } from '../../../../../shared/bot-types'
import { botAccountDisplayName } from '../../../../../shared/bots/bot-home-of'
import { botChatPeople } from '../../../../../shared/bots/bot-chat-people'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import {
  OWNER_VIEW_ACCOUNT,
  personWorkspaceKey
} from '../../../../../shared/workspace/identity/person-workspace-key'
import { useBotForWorkspace } from '../bot-workspace'
import { NoPeople, teammateOf, useLastActive, type Teammate } from './bot-people-panel-parts'
import { BotTeamShareDialogHost } from '../team-share/BotTeamShareDialogHost'
import { useBotPanelSharing } from '../team-share/use-bot-panel-sharing'
import { useBotTeamShareList, type BotTeamShareList } from '../team-share/use-bot-team-share-list'
import {
  teamSharePersonName,
  teamSharePersonWaiting,
  type TeamSharePerson
} from '../team-share/bot-team-share-people'
import { PersonRow, WaitingPersonRow } from './BotPersonRow'
import { BotConnectorList } from '@/components/settings/bots/BotConnectorsSection'
import {
  useCanViewOwner,
  useCanViewTeammates,
  endTeammateView,
  viewTeammateWorkspace
} from '@/runtime/teammate-view/teammate-view-owner'
import { useTeammateTabChanges } from '@/runtime/teammate-view/teammate-tab-changes'

/** Search shows once the list outgrows the panel's first screen. */
const SEARCH_FROM = 9

export default function BotPeoplePanel({
  workspaceId: scopedWorkspaceId,
  alwaysRender = false,
  embedded = false
}: {
  workspaceId?: string | null
  alwaysRender?: boolean
  embedded?: boolean
} = {}): React.JSX.Element | null {
  const activeWorkspaceId = useAppStoreKey('activeWorktreeId')
  const workspaceId = scopedWorkspaceId !== undefined ? scopedWorkspaceId : activeWorkspaceId
  const bot = useBotForWorkspace(workspaceId)
  const canView = useCanViewTeammates(bot)
  if (!bot || (!alwaysRender && !canView)) {
    return null
  }
  return bot.shareViewer ? (
    <TeammatesPeople
      key={bot.id}
      bot={bot}
      viewer={bot.shareViewer}
      workspaceId={workspaceId}
      embedded={embedded}
    />
  ) : (
    <OwnersPeople key={bot.id} bot={bot} workspaceId={workspaceId} embedded={embedded} />
  )
}

/** The owner's People: who has access, who was asked, and the Share dialog to add or remove them. */
function OwnersPeople({
  bot,
  workspaceId,
  embedded
}: {
  bot: Bot
  workspaceId: string | null
  embedded: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const { sharing, setSharing, sharingOffered } = useBotPanelSharing()
  const lastActive = useLastActive(bot)
  const teammates = useMemo(
    () =>
      botChatPeople(bot).flatMap((person) => {
        const share = bot.shares?.find(
          (entry) => entry.kind === 'account' && entry.accountId === person.accountId
        )
        // Only someone who accepted has tabs to open; the rest list as asked.
        return share?.kind === 'account' && share.acceptedAt !== undefined
          ? [{ ...teammateOf(bot, person, share.email, lastActive), shareId: share.shareId }]
          : []
      }),
    [bot, lastActive]
  )
  const list = useBotTeamShareList(bot)
  const account = useBotHostOrcaAccount(bot.hostId)
  const ownName = account?.state === 'signed-in' ? (botAccountDisplayName(account) ?? '') : ''
  return (
    <PeopleList
      bot={bot}
      workspaceId={workspaceId}
      embedded={embedded}
      teammates={teammates}
      you={{
        name: ownName || t('bots.teamShare.owner', 'Owner'),
        searchName: ownName,
        description: t('bots.people.youOwner', 'You · owner')
      }}
      manage={{
        list,
        // Asked, not in yet, or declined: the Share dialog's rows, with its actions.
        waiting: list.people.filter(teamSharePersonWaiting),
        onShare: sharingOffered ? () => setSharing('people') : null,
        dialog:
          sharing === 'people' ? (
            <BotTeamShareDialogHost bot={bot} onClose={() => setSharing(null)} />
          ) : null
      }}
    />
  )
}

/** A teammate's People: the same people by name, each workspace opening here; only the owner adds
 *  or removes anyone, and only the owner sees emails and invites. */
function TeammatesPeople({
  bot,
  viewer,
  workspaceId,
  embedded
}: {
  bot: Bot
  viewer: NonNullable<Bot['shareViewer']>
  workspaceId: string | null
  embedded: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const lastActive = useLastActive(bot)
  const teammates = useMemo(
    () =>
      viewer.teammates.flatMap((person) =>
        person.joined && person.accountId !== viewer.accountId
          ? [
              teammateOf(
                bot,
                // A row its host gave neither display name nor email falls back to a plain label.
                { ...person, name: person.name || t('bots.teamShare.teammate', 'Teammate') },
                '',
                lastActive
              )
            ]
          : []
      ),
    [bot, viewer, lastActive, t]
  )
  const ownName =
    viewer.teammates.find((person) => person.accountId === viewer.accountId)?.name || undefined
  return (
    <PeopleList
      bot={bot}
      workspaceId={workspaceId}
      embedded={embedded}
      teammates={teammates}
      you={{
        name: ownName ?? t('bots.chats.filter.you', 'You'),
        searchName: ownName ?? '',
        description: t('bots.chats.filter.you', 'You')
      }}
      owner={{
        name: viewer.ownerName ?? t('bots.teamShare.owner', 'Owner'),
        lastActiveAt: lastActive.get(OWNER_VIEW_ACCOUNT) ?? 0
      }}
      manage={null}
    />
  )
}

type PeopleManage = {
  list: BotTeamShareList
  waiting: readonly TeamSharePerson[]
  onShare: (() => void) | null
  dialog: React.JSX.Element | null
}

function PeopleList({
  bot,
  workspaceId,
  embedded,
  teammates,
  you,
  owner = null,
  manage
}: {
  bot: Bot
  workspaceId: string | null
  embedded: boolean
  teammates: readonly (Teammate & { shareId?: string })[]
  you: { name: string; searchName: string; description: string }
  /** On a teammate's window: the owner, whose own workspace opens as anyone's does. */
  owner?: { name: string; lastActiveAt: number } | null
  /** Inviting and removing people: the owner's alone. */
  manage: PeopleManage | null
}): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const activeWorktreeId = workspaceId
  const ownerKey = owner
    ? personWorkspaceKey({
        folderWorkspaceId: bot.folderWorkspaceId,
        botId: bot.id,
        accountId: OWNER_VIEW_ACCOUNT
      })
    : null
  const ownerOpens = useCanViewOwner(bot) && ownerKey !== null
  // The owner's list is watched as anyone's is, where his host lets them open it.
  const changes = useTeammateTabChanges(
    useMemo(
      () => [...teammates.map(({ key }) => key), ...(ownerOpens && ownerKey ? [ownerKey] : [])],
      [teammates, ownerOpens, ownerKey]
    ),
    botTarget(bot)
  )
  const viewed =
    ownerKey === activeWorktreeId
      ? ownerKey
      : teammates.find((person) => person.key === activeWorktreeId)?.key
  const waiting = manage?.waiting ?? []
  if (teammates.length === 0 && waiting.length === 0 && !owner) {
    return (
      <div
        className={
          embedded
            ? '@container/connectors-panel flex min-h-0 flex-1 flex-col px-2 py-3 text-foreground'
            : '@container/connectors-panel bg-sidebar px-2 py-3 text-sidebar-foreground'
        }
      >
        <NoPeople bot={bot} onShare={manage?.onShare ?? null} embedded={embedded} />
        {manage?.dialog}
      </div>
    )
  }
  const showOwn = (): void =>
    endTeammateView(folderWorkspaceKey(bot.folderWorkspaceId), 'pick-self')
  // A hidden field filters nothing: removing someone can hide it with a query still typed.
  const searchable = teammates.length + waiting.length + (owner ? 2 : 1) >= SEARCH_FROM
  const needle = searchable ? query.trim().toLowerCase() : ''
  const youLabel = t('bots.chats.filter.you', 'You')
  const matches = (...names: string[]): boolean =>
    !needle || names.some((name) => name.toLowerCase().includes(needle))
  // Their last tab change, as their host stamps it; an older host's lists show their last chat.
  const changedAt = (person: Teammate): number =>
    changes.changedAt.get(person.key) ?? person.lastActiveAt
  const shown = teammates
    .filter((person) => matches(person.name, person.email))
    .sort((a, b) => changedAt(b) - changedAt(a))
  const waitingShown = waiting.filter((person) =>
    matches(teamSharePersonName(person), person.email)
  )
  const youShown = matches(youLabel, you.searchName)
  const ownerLabel = t('bots.teamShare.owner', 'Owner')
  const ownerShown = owner !== null && matches(owner.name, ownerLabel)
  const viewTabs = t('bots.people.viewTabs', 'View tabs')
  return (
    <div className="scrollbar-sleek @container/connectors-panel flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-3">
      <section className="flex flex-col gap-0.5">
        <BotConnectorList
          title={t('bots.people.tab', 'People')}
          onAdd={manage?.onShare ?? null}
          notices={
            searchable ? (
              <div className="px-1 pb-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t('bots.people.search', 'Search people')}
                    aria-label={t('bots.people.search', 'Search people')}
                    density="compact"
                    inset="leadingIcon"
                  />
                </div>
              </div>
            ) : null
          }
        >
          {youShown ? (
            <PersonRow
              rowKey="you"
              name={you.name}
              description={you.name === you.description ? null : you.description}
              selected={viewed === undefined}
              onOpen={showOwn}
              actions={[]}
            />
          ) : null}
          {ownerShown ? (
            <PersonRow
              rowKey="owner"
              name={owner.name}
              description={owner.name === ownerLabel ? null : ownerLabel}
              selected={viewed === ownerKey}
              fresh={ownerKey !== null && changes.fresh.has(ownerKey)}
              changedAt={(ownerKey && changes.changedAt.get(ownerKey)) || owner.lastActiveAt}
              onOpen={
                ownerOpens
                  ? () => viewTeammateWorkspace(bot, OWNER_VIEW_ACCOUNT, 'people-row')
                  : null
              }
              actions={
                ownerOpens
                  ? [
                      {
                        key: 'view',
                        label: viewTabs,
                        icon: <ArrowRight />,
                        onSelect: () => viewTeammateWorkspace(bot, OWNER_VIEW_ACCOUNT, 'row-menu')
                      }
                    ]
                  : []
              }
            />
          ) : null}
          {shown.map((person) => (
            <PersonRow
              key={person.accountId}
              rowKey={person.accountId}
              name={person.name}
              description={!person.email || person.name === person.email ? null : person.email}
              selected={viewed === person.key}
              fresh={changes.fresh.has(person.key)}
              changedAt={changedAt(person)}
              onOpen={() => viewTeammateWorkspace(bot, person.accountId, 'people-row')}
              actions={[
                {
                  key: 'view',
                  label: viewTabs,
                  icon: <ArrowRight />,
                  onSelect: () => viewTeammateWorkspace(bot, person.accountId, 'row-menu')
                },
                ...(manage && person.shareId
                  ? [
                      {
                        key: 'remove',
                        label: t('bots.people.removeAccess', 'Remove access…'),
                        icon: <Trash2 />,
                        destructive: true,
                        onSelect: () =>
                          void manage.list.removal.confirmAndRemove({
                            shareId: person.shareId!,
                            name: person.name
                          })
                      }
                    ]
                  : [])
              ]}
            />
          ))}
          {manage
            ? waitingShown.map((person) => (
                <WaitingPersonRow key={person.key} person={person} list={manage.list} />
              ))
            : null}
          {!youShown && !ownerShown && shown.length === 0 && waitingShown.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              {t('bots.people.noMatch', 'No one matches.')}
            </p>
          ) : null}
        </BotConnectorList>
      </section>
      {manage?.dialog}
    </div>
  )
}
