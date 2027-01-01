import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import * as Slot from 'radix-ui/slot'

import { cn } from '@/lib/class-names'
import { FIELD_SURFACE_CLASS, SELECT_FIELD_CLASS } from './field-surface'

const primaryButtonClasses = 'bg-control-fill text-control-ink hover:bg-control-hover'
const secondaryButtonClasses =
  'bg-control-secondary text-control-secondary-ink hover:bg-control-secondary-hover'

const outlineButtonClasses =
  'border border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground'

const mutedGhostButtonClasses = 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'

const disabledOnAccentButtonClasses =
  'disabled:bg-accent disabled:text-muted-foreground disabled:opacity-100 disabled:hover:bg-accent disabled:hover:text-muted-foreground'

// Disabled composer actions read as neutral grey, never faded --primary accent.
const composerDisabledButtonClasses =
  'disabled:bg-foreground/12 disabled:text-muted-foreground disabled:opacity-100'

// A focus ring drawn inside the button, for controls at the edge of a clipped list or pane.
const insetFocusRingClasses =
  'focus-visible:shadow-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

const buttonVariants = cva(
  "cds-button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg cursor-pointer text-footnote font-medium whitespace-nowrap select-none motion-reduce:transition-none outline-none focus-visible:shadow-focus-glow focus-visible:ring-[1.5px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35 aria-disabled:opacity-35 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      pressFeedback: {
        fill: 'active:scale-none active:bg-control-ghost-selected!'
      },
      variant: {
        default: primaryButtonClasses,
        combobox: SELECT_FIELD_CLASS,
        // Borderless filled value field, for selectors that read like an input.
        field: `${FIELD_SURFACE_CLASS} justify-between font-normal hover:bg-control-field/85`,
        'picker-item':
          'w-full min-w-0 justify-start text-left font-normal whitespace-normal wrap-anywhere hover:bg-accent aria-expanded:bg-accent data-[picker-highlighted=true]:bg-accent aria-pressed:bg-selected aria-pressed:font-medium focus-visible:ring-inset',
        'composer-primary': `${primaryButtonClasses} ${composerDisabledButtonClasses}`,
        'composer-secondary': `${secondaryButtonClasses} ${composerDisabledButtonClasses}`,
        destructive: 'bg-control-danger text-control-danger-ink hover:bg-control-danger-hover',
        outline:
          'bg-transparent font-normal text-control-outline inset-ring inset-ring-control-outline-edge hover:bg-control-outline-hover',
        // Toggle tabs in the worktree-jump palette: ghost-muted rows whose selected fill comes from aria-selected.
        'palette-tab':
          'aria-selected:bg-foreground/[0.06] aria-selected:font-medium aria-selected:text-foreground aria-selected:hover:bg-foreground/[0.11] dark:aria-selected:bg-foreground/[0.09] dark:aria-selected:hover:bg-foreground/[0.14]',
        'orchestration-tab': `${outlineButtonClasses} border-(--crew-border) bg-(--crew-surface) text-card-foreground shadow-floating dark:border-(--crew-border) dark:bg-(--crew-surface) dark:hover:bg-accent dark:hover:text-accent-foreground`,
        // An outline that must read as a control on a card: its border reaches 3:1 in both themes.
        'outline-strong': `${outlineButtonClasses} border-muted-foreground/75 hover:border-muted-foreground dark:border-muted-foreground/60 dark:hover:border-muted-foreground`,
        secondary: secondaryButtonClasses,
        // The neutral confirmation (Save, Create, Done), where Clay would overstate the action.
        strong: 'bg-foreground text-background hover:bg-muted-foreground',
        // A tonal pill in dense app/connector rows: slightly higher contrast and a 1px inset hairline than shared `secondary`.
        'secondary-pill':
          'bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_4.5%)] text-secondary-foreground outline-solid outline-1 -outline-offset-1 outline-black/12 hover:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_10.5%)] dark:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_6.5%)] dark:outline-white/12 dark:hover:bg-[color-mix(in_srgb,var(--secondary),var(--secondary-foreground)_11.5%)]',
        // A notice's one solid call to action, filled with the theme's accent (its link colour, which
        // each theme sets) and the label derived for it; the built-in accent when no label reads on
        // the theme's. Hover moves 12% toward the neutral opposite of that label (see main.css), so
        // it darkens under a light label and lightens under a dark one.
        'theme-accent':
          'bg-theme-accent-fill text-theme-accent-foreground hover:bg-theme-accent-fill-hover',
        'notice-primary': 'bg-popover-foreground text-popover transition-none hover:underline',
        ghost:
          'bg-transparent text-control-ghost hover:bg-control-ghost-hover hover:text-foreground aria-pressed:bg-selected aria-pressed:text-foreground',
        // A quiet secondary action under a title, such as a toast's "Show list": muted until hovered.
        'ghost-muted': mutedGhostButtonClasses,
        // `ghost-muted` at the edge of a clipped pane, where an outset focus ring would lose a side.
        'ghost-muted-inset': `${mutedGhostButtonClasses} ${insetFocusRingClasses}`,
        // `ghost-muted` for a quiet Remove that turns red only while hovered.
        'ghost-muted-destructive': 'text-muted-foreground hover:bg-accent hover:text-destructive',
        // `ghost-muted` for a Details toggle that stays filled while its list is open.
        'ghost-muted-disclosure': `${mutedGhostButtonClasses} data-[active=true]:aria-[expanded=false]:bg-control-ghost-selected aria-expanded:bg-accent aria-expanded:text-accent-foreground`,
        // A row action over its hovered row's accent fill, where ghost's accent hover would not show.
        'ghost-on-accent': `text-accent-foreground hover:bg-foreground/10 ${disabledOnAccentButtonClasses}`,
        // `ghost-on-accent` at a clipped list's edge, where an outset ring would lose a side.
        'ghost-on-accent-inset': `text-accent-foreground hover:bg-foreground/10 ${disabledOnAccentButtonClasses} ${insetFocusRingClasses}`,
        // `ghost-on-accent`'s outlined partner: outline's accent hover would not show on the accent fill.
        'outline-on-accent': `${outlineButtonClasses} hover:bg-foreground/5 ${disabledOnAccentButtonClasses} disabled:border-border disabled:shadow-none disabled:hover:border-border dark:disabled:border-border dark:disabled:bg-accent dark:disabled:hover:bg-accent`,
        disclosure: 'text-xs focus-visible:ring-inset hover:bg-accent hover:text-accent-foreground',
        'ghost-inset': `hover:bg-accent hover:text-accent-foreground transition-colors ${insetFocusRingClasses}`,
        // Keep icon states visible on muted fields, which share accent's light-theme fill.
        'muted-field-icon':
          'text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground focus-visible:bg-foreground/[0.08] focus-visible:text-foreground aria-expanded:bg-foreground/[0.08] aria-expanded:text-foreground data-[state=open]:bg-foreground/[0.08] data-[state=open]:text-foreground aria-pressed:bg-foreground/15 aria-pressed:text-foreground data-[active=true]:bg-foreground/15 data-[active=true]:text-foreground',
        // The head queued card's Steer: ghost, filled as the primary while the composer previews Steer queued.
        'queued-head-steer':
          'hover:bg-accent hover:text-accent-foreground [[data-native-chat-root]:has([data-native-chat-steer-preview=steer-queued])_&]:bg-primary [[data-native-chat-root]:has([data-native-chat-steer-preview=steer-queued])_&]:text-primary-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
        // A link in muted prose that must read as clickable at rest, such as a held ask's "send anyway":
        // foreground, always underlined, at the sentence's weight.
        'link-underlined':
          'font-normal text-foreground underline underline-offset-2 focus-visible:ring-2',
        // A quiet secondary link, such as a dialog footer's "Manual steps".
        'link-muted':
          'text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
        // A body-weight link beside muted status text, such as "Couldn't check devbox  Retry": foreground so it reads as a link, underlined on hover.
        'link-quiet': 'font-normal text-foreground underline-offset-4 hover:underline',
        // A link-style action on an error line, e.g. "Delete anyway" under a failed row.
        'destructive-link': 'text-destructive underline-offset-4 hover:underline',
        'menu-launch': 'min-w-0 flex-1 justify-start rounded-l-lg rounded-r-none text-foreground',
        'menu-segment': 'rounded-l-none border-l border-border',
        // A row's trailing chevron in a menu list: spacing separates it, not a rule.
        'menu-segment-flush': 'rounded-l-none',
        'pane-title': 'pane-title-split-trigger',
        'pane-title-close': 'pane-title-close',
        // An auxiliary panel's compact section label or quiet row action.
        'panel-section':
          'bg-transparent font-normal text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        // A quiet row's Remove: text only until hover, so it does not compete with the row's actions.
        'ghost-destructive':
          'text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15',
        // A status that is also its fix, e.g. "Update in Slack": loud colour, link weight.
        'warning-link': 'text-status-warning-foreground underline-offset-4 hover:underline',
        // An inline action in a menu row, e.g. an account's Sign in: accent text, underlined while hovered or highlighted.
        'theme-accent-link': `text-theme-accent underline-offset-4 hover:underline focus:underline ${insetFocusRingClasses}`,
        // A quiet filled action inside a menu, e.g. the account card's Sign in. `!` beats the menu item's
        // row radius, padding and transparent focus fill; the ring skips :hover as Radix focuses on hover.
        'soft-fill':
          'rounded-sm! bg-foreground/10 has-[>svg]:px-2.5! text-foreground hover:bg-foreground/18! focus-visible:bg-foreground/18! focus-visible:ring-0 dark:hover:bg-foreground/20! dark:focus-visible:bg-foreground/20! [&:focus-visible:not(:hover)]:ring-2 [&:focus-visible:not(:hover)]:ring-ring [&:focus-visible:not(:hover)]:ring-inset',
        // A chat notice's quiet icon tool: faint until hovered or open; pressed fills with the theme accent.
        'chat-tool':
          'text-chat-foreground-faint hover:bg-accent hover:text-chat-foreground aria-expanded:bg-accent aria-expanded:text-chat-foreground aria-pressed:bg-theme-accent/16 aria-pressed:text-theme-accent aria-pressed:hover:bg-theme-accent/22 aria-pressed:hover:text-theme-accent',
        // A full-width navigation row on a chat dock launcher surface.
        'chat-nav':
          'text-chat-foreground-strong hover:bg-chat-composer-border/30 focus-visible:bg-chat-composer-border/30',
        // The chat media viewer (theme-adaptive frosted chrome): active affirmative action in mark blue.
        'media-note':
          'bg-media-note text-media-note-foreground hover:bg-media-note-hover focus-visible:ring-media-note-ring',
        // Standalone floating button over the scrim (e.g. top-right Close).
        'media-tool':
          'border border-media-surface-border bg-media-surface text-media-paper-foreground backdrop-blur-md hover:bg-media-surface-hover focus-visible:ring-media-note-ring aria-disabled:opacity-40',
        // Quiet icon or compact text control inside the bottom floating dock.
        'media-dock-ghost':
          'text-media-paper-foreground/85 hover:bg-media-surface-hover hover:text-media-paper-foreground focus-visible:ring-media-note-ring aria-disabled:opacity-35',
        // Monochrome primary action inside the floating dock at rest (switches to `media-note` when active).
        'media-dock-cta':
          'bg-media-paper-foreground/10 text-media-paper-foreground hover:bg-media-paper-foreground/16 focus-visible:ring-media-note-ring aria-disabled:opacity-40',
        // A secondary action on the viewer's notes panel.
        'media-paper':
          'border border-media-paper-border bg-media-paper text-media-paper-foreground hover:bg-media-paper-hover focus-visible:ring-media-note/50',
        // A quiet action on the notes panel.
        'media-paper-ghost':
          'text-media-paper-muted hover:bg-media-paper-hover hover:text-media-paper-foreground focus-visible:ring-media-note/50',
        // A pull request's Merge: the one solid green action, in both themes.
        merge: 'bg-workspace-status-review text-white hover:bg-workspace-status-review/90',
        // A small red failure chip the user can open, e.g. a failed rebase.
        'destructive-chip':
          'border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive',
        // The sidebar's primary navigation action (New session): Clay text on the row hover fill.
        'sidebar-primary':
          'font-semibold text-primary hover:bg-worktree-sidebar-accent focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring',
        // A sidebar card details-row chip (e.g. agent mark stack): no background fill, subtle text emphasis on hover or while expanded.
        'sidebar-chip':
          'text-muted-foreground hover:text-worktree-sidebar-foreground aria-expanded:text-worktree-sidebar-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring',
        // A filled sidebar card details-row chip (e.g. inline child worktree toggle): separates clearly from idle and active sidebar cards in every theme.
        'sidebar-chip-filled':
          'border border-worktree-sidebar-foreground/8 bg-worktree-sidebar-foreground/8 text-worktree-sidebar-foreground hover:bg-worktree-sidebar-foreground/14 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring dark:border-worktree-sidebar-foreground/10 dark:bg-worktree-sidebar-foreground/10 dark:hover:bg-worktree-sidebar-foreground/16',
        // Borderless tab-strip pill action (e.g. Move back in popped-out window headers).
        'strip-pill':
          '[-webkit-app-region:no-drag] border border-transparent bg-pill-hover-bg text-tab-inactive-foreground hover:bg-pill-active-bg hover:text-tab-active-foreground focus-visible:shadow-control-focus dark:hover:bg-pill-active-bg forced-colors:border-[ButtonText]',
        // Borderless tab-strip icon trigger matching the strip's + button.
        'strip-icon':
          '[-webkit-app-region:no-drag] text-tab-inactive-foreground hover:bg-pill-hover-bg hover:text-tab-active-foreground focus-visible:shadow-control-focus dark:hover:bg-pill-hover-bg',
        // An invisible hit layer over a host that paints its own state (a timeline row, a card's
        // stretched link, a rail edge grab): no fill, color or shape of its own, only the focus ring.
        // Pair with size `inlineInherit` so the layer takes the host's type and never imposes a box.
        'hit-zone': 'font-normal whitespace-normal focus-visible:ring-inset'
      },
      size: {
        default: 'h-8 px-3',
        field: 'h-8 px-2.5',
        'picker-item': 'h-auto min-h-7 gap-2 rounded-lg px-2.5 py-1.5 text-xs',
        'picker-field': 'h-auto min-h-9 gap-2 px-3 py-2',
        xxs: 'h-5 gap-1 rounded-sm px-1.5 text-2xs',
        xs: "h-6 gap-1 rounded-md px-2 text-control-xs [&_svg:not([class*='size-'])]:size-3",
        // `xs` at 11px with tighter horizontal padding for equal-width paired buttons in narrow sidebars.
        'xs-tight': "h-6 gap-1 rounded-md px-1 text-2xs [&_svg:not([class*='size-'])]:size-3",
        // `xs` at 13px with a 6px radius, for the one action in a 36px browser notice bar.
        'xs-notice': 'h-6 gap-1 rounded-sm px-2.5 text-footnote',
        // `sm` at 13px/600, for primary and ghost action buttons inside toast cards.
        'sm-notice': 'h-8 gap-1.5 rounded-lg px-3 text-footnote font-semibold',
        // `xs` trimmed to its text, for an action inside a 32px status line.
        'xs-compact':
          "h-5 gap-1 rounded-md px-1.5 py-0.5 text-xs [&_svg:not([class*='size-'])]:size-3",
        // A `link` inside a sentence: no box of its own, so it wraps with the text and lines up with its edge.
        inlineText:
          "h-auto gap-1 rounded-sm p-0 align-baseline text-xs [&_svg:not([class*='size-'])]:size-3",
        // `inlineText` at the surrounding sentence's own size and line height, for prose not set in text-xs.
        inlineInherit:
          "h-auto gap-1 rounded-sm p-0 align-baseline text-[length:inherit] leading-[inherit] [&_svg:not([class*='size-'])]:size-3",
        inline: 'h-6 gap-1 px-0 has-[>svg]:px-0',
        // A ghost name inside a row label: `inline`'s height, padded so its hover fill clears the text.
        inlineChip: 'h-6 gap-1 px-1.5',
        sm: 'h-7 px-2.5 text-xs',
        // A rail page's header and toolbar bands: every control there is 28px.
        toolbar: 'h-7 gap-1.5 rounded-md px-2.5 text-xs has-[>svg]:px-2',
        // `toolbar` that collapses to a 28px square icon button below 480px.
        'toolbar-responsive':
          'h-7 gap-1.5 rounded-md px-2.5 text-xs has-[>svg]:px-2 max-[480px]:size-7 max-[480px]:px-0 max-[480px]:has-[>svg]:px-0',
        'responsive-sm':
          'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5 @max-xs:gap-1 @max-xs:px-1.5 @max-xs:text-xs @max-xs:has-[>svg]:px-1.5',
        pill: "h-7 gap-1.5 rounded-full px-3 text-xs [&_svg:not([class*='size-'])]:size-3",
        // The shared "Send N notes" button; send-notes-sm is for rows shorter than 36px.
        'send-notes': 'h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium has-[>svg]:px-2.5',
        'send-notes-sm': 'h-6 gap-1.5 rounded-md px-2.5 text-xs font-medium has-[>svg]:px-2.5',
        menu: 'h-8 gap-2 px-2 py-1.5 text-xs leading-5',
        // Button row with the type and rhythm of a dropdown menu item.
        'menu-item': 'h-8 gap-1.5 px-2 text-footnote leading-4 font-normal',
        // A launch-menu row's label segment, matching DropdownMenuItem's `launch` rows.
        'menu-launch': 'h-9 gap-2 px-2 text-footnote leading-4',
        // A sidebar navigation row with a trailing icon action.
        'sidebar-nav-action':
          'h-9 w-full justify-start gap-[9px] rounded-lg px-2.5 pr-9 text-[13.5px] leading-5',
        'chat-nav': 'h-[38px] w-full shrink-0 justify-start gap-2.5 rounded-lg px-2.5 text-sm',
        lg: 'h-10 gap-2 rounded-xl px-[18px] text-sm',
        icon: 'size-8',
        'icon-xxs': "size-5 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-xxs-round': "size-5 rounded-full [&_svg:not([class*='size-'])]:size-3",
        'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        // The dictation pill's round finish button.
        'icon-xs-round': "size-6 rounded-full [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-7',
        // Icon form of `toolbar`, for a rail page's 28px bands.
        'icon-toolbar': 'size-7 rounded-md',
        // The chat composer's round Send/Stop/Steer, and its compact form for one-line boxes.
        'icon-round': 'size-8 rounded-[10px] pointer-coarse:size-10 pointer-coarse:rounded-xl',
        'icon-round-compact':
          'size-6 rounded-lg pointer-coarse:size-8 pointer-coarse:rounded-[10px]',
        'icon-lg': 'size-10 rounded-xl',
        'icon-lg-floating': 'size-10 rounded-full shadow-floating',
        // Matches the tab strip's 26px pill height (--pill-height).
        'strip-pill':
          "h-pill gap-1.5 rounded-md px-2 text-xs font-medium [&_svg:not([class*='size-'])]:size-3",
        'strip-icon': "h-pill w-pill rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        chip: "h-4 gap-0.5 rounded px-0.5 text-3xs leading-none has-[>svg]:px-0.5 [&_svg:not([class*='size-'])]:size-2.5",
        // A sidebar card details-row chip (e.g. inline child toggle): `chip`'s height with 6px horizontal padding and 4px gap.
        'chip-padded':
          "h-4 gap-1 rounded px-1.5 text-3xs leading-none has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-2.5",
        // A fill-free sidebar card details-row chip (agent mark stack): `chip-padded`'s height and gap, flush with the row's left edge.
        'chip-flush':
          "h-4 gap-1 rounded px-0 text-3xs leading-none has-[>svg]:px-0 [&_svg:not([class*='size-'])]:size-2.5"
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
      asChild?: boolean
    }
>(function Button(
  { className, variant = 'default', size = 'default', pressFeedback, asChild = false, ...props },
  ref
) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, pressFeedback, className }))}
      {...props}
    />
  )
})

export { Button, buttonVariants }
