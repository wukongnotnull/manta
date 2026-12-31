# Extension tabs in Manta

[中文开发指南](../extensions/README.md) · [扩展标签页教程](../extensions/tabs.md)

Use a desktop build and CLI that support Host API 1.11 for the examples below. Older manifest validators may reject the `tabs.open` command before the extension runs.

An extension tab is a tool in a desktop session’s dock. Users open it from the launcher, the
dock’s **+** menu, search, the extension’s detail page, a command, or the CLI. A second open
in the same session focuses the existing tab. Two sessions can have different instances of
the same tool. The extension never chooses a different session or overrides the user’s layout.

## Try the examples

Both examples are source folders and require no build step. Neither is installed by default.

| Example                                                                        | What to try                                                                                                                                                                   |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Usage dashboard](../../examples/extensions/usage-dashboard/src/dashboard.tsx) | Open two workspaces and compare terminal counts and agent status totals. Collapse details in one session. This Components example requests `workspace:read` and `agent:read`. |
| [JSON toolkit](../../examples/extensions/json-toolkit/index.html)              | Format or compact a document, save the draft and reopen it. Edit again to try the unsaved-change prompt. The HTML example requests no additional capabilities.                |

Run these commands from the repository root. The dashboard includes two local check scenarios,
a new session and a workspace with a running agent.

```sh
manta extension validate examples/extensions/usage-dashboard
manta extension types examples/extensions/usage-dashboard
manta extension check examples/extensions/usage-dashboard
manta extension dev watch examples/extensions/json-toolkit
```

Review the access shown by the development command before approving the folder. Use the
extension key it reports and a valid desktop session key for live captures.

```sh
manta extension open <extension-key> --tab json --session <session-key>
manta extension shot <extension-key> --tab json --session <session-key> --out draft.png
manta extension dev watch examples/extensions/json-toolkit --shot ./shots --shot-tab json --session <session-key>
```

The watch command pauses capture when the target tab is hidden. A missing explicit target
does not select a different session. Use `manta extension dev inspect <extension-key>` and
`manta extension logs <extension-key>` to investigate load or permission failures.
Use synthetic input for screenshots and omit sensitive content from logs.

## Manifest and commands

Keep the existing `contributes.panels` declaration. The
[manifest schema](../schemas/extensions/manta-extension.v2.schema.json) accepts HTML or
`"ui": "components"` entries. A declarative command can open an extension’s own declared
tab without starting a worker. The following excerpt is from the
[JSON toolkit manifest](../../examples/extensions/json-toolkit/manta-extension.json).

```json
{
  "contributes": {
    "panels": [
      {
        "id": "json",
        "title": "JSON 工具箱",
        "icon": "code",
        "entry": "index.html",
        "whenHidden": "keep"
      }
    ],
    "commands": [
      { "id": "show", "title": "打开 JSON 工具箱", "action": "tabs.open", "tabId": "json" }
    ]
  }
}
```

Only a `tabs.open` command accepts `tabId`, and that id must exist in the same manifest.
An existing keybinding can invoke the command. A worker handling a direct user command can
instead call `host.call('tabs.open', { id })` once during its short activation grant.
Activation, timers and background events have no grant of their own.

## Host API

HTML uses `window.orca.host` and Components import `host` from `'orca'`. Check `host.has`
for each method before use. The [generated reference](plugin-host-api.md#tabsopen) and
SDK declarations give the parameter and result types. These methods are part of host API
1.11 and apply to desktop extension tabs. Editors have no tab access.

| Call                             | Result and scope                                                                                                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tabs.open({ id })`              | Opens or focuses one of this extension’s declared tabs in the originating session. From a visible tab, call directly on a real click or key press. |
| `tabs.getContext()`              | Returns `{ id, visible }`. No raw session identifier or directory is included.                                                                     |
| `tabs.setDirty({ dirty })`       | Registers unsaved edits for close and reload prompts. Clear the flag after a successful save.                                                      |
| `tabs.state.get({ key })`        | Returns `{ value }` with JSON or `null` for a missing key.                                                                                         |
| `tabs.state.set({ key, value })` | Writes a JSON value. Rejected writes preserve the previous value.                                                                                  |
| `tabs.state.delete({ key })`     | Removes one key.                                                                                                                                   |
| `tabs.state.keys()`              | Lists this tab’s keys as `{ keys }`.                                                                                                               |

```js
const { host, on } = window.orca
on('tabs.visibilityChanged', ({ visible }) => setPolling(visible))
on('tabs.contextChanged', ({ id }) => refreshView(id))
if (host.has('tabs.getContext')) {
  host.call('tabs.getContext').then(({ visible }) => setPolling(visible))
}
```

A tab’s `workspace.readContext` and `agents.list` calls use its bound workspace and still
require the corresponding read capabilities. A new session may have no workspace. The shared
worker retains its own focus semantics. When answering a tab’s request asynchronously, return
the result to the request or explicitly address the originating instance.

## Visibility and state

Write recoverable drafts while the user edits. The dirty flag alone saves no content. Hiding
a tab normally releases its page. HTML may request `whenHidden: "keep"`, but the host can
evict a retained page. Components remount from persisted state. A closed guest cannot rely on
a final callback. Moving an open tab in the same window keeps its instance.

Components can store a named atom with `atom('expanded', true, { persist: 'session' })`.
It shares the tab’s `tabs.state` key space. Leave transient values in memory. Choose workspace
or extension storage only for data intended to be shared at that scope.

Session state stays on this machine, scoped by installation, execution host, workspace, session
and declared tab id. Limits are 32 KiB per JSON value, 256 KiB per extension per session,
and 5 MiB and 1,024 keys per extension. A new session’s temporary state lives in memory.
Closing a tab keeps saved values. Deleting the session or uninstalling the extension clears
the corresponding state. Store credentials through the secrets API.

## Migrate an existing extension

Keep panel ids and entries stable. Legacy right-sidebar preferences do not open a tool in every
session. The CLI still accepts `--panel` and `--shot-panel`. For older hosts, retain the original
manifest without a `tabs.open` command, use `host.has` to gate new calls and fall back to an
in-memory atom. Refresh editor typings with `manta extension types .` after upgrading.
