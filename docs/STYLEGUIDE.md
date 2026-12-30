# Manta UI Style Guide

Manta follows the [manta-ui](https://github.com/wukongnotnull/manta-ui) design system skill. Use it for the design, not the application UI from `upstream`. Ship local styles and system font fallbacks; never fetch the reference at runtime.

The shell frames the work. Separate the sidebar, document and controls with warm neutral surfaces. Use Clay to identify the main action and keyboard focus. A selected row is a neutral highlight, not another primary button. Status colors describe actual state.

## Tokens

1. **Reference values** in [`main.css`](../src/renderer/src/assets/main.css) define each built-in scheme. `--cds-*` is an implementation detail, not a component API.
2. **Semantic variables** such as `--card` and `--card-foreground` are the contract with app themes. Resolve both at the same scope. Keep security surfaces isolated from plugin overrides and chat independent of the surrounding scheme.
3. **Tailwind utilities** bind semantic roles through `@theme inline`. Use regular `@theme` for values that must resolve at the point of use, such as floating shadows. Register new text steps in `src/renderer/src/lib/class-names.ts` so `cn()` retains both size and color.
4. **Recipes** in [`components/ui`](../src/renderer/src/components/ui/) combine tokens into reusable controls. Use a variant before adding CSS. Add a role only if the reference and existing roles cannot express the need; verify both schemes and plugin fallback behavior.

## Color

| Layer     | Manta utilities                      | Purpose                                                                   |
| --------- | ------------------------------------ | ------------------------------------------------------------------------- |
| Surface 0 | `bg-sidebar text-sidebar-foreground` | Outer frame, rail and worktree navigation                                 |
| Surface 1 | `bg-background text-foreground`      | Workspace canvas and page content                                         |
| Surface 2 | `bg-card text-card-foreground`       | Content cards; editors use `editor-surface` and their own theme           |
| Surface 3 | `bg-field text-foreground`           | Raised text fields and select triggers; `border-input` is the strong edge |
| Popover   | `bg-popover text-popover-foreground` | Opaque menus above arbitrary content                                      |
| Dialog    | `bg-dialog-surface text-foreground`  | Blocking decisions and sheets above a scrim                               |

Use `text-muted-foreground` for readable secondary copy, not opacity on a container. Normal text needs 4.5:1 against the actual painted surface. The built-in CDS primary button reproduces white on Clay (`#d97757`, 3.12:1), a known exception that does not meet this target. Do not extend that exception to other text. Keep `bg-primary text-primary-foreground` paired on app surfaces and use the custom theme's own pair on themed controls.

Idle rows are transparent. Use `bg-accent` for hover, `bg-selected` for a menu cursor or pressed control, and `data-current` for persistent navigation. Keep the jump palette's inset keyboard highlight. Use `border-border` for a hairline and `ring-ring` for focus. Use `destructive` for irreversible actions, not Cancel. Git and diff colors stay confined to source control. See [color roles](./styleguide/color.md).

## Typography

The default is `system-ui` with the reference's installed sans and CJK fallbacks. Keep user-selected fonts first. Use `font-mono` for code and literal paths; respect editor, terminal and [native chat](./styleguide/native-chat.md) overrides. The serif voice (`font-prose` titles and chat replies) is the bundled Newsreader (OFL), and chat code defaults to the bundled JetBrains Mono (OFL). CJK text falls through to the system serif of the reader's language (`data-cjk-locale`: the UI language, else the system's), which also draws the em dash for Chinese and Japanese readers. Do not bundle proprietary typefaces.

| Role                    | Utility                 | Size at a 16px root |
| ----------------------- | ----------------------- | ------------------- |
| Compact metadata        | `text-3xs` / `text-2xs` | 10 / 11px           |
| Extra-small action      | `text-control-xs`       | 11.5px              |
| Caption                 | `text-xs`               | 12px                |
| Dense row or code label | `text-footnote`         | 13px                |
| Interface body          | `text-sm`               | 14px                |
| Section heading         | `text-heading`          | 15px                |
| Prose                   | `text-base`             | 16px                |
| Page title              | `text-title`            | 22px                |

Use normal tracking for body copy, medium weight for controls and semibold for headings. Keep optical weight adjustments in the theme. Inputs use at least 16px on narrow viewports to avoid mobile focus zoom. Do not shrink the root font to make a panel fit.

## Spacing and layout

Use the 4px spacing grid with half steps for dense controls. Start with 6px between an icon and its label, 8px between actions, 12px inside a compact panel and 16px between field groups. Use layout tokens for tab strips, pane headers and gutters rather than resizing hit areas to match visible lines.

Settings use `SettingsGroup` for titled row groups, a 20px inner inset, minimum 44px rows, 28px selects, `text-settings-detail` for help and `text-settings-heading` for headings. Keep the 720px content measure and 32px desktop gutters; adapt to narrow views without clipping controls.

### Groups, pill tabs, and pane cards

Canonical token definitions live in `main.css` (app canvas, pills, and layout spacing) and `terminal.css` (terminal-surface pane tokens):

- **Groups:** groups draw no frame. Main-window groups are separated by 1px seams (the `--split-divider` line, or the Settings divider color when changed from its default) whose invisible grab area reaches past the line, and kept off the tab rows beside it. The workspace content sits flush against the shell frame (`--shell-frame`), which the rail, header row, left sidebar, right sidebar and status bar share; neighboring surfaces separate with 1px hairlines rather than a floating card radius or inset. When the docked app rail is visible with the left sidebar collapsed, the top 36px header row and top tab strips stay on `--shell-frame` so the workspace edge never crosses the traffic lights. Tab strips sit on the pane surface (`--tab-active-base`, which resolves to `--background` for built-in themes and `--tab-bar`/`--card` for plugin themes) with a 1px `--sidebar-border` line under them, and the active pill mixes `--foreground` into that surface (`--tab-contrast-mix`).
- **Pill tabs and strip:** tabs render as pills (`rounded-md`, `h-pill`) with no underline; unfocused groups signal state through a softer active pill and muted strip actions rather than a strip tint or group opacity.
- **Pane cards:** every unzoomed workspace pane (terminals, native chat, rooms, browsers, emulators, editors, diffs, and the split landing) is one square hairline card (`PaneCard` / `.pane-card-slot` + `.pane-card`) that fills its group. Group cards keep a transparent border and overhang their clip by it on the right, bottom and left (`data-flush-edges`), so seams never double up; in forced colors a split group's focused card keeps a Highlight outline. Split terminal panes share their group's card and divide with the terminal divider line (Settings color and thickness, default 3px); every terminal pane (single or split) carries a quiet borderless sans header (`h-pane-card-header`, `font-sans text-2xs font-medium`). Full app pages (Settings, Activity, Space, Mobile, the rail pages, and the no-workspace landing) are not panes: their content sits flush, with no pane card.
- **Terminal surface polarity:** pane-card borders, headers, and sub-labels follow the terminal's own background polarity via `[data-pane-title-surface]` rather than the app theme, keeping custom light or dark terminal themes legible; a split leaf showing native chat overrides `[data-pane-title-surface]` to match its chat canvas.

## Radius and elevation

`rounded-xs`, `sm`, `md`, `lg`, `xl`, `2xl` and `3xl` map to 2, 4, 6, 8, 12, 16 and 24px at the default root. Use `rounded-full` only for pills and circles. Joined controls keep square interior corners.

- Start with a single hairline. Fields and embedded cards may add `shadow-xs`.
- Separators (`border-t/b/l/r/x/y`, `divide-*`, `Separator`, menu rules) are `--hairline` wide: one device pixel on 2x and 3x displays. `border` outlines a surface or control and stays 1px.
- Use `shadow-floating` for popovers, menus, dialogs and sheets. Pair it with an opaque surface so text behind the overlay cannot show through. Do not add component-local dark shadows.
- Use `shadow-notice` with the notice surface and border for notifications over arbitrary editor or terminal content. Never use elevation to signal keyboard focus.

## Components

Use the [control reference matrix](./styleguide/components.md#control-reference) for the reference-specific dimensions, colors and motion that override general guidance.

Keep Radix, cmdk and IME wrappers responsible for behavior. Preserve public variants, refs, slots, portal targets and keyboard semantics. Merge overrides last with `cn()`. Follow the [primitive guide](./styleguide/components.md) for component choice, icons, shortcut labels and form anatomy.

| Family           | Recipe                                                | Rules                                                                                                                 |
| ---------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Actions          | `button.tsx`                                          | Clay `default` sparingly; `strong` confirms a dialog; no `outline` in bordered surfaces. Icon controls match the row. |
| Fields           | `field-surface.ts`                                    | Share border, fill, focus and invalid states. Embedded fields defer the frame to their parent.                        |
| Selection        | `checkbox`, `switch`, `radio-group`, `tabs`, `toggle` | Show a mark, position or active outline in addition to color. Keep the state visible during pending work.             |
| Lists            | `menu-item.ts`, `command-list-variants.ts`            | Preserve keyboard highlighting, disabled items and current-row semantics.                                             |
| Floating content | `menu-surface.ts`                                     | Menus own their inset. Popovers, selects and hover cards share the floating frame.                                    |
| Blocking content | `modal-surface.ts`                                    | Dialogs have 16px corners. Sheets share their elevation and attach to an edge.                                        |
| Feedback         | `Badge`, `Progress`, `LoadingSpinner`, `sonner`       | Inline for persistent status, toast for transient results. Respect reduced motion.                                    |

- Every dialog asking the user to trust, approve, run, or remove code (including plugin provenance/approval) uses `DialogContent surface="security"` so plugin themes can't restyle it; add `scrollable` when the whole dialog scrolls. Trust decisions outside a dialog (agent approval card, certificate override) go in `SecuritySurface`.
- Above a modal, older toasts sit behind its backdrop, dimmed and inert. Pressing one, or a new toast arriving, brings toasts forward; then close and actions work and the modal stays open with focus and unsaved input intact. Running a navigating action from there is an escape hatch and is tracked (`toast_action_over_modal`).
- **Tooltips** only name controls: never for visibly labeled controls, interactive content, or critical messages (those go inline). Use the app-root `TooltipProvider`, `<TooltipTrigger asChild>`, and `side="top" sideOffset={4}` by default ([spec](./styleguide/components.md#tooltips)).
- **Icons:** `lucide-react` only, default `size-4`, default stroke, color inherited from text. Loading is `<Loader2 className="size-4 animate-spin" />` ([spec](./styleguide/components.md#icons)).
- **Shortcut chips:** always `<ShortcutKeyCombo />` (or `<DropdownMenuShortcut>` in menus), never a one-off `<kbd>` or keys baked into label strings. The label MUST match the platform's actual binding. Never on Cancel, Dismiss, or `link` actions ([spec](./styleguide/components.md#keyboard-shortcut-chips)).
- **Forms:** follow `settings/SettingsFormControls.tsx`; errors via `aria-invalid`, never a hand-painted ring ([spec](./styleguide/components.md#form-anatomy)).
- **Scrollbars:** use `.scrollbar-sleek`, `.scrollbar-editor`, or `.worktree-sidebar-scrollbar` (sidebar only); don't write a fourth ([spec](./styleguide/components.md#scrollbars)).

## Motion and states

Use `duration-150 ease-swift` for high-frequency control feedback. Apply press scaling only under `motion-safe`. Reduced motion must preserve state changes without requiring movement. Focus must remain visible on filled actions, at clipped edges and in forced colors. Set `aria-invalid` on the control and provide a readable error. Loading must not change the control width or move the next action.

## UX rules

These apply to every UI change. Rationale: [ux-rules.md](./styleguide/ux-rules.md). Reviewing a screen: [ux-review-rubric.md](./styleguide/ux-review-rubric.md).

- **UI copy must not overclaim.** Never imply the app took an action, made a decision, or observed a fact without real state or result data. Use neutral process language while pending; reserve result verbs ("skipped", "protected", "found", "verified", "deleted") for actual results. Copy is typo-free, concise, specific, and free of filler ("please", "simply", "just").
- **Match in-flight feedback to duration:** 0–100 ms none; 100 ms–1 s disabled only; 1–3 s disabled + spinner or label swap; 3 s+ or multi-step stage labels/progress. Pre-reserve space for label/icon swaps (`width`, not `min-width`). Bind disabled immediately; defer visible loading ~200 ms so local stays clean and SSH gets feedback.
- **Match siblings:** adjacent components in the same flow share icons, shortcut conventions, and submit semantics. Diverge only for a real role difference, or fix both. With no sibling, match the surrounding chrome.
- **Fold arrows lead section headings:** a heading that folds puts its chevron before the title (down while open, right while folded), so every arrow sits in one column whatever the title's length; titles of headings that don't fold line up with the folding ones. Only a full-width accordion row with trailing controls puts its chevron at the far end.
- **Keep the back-out path quiet:** Cancel, Dismiss, Close, and Discard are not destructive: ghost, no color, no shortcut chip, no animated affordance. Esc still works.
- Primary action obvious; common workflows in 1–2 actions; default focus on the likely field or primary action; Enter submits it, Esc backs out.
- Respect reduced motion per element: `motion-reduce:` for movement, still-but-working states for spinners (`LoadingSpinner`), and `motionSafeScrollBehavior()` for scripted scrolls.
- Missing data shows a direct action to acquire it. Toasts for transient results; inline persistent errors when the user must read, retry, copy, or act.

## Cross-platform

Every UI change must hold up on macOS, Linux, and Windows, in light and dark mode.

- Never hardcode `e.metaKey`: choose `metaKey` on Mac and `ctrlKey` elsewhere via `navigator.userAgent.includes('Mac')`. Menu accelerators use `CmdOrCtrl`.
- Labels show `⌘` / `⇧` on Mac and `Ctrl+` / `Shift+` elsewhere, matching the actual binding.
- On Mac, keep hit targets out of the traffic-light gutter (`titlebar-traffic-light-pad`).
- Loading, focus, and animation must hold up under 50–200 ms of SSH latency; verify under simulated latency or real SSH, not local only.

## Verification

Render seeded [component fixtures](./agents-md-refs/component-fixtures.md) with `ORCA_BACKGROUND_LAUNCH=1 pnpm fixtures:shot ui/button:variants ui/field-surface:narrow --theme both`. Check keyboard focus, light and dark contrast, clipped labels, narrow layout and overlays above busy content. For full application checks use hidden renderers only. Never capture real user data.

## When this guide is silent

Check manta-ui first, then the closest Manta primitive and its callers. Resolve conflicting guidance in favor of manta-ui. Keep any accessibility adjustment in the shared recipe and document the reason here.
