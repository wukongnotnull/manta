import { useState } from 'react'
import { ExtensionTabMenu, ExtensionTabPicker } from './ExtensionTabPicker'
import type { DockZoneId } from './chat-dock-layout-state'
import {
  ArrowsOutSimple as Maximize2,
  ArrowsInSimple as Minimize2,
  SidebarSimple as PanelRight,
  Plus
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  isBotSidePanelKind,
  isBotSidePanelPrimaryKind,
  NATIVE_CHAT_SIDE_PANEL_KIND_ICONS,
  nativeChatSidePanelKindLabel,
  type NativeChatSidePanelKind
} from '../side-panel/native-chat-side-panel-kinds'

export function DockZoneNewTabMenu({
  sessionKey,
  zone,
  availableKinds,
  onOpenKind
}: {
  sessionKey: string
  zone: DockZoneId
  availableKinds: readonly NativeChatSidePanelKind[]
  onOpenKind: (kind: NativeChatSidePanelKind) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [pickerOpen, setPickerOpen] = useState(false)
  const target = { sessionKey, zone }
  const newTabLabel = t('components.native-chat.sidePanel.newTab', 'New tab')
  const hasBotTabs = availableKinds.some(isBotSidePanelKind)
  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="chat-tool" size="icon-sm" aria-label={newTabLabel}>
                <Plus className="size-4" />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {newTabLabel}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="start"
          sideOffset={4}
          className="min-w-[240px] max-w-[min(360px,calc(100vw-24px))]"
        >
          {availableKinds.map((kind, index) => {
            const Icon = NATIVE_CHAT_SIDE_PANEL_KIND_ICONS[kind]
            const prev = index > 0 ? availableKinds[index - 1] : null
            const needsSeparator =
              kind === 'side-chat' ||
              (prev !== null &&
                isBotSidePanelPrimaryKind(prev, hasBotTabs) &&
                !isBotSidePanelPrimaryKind(kind, hasBotTabs))
            return [
              needsSeparator ? <DropdownMenuSeparator key={`${kind}-separator`} /> : null,
              <DropdownMenuItem key={kind} onSelect={() => onOpenKind(kind)}>
                <Icon className="size-3.5" />
                {nativeChatSidePanelKindLabel(t, kind)}
              </DropdownMenuItem>
            ]
          })}
          <ExtensionTabMenu target={target} onViewAll={() => setPickerOpen(true)} />
        </DropdownMenuContent>
      </DropdownMenu>
      {pickerOpen ? (
        <ExtensionTabPicker target={target} onClose={() => setPickerOpen(false)} />
      ) : null}
    </>
  )
}

/** Expand/restore where there are tabs to expand, plus the master hide switch on the zone that owns it. */
export function DockZoneWindowButtons({
  expanded,
  onToggleExpanded,
  onHide
}: {
  expanded?: boolean
  onToggleExpanded?: () => void
  onHide?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const expandLabel = expanded
    ? t('components.native-chat.sidePanel.restore', 'Restore side panel')
    : t('components.native-chat.sidePanel.expand', 'Expand side panel')
  const hideLabel = t('components.native-chat.sidePanel.hide', 'Hide side panel')
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      {onToggleExpanded ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={expandLabel}
              aria-pressed={expanded}
              onClick={onToggleExpanded}
            >
              {expanded ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {expandLabel}
          </TooltipContent>
        </Tooltip>
      ) : null}
      {onHide ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="chat-tool"
              size="icon-sm"
              aria-label={hideLabel}
              onClick={onHide}
            >
              <PanelRight className="size-4 -scale-x-100" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={4}>
            {hideLabel}
          </TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  )
}
