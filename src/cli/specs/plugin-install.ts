import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

const EXIT_CODES_NOTE =
  'Exit codes: 0 ok, 1 error, 3 approval is needed (approval_required or approval_stale).'

const SOURCE_NOTE =
  'Sources: a catalog id (publisher.id), owner/repo[@ref] on GitHub, any https:// or ssh:// Git URL or git@host:owner/repo.git, a GitHub or GitLab release, tag or tree page URL, or a folder path. Without a version Manta installs the newest version tag (vX.Y.Z), else the default branch, always pinned to the exact commit.'

const PRIVATE_NOTE =
  "Git runs on the Manta host with that host's own credentials (credential helper such as `gh auth setup-git`, Git Credential Manager or osxkeychain, or the SSH agent) and never prompts. A repository it cannot read fails with git_auth_failed, which names the host and how to sign Git in there. URLs carrying a username or token are refused."

const APPROVE_NOTE =
  'Content-only extensions (themes, icons, syntaxes, translations) install and enable without approval. Anything that runs code or acts in Manta fails with approval_required before anything is written; it lists what it would be granted, why, the publisher and repository, and the exact command to re-run with --approve <fingerprint>, which is bound to that extension, version, files and access.'

export const PLUGIN_INSTALL_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['plugin', 'install'],
    summary: 'Install an extension from a catalog, a Git repository or a folder',
    usage:
      'manta extension install <publisher.id|owner/repo[@ref]|git-url|page-url|dir> [--ref <ref>] [--catalog <official|community|id|url>] [--approve <fingerprint>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source', 'ref', 'catalog', 'approve'],
    positionalArgs: ['source'],
    notes: [
      SOURCE_NOTE,
      PRIVATE_NOTE,
      APPROVE_NOTE,
      'Extensions not from Manta’s official catalog also show their publisher (the repository owner) and source repository, so your user can decide whether to trust them.',
      '--catalog picks the catalog when more than one lists the id. A folder path is on the Manta host; with --environment pass it absolute.',
      EXIT_CODES_NOTE
    ],
    examples: [
      'manta extension install acme.dusk-theme',
      'manta extension install acme/manta-dusk-theme',
      'manta extension install acme/notes-panel@v1.4.0 --json',
      'manta extension install https://github.com/acme/notes-panel/releases/tag/v1.4.0',
      'manta extension install git@github.com:acme/private-panel.git --approve ap1-…'
    ]
  },
  {
    path: ['plugin', 'update'],
    summary: 'Update one installed extension, or all of them',
    usage: 'manta extension update <extension-key|--all> [--approve <fingerprint>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'plugin', 'all', 'approve'],
    positionalArgs: ['plugin'],
    notes: [
      'Catalog installs move to the release their catalog offers now; Git installs from a version tag move to the newest version tag, from a branch to its newest commit; commit pins stay put; folder installs re-copy the folder.',
      'An update that asks for no new access, from the same repository, keeps its approval. One that grows access (new capabilities, a higher execution level, new commands, shortcuts or panels) or moves to another repository fails with approval_required and leaves the running version untouched.',
      '--all updates everything it can. It exits 3 if any update waits on approval, with one --approve command per extension, else 1 if any update failed (error.data.failed lists each one with its code); updates that installed stay installed.',
      PRIVATE_NOTE,
      EXIT_CODES_NOTE
    ],
    examples: [
      'manta extension update acme.notes-panel',
      'manta extension update --all --json',
      'manta extension update acme.notes-panel --approve ap1-…'
    ]
  },
  {
    path: ['plugin', 'uninstall'],
    summary: 'Remove an installed extension',
    usage: 'manta extension uninstall <extension-key> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'plugin'],
    positionalArgs: ['plugin'],
    notes: [
      'Never needs approval. Removes its files, approval and theme choices. Bundled extensions can only be disabled; development folders use `manta extension dev unload`.'
    ],
    examples: ['manta extension uninstall acme.notes-panel']
  },
  {
    path: ['plugin', 'catalog', 'list'],
    summary: 'List the extension catalogs on the Manta host',
    usage: 'manta extension catalog list [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: [
      'Manta’s official catalog is always present; the community catalog is added by default.'
    ],
    examples: ['manta extension catalog list --json']
  },
  {
    path: ['plugin', 'catalog', 'add'],
    summary: 'Add an extension catalog; needs --approve',
    usage:
      'manta extension catalog add <owner/repo|git-url> [--ref <branch>] [--approve <fingerprint>] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'source', 'ref', 'approve'],
    positionalArgs: ['source'],
    notes: [
      'A catalog decides which repositories Manta installs and auto-updates extensions from, so adding one fails with approval_required until re-run with --approve <fingerprint> for that exact URL and branch. Adding one that is already there only refreshes it.',
      '--ref defaults to main. Private catalogs use the Manta host’s Git credentials like installs do.',
      EXIT_CODES_NOTE
    ],
    examples: [
      'manta extension catalog add acme/manta-catalog',
      'manta extension catalog add git@gitlab.com:acme/catalog.git --approve cat1-…'
    ]
  },
  {
    path: ['plugin', 'catalog', 'rm'],
    aliases: [['plugin', 'catalog', 'remove']],
    destructive: true,
    summary: 'Remove an extension catalog',
    usage: 'manta extension catalog rm <id|name|url> [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'catalog'],
    positionalArgs: ['catalog'],
    notes: [
      'Never needs approval. Extensions installed from it stay installed but no longer update. Manta’s official catalog cannot be removed.'
    ],
    examples: ['manta extension catalog rm community']
  }
]
