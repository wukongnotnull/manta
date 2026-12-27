import { createElement, useState } from 'react'
import { Button } from '@/components/ui/button'
import { SealCheck as BadgeCheck, Check } from '@phosphor-icons/react'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { pluginOfficialLabel } from '../presentation/plugin-official-label'
import { pluginDisplayPublisher } from '../presentation/plugin-author'
import { pluginDisplayText } from '../../../../../shared/plugins/plugin-display-text'
import { servedPluginHostImages } from '../../../../../shared/plugins/images/plugin-image-url'
import {
  pluginInstallCountLabel,
  usePluginInstallCount
} from '../presentation/plugin-install-count'
import { formatPluginReleaseDate } from '../presentation/plugin-release-date'
import type { PluginListEntry } from './plugin-list-entries'
import { pluginFilterKinds } from './plugin-list-filter'
import { pluginEntryCategoryIcon } from './plugin-category-icons'
import type { PluginArtPalette } from './PluginCardArt'
import { paintableThemeColorOr } from '../../../../../shared/theme/theme-color-value-policy'

type PluginCompactCardProps = {
  entry: PluginListEntry
  palettes: readonly PluginArtPalette[]
  /** Chart position, shown before the picture. */
  rank?: number
  statusText?: string
  notice?: { text: string; tone: 'destructive' | 'warning' }
  chips?: React.ReactNode
  metaDetail?: string
  action: React.ReactNode
  onOpen: () => void
  onIntent?: () => void
  onIntentEnd?: () => void
}

function CompactThumb({
  entry,
  palettes
}: {
  entry: PluginListEntry
  palettes: readonly PluginArtPalette[]
}): React.JSX.Element {
  const cover =
    servedPluginHostImages(entry.installed?.images)?.cover ??
    servedPluginHostImages(entry.listing?.images)?.cover
  const [failedCover, setFailedCover] = useState<string | null>(null)
  const [kind] = pluginFilterKinds(entry)
  return (
    <div
      aria-hidden="true"
      className="relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted text-muted-foreground"
    >
      {cover && failedCover !== cover.url ? (
        <img
          src={cover.url}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailedCover(cover.url)}
        />
      ) : palettes.length > 0 ? (
        // Why inline colour: a theme's own palette is its picture, as in the prototype's strips.
        <div className="flex size-full">
          {palettes.slice(0, 3).map((palette, index) => (
            <div
              key={index}
              className="flex min-w-0 flex-1 flex-col"
              style={{ background: paintableThemeColorOr(palette.background, 'var(--background)') }}
            >
              <span
                className="mt-2 ml-1.5 h-[3px] w-4 rounded-full"
                style={{ background: paintableThemeColorOr(palette.accent, 'var(--primary)') }}
              />
              <span
                className="mt-1 ml-1.5 h-[2px] w-5 rounded-full"
                style={{
                  background: `color-mix(in srgb, ${paintableThemeColorOr(palette.foreground, 'var(--foreground)')} 70%, transparent)`
                }}
              />
              <span
                className="mt-auto h-2.5"
                style={{ background: paintableThemeColorOr(palette.muted, 'var(--muted)') }}
              />
            </div>
          ))}
        </div>
      ) : (
        createElement(pluginEntryCategoryIcon(entry, kind ?? ''), { className: 'size-5' })
      )}
    </div>
  )
}

/**
 * One plugin as the prototype's horizontal card: a small picture, the name and its facts, two
 * lines of what it does, trust chips, and the action at the top right. Same link and tab-stop
 * model as PluginCard: the name is the link, its hit area covers the card, the action sits above.
 */
export function PluginCompactCard({
  entry,
  palettes,
  rank,
  statusText,
  notice,
  chips,
  metaDetail,
  action,
  onOpen,
  onIntent,
  onIntentEnd
}: PluginCompactCardProps): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const publisher = pluginDisplayPublisher(entry, t)
  const installCount = usePluginInstallCount(entry)
  const meta =
    metaDetail ??
    (installCount !== null ? pluginInstallCountLabel(installCount, t, intlLocale) : null)
  const updated = formatPluginReleaseDate(entry.listing?.updatedAt, intlLocale)
  const facts = [
    publisher,
    entry.version ? `v${entry.version}` : null,
    meta,
    updated
      ? t('auto.components.plugins.PluginCompactCard.updated', 'Updated {{value0}}', {
          value0: updated
        })
      : null
  ].filter(Boolean)
  return (
    <li
      data-plugin-key={entry.pluginKey}
      className="group/plugin-card @container/plugin-row relative flex min-w-0 gap-3 rounded-xl border border-border/60 bg-card p-3.5 transition-colors hover:border-foreground/20 has-[[data-plugin-row-name]:focus-visible]:ring-2 has-[[data-plugin-row-name]:focus-visible]:ring-ring"
      onPointerEnter={onIntent}
      onPointerLeave={onIntentEnd}
    >
      <div className="flex items-start gap-1.5">
        {rank !== undefined ? (
          <span
            aria-hidden="true"
            className="w-5 shrink-0 pt-0.5 text-center text-sm font-semibold tabular-nums text-muted-foreground"
          >
            {rank}
          </span>
        ) : null}
        <CompactThumb entry={entry} palettes={palettes} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-1.5">
              <h4 className="min-w-0 truncate text-sm font-semibold">
                <Button
                  type="button"
                  variant="hit-zone"
                  size="inlineInherit"
                  data-plugin-row-name=""
                  aria-label={[rank ? `#${rank}` : null, entry.name, publisher, statusText]
                    .filter(Boolean)
                    .join(', ')}
                  className="text-left after:absolute after:inset-0 after:content-['']"
                  onClick={onOpen}
                >
                  {entry.name}
                </Button>
              </h4>
              {entry.official ? (
                <BadgeCheck
                  className="plugin-security-chrome size-3.5 shrink-0 text-status-success"
                  role="img"
                  aria-label={pluginOfficialLabel(t)}
                />
              ) : null}
              {entry.installed ? (
                <Check
                  className="size-3.5 shrink-0 text-status-success"
                  role="img"
                  aria-label={t('auto.components.settings.PluginCardAction.installed', 'Installed')}
                />
              ) : null}
            </div>
            {facts.length > 0 ? (
              <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] tabular-nums text-muted-foreground">
                {facts.map((fact, index) => (
                  <span key={fact} className="flex items-center gap-1.5">
                    {index > 0 ? <span aria-hidden>·</span> : null}
                    <span className="truncate">{fact}</span>
                  </span>
                ))}
              </p>
            ) : null}
          </div>
          <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {action}
          </div>
        </div>
        <p
          data-tone={notice?.tone}
          className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground data-[tone]:wrap-anywhere data-[tone=destructive]:text-destructive data-[tone=warning]:text-status-warning-text"
        >
          {notice?.text ?? pluginDisplayText(entry.description ?? '', entry.official, t)}
        </p>
        {chips ? (
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1 empty:hidden">{chips}</div>
        ) : null}
      </div>
    </li>
  )
}
