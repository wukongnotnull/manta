import { useMemo, useState } from 'react'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import type { RpcClient } from '../transport/rpc/rpc-client-contract'
import type { AiVaultSession } from '../../../src/shared/ai-vault/contracts/ai-vault-types'
import {
  useMobileArchives,
  mobileHistoryRecord,
  archivedHistoryRow
} from './mobile-session-archive'
const EMPTY_SESSIONS: AiVaultSession[] = []
export function useMobileArchiveHistory(
  client: RpcClient | null,
  connected: boolean,
  history: AiVaultSession[] | null,
  archived: boolean,
  actionSession: AiVaultSession | null
) {
  const t = useMobileTranslation()
  const [source, setSource] = useState<'all' | 'manual' | 'auto'>('all')
  const { rows, unavailable, setRows } = useMobileArchives(client, connected)
  const activeArchive = actionSession && rows.find((row) => mobileHistoryRecord(row, actionSession))
  const sourceLabel = useMemo(
    () => (automatic?: boolean) =>
      automatic ? t('session.archive.auto', 'Automatic') : t('session.archive.manual', 'Manual'),
    [t]
  )
  const sessions = useMemo(() => {
    if (!history) {
      return EMPTY_SESSIONS
    }
    if (!archived) {
      return history.map((session) =>
        rows.some((row) => mobileHistoryRecord(row, session))
          ? { ...session, title: session.title + ' · ' + t('session.archive.archived', 'Archived') }
          : session
      )
    }
    return rows.flatMap((row) => {
      if (source !== 'all' && !!row.automatic !== (source === 'auto')) {
        return []
      }
      const session = archivedHistoryRow(row, history)
      return session
        ? [
            {
              ...session,
              title: [row.title, row.project, row.workspaceName, sourceLabel(row.automatic)]
                .filter(Boolean)
                .join(' · '),
              modifiedAt: new Date(row.archivedAt).toISOString()
            }
          ]
        : []
    })
  }, [archived, rows, history, t, source, sourceLabel])
  return { sessions, setRows, unavailable, activeArchive, setSource, sourceLabel }
}
