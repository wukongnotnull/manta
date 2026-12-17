import type { Page } from '@stablyai/playwright-test'
import { expect } from '@stablyai/playwright-test'

/**
 * Create a worktree inside a project-scoped window and return its id once it
 * materializes in the store. Upstream reveals a hover "+" on the repo header;
 * Manta's scoped window instead exposes a header "New workspace" button that
 * opens the same composer. Creation runs through pending-creation (async
 * provision), so there is no active-worktree swap to wait on.
 */
export async function createWorktreeInProjectWindow(
  projectPage: Page,
  repoId: string,
  createdName: string
): Promise<string> {
  const projectSidebar = projectPage.locator(
    `[data-scoped-window-sidebar][data-project-window-repo-id="${repoId}"]`
  )
  const repoHeader = projectSidebar.locator(`[data-repo-header-id="${repoId}"]`).first()
  const createBtn = repoHeader
    .getByRole('button', { name: /Create (?:new worktree|workspace) for|New workspace in/i })
    .or(projectSidebar.getByRole('button', { name: 'New workspace', exact: true }))
  await createBtn.first().click()
  const createDialog = projectPage.getByRole('dialog', { name: /Create (Workspace|Worktree)/i })
  await expect(createDialog).toBeVisible({ timeout: 15_000 })
  await createDialog.getByPlaceholder(/Type a name/i).fill(createdName)
  await createDialog.getByRole('button', { name: /Create (Workspace|Worktree)/i }).click()
  await expect(createDialog).toBeHidden({ timeout: 20_000 })

  await expect(projectSidebar.getByText(createdName, { exact: true }).first()).toBeVisible({
    timeout: 30_000
  })
  let createdWorktreeId = ''
  await expect
    .poll(
      async () => {
        createdWorktreeId = await projectPage.evaluate(
          ([id, name]) => {
            const state = window.__store?.getState()
            const pending = Object.values(state?.pendingWorktreeCreations ?? {}).find(
              (entry) => entry.request?.name === name || entry.request?.displayName === name
            )
            if (pending?.worktreeId) {
              return pending.worktreeId
            }
            return (
              state
                ?.allWorktrees()
                .find(
                  (w) =>
                    w.id.startsWith(`${id}::`) && (w.displayName === name || w.path.includes(name))
                )?.id ?? ''
            )
          },
          [repoId, createdName] as const
        )
        return createdWorktreeId
      },
      { timeout: 60_000, message: 'created worktree never materialized in the store' }
    )
    .not.toBe('')
  return createdWorktreeId
}
