import { PLUGIN_CATALOG_FILENAME, PLUGIN_CATALOG_VERSION } from '../catalog/plugin-catalog'
import { PLUGIN_MARKETPLACE_FILENAME } from '../catalog/plugin-marketplace'
import { PLUGIN_SCHEMA_SINCE_V1 } from './plugin-schema-field-docs'
import {
  PLUGIN_PLANNED_CONTRIBUTION_POINTS,
  PLUGIN_RESERVED_CONTRIBUTION_POINTS
} from '../contributions/plugin-contribution-points'

const reservedKeys = Object.keys(PLUGIN_RESERVED_CONTRIBUTION_POINTS).map((key, index) =>
  index === 0 ? `\`contributes.${key}\`` : `\`${key}\``
)

/** Compatibility policy appended to the manifest reference. Prose lives beside the schemas it
 *  explains so the generated pages and the code change together. */
export const PLUGIN_MANIFEST_POLICY_NOTES: readonly string[] = [
  '## Versions and compatibility',
  '',
  '- **What runs is strict.** Manta refuses a manifest with any key it does not know, at every level, so an older Manta never silently ignores something an extension relies on.',
  '- **`engines.manta` is the only version gate.** Declare the oldest Manta release the extension supports, such as `>=0.3.15`. The `Since` column records upstream field history. Validate the manifest on your oldest supported Manta build. New fields and actions such as `tabs.open` require a build that recognizes them. An older Manta reports "requires Manta >=X (this is Y)".',
  '- **`pluginApi` is optional.** It names the major version of the host API ([reference](plugin-host-api.md)), which only grows within major 1; Manta refuses a major it does not implement. Only `sandboxed-ui` and `trusted-worker` extensions call that API, so `data` and `declarative` extensions must leave it out.',
  '- **`terminal:send` needs `trusted-worker`.** Panels get no host method that types into a terminal, so Manta refuses the capability on any other profile instead of asking the user to grant something the extension can never use.',
  '- **New fields, contribution points and values are additive.** They arrive with a `Since` version; nothing else changes. `manifestVersion` rises only if an existing field changes meaning.',
  '- **Deprecation.** A field to be removed is marked deprecated here and keeps working for at least one release; it is removed only together with a higher `engines.manta` requirement, and its name is never reused.',
  `- **Reserved contribution points.** ${reservedKeys.slice(0, -1).join(', ')} and ${reservedKeys.at(-1)} are held for planned features and must stay empty until their format is defined. Each will arrive as an additive point with its own \`Since\`, without a new manifest format.`,
  '',
  '## Agent skills',
  '',
  'Each `contributes.skills` entry names a unique, non-overlapping directory with a UTF-8 `SKILL.md` (up to 1 MiB). Use exact path casing and regular files only. Each skill may include up to 512 files, 4 MiB per file and 20 MiB total. Manta rejects symlinks.',
  '',
  'Approval covers the instructions and all supporting files. Manta installs approved skills under `~/.agents/skills` on the host and links them into detected agent folders. A pending update keeps the previous copy. Local edits and existing folders are preserved on update and removal.',
  '',
  '## Planned contribution points',
  '',
  'Each reserved point is planned as declared data that Manta renders and enforces, never arbitrary extension UI. The intended shapes, which may still change:',
  '',
  ...Object.entries(PLUGIN_PLANNED_CONTRIBUTION_POINTS).map(
    ([key, plan]) => `- \`${key}\`: ${plan}`
  ),
  '',
  '## Legacy format 1',
  '',
  `Manta still loads \`"manifestVersion": 1\` manifests (read since ${PLUGIN_SCHEMA_SINCE_V1}), but new extensions should use format 2. Format 1 differs in three ways:`,
  '',
  '- It has no `execution` field. Manta derives the least profile that can run what the manifest declares.',
  '- Unknown top-level keys are ignored instead of rejected.',
  '- The published JSON Schema does not describe it, so editors offer no completion for it.'
]

