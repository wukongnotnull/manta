// Usage analytics › Devin tab › seeded summary with server-reported dimensions.
import { defineFixture } from '../../component-fixtures/component-fixture'
import { DevinUsagePane } from './DevinUsagePane'
import type { AppState } from '../../store/types'
import type {
  DevinUsageScanState,
  DevinUsageSnapshot
} from '../../../../shared/agent-usage/analytics/devin-usage-types'

const day = (offset: number): string => {
  const date = new Date()
  date.setDate(date.getDate() - offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const dateOfMonth = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${dateOfMonth}`
}

const scanState: DevinUsageScanState = {
  enabled: true,
  isScanning: false,
  lastScanStartedAt: Date.UTC(2026, 11, 26, 9, 0),
  lastScanCompletedAt: Date.UTC(2026, 11, 26, 9, 0, 30),
  lastScanError: null,
  hasAnyDevinData: true
}

const disabledScanState: DevinUsageScanState = {
  enabled: false,
  isScanning: false,
  lastScanStartedAt: null,
  lastScanCompletedAt: null,
  lastScanError: null,
  hasAnyDevinData: false
}

const snapshot: DevinUsageSnapshot = {
  scanState,
  summary: {
    scope: 'all',
    range: '30d',
    sessions: 12,
    events: 237,
    inputTokens: 258_126,
    cachedInputTokens: 22_103_552,
    outputTokens: 106_324,
    reasoningOutputTokens: 0,
    totalTokens: 364_450,
    estimatedCostUsd: null,
    topModel: 'swe-2-medium',
    topProject: 'manta',
    dimensionTotals: [
      {
        uid: 'agent_messages',
        groupTitle: 'Usage',
        label: 'Agent messages',
        value: 237,
        prefix: '',
        tail: ''
      },
      {
        uid: 'credits',
        groupTitle: 'Usage',
        label: 'Credits used',
        value: 18.5,
        prefix: '',
        tail: ''
      }
    ],
    hasAnyDevinData: true
  },
  daily: [
    {
      day: day(2),
      inputTokens: 12_000,
      cachedInputTokens: 900_000,
      outputTokens: 5_000,
      reasoningOutputTokens: 0,
      totalTokens: 17_000
    },
    {
      day: day(1),
      inputTokens: 40_000,
      cachedInputTokens: 3_000_000,
      outputTokens: 18_000,
      reasoningOutputTokens: 0,
      totalTokens: 58_000
    },
    {
      day: day(0),
      inputTokens: 9_500,
      cachedInputTokens: 700_000,
      outputTokens: 4_200,
      reasoningOutputTokens: 0,
      totalTokens: 13_700
    }
  ],
  modelBreakdown: [
    {
      key: 'swe-2-medium',
      label: 'swe-2-medium',
      sessions: 10,
      events: 200,
      inputTokens: 220_000,
      cachedInputTokens: 19_000_000,
      outputTokens: 96_000,
      reasoningOutputTokens: 0,
      totalTokens: 316_000,
      estimatedCostUsd: null
    },
    {
      key: 'swe-2-mini',
      label: 'swe-2-mini',
      sessions: 2,
      events: 37,
      inputTokens: 38_126,
      cachedInputTokens: 3_103_552,
      outputTokens: 10_324,
      reasoningOutputTokens: 0,
      totalTokens: 48_450,
      estimatedCostUsd: null
    }
  ],
  projectBreakdown: [
    {
      key: 'manta',
      label: 'manta',
      sessions: 8,
      events: 150,
      inputTokens: 180_000,
      cachedInputTokens: 15_000_000,
      outputTokens: 80_000,
      reasoningOutputTokens: 0,
      totalTokens: 260_000,
      estimatedCostUsd: null
    },
    {
      key: 'orca',
      label: 'orca',
      sessions: 4,
      events: 87,
      inputTokens: 78_126,
      cachedInputTokens: 7_103_552,
      outputTokens: 26_324,
      reasoningOutputTokens: 0,
      totalTokens: 104_450,
      estimatedCostUsd: null
    }
  ],
  recentSessions: [
    {
      sessionId: 'panoramic-bismuth',
      lastActiveAt: new Date().toISOString(),
      durationMinutes: 42,
      projectLabel: 'manta',
      model: 'swe-2-medium',
      events: 237,
      inputTokens: 258_126,
      cachedInputTokens: 22_103_552,
      outputTokens: 106_324,
      reasoningOutputTokens: 0,
      totalTokens: 364_450,
      dimensionTotals: []
    }
  ]
}

const devinUsageStore: Partial<AppState> = {
  devinUsageScanState: snapshot.scanState,
  devinUsageSummary: snapshot.summary,
  devinUsageDaily: snapshot.daily,
  devinUsageModelBreakdown: snapshot.modelBreakdown,
  devinUsageProjectBreakdown: snapshot.projectBreakdown,
  devinUsageRecentSessions: snapshot.recentSessions,
  devinUsageScope: 'all',
  devinUsageRange: '30d'
}

function stubDevinUsageApi(state: DevinUsageScanState): void {
  Reflect.set(window.api as object, 'devinUsage', {
    getScanState: async () => state,
    setEnabled: async ({ enabled }: { enabled: boolean }) => ({ ...state, enabled }),
    refresh: async () => state,
    getSnapshot: async () => snapshot,
    getSummary: async () => snapshot.summary,
    getDaily: async () => snapshot.daily,
    getBreakdown: async ({ kind }: { kind: 'model' | 'project' }) =>
      kind === 'model' ? snapshot.modelBreakdown : snapshot.projectBreakdown,
    getRecentSessions: async () => snapshot.recentSessions
  })
}

export const populated = defineFixture({
  width: 880,
  store: devinUsageStore,
  setup: () => stubDevinUsageApi(scanState),
  render: () => (
    <div className="bg-background p-4">
      <DevinUsagePane />
    </div>
  )
})

export const disabled = defineFixture({
  width: 640,
  store: { devinUsageScanState: disabledScanState },
  setup: () => stubDevinUsageApi(disabledScanState),
  render: () => (
    <div className="bg-background p-4">
      <DevinUsagePane />
    </div>
  )
})
