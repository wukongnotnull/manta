import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'
import { spec } from './plugin-host-method-spec'
import * as stored from './plugin-host-api-storage-schemas'

const base = { since: 11, scope: 'desktop', capability: null, surfaces: ['panel'] } as const
const id = lazyZodSchema(() => z.string().min(1).max(256))
export const EXTENSION_TABS_API = {
  'tabs.open': spec({
    ...base,
    surfaces: ['panel', 'worker'],
    userActivation: true,
    mutation: true,
    summary:
      'Opens or focuses a declared tab of this extension in the originating session. Requires a click, key press or user command.',
    params: lazyZodSchema(() => z.strictObject({ id })),
    result: lazyZodSchema(() => z.object({ opened: z.literal(true) }))
  }),
  'tabs.getContext': spec({
    ...base,
    mutation: false,
    summary:
      'The current extension tab id and visibility. No raw workspace or session identifier is exposed.',
    params: lazyZodSchema(() => z.strictObject({}).optional()),
    result: lazyZodSchema(() => z.object({ id, visible: z.boolean() }))
  }),
  'tabs.setDirty': spec({
    ...base,
    mutation: true,
    summary: 'Marks this tab as having unsaved edits. Save drafts independently of this flag.',
    params: lazyZodSchema(() => z.strictObject({ dirty: z.boolean() })),
    result: stored.storageSetResult
  }),
  'tabs.state.get': spec({
    ...base,
    mutation: false,
    summary: 'Reads a JSON value private to this tab and session, or null when absent.',
    params: stored.storageGetParams,
    result: stored.storageGetResult
  }),
  'tabs.state.set': spec({
    ...base,
    mutation: true,
    summary: 'Saves non-sensitive JSON in local session state for this tab (32 KiB per value).',
    params: stored.storageSetParams,
    result: stored.storageSetResult
  }),
  'tabs.state.delete': spec({
    ...base,
    mutation: true,
    summary: 'Deletes a session state key for this tab.',
    params: stored.storageDeleteParams,
    result: stored.storageDeleteResult
  }),
  'tabs.state.keys': spec({
    ...base,
    mutation: false,
    summary: 'Lists the keys in this tab’s local session state.',
    params: stored.storageKeysParams,
    result: stored.storageKeysResult
  })
}
