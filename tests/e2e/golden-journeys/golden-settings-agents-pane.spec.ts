import { test } from '../desktop/electron-fixtures/orca-app'
import { expect } from '@stablyai/playwright-test'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

test('opens Settings > Agents and mounts the launch catalog @golden', async ({ orcaPage }) => {
  test.setTimeout(90_000)
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await orcaPage.getByRole('button', { name: /^Settings/ }).click()
  await orcaPage.getByRole('button', { name: 'Agents', exact: true }).click()
  // The host group renders only after AgentsPane mounts AgentLaunchSettingsCatalog.
  await expect(orcaPage.getByText('This computer').first()).toBeVisible()
  // A selector that allocates a fresh snapshot without an equality arg loops
  // useSyncExternalStore into React #185 — let detection churn settle before asserting.
  await orcaPage.waitForTimeout(3_000)
  await expect(orcaPage.locator('[role="alert"]')).toHaveCount(0)
})
