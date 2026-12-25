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

test('sidebar terminal launcher opens new-session in terminal mode and launches agent TUI', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await ensureTerminalVisible(orcaPage)
  await configureGoldenStubAgent(orcaPage)

  const newSessionButton = orcaPage.getByRole('button', { name: 'New session', exact: true })
  const newTerminalButton = orcaPage.getByRole('button', { name: 'New terminal session' })
  await newTerminalButton.click()
  await expect(newTerminalButton).toHaveAttribute('aria-pressed', 'true')

  const newSessionView = orcaPage.locator('[data-new-session-view]')
  await expect(newSessionView).toBeVisible()

  const terminalSendButton = newSessionView.getByRole('button', { name: 'Send in terminal' })
  await expect(terminalSendButton).toBeVisible()
  await expect(terminalSendButton).toHaveAttribute('data-send-surface', 'terminal')

  await newSessionButton.click()
  await expect(newTerminalButton).toHaveAttribute('aria-pressed', 'false')
  await expect(newSessionView.getByRole('button', { name: 'Send', exact: true })).toBeVisible()

  await newTerminalButton.click()
  await expect(newTerminalButton).toHaveAttribute('aria-pressed', 'true')
  await expect(terminalSendButton).toBeVisible()

  const prompt = newSessionView.locator('[contenteditable="true"]').first()
  await expect(prompt).toBeVisible()
  await prompt.click()
  await orcaPage.keyboard.type('sidebar-first-prompt')
  await expect(terminalSendButton).toBeEnabled()
  await terminalSendButton.click()

  await expect
    .poll(() => getTerminalContent(orcaPage), { timeout: 20_000 })
    .toContain('GOLDEN_STUB_AGENT_READY')
  const terminal = await getTerminalContent(orcaPage)
  expect(terminal).toContain('GOLDEN_STUB_AGENT_ARGS')
  expect(terminal).toContain('sidebar-first-prompt')
})

test('project actions menu new terminal session opens new-session in terminal mode and launches agent TUI', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await ensureTerminalVisible(orcaPage)
  await configureGoldenStubAgent(orcaPage)

  const projectMenuTrigger = orcaPage.locator('[data-repo-header-actions-menu-trigger]').first()
  await expect(projectMenuTrigger).toBeVisible()
  await projectMenuTrigger.click({ force: true })

  const newTerminalMenuItem = orcaPage.getByRole('menuitem', { name: 'New terminal session' })
  await expect(newTerminalMenuItem).toBeVisible()
  await newTerminalMenuItem.click()

  const newSessionView = orcaPage.locator('[data-new-session-view]')
  await expect(newSessionView).toBeVisible()

  const terminalSendButton = newSessionView.getByRole('button', { name: 'Send in terminal' })
  await expect(terminalSendButton).toBeVisible()
  await expect(terminalSendButton).toHaveAttribute('data-send-surface', 'terminal')

  const prompt = newSessionView.locator('[contenteditable="true"]').first()
  await expect(prompt).toBeVisible()
  await prompt.click()
  await orcaPage.keyboard.type('project-menu-terminal-prompt')
  await expect(terminalSendButton).toBeEnabled()
  await terminalSendButton.click()

  await expect
    .poll(() => getTerminalContent(orcaPage), { timeout: 20_000 })
    .toContain('GOLDEN_STUB_AGENT_READY')
  const terminal = await getTerminalContent(orcaPage)
  expect(terminal).toContain('GOLDEN_STUB_AGENT_ARGS')
  expect(terminal).toContain('project-menu-terminal-prompt')
})
