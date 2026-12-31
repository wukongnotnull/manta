import {
  pluginDeclarativeRetainPayloadSchema,
  type PluginDeclarativeStoredValue
} from '../../../../../shared/plugins/declarative/plugin-declarative-messages'

const MAX_RETAINED_KEYS = 512

export function createExtensionRetainedMemory() {
  const values = new Map<string, PluginDeclarativeStoredValue>()
  return {
    accept(payload: unknown): boolean {
      const parsed = pluginDeclarativeRetainPayloadSchema.safeParse(payload)
      if (!parsed.success) {
        return false
      }
      for (const { key, version, value } of parsed.data.entries) {
        values.delete(key)
        if (value !== undefined && values.size < MAX_RETAINED_KEYS) {
          values.set(key, { version, value })
        }
      }
      return true
    },
    snapshot(): Record<string, PluginDeclarativeStoredValue> | null {
      return values.size > 0 ? Object.fromEntries(values) : null
    }
  }
}
