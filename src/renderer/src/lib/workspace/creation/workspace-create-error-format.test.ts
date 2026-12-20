import { describe, expect, it } from 'vitest'
import { formatWorkspaceCreateError } from './workspace-create-error-format'

describe('formatWorkspaceCreateError', () => {
  it("drops Electron's wrapper from a rejected worktrees:create error", () => {
    const error = new Error(
      `Error invoking remote method 'worktrees:create': Error: Branch "feat" was not found locally. Select its remote branch again, or turn off Reuse branch.`
    )

    expect(formatWorkspaceCreateError(error).message).toBe(
      'Branch "feat" was not found locally. Select its remote branch again, or turn off Reuse branch.'
    )
  })

  it('formats git invalid reference errors with actionable initial-commit guidance', () => {
    const error = new Error(
      "Error invoking remote method 'worktrees:create': Error: fatal: invalid reference: main"
    )

    const formatted = formatWorkspaceCreateError(error)
    expect(formatted.title).toBe('Base branch "main" not found')
    expect(formatted.message).toBe('Base branch "main" does not exist or has no commits yet.')
    expect(formatted.help).toBe(
      'Create an initial commit (for example on main), or select an existing branch in Create From, then try again.'
    )
  })
})
