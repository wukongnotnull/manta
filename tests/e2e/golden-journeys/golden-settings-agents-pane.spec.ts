import { test } from '../desktop/electron-fixtures/orca-app'
import { expect } from '@stablyai/playwright-test'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

test('opens agent defaults and switches between both agent catalog lists @golden', async ({
  orcaPage
}) => {
  test.setTimeout(90_000)
  await orcaPage.setViewportSize({ width: 1280, height: 800 })
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await orcaPage.getByRole('button', { name: /^Settings/ }).click()
  await orcaPage.getByRole('button', { name: 'Behavior & history', exact: true }).click()
  const defaults = orcaPage.locator('#agents-default-agent')
  const installed = orcaPage.getByRole('tab', { name: /^Installed/ })
  const available = orcaPage.getByRole('tab', { name: /^Available to install/ })
  await expect(defaults).toHaveCount(0)
  await expect(installed).toHaveCount(0)
  await orcaPage.getByRole('button', { name: 'Agent catalog', exact: true }).click()
  const defaultsTab = orcaPage.getByRole('tab', { name: 'Defaults', exact: true })
  await expect(defaultsTab).toHaveAttribute('aria-selected', 'true')
  await expect(defaults).toBeVisible()
  await expect(orcaPage.locator('#agents-cli-updates')).toBeVisible()
  await available.click()
  await expect(available).toHaveAttribute('aria-selected', 'true')
  await installed.click()
  await expect(installed).toHaveAttribute('aria-selected', 'true')
  await expect(defaults).toBeHidden()
  await defaultsTab.click()
  await expect(defaults).toBeVisible()
  // A selector that allocates a fresh snapshot without an equality arg loops
  // useSyncExternalStore into React #185 — let detection churn settle before asserting.
  await orcaPage.waitForTimeout(3_000)
  await expect(orcaPage.locator('[role="alert"]')).toHaveCount(0)
})