/** Compatibility policy appended to the catalog reference. */
export const PLUGIN_CATALOG_POLICY_NOTES: readonly string[] = [
  '## Versions and compatibility',
  '',
  `- **What only lists is tolerant.** A catalog never decides what runs (installing re-checks the exact bytes), so Manta keeps whatever it can read: unknown keys are ignored at every level, an entry it cannot read is skipped, an invalid display-only field is dropped, a list over its limit is trimmed, and a repeated \`id\` keeps the first entry. Validation in CI is where these become errors.`,
  `- **The file name never changes.** \`catalogVersion\` (now ${PLUGIN_CATALOG_VERSION}) rises only for a change older clients cannot ignore; a Manta build that sees a higher number refuses the catalog with an update prompt rather than misreading it.`,
  '- **Releases are a list, newest first.** Manta offers the first release whose `minimumManta` it meets, so keep the previous release listed when a new one raises `engines.manta`; Manta shows "Needs Manta X" only when none fits.',
  '',
  '## Publisher names and trust',
  '',
  "- **Publisher is the repository owner.** Like a Go module path, an extension's publisher is where it lives, never what its manifest says: the official and community catalogs set each entry's `id` to `<owner>.<manifest id>` from the GitHub user or organization that owns the repository (`acme` for `github.com/acme/gleam-syntax`), and Manta installs under that `id`. A Git URL install uses the URL's owner and a folder uses `local`. The manifest's `publisher` is deprecated and ignored. Manta does not check the owner for catalogs you add yourself; their `id` is what they say.",
  '- **Listed names are pinned to GitHub ids.** The community catalog records the numeric owner and repository ids when an extension is first listed, pauses new versions after a rename or transfer until confirmed, and refuses a repository that was deleted and recreated under the same name. Each listed version is permanent: a moved tag never replaces it.',
  "- **Reserved names install only from Manta's official catalog.** The publishers `stablyai`, `official`, `anthropic`, `openai`, `github` and any starting `orca` (any case), and ids starting `orca-`, are refused from any other catalog, a Git URL or a local folder. A catalog that lists one is refused whole. `pnpm validate:plugin` rejects these publishers except `stablyai`.",
  "- **Trust comes from the catalog's address.** Manta labels an extension with where it came from: the Official mark for Manta's catalog, otherwise the catalog's name and the owner in its Git URL (`github.com/acme`, `gitlab.com/acme/tools`), never the manifest's text. Development folders show `Dev · unverified`, Git URL installs `Unverified`.",
  '- **An install stays with its catalog.** Manta records the catalog each extension was installed from and updates it only from there. When another catalog lists the same id, the extension page says so, and switching means removing the extension and installing it again.',
  '',
  '## Categories',
  '',
  "Manta's extension browser folds related `categories` slugs into one filter and shows an unknown slug as its own. Pick the slug for what the extension adds:",
  '',
  '- **Languages:** `languages`, `syntaxes`, `syntax`. Syntax highlighting and grammars for programming languages.',
  "- **Translations:** `language-packs`, `localization`, `i18n`, `translations`. Language packs that show Manta's interface in another language.",
  '',
  '## One repository can hold many extensions',
  '',
  "Give each extension its own directory and set `source.path` to it. Manta downloads the pinned commit but installs only that directory, and `contentHash` covers only its files, so a commit that changes a sibling extension leaves this extension's hash, and its users, untouched. Moving an extension to another directory counts as moving repositories: users review the update before it installs.",
  '',
  '```json',
  '{ "id": "acme.gleam-syntax", "source": { "kind": "git", "url": "https://github.com/acme/manta-extensions.git", "ref": "main", "path": "extensions/gleam-syntax" } }',
  '```',
  '',
  "Run `pnpm validate:plugin extensions/gleam-syntax` in that repository to print the directory's `path` and its release entry. Listing images stay relative to the catalog repository.",
  '',
  '## Install links',
  '',
  "An install link opens Manta at an extension's page in Extensions. It never installs: the user reads the page and presses Install, and the usual review applies. If extensions are off, the page waits behind **Turn on extensions**.",
  '',
  '```text',
  'orca://plugins/<publisher>.<id>?catalog=<official | community | catalog Git URL>',
  '```',
  '',
  "- `catalog` defaults to `official`. `community` is the community catalog. Any other value must be an HTTPS or SSH Git URL of at most 512 characters, read at its `main` branch, without a password or token. Manta asks **Add catalog …?** before fetching a catalog the user hasn't added, and that includes `community`.",
  "- Reserved publishers (above) are accepted only with the official catalog. A link longer than 2048 characters, with another query parameter, or with an id that isn't `<publisher>.<id>` shows a short error and does nothing else. Repeats of the same link within a few seconds are ignored.",
  '- Browsers and README viewers often block custom schemes, so link to a web redirect page when available.',
  '',
  '## Clients before format 2',
  '',
  `Manta reads \`manta-catalog.json\` and legacy \`${PLUGIN_CATALOG_FILENAME}\` first, and falls back to \`${PLUGIN_MARKETPLACE_FILENAME}\`. That older file is frozen: shipped clients reject any key they do not know, so it carries only \`name\`, \`owner\` and each extension's \`id\`, \`source\`, \`description\` and \`categories\`, and leaves out entries with a \`source.path\`, which those clients would install from the repository root. Generate it from \`${PLUGIN_CATALOG_FILENAME}\` rather than editing two files:`,
  '',
  '```sh',
  `node config/scripts/export-legacy-plugin-catalog.mjs ${PLUGIN_CATALOG_FILENAME} ${PLUGIN_MARKETPLACE_FILENAME}`,
  '```'
]
