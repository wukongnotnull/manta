import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

export const PORTS_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['ports'],
    summary: 'List the listening ports Manta detected for a workspace',
    usage: 'manta ports [--worktree <selector>] [--all] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'worktree', 'all'],
    notes: [
      'Defaults to the Manta workspace that contains the current directory.',
      'Scans the host the workspace runs on and lists the ports Manta tied to it, by process working directory (match=cwd) or command line (match=command).',
      '--all lists every listener found on that host, including other workspaces and processes Manta could not tie to one. A native folder workspace needs --all, because Manta does not tie ports to folders.',
      'url is the address the dev server printed in a Manta terminal; it is missing when Manta did not see one.'
    ],
    examples: [
      'manta ports',
      'manta ports --worktree branch:feature/login --json',
      'manta ports --all',
      "manta ports --json | jq -r '.result.ports[0].advertisedUrl'"
    ]
  }
]
