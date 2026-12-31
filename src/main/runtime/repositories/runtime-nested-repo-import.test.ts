import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Repo } from '../../../shared/repository/repo-types'
import { detectRepoLocalMetadata } from '../../workspaces/catalog/repo-registration-metadata'
import type * as RepoRegistrationMetadata from '../../workspaces/catalog/repo-registration-metadata'
import type { RuntimeStore } from '../construction/runtime-store-contract'
import { partialRuntimeStore } from '../construction/test-context/runtime-store-partial-fixture'
import { RuntimeNestedRepoImport } from './runtime-nested-repo-import'

vi.mock('../../workspaces/catalog/repo-registration-metadata', async (importOriginal) => {
  const actual = await importOriginal<typeof RepoRegistrationMetadata>()
  return { ...actual, detectRepoLocalMetadata: vi.fn(actual.detectRepoLocalMetadata) }
})

function storeWithRows(): RuntimeStore {
  const repos: Repo[] = []
  return partialRuntimeStore({
    getRepos: () => repos,
    addRepo: (repo) => {
      repos.push(repo)
    },
    createProjectGroup: vi.fn(),
    moveProjectToGroup: vi.fn()
  })
}

function importerFor(store: RuntimeStore): RuntimeNestedRepoImport {
  return new RuntimeNestedRepoImport({
    getStore: () => store,
    invalidateResolvedWorktrees: vi.fn(),
    invalidateWorktreeScan: vi.fn(),
    notifyReposChanged: vi.fn()
  })
}

describe('RuntimeNestedRepoImport', () => {
  let parentPath: string

  beforeEach(() => {
    parentPath = mkdtempSync(join(tmpdir(), 'runtime-nested-import-'))
    execFileSync('git', ['init', '-q', join(parentPath, 'plain')])
  })

  afterEach(() => {
    rmSync(parentPath, { recursive: true, force: true })
  })

  it('reuses a row added for the same folder while detection was pending', async () => {
    const store = storeWithRows()
    const plainPath = join(parentPath, 'plain')
    const concurrent: Repo = {
      id: 'concurrent',
      path: plainPath,
      displayName: 'plain',
      badgeColor: '#000000',
      addedAt: 0,
      kind: 'git'
    }
    vi.mocked(detectRepoLocalMetadata).mockImplementationOnce(async () => {
      store.addRepo(concurrent)
      return {}
    })

    const result = await importerFor(store).import({
      parentPath,
      groupName: 'nested',
      projectPaths: [plainPath],
      mode: 'separate'
    })

    expect(result).toMatchObject({ importedCount: 0, alreadyKnownCount: 1 })
    expect(result.projects).toEqual([
      { path: plainPath, projectId: 'concurrent', status: 'already-known' }
    ])
    expect(store.getRepos()).toEqual([concurrent])
  })
})
