import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { readArchiveRecord } from '../../agent-session/session-archive'
export const SessionArchiveParams = lazyZodSchema(() => {
  const entry = z.unknown().transform((v, ctx) => {
    const entry = readArchiveRecord(v)
    if (!entry || JSON.stringify(entry).length > 65536) {
      ctx.addIssue({ code: 'custom', message: 'Invalid session archive entry' })
      return z.NEVER
    }
    return entry
  })
  return z.union([
    z.object({ action: z.literal('list'), offset: z.number().int().nonnegative().optional() }),
    z.object({ action: z.enum(['save', 'import', 'remove', 'current']), entry }),
    z.object({ action: z.literal('relocate'), entry, workspaceId: z.string().min(1).max(8192) })
  ])
})
