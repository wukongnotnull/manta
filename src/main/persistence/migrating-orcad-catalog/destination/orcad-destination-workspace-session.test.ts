import { describe, expect, it } from 'vitest'
import { getDefaultWorkspaceSession } from '../../../../shared/orca-profiles/constants'
import {
  MERGED_SESSION_RECORD_FIELDS,
  visitOrcadMigrationSessionEntities
} from './orcad-destination-workspace-session'

describe('orcad migration destination workspace sessions', () => {
  it('merges and owns embedded backing rows without promoting them to visible tabs', () => {
    expect(MERGED_SESSION_RECORD_FIELDS).toContain('embeddedBackingByWorktree')

    const session = {
      ...getDefaultWorkspaceSession(),
      embeddedBackingByWorktree: {
        'repo-1::/worktree': {
          terminalTabs: [
            {
              id: 'embedded-terminal',
              ptyId: null,
              worktreeId: 'repo-1::/worktree',
              title: 'Terminal',
              customTitle: null,
              color: null,
              sortOrder: 0,
              createdAt: 1,
              embeddedIn: 'native-chat-side-panel' as const,
              embeddedOwnerSessionKey: 'local:session-1'
            }
          ],
          terminalLayoutsByTabId: {
            'embedded-terminal': {
              root: { type: 'leaf' as const, leafId: 'embedded-leaf' },
              activeLeafId: 'embedded-leaf',
              expandedLeafId: null,
              ptyIdsByLeafId: { 'embedded-leaf': 'pty-embedded' }
            }
          },
          browserTabs: [
            {
              id: 'embedded-browser',
              worktreeId: 'repo-1::/worktree',
              activePageId: 'page-1',
              pageIds: ['page-1'],
              url: 'https://example.com',
              title: 'Example',
              loading: false,
              faviconUrl: null,
              canGoBack: false,
              canGoForward: false,
              loadError: null,
              createdAt: 1,
              embeddedIn: 'native-chat-side-panel' as const,
              embeddedOwnerSessionKey: 'local:session-1'
            }
          ]
        }
      }
    }
    const entities = new Map<string, string>()
    visitOrcadMigrationSessionEntities(session, (key, owner) => entities.set(key, owner))

    expect(entities.get('terminal:embedded-terminal')).toBe('repo-1::/worktree')
    expect(entities.get('browser:embedded-browser')).toBe('repo-1::/worktree')
    expect(entities.get('terminal-leaf:embedded-leaf')).toBe('embedded-terminal')
  })
})
