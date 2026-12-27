import {
  Copy,
  ArrowSquareOut as ExternalLink,
  Spinner as Loader2,
  Shapes,
  Trash as Trash2
} from '@phosphor-icons/react'
import type { ArtifactListItem } from '../../../../shared/artifacts/artifacts'
import { formatBytesOneDecimal } from '../../../../shared/text/format-bytes'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  artifactName,
  artifactTypeLabel,
  formatArtifactExpiryCompact,
  formatArtifactUpdatedCompact
} from './artifact-display-labels'
import { copyArtifactLink, openArtifactInBrowser } from './artifact-link-actions'

export function ArtifactCard({
  item,
  deleting,
  deleteDisabled,
  selected,
  onOpen,
  onDelete
}: {
  item: ArtifactListItem
  deleting: boolean
  deleteDisabled: boolean
  selected: boolean
  onOpen: (slug: string) => void
  onDelete: (item: ArtifactListItem) => void
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const name = artifactName(item)
  const detail = [
    artifactTypeLabel(item, t),
    formatBytesOneDecimal(item.artifact.byteSize),
    formatArtifactExpiryCompact(item.artifact.expiresAt, t, intlLocale)
  ].join(' · ')

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        {/* oxlint-disable-next-line manta/shared-controls -- the artifact card is a full-width composite card row (title, size, type, preview) inside a context-menu trigger, not a shared button treatment. */}
        <button
          type="button"
          data-current={selected ? 'true' : undefined}
          aria-busy={deleting || undefined}
          className={cn(
            'group w-full rounded-xl border border-border/70 bg-card p-4 text-left transition-colors hover:border-input focus-visible:outline-none focus-visible:shadow-control-focus',
            selected && 'border-ring/60'
          )}
          onClick={() => onOpen(item.artifact.slug)}
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {deleting ? (
                <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" />
              ) : (
                <Shapes className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate text-[14px] font-medium text-foreground" title={name}>
                {name}
              </span>
            </div>
            <span className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">
              {formatArtifactUpdatedCompact(item.artifact.updatedAt, t, intlLocale)}
            </span>
          </div>
          <p className="m-0 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
            {detail}
          </p>
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem onSelect={() => void copyArtifactLink(item.shareUrl)}>
          <Copy className="size-3.5" />
          {t('auto.components.artifacts.copyLink', 'Copy link')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => openArtifactInBrowser(item.shareUrl)}>
          <ExternalLink className="size-3.5" />
          {t('auto.components.artifacts.openInBrowser', 'Open in browser')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="destructive"
          disabled={deleteDisabled}
          onSelect={() => onDelete(item)}
        >
          <Trash2 className="size-3.5" />
          {t('auto.components.artifacts.ArtifactsPage.deleteArtifact', 'Delete artifact')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
