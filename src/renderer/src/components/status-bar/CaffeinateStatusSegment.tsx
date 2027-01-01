import { useEffect, useState } from 'react'
import { Coffee } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import { useOrcaTeamFeatureBlocked } from '@/lib/orca-team-policy'
import { ORCA_CLOUD_TEAM_POLICY_FLAGS } from '../../../../shared/orca-profiles/orca-cloud-team-policy'
import { useTranslate } from '@/i18n/use-translate'
import {
  getAgentAwakeModeLabel,
  getAgentAwakeTitle
} from '../settings/agents/behavior/agent-awake-copy'
import {
  computerAwakeSettingsForMode,
  normalizeComputerAwakeMode,
  type ComputerAwakeStatus
} from '../../../../shared/app-lifecycle/computer-awake-mode'
import { KeepScreenOnMenuItem } from './KeepScreenOnMenuItem'
import { STATUS_BAR_CONTEXT_MENU_EXEMPT_PROPS } from './composition/status-bar-context-menu-policy'
import { appStoreActions } from '@/store/actions'

export function CaffeinateStatusSegment({
  placement = 'status-bar'
}: {
  placement?: 'sidebar' | 'status-bar'
}): React.JSX.Element | null {
  const blocked = useOrcaTeamFeatureBlocked(ORCA_CLOUD_TEAM_POLICY_FLAGS.keepAwake)
  if (isPairedWebClientWindow() || blocked || !window.api?.agentAwake) {
    return null
  }
  return <KeepAwakeMenu sidebar={placement === 'sidebar'} />
}

function KeepAwakeMenu({ sidebar }: { sidebar: boolean }): React.JSX.Element {
  const t = useTranslate()
  const mode = useAppStoreKey('settings', (settings) =>
    normalizeComputerAwakeMode(
      settings?.computerAwakeMode,
      settings?.keepComputerAwakeWhileAgentsRun
    )
  )
  const [serviceStatus, setServiceStatus] = useState<ComputerAwakeStatus | null>(null)

  useEffect(() => {
    let mounted = true
    const unsubscribe = window.api.agentAwake.onChanged(setServiceStatus)
    void window.api.agentAwake
      .getStatus()
      .then((status) => {
        if (mounted) {
          // A live update can arrive before the initial snapshot.
          setServiceStatus((current) => current ?? status)
        }
      })
      .catch(() => {})
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [])

  const active = serviceStatus?.mode === mode && serviceStatus.active
  const title = getAgentAwakeTitle(t)
  const labels = {
    on: t('auto.components.status.bar.CaffeinateStatusSegment.onDescription', 'Always on'),
    auto: t(
      'auto.components.status.bar.CaffeinateStatusSegment.autoDescription',
      'Only while an agent is working'
    ),
    off: getAgentAwakeModeLabel('off', t)
  }
  const status = active
    ? t('auto.components.status.bar.CaffeinateStatusSegment.active', 'Active')
    : {
        on: t('auto.components.status.bar.CaffeinateStatusSegment.inactive', 'Inactive'),
        auto: t('auto.components.status.bar.CaffeinateStatusSegment.idle', 'Idle'),
        off: labels.off
      }[mode]
  const ariaLabel = t(
    'auto.components.status.bar.CaffeinateStatusSegment.ariaLabel',
    '{{title}}, {{status}}',
    { title, status: mode === 'off' ? status : `${labels[mode]} · ${status}` }
  )

  const setMode = (nextMode: string): void => {
    void appStoreActions.updateSettings(
      computerAwakeSettingsForMode(normalizeComputerAwakeMode(nextMode))
    )
  }

  return (
    <DropdownMenu modal={false}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            {sidebar ? (
              <Button
                variant="ghost-muted-disclosure"
                size="icon-xs"
                type="button"
                aria-label={ariaLabel}
                data-active={active}
              >
                <Coffee
                  aria-hidden="true"
                  weight={active ? 'fill' : 'regular'}
                  className={active ? 'size-3.5 text-brand-clay' : 'size-3.5'}
                />
              </Button>
            ) : (
              <button
                type="button"
                {...STATUS_BAR_CONTEXT_MENU_EXEMPT_PROPS}
                className="inline-flex cursor-pointer items-center rounded px-1 py-0.5 text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground"
                aria-label={ariaLabel}
              >
                <Coffee className={`size-3 ${active ? 'text-foreground' : ''}`} />
              </button>
            )}
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={sidebar ? 4 : 6}>
          {ariaLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        {...(sidebar ? { 'data-sidebar-hover-hold': '' } : STATUS_BAR_CONTEXT_MENU_EXEMPT_PROPS)}
        side="top"
        align={sidebar ? 'start' : 'end'}
        sideOffset={8}
        collisionPadding={8}
        className="w-60 max-w-[calc(100vw-1rem)]"
      >
        <div className="flex flex-col gap-0.5">
          <DropdownMenuLabel>
            <span className="flex items-center justify-between gap-2 text-control-xs text-control-placeholder">
              <span>{title}</span>
              {mode !== 'off' && <span className="shrink-0 text-xs font-normal">{status}</span>}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value={mode} onValueChange={setMode}>
            <div className="flex flex-col gap-0.5 [&_svg]:size-3.25">
              {(['on', 'auto', 'off'] as const).map((value) => (
                <DropdownMenuRadioItem key={value} value={value} className="cursor-pointer">
                  <span className="text-settings-detail leading-4">{labels[value]}</span>
                </DropdownMenuRadioItem>
              ))}
            </div>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <KeepScreenOnMenuItem awakeOff={mode === 'off'} />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
