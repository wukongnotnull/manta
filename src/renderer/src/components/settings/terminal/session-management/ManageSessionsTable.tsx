import type { PtyManagementSession } from '../../../../../../preload/api/terminal/pty-management-api'
import {
  SpinnerGap as LoaderCircle,
  ArrowClockwise as RefreshCw,
  ArrowClockwise as RotateCw,
  Trash as Trash2,
  X
} from '@phosphor-icons/react'
import { Button } from '../../../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../ui/tooltip'
import { formatState, formatWorkspace } from './manage-sessions-format'
import { useTranslate } from '@/i18n/use-translate'

type ManageSessionsTableProps = {
  sessions: PtyManagementSession[]
  hasLoadedOnce: boolean
  sessionCount: number
  degraded?: boolean
  isBusy: boolean
  isRefreshing: boolean
  daemonBusyKind: 'killAll' | 'restart' | null
  ptyIdToTabId: Map<string, string>
  onRefresh: () => void
  onKillAll: () => void
  onRestartDaemon: () => void
  onNavigate: (tabId: string) => void
  onRequestKill: (session: PtyManagementSession) => void
}

export function ManageSessionsTable({
  sessions,
  hasLoadedOnce,
  sessionCount,
  degraded,
  isBusy,
  isRefreshing,
  daemonBusyKind,
  ptyIdToTabId,
  onRefresh,
  onKillAll,
  onRestartDaemon,
  onNavigate,
  onRequestKill
}: ManageSessionsTableProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t('auto.components.settings.ManageSessionsSection.a795a9552a', 'Sessions')}
            {hasLoadedOnce ? <span className="ml-1 tabular-nums">({sessionCount})</span> : null}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => void onRefresh()}
            disabled={isBusy || isRefreshing}
            aria-label={t('auto.components.settings.ManageSessionsSection.b3b1cc5708', 'Refresh')}
            className="text-muted-foreground"
          >
            <RefreshCw className={isRefreshing ? 'animate-spin' : ''} />
          </Button>
        </div>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={isBusy || sessionCount === 0}
                onClick={onKillAll}
                aria-label={t(
                  'auto.components.settings.ManageSessionsSection.3282db098c',
                  'Kill all sessions'
                )}
                className="text-muted-foreground hover:text-destructive"
              >
                {daemonBusyKind === 'killAll' ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Trash2 />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={6}>
              {t('auto.components.settings.ManageSessionsSection.3282db098c', 'Kill all sessions')}
            </TooltipContent>
          </Tooltip>
          {degraded ? (
            <Button variant="outline" size="sm" disabled={isBusy} onClick={onRestartDaemon}>
              {daemonBusyKind === 'restart' ? (
                <LoaderCircle className="animate-spin motion-reduce:animate-none" />
              ) : (
                <RotateCw />
              )}
              {t('auto.components.settings.ManageSessionsSection.5ed15e778c', 'Restart daemon')}
            </Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={isBusy}
                  onClick={onRestartDaemon}
                  aria-label={t(
                    'auto.components.settings.ManageSessionsSection.5ed15e778c',
                    'Restart daemon'
                  )}
                  className="text-muted-foreground"
                >
                  {daemonBusyKind === 'restart' ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <RotateCw />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={6}>
                {t('auto.components.settings.ManageSessionsSection.5ed15e778c', 'Restart daemon')}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      {!hasLoadedOnce ? (
        <div className="flex items-center py-3 text-xs text-muted-foreground">
          {t('auto.components.settings.ManageSessionsSection.39c53d6d74', 'Loading…')}
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex items-center py-3 text-xs text-muted-foreground">
          {t('auto.components.settings.ManageSessionsSection.e26a60d9eb', 'No sessions.')}
        </div>
      ) : (
        // Caps at about five and a half rows, like other Settings lists.
        <div className="-mx-2 max-h-[12.75rem] px-2 scrollbar-sleek scrollbar-sleek-persistent overflow-y-auto overscroll-contain">
          <table className="w-full table-fixed text-xs">
            <tbody>
              {sessions.map((session) => {
                const dotClass = session.isAlive ? 'bg-status-success' : 'bg-muted-foreground/40'
                const tabId = ptyIdToTabId.get(session.sessionId) ?? null
                const rowClickable = tabId !== null
                return (
                  <tr
                    key={session.sessionId}
                    className={`border-t border-border first:border-t-0 ${
                      rowClickable ? 'group/session relative isolate cursor-pointer' : ''
                    }`}
                    onClick={rowClickable ? () => onNavigate(tabId) : undefined}
                    aria-label={
                      rowClickable
                        ? t(
                            'auto.components.settings.ManageSessionsSection.2896a50f50',
                            'Go to terminal {{value0}}',
                            { value0: formatWorkspace(session) }
                          )
                        : undefined
                    }
                  >
                    {/* The hover fill hangs off a cell: a pseudo-element on the row would add a column. */}
                    <td
                      className={`w-5 py-1.5 ${
                        rowClickable
                          ? 'after:absolute after:-inset-x-2 after:inset-y-0 after:-z-10 after:rounded-lg group-hover/session:after:bg-control-ghost-hover'
                          : ''
                      }`}
                    >
                      <span
                        className={`block size-1.5 rounded-full ${dotClass}`}
                        aria-label={formatState(session)}
                        title={formatState(session)}
                      />
                    </td>
                    <td className="py-1.5 pr-3">
                      <span
                        className="block truncate font-mono font-medium"
                        title={formatWorkspace(session)}
                      >
                        {formatWorkspace(session)}
                      </span>
                    </td>
                    <td
                      className="py-1.5 pr-3 font-mono text-[11px] text-muted-foreground"
                      title={session.sessionId}
                    >
                      <span className="block truncate">{session.sessionId}</span>
                    </td>
                    <td className="w-9 py-1.5 text-right">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={(e) => {
                          e.stopPropagation()
                          onRequestKill(session)
                        }}
                        disabled={isBusy}
                        aria-label={t(
                          'auto.components.settings.ManageSessionsSection.33c2a1e1b4',
                          'Kill session {{value0}}',
                          { value0: session.sessionId }
                        )}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X />
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
