import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'
import { LOCAL_COMMAND_FLAGS } from '../arguments/args'

export const AGENT_HOOK_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['agent', 'hooks', 'prepare-codex'],
    summary: "Prepare a WSL pane's Manta-managed Codex home before a shell launch",
    usage: 'manta agent hooks prepare-codex',
    allowedFlags: [...LOCAL_COMMAND_FLAGS]
  },
  {
    path: ['agent', 'hooks', 'status'],
    summary: 'Show whether Manta-managed agent status hooks are enabled locally and on SSH hosts',
    usage: 'manta agent hooks status [--environment <name>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: [
      'manta agent hooks status',
      'manta agent hooks status --environment my-ssh-host',
      'manta agent hooks status --json'
    ]
  },
  {
    path: ['agent', 'hooks', 'off'],
    summary: 'Disable Manta-managed agent status hooks and remove local hook entries',
    usage: 'manta agent hooks off [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['manta agent hooks off']
  },
  {
    path: ['agent', 'hooks', 'on'],
    summary: 'Enable Manta-managed agent status hooks',
    usage: 'manta agent hooks on [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['manta agent hooks on']
  }
]
