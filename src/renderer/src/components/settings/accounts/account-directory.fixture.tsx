import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import type {
  ClaudeRateLimitAccountsState,
  CodexRateLimitAccountsState
} from '../../../../../shared/agent-accounts/managed-account-types'
import { indexAccountUsageObservations } from '../../../../../shared/agent-usage/rate-limits/account-usage-observations'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { AccountDirectory } from './account-directory'
import type { AccountsPaneSectionModel } from './accounts-pane-types'
import { renderClaudeAccountsSection } from './claude/accounts-pane-claude-section'
import { renderCodexAccountsSection } from './codex/accounts-pane-codex-section'
import { renderGeminiAccountsSection } from './providers/accounts-pane-gemini-section'
import { renderOpenCodeAccountsSection } from './providers/accounts-pane-opencode-section'
import { RemoteCliUsageAccountsSection } from './providers/RemoteCliUsageAccountsSection'

const day = Date.UTC(2026, 10, 20)
const resetsAt = Date.UTC(2099, 0, 1)
const stamps = { createdAt: day, updatedAt: day, lastAuthenticatedAt: day }

function reading(
  provider: ProviderRateLimits['provider'],
  usedPercent: number,
  accountId: string | null = null
): ProviderRateLimits {
  const window = { usedPercent, resetsAt, resetDescription: null }
  return {
    provider,
    session: provider === 'codex' ? { ...window, windowMinutes: 300 } : null,
    weekly: provider === 'cursor' ? null : { ...window, windowMinutes: 10080 },
    monthly: provider === 'cursor' ? { ...window, windowMinutes: 43200 } : null,
    updatedAt: day,
    error: null,
    status: 'ok',
    usageMetadata: { readingAccount: { accountId, runtime: 'host', wslDistro: null } }
  }
}

function makeModel(searchQuery: string): AccountsPaneSectionModel {
  const codexAccounts: CodexRateLimitAccountsState = {
    accounts: [
      { id: 'work', email: 'work@example.com', ...stamps },
      { id: 'ops', email: 'ops@example.com', ...stamps }
    ],
    activeAccountId: 'work'
  }
  const claudeAccounts: ClaudeRateLimitAccountsState = {
    accounts: [
      {
        id: 'team',
        email: 'platform-engineering-shared@example.com',
        authMethod: 'subscription-oauth',
        managedAuthRuntime: 'host',
        ...stamps
      }
    ],
    activeAccountId: 'team'
  }
  return {
    settings: getDefaultSettings('/fixture'),
    accountOwner: { kind: 'local' },
    updateSettings: () => {},
    updateSettingsOrThrow: () => {},
    searchQuery,
    recordFeatureInteraction: () => {},
    wslSupportedPlatform: false,
    wslAvailable: false,
    wslDistros: [],
    wslCapabilitiesLoading: false,
    localAccountRuntime: { runtime: 'host', label: 'This device' },
    localAccountRuntimeSentenceLabel: 'this device',
    isRemoteAccountScope: false,
    remoteServerName: null,
    accountRuntime: { runtime: 'host', label: 'This device' },
    accountRuntimeSentenceLabel: 'this device',
    accountRuntimeUnavailable: false,
    accountVisibilityOptions: { remoteOwner: false, ownerPlatform: 'darwin' },
    claudeAccounts,
    claudeAction: 'idle',
    visibleClaudeAccounts: claudeAccounts.accounts,
    systemClaudeActive: false,
    setRemoveClaudeTarget: () => {},
    setRenameTarget: () => {},
    renameAccount: async () => {},
    renamingAccountKeys: new Set(),
    runClaudeAccountAction: async () => {},
    codexAccounts,
    codexAction: 'idle',
    visibleCodexAccounts: codexAccounts.accounts,
    systemCodexActive: false,
    systemCodexNeedsSignIn: false,
    systemCodexMissingSignIn: false,
    systemCodexIdentity: undefined,
    activeCodexAuthWarning: null,
    activeCodexAccountId: 'work',
    codexConfigSync: null,
    codexConfigSyncWarning: null,
    codexRateLimits: null,
    codexRateLimitTarget: { runtime: 'host', wslDistro: null },
    claudeAccountUsage: indexAccountUsageObservations(reading('claude', 12, 'team'), []),
    codexAccountUsage: indexAccountUsageObservations(reading('codex', 100, 'work'), [
      { accountId: 'ops', rateLimits: reading('codex', 30, 'ops') }
    ]),
    openCodeConfigured: true,
    openCodeUsage: {
      ...reading('opencode-go', 0),
      session: null,
      weekly: null,
      status: 'unavailable',
      error: 'Not signed in'
    },
    usageActions: {
      refreshingClaude: false,
      refreshingCodex: false,
      refreshClaude: () => {},
      refreshCodex: () => {}
    },
    setRemoveCodexTarget: () => {},
    runCodexAccountAction: async () => {},
    recordOpenCodeSettingEdit: () => {}
  }
}

function Directory({ searchQuery = '' }: { searchQuery?: string }): React.JSX.Element {
  const model = makeModel(searchQuery)
  return (
    <div className="settings-view-shell bg-background p-6 text-foreground">
      <div className="settings-content-scroll">
        <AccountDirectory model={model} automaticSwitching={null}>
          {renderCodexAccountsSection(model)}
          {renderClaudeAccountsSection(model)}
          {renderGeminiAccountsSection(model)}
          {renderOpenCodeAccountsSection(model)}
          {(['grok', 'cursor'] as const).map((provider) => (
            <RemoteCliUsageAccountsSection
              key={provider}
              provider={provider}
              environmentId="fixture"
              hostLabel="Build server"
              usage={reading(provider, provider === 'grok' ? 4 : 55)}
              authConfigured
              loaded
              onRefreshed={() => {}}
            />
          ))}
        </AccountDirectory>
      </div>
    </div>
  )
}

function clickTrigger(frame: HTMLElement, id: string): void {
  frame.querySelector<HTMLButtonElement>(`#${id} [data-slot="collapsible-trigger"]`)?.click()
}

export const expanded = defineFixture({ width: 780, render: () => <Directory /> })

export const collapsed = defineFixture({
  width: 780,
  render: () => <Directory />,
  interact: (frame) => clickTrigger(frame, 'accounts-codex')
})

export const usageExpanded = defineFixture({
  width: 780,
  render: () => <Directory />,
  interact: (frame) => clickTrigger(frame, 'accounts-opencode-go')
})

export const narrow = defineFixture({
  width: 380,
  render: () => <Directory />,
  interact: (frame) => clickTrigger(frame, 'accounts-codex')
})

export const narrowExpanded = defineFixture({ width: 380, render: () => <Directory /> })

export const settingsSearch = defineFixture({
  width: 780,
  render: () => <Directory searchQuery="accounts" />
})
