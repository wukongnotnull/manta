import { useState } from 'react'
import { defineFixture } from '@/component-fixtures/component-fixture'
import { NestedRepoChecklist } from './NestedRepoChecklist'

const repos = ['api', 'web', 'shared'].map((displayName) => ({
  displayName,
  path: `/projects/${displayName}`,
  depth: 1
}))

function Checklist() {
  const [paths, setPaths] = useState(() => new Set([repos[0].path]))
  return (
    <NestedRepoChecklist
      scan={{
        selectedPath: '/projects',
        selectedPathKind: 'non_git_folder',
        repos,
        truncated: false,
        timedOut: false,
        stopped: false,
        durationMs: 12,
        maxDepth: 3,
        maxRepos: 50,
        timeoutMs: null
      }}
      selectedPaths={paths}
      onSelectedPathsChange={setPaths}
    />
  )
}

export const partial = defineFixture({ width: 320, render: () => <Checklist /> })
