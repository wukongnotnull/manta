import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const extensionTabBindingSchema = lazyZodSchema(() =>
  z.strictObject({
    executionHostId: z.string().min(1).max(4096).optional(),
    sessionKey: z.string().min(1).max(4096),
    worktreeId: z.string().min(1).max(4096).nullable(),
    instanceId: z.string().min(1).max(256)
  })
)
export type ExtensionTabBinding = z.infer<typeof extensionTabBindingSchema>
export type ExtensionTabAction = {
  extensionKey: string
  id: string
  sessionKey: string
} & ({ type: 'open'; instanceId?: string } | { type: 'dirty'; instanceId: string; dirty: boolean })

export type ExtensionTabWorkspace = Pick<ExtensionTabBinding, 'worktreeId' | 'executionHostId'>
