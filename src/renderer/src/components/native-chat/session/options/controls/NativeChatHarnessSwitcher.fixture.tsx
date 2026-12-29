import { defineFixture } from '../../../../../component-fixtures/component-fixture'
import {
  clickTrigger,
  escapeClosesMenu,
  keyTrigger,
  makeEntry,
  noopSwitch,
  openCascade,
  pickCascadeEffort,
  sampleEntries,
  searchAgentModels,
  StatefulSwitcherFrame,
  SwitcherFrame
} from './NativeChatHarnessSwitcher.fixture-shared'

export const open = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => openCascade('Claude', 'Opus 4.6')
})

export const longNames = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: [
          sampleEntries[0]!,
          makeEntry(
            'codex',
            'Codex',
            [
              { id: 'gpt-6.2-sol', name: 'GPT-6.2-Sol' },
              { id: 'orchestrator-carbon', name: 'Orchestrator (Carbon)' },
              { id: 'orchestrator-neon-extended', name: 'Orchestrator (Neon) extended' }
            ],
            'gpt-6.2-sol'
          ),
          ...sampleEntries.slice(2)
        ],
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => openCascade('Codex', 'Orchestrator (Neon) extended')
})

export const manyModels = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: [
          sampleEntries[0]!,
          makeEntry(
            'devin',
            'Devin',
            Array.from({ length: 23 }, (_, index) => ({
              id: `model-${index + 1}`,
              name: index === 0 ? 'Adaptive' : `SWE-2.${index} Model`
            })),
            'model-1'
          ),
          ...sampleEntries.slice(1)
        ],
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => openCascade('Devin', 'SWE-2.6 Model')
})

export const pendingNextTurn = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: { agent: 'codex', model: 'gpt-6.2-sol', effort: 'high' },
        pickedTargetSelection: {
          agent: 'codex',
          options: { model: 'gpt-6.2-sol', effort: 'high' }
        },
        selectedAgent: 'codex',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => openCascade('Codex', 'GPT-6.2-Sol')
})

export const search = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => searchAgentModels('Claude', 'opus')
})

export const signedOut = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries.map((entry) =>
          entry.agent === 'codex'
            ? {
                ...entry,
                catalog: { ...entry.catalog, unavailable: { reason: 'notSignedIn' as const } }
              }
            : entry
        ),
        switchTo: noopSwitch
      }}
    />
  )
})

export const pickOtherAgent = defineFixture({
  width: 900,
  render: () => <StatefulSwitcherFrame />,
  interact: () => pickCascadeEffort('Codex', 'GPT-6.2-Sol', 'High')
})
export const clickOpen = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      initiallyOpen={false}
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: clickTrigger
})

export const enterOpen = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      initiallyOpen={false}
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => keyTrigger('Enter')
})

export const arrowDownOpen = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      initiallyOpen={false}
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: () => keyTrigger('ArrowDown')
})
export const escapeClose = defineFixture({
  width: 900,
  render: () => (
    <SwitcherFrame
      initiallyOpen={false}
      harnessSwitch={{
        activeAgent: 'claude',
        pendingSwitch: null,
        selectedAgent: 'claude',
        switching: false,
        entries: sampleEntries,
        switchTo: noopSwitch
      }}
    />
  ),
  interact: escapeClosesMenu
})
