import { describe, expect, it } from 'vitest'
import { repoMarkKey, resolveRepoMarkAppearances } from './repo-mark-appearance'

function repo(id: string, addedAt: number, extra: Record<string, unknown> = {}) {
  return { id, displayName: id, addedAt, badgeColor: '#737373', repoIcon: null, ...extra }
}

const markOf = (
  marks: ReturnType<typeof resolveRepoMarkAppearances>,
  id: string,
  addedAt: number
) => marks.get(repoMarkKey(repo(id, addedAt)))

describe('resolveRepoMarkAppearances', () => {
  it('never auto-colors icons grey', () => {
    const rocket = { type: 'lucide', name: 'Rocket' }
    const marks = resolveRepoMarkAppearances([repo('b', 2, { repoIcon: rocket })])
    expect(markOf(marks, 'b', 2)).toEqual({ icon: rocket, color: '#8b5cf6' })
  })
})
