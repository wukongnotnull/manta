import { join } from 'node:path'
import { getManagedDataAccountService } from '../managed-data-accounts/service'

/**
 * Every managed account's devin/cli directory (active first, then others), not only the slot
 * the current environment points at — stats must cover all stored accounts.
 */
export function managedDevinAccountDataDirs(): string[] {
  try {
    return getManagedDataAccountService()
      .transcriptEnvironments('devin')
      .map((environment) => join(environment.XDG_DATA_HOME, 'devin', 'cli'))
  } catch (error) {
    console.warn('[devin-accounts] Could not read Devin managed accounts:', error)
    return []
  }
}
