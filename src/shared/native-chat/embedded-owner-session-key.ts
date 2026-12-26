export const DRAFT_EMBEDDED_OWNER_SESSION_KEY = 'new-session'

export function isPersistedEmbeddedOwnerSessionKey(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value !== DRAFT_EMBEDDED_OWNER_SESSION_KEY
}
