import { test } from '../desktop/electron-fixtures/orca-app'
import { expect } from '@stablyai/playwright-test'
import {
  configureGoldenStubAgent,
  getGoldenStubAgentLaunchEnv,
  launchGoldenStubAgentFromNewTab
} from './golden-stub-agent'
import {
  ensureTerminalVisible,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { focusActiveTerminalInput } from '../terminal/input/terminal'
import { getTerminalContent } from '../terminal/layout/terminal-pane-identity'

test.use({ launchEnv: getGoldenStubAgentLaunchEnv() })

test('launches an agent TUI with a live multiline composer', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await ensureTerminalVisible(orcaPage)
  await configureGoldenStubAgent(orcaPage)
  await launchGoldenStubAgentFromNewTab(orcaPage)

  const activeTab = orcaPage.locator('[data-testid="sortable-tab"][data-active="true"]')
  await expect(activeTab).toHaveAttribute('data-tab-title', /Codex|Golden Stub Agent/i)

  await focusActiveTerminalInput(orcaPage)
  await orcaPage.keyboard.type('hello from e2e')
  await orcaPage.keyboard.press('Shift+Enter')
  await orcaPage.keyboard.type('second line')

  await expect
    .poll(() => getTerminalContent(orcaPage), { timeout: 10_000 })
    .toContain('> hello from e2e\r\n  second line')
  expect(await getTerminalContent(orcaPage)).not.toContain('GOLDEN_STUB_AGENT_SUBMITTED')
})

test('sidebar terminal launcher passes a first prompt to the agent TUI', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await ensureTerminalVisible(orcaPage)
  await configureGoldenStubAgent(orcaPage)

  await orcaPage.getByRole('button', { name: 'New terminal session' }).click()
  const codexRow = orcaPage.locator('[data-agent-launch-row]', { hasText: 'Codex' }).first()
  await expect(codexRow).toBeVisible({ timeout: 15_000 })
  await codexRow.click()

  const card = orcaPage.locator('[data-agent-launch-card]')
  await expect(card).toBeVisible()
  const prompt = card.locator('[contenteditable="true"]').first()
  await expect(prompt).toBeVisible()
  await prompt.click()
  await orcaPage.keyboard.type('sidebar-first-prompt')
  await card.getByRole('button', { name: 'Launch terminal' }).click()

  await expect
    .poll(() => getTerminalContent(orcaPage), { timeout: 20_000 })
    .toContain('GOLDEN_STUB_AGENT_READY')
  const terminal = await getTerminalContent(orcaPage)
  expect(terminal).toContain('GOLDEN_STUB_AGENT_ARGS')
  expect(terminal).toContain('sidebar-first-prompt')
})
