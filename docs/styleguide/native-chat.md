# Native chat typography and color

Read before changing anything under `src/renderer/src/components/native-chat/`. Core rules: [`docs/STYLEGUIDE.md`](../STYLEGUIDE.md). `pnpm lint` enforces the type scale, softened-foreground, and focus-ring rules below (`config/ast-grep/rules/native-chat-*.yml`).

## Chat type scale

The native chat uses these steps and no others. Never write an arbitrary size (`text-[13px]`) inside `components/native-chat/`.

| Step                 | Default | Use it for                                                                           |
| -------------------- | ------- | ------------------------------------------------------------------------------------ |
| `text-sm`            | 15px    | Message prose, card titles and bodies, the composer                                  |
| `text-chat-activity` | 13px    | Tool, reasoning, status, notice and agent activity rows, and the details they expand |
| `text-xs`            | 12px    | Labels, timestamps, counters, secondary lines under a row                            |
| `text-2xs`           | 11px    | Captions, attribution, uppercase category labels                                     |
| `text-3xs`           | 10px    | Badges and mono pills                                                                |
| `text-chat-code`     | 13px    | Code blocks, diffs, commands and tool output                                         |

The chat root (`.native-chat-appearance`) redefines these steps from the Text size setting, so every tier scales together; `text-chat-code` follows the Code text size setting. `text-sm` is the Text size itself (15px by default), on one line height for UI chrome (24px); message markdown follows the Line height setting once that is changed. `text-chat-activity` sits on 1.55 and markdown tables on 1.45 with tabular figures; both scale in proportion to a custom Line height (`--chat-line-height-scale`, floored at 1.2). Code blocks, commands and tool output in the chat sit on 1.56. A reply (`native-chat-prose` beside `text-sm`) reads in the serif voice, one step above the Text size (16px) on a 1.68 line height (`--chat-prose-line-height`, 27px). A chosen chat font, a custom interface font or Match terminal replaces the serif, and the reply then sits at the Text size on 1.62. The smaller steps, the spacing unit, icons, padding and row heights follow the UI size: the Text size, except 14px at the default, so they keep their earlier sizes (spacing 4px).

- Code, diffs, tool output and other `font-mono` text in the chat use the bundled JetBrains Mono (OFL, `--chat-code-font-family`). A chosen editor font, a custom terminal font or Match terminal replaces it.
- Use spacing-scale utilities (`size-3.5`, `min-h-6.5`, `pl-3.25`), not pixel lengths (`min-h-[26px]`), or the element stays fixed while the rest scales.
- Size an element with one of these utilities only: a CSS rule that sets `font-size` outside a layer silently overrides them.
- A reply spaces its blocks in `em` through `--chat-block-gap`, `--chat-list-gap` and `--chat-item-gap` (0.85em between paragraphs, 0.95em around lists, 0.32em between list items). Other chat markdown, such as user messages, cards and reasoning, keeps the tighter defaults in `native-chat-markdown.css`.

## Text colour, hover and focus

- **Primary text on the chat canvas** uses `text-chat-foreground`, and `text-chat-foreground-strong` for titles, hover and emphasis; both follow the Contrast setting. Markdown bold and headings keep the surrounding text color and stand out by weight. Don't soften `text-foreground` by hand (`text-foreground/85`). `text-foreground` is for text on a lifted surface inside the chat.
- **Reply links and list markers:** links in a reply take the surrounding text color and a 1px underline that darkens on hover and focus; other chat markdown keeps `--chat-link`. Bullets use `--chat-hint` and list numbers `--chat-foreground-faint`.
- **Secondary text on the chat canvas** (transcript rows, notices, labels between messages) uses `text-chat-foreground-faint`. `text-muted-foreground` is for text on a lifted surface inside the chat: cards, menus, popovers and the docks above the composer.
- **Row hover** in the transcript is `hover:bg-accent/20`. Buttons, menu items and card controls use `hover:bg-accent`.
- **Focus rings:** full-width transcript rows use the inset ring (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring`) so it isn't clipped by the scroll container; standalone controls use `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`. Inside the chat `--ring` is `--chat-focus-ring`, which clears 3:1 on the canvas; don't lower its opacity.
- **Theme overrides:** plugin themes can set `--chat-bold-foreground`, `--chat-muted-foreground`, `--chat-inline-code`, `--chat-inline-code-foreground`, `--chat-code-block`, `--chat-selection` and `--chat-selection-foreground`. They feed `text-chat-foreground-faint`, `bg-chat-inline-code-surface`, `bg-chat-code-surface` and the chat root's `::selection`, so use those rather than reading the theme tokens directly.
- **Syntax colors:** code blocks, diffs and the markdown editor highlight with the warm manta-ui palette (`manta-syntax-themes.ts`, one role per token class: rust keywords at weight 500, green strings, amber numbers, blue functions, plum types). Monaco keeps the VS Code themes on purpose. Don't reintroduce light-plus/dark-plus or per-language color tweaks.
- **Surfaces:** in the built-in palette the chat canvas is `--background` in both themes. The composer and cards rise from it (`--card`); your messages and code blocks take `--cds-user-message` and `--cds-code-block`, which are recessed in dark. A plugin or terminal palette derives all of these from foreground mixes instead.
- **Selection** inside the chat is the link hue mixed into the canvas (close to the system highlight), with selected text in the full foreground so every role stays 4.5:1. Don't add per-component `selection:` colors in transcript text.
- **State colours:** warnings use `text-chat-warning`; diff lines use `text-chat-diff-added` / `text-chat-diff-removed`; what the reader has not seen yet uses `text-chat-unread`. They are mixed toward the foreground so they pass text contrast in light and dark. Don't use raw palette colours (`text-yellow-500`) or the git decoration tokens for text on a tinted row.
