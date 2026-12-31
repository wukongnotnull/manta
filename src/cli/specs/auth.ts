import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

// Separate from `orca account` (agent accounts): this is the host's own Orca account.
export const AUTH_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['auth', 'login'],
    summary: "Sign this host's Manta in to your Manta account",
    usage: 'manta auth login [--org <id|name>] [--switch] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'org', 'switch'],
    notes: [
      'Prints a link to open in any browser, and a code. Sign in there, check the page shows the same code, and approve; nothing is pasted back.',
      'The running Manta on this host keeps the sign-in; this command never writes it. Start Manta on this host first.',
      '--switch replaces an account that is already signed in. --org picks the organization when you belong to more than one.'
    ],
    examples: ['manta auth login', 'manta auth login --org Acme', 'manta auth login --switch']
  },
  {
    path: ['auth', 'status'],
    summary: "Show which Manta account this host's Manta is signed in to",
    usage: 'manta auth status [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: ['Exits 0 when signed in and 1 otherwise.'],
    examples: ['manta auth status']
  },
  {
    path: ['auth', 'logout'],
    summary: "Sign this host's Manta out of its Manta account",
    usage: 'manta auth logout [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: ['manta auth logout']
  }
]
