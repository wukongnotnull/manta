import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

/** `manta extension dev hook`; listed in PLUGIN_RUNTIME_COMMAND_SPECS. */
export const PLUGIN_DEV_HOOK_COMMAND_SPEC: CommandSpec = {
  path: ['plugin', 'dev', 'hook'],
  summary: "Run a hook through a development extension's worker and print what the chain decided",
  usage: 'manta extension dev hook <dir|extension-key> <hook> --data <json> [--json]',
  allowedFlags: [...GLOBAL_FLAGS, 'target', 'event', 'data'],
  positionalArgs: ['target', 'event'],
  notes: [
    "Runs the worker's `orca.hooks.on` handlers with that extension as the only one in the chain, under the same deadline and checks as a real hook; nothing in Manta acts on the result. The extension must be an approved development extension listing the hook in contributes.hooks.",
    "--data is the hook's event as JSON (the host API reference lists them). Prints `{ pluginKey, event, decision }`, where decision is `{ kind: 'continue', event }` or `{ kind: 'deny', reason }`. A timeout or throw counts as passing and shows in `manta extension logs`."
  ],
  examples: [
    'manta extension dev hook . terminal.send --data \'{"terminalId":"t1","text":"rm -rf /","enter":true,"inputKind":"driving"}\''
  ]
}

/** `manta extension dev request`; listed in PLUGIN_RUNTIME_COMMAND_SPECS. */
export const PLUGIN_DEV_REQUEST_COMMAND_SPEC: CommandSpec = {
  path: ['plugin', 'dev', 'request'],
  summary: "Call a development extension's worker handler the way a panel's plugin.request does",
  usage:
    'manta extension dev request <dir|extension-key> <name> [--data <json>] [--panel <id>] [--timeout-ms <ms>] [--json]',
  allowedFlags: [...GLOBAL_FLAGS, 'target', 'name', 'data', 'panel', 'timeout-ms'],
  positionalArgs: ['target', 'name'],
  notes: [
    "Runs the handler the worker registered with `orca.panels.handle(name, …)` through the same bridge an open panel's `plugin.request` uses: the extension must be an approved development extension with `main`, and its worker starts if it is not running.",
    '--data is the input as JSON; without it the handler gets null, as `plugin.request(name)` sends. --panel sets the caller panel id the handler sees (default `orca-cli`); --timeout-ms is how long the handler may take (default 30000, at most 120000).',
    "Prints `{ pluginKey, name, result }`. A handler error fails with `plugin_request_failed` and the worker's code in `requestCode` (`unknown_method` when nothing handles the name, `timeout`, `unavailable`, or the code the handler threw).",
    'Installed extensions are refused; load the folder with `manta extension dev load` first.'
  ],
  examples: [
    'manta extension dev request . count --data \'{"by":1}\'',
    'manta extension dev request acme.notes notes.list --json'
  ]
}

export const EXTENSION_DEV_EMIT_COMMAND_SPEC: CommandSpec = {
  path: ['plugin', 'dev', 'emit'],
  summary: "Fire a test event at a development extension's worker and open panels",
  usage: 'manta extension dev emit <dir|extension-key> <event> [--data <json>] [--json]',
  allowedFlags: [...GLOBAL_FLAGS, 'target', 'event', 'data'],
  positionalArgs: ['target', 'event'],
  notes: [
    "Runs the worker's `orca.events.on` handlers and the extension's open panels' `orca.on` handlers without the real trigger, under the normal rules: the extension must be an approved development extension granted the event's capability. The worker hears it when it lists the event in contributes.events (it starts if it is not running); an open panel hears it once it has subscribed. It is refused when nothing listens.",
    "--data is the payload as JSON, checked against the event's schema (the host API reference lists them). An unknown event is refused with the list of events.",
    'Prints `{ pluginKey, event, delivered: { worker, panels } }`: whether the worker got it and how many open panels did. Handler errors go to `manta extension logs` and `manta extension dev watch`.',
    'Installed extensions are refused; load the folder with `manta extension dev load` first.'
  ],
  examples: [
    'manta extension dev emit . workspace.created --data \'{"workspaceId":"wt-1","kind":"worktree","path":"/repo","branch":"main"}\'',
    'manta extension dev emit acme.notes agent.status.changed --data \'{"workspaceId":null,"paneKey":"p1","state":"done","receivedAt":1}\' --json'
  ]
}

export const EXTENSION_DEV_UNLOAD_COMMAND_SPEC: CommandSpec = {
  path: ['plugin', 'dev', 'unload'],
  summary: 'Remove a development folder from Manta',
  usage: 'manta extension dev unload <dir|extension-key> [--json]',
  allowedFlags: [...GLOBAL_FLAGS, 'target'],
  positionalArgs: ['target'],
  notes: [
    'Never needs approval. An installed extension with the same key comes back, needing its own approval if access differs.'
  ],
  examples: ['manta extension dev unload ./notes-editor', 'manta extension dev unload acme.notes']
}
