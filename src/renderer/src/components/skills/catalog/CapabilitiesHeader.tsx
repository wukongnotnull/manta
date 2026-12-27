import {
  Download,
  ClockCounterClockwise as History,
  Link as Link2,
  ShareNetwork as Share2,
  Trash as Trash2,
  X
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  RailPageMoreMenu,
  RailPagePrimaryButton,
  RailPageRefreshButton,
  RailPageSecondaryButton
} from '@/components/rail-page/RailPageHeader'
import { useTranslate } from '@/i18n/use-translate'
import { SkillsSourcesPopover } from './SkillsSourcesPopover'
import type { SkillSourceInventoryEntry } from './skill-source-inventory'

/** Prototype capability-library title row: serif page title, scan context underneath, actions at the right. */
export function CapabilitiesHeader({
  sourceEntries,
  scannedSourceCount,
  hostLabel,
  onClose,
  refreshing,
  onRefresh,
  onStartShare,
  deleteSupported,
  deleteUnsupportedReason,
  onStartDelete,
  onInstallFromLink,
  onManageInstalls,
  onOpenSharedLinks
}: {
  sourceEntries: readonly SkillSourceInventoryEntry[]
  scannedSourceCount: number
  hostLabel: string | null
  onClose: () => void
  refreshing: boolean
  onRefresh: () => void
  onStartShare: () => void
  deleteSupported: boolean
  deleteUnsupportedReason: string | null
  onStartDelete: () => void
  onInstallFromLink: () => void
  onManageInstalls: () => void
  onOpenSharedLinks: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const installLabel = t('auto.components.skills.SkillsPage.aee7b99cc6', 'Install from link')
  const shareLabel = t(
    'auto.components.skills.SkillShareSelectionControls.01c5a15e02',
    'Share skills'
  )
  return (
    <div className="pt-5 pb-1">
      <div className="flex items-center gap-2.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-toolbar"
              onClick={onClose}
              aria-label={t('auto.components.skills.SkillsPage.closeSkills', 'Close skills')}
              data-rail-page-close=""
              className="-ml-2 self-start mt-0.5"
            >
              <X className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {t('auto.components.skills.SkillsPage.closeTooltip', 'Close · Esc')}
          </TooltipContent>
        </Tooltip>
        <h1 className="min-w-0 flex-1 truncate font-prose text-[26px] leading-8 font-medium tracking-tight text-foreground">
          {t('auto.components.skills.CapabilitiesHeader.title', 'Skills & plugins')}
        </h1>
        <div className="flex shrink-0 items-center gap-1.5">
          <RailPageRefreshButton
            label={t('auto.components.skills.SkillsPage.cb142070b4', 'Refresh')}
            busy={refreshing}
            onRefresh={onRefresh}
          />
          <RailPageSecondaryButton
            icon={<Share2 className="size-3.5" />}
            label={shareLabel}
            aria-label={shareLabel}
            onClick={onStartShare}
          />
          <RailPageMoreMenu>
            <DropdownMenuItem onSelect={onManageInstalls}>
              <History />
              {t('auto.components.skills.SkillsPage.c13b82793c', 'Manage installs')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenSharedLinks}>
              <Link2 />
              {t('auto.components.skills.SkillsPage.sharedLinks', 'Shared links')}
            </DropdownMenuItem>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="pointer-events-auto block">
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={!deleteSupported}
                    onSelect={onStartDelete}
                  >
                    <Trash2 />
                    {t('auto.components.skills.SkillsPage.deleteSkills', 'Delete skills…')}
                  </DropdownMenuItem>
                </span>
              </TooltipTrigger>
              {!deleteSupported && deleteUnsupportedReason ? (
                <TooltipContent side="left" sideOffset={6}>
                  {deleteUnsupportedReason}
                </TooltipContent>
              ) : null}
            </Tooltip>
          </RailPageMoreMenu>
          <RailPagePrimaryButton
            icon={<Download className="size-3.5" />}
            label={installLabel}
            aria-label={installLabel}
            onClick={onInstallFromLink}
          />
        </div>
      </div>
      {sourceEntries.length > 0 || hostLabel ? (
        <div className="mt-1 flex min-w-0 items-center gap-1.5 pl-8 text-xs text-muted-foreground">
          {sourceEntries.length > 0 ? (
            <SkillsSourcesPopover entries={sourceEntries} scannedCount={scannedSourceCount} />
          ) : null}
          {hostLabel ? (
            <span className="min-w-0 truncate" title={hostLabel}>
              {hostLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
