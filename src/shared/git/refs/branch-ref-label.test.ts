import { expect, it } from 'vitest'
import { branchRefLabels, isUnbornGitHead } from './branch-ref-label'

it.each([
  {
    namespace: 'branch',
    refs: [
      'refs/heads/origin/main',
      'refs/heads/refs/heads/origin/main',
      'refs/remotes/origin/main'
    ]
  },
  { namespace: 'tag', refs: ['refs/heads/refs/tags/v1', 'refs/tags/v1'] }
])('keeps labels unique when a short branch name matches a full $namespace ref', ({ refs }) => {
  expect(new Set(branchRefLabels(refs).values()).size).toBe(refs.length)
})

it('keeps short labels for refs without a collision', () => {
  expect([
    ...branchRefLabels(['refs/heads/main', 'refs/remotes/origin/feature', 'refs/tags/v1']).values()
  ]).toEqual(['main', 'origin/feature', 'refs/tags/v1'])
})

it('treats missing or all-zero OIDs as unborn HEADs and real commits as born', () => {
  expect(isUnbornGitHead('')).toBe(true)
  expect(isUnbornGitHead(null)).toBe(true)
  expect(isUnbornGitHead('0000000000000000000000000000000000000000')).toBe(true)
  expect(isUnbornGitHead('0'.repeat(64))).toBe(true)
  expect(isUnbornGitHead('ffa8bc433ac00000000000000000000000000000')).toBe(false)
})
