import { defineFixture } from '../../../component-fixtures/component-fixture'
import { TooltipProvider } from '@/components/ui/tooltip'
import { setRendererUiLanguage } from '@/i18n/i18n'
import { createEmptyRateLimitState } from '../../../../../shared/agent-usage/rate-limits/rate-limit-state-factory'
import type {
  ProviderRateLimits,
  RateLimitWindow
} from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { SidebarUsageButton } from './SidebarUsageButton'

const NOW = Date.now()

function makeWindow(
  usedPercent: number,
  windowMinutes: number,
  resetOffsetMs: number
): RateLimitWindow {
  return {
    usedPercent,
    windowMinutes,
    resetsAt: NOW + resetOffsetMs,
    resetDescription: ''
  }
}

function makeProvider(
  provider: ProviderRateLimits['provider'],
  overrides: Partial<ProviderRateLimits>
): ProviderRateLimits {
  return {
    provider,
    session: null,
    weekly: null,
    status: 'ok',
    error: null,
    updatedAt: NOW - 30_000,
    ...overrides
  }
}

const SEEDED_RATE_LIMITS = createEmptyRateLimitState({
  claude: makeProvider('claude', {
    planType: 'max',
    session: makeWindow(42, 300, 2.5 * 3600_000),
    weekly: makeWindow(68, 10080, 4 * 86400_000)
  }),
  codex: makeProvider('codex', {
    planType: 'pro',
    session: makeWindow(86, 300, 45 * 60_000),
    weekly: makeWindow(52, 10080, 5 * 86400_000)
  }),
  antigravity: makeProvider('antigravity', {
    buckets: [
      {
        name: 'Gemini Pro',
        ...makeWindow(94, 10080, 18 * 3600_000)
      },
      {
        name: 'Claude / 3P',
        ...makeWindow(25, 300, 3 * 3600_000)
      }
    ]
  }),
  deepseek: makeProvider('deepseek', {
    prepaidBalance: {
      available: true,
      entries: [{ currencyCode: 'USD', total: 14.5, granted: 0, toppedUp: 14.5 }]
    }
  }),
  devin: makeProvider('devin', {
    planType: 'Max',
    weekly: makeWindow(33, 10080, 2 * 86400_000)
  }),
  devinAuthConfigured: true
})

const EMPTY_RATE_LIMITS = createEmptyRateLimitState()

function UsagePopoverFrame({ defaultOpen = true }: { defaultOpen?: boolean }): React.JSX.Element {
  return (
    <TooltipProvider>
      <div className="flex h-[560px] w-full items-end bg-background p-4">
        <div className="flex w-[260px] items-center justify-end gap-1 rounded-md border border-worktree-sidebar-border bg-worktree-sidebar px-2 py-1.5">
          <SidebarUsageButton defaultOpen={defaultOpen} />
        </div>
      </div>
    </TooltipProvider>
  )
}

export const detailedOpen = defineFixture({
  width: 520,
  store: {
    rateLimits: SEEDED_RATE_LIMITS,
    detectedAgentIds: ['claude', 'codex', 'antigravity'],
    ensureDetectedAgents: async () => ['claude', 'codex', 'antigravity'],
    statusBarUsageMode: 'verbose',
    usagePercentageDisplay: 'used'
  },
  render: () => <UsagePopoverFrame />
})

export const expandedRow = defineFixture({
  width: 520,
  setup: () => {
    if (window.api?.claudeAccounts) {
      window.api.claudeAccounts.list = async () => ({
        accounts: [],
        activeAccountId: null
      })
    }
  },
  store: {
    rateLimits: SEEDED_RATE_LIMITS,
    detectedAgentIds: ['claude', 'codex', 'antigravity'],
    ensureDetectedAgents: async () => ['claude', 'codex', 'antigravity'],
    fetchInactiveClaudeAccountUsage: async () => {},
    statusBarUsageMode: 'verbose',
    usagePercentageDisplay: 'used'
  },
  interact: async (frame) => {
    const row = frame.ownerDocument.querySelector<HTMLButtonElement>(
      '[data-sidebar-usage-provider="claude"] button'
    )
    row?.click()
  },
  render: () => <UsagePopoverFrame />
})

export const compactOpen = defineFixture({
  width: 520,
  store: {
    rateLimits: SEEDED_RATE_LIMITS,
    detectedAgentIds: ['claude', 'codex', 'antigravity'],
    ensureDetectedAgents: async () => ['claude', 'codex', 'antigravity'],
    statusBarUsageMode: 'compact',
    usagePercentageDisplay: 'remaining'
  },
  render: () => <UsagePopoverFrame />
})

export const compactZh = defineFixture({
  ...compactOpen,
  width: 336,
  store: {
    ...compactOpen.store,
    usagePercentageDisplay: 'used',
    rateLimits: createEmptyRateLimitState({
      devin: makeProvider('devin', {
        planType: 'Max',
        weekly: makeWindow(100, 10080, 2 * 86400_000)
      }),
      antigravity: SEEDED_RATE_LIMITS.antigravity,
      cursor: makeProvider('cursor', {
        planType: 'Plus',
        monthly: makeWindow(72, 43200, 12 * 86400_000)
      }),
      codex: makeProvider('codex', { planType: 'pro', session: makeWindow(2, 300, 3600_000) }),
      claude: makeProvider('claude', { status: 'error', error: 'Not signed in' })
    })
  },
  interact: async () => {
    await setRendererUiLanguage('zh')
  }
})

export const emptyOpen = defineFixture({
  width: 520,
  store: {
    rateLimits: EMPTY_RATE_LIMITS,
    detectedAgentIds: [],
    ensureDetectedAgents: async () => []
  },
  render: () => <UsagePopoverFrame />
})

export const expandedDevinRow = defineFixture({
  width: 520,
  store: {
    rateLimits: SEEDED_RATE_LIMITS,
    detectedAgentIds: ['claude', 'codex', 'antigravity', 'devin'],
    ensureDetectedAgents: async () => ['claude', 'codex', 'antigravity', 'devin'],
    statusBarUsageMode: 'verbose',
    usagePercentageDisplay: 'used'
  },
  interact: async (frame) => {
    const row = frame.ownerDocument.querySelector<HTMLButtonElement>(
      '[data-sidebar-usage-provider="devin"] button'
    )
    row?.click()
  },
  render: () => <UsagePopoverFrame />
})
