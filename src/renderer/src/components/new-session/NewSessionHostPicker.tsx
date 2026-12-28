import { useState } from 'react'
import {
  Check,
  CaretDown as ChevronDown,
  Spinner as Loader2,
  Monitor,
  Plus,
  HardDrives as Server
} from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { translateHostDisplayLabel } from '@/runtime/hosts/display/execution-host-label'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { NewSessionHostOption } from './new-session-selector-types'
import { usePickerListboxNavigation } from './use-picker-listbox-navigation'

const TRIGGER_LAYOUT_CLASS = 'min-w-0 max-w-44 shrink justify-start'

export function NewSessionHostPicker({
  hosts,
  selectedHostId,
  locked = false,
  connectingHostId = null,
  labelClassName,
  onSelectHost,
  onConnectHost,
  onAddRemoteHost
}: {
  hosts: readonly NewSessionHostOption[]
  selectedHostId: ExecutionHostId
  locked?: boolean
  connectingHostId?: ExecutionHostId | null
  labelClassName?: string
  onSelectHost: (hostId: ExecutionHostId) => void
  onConnectHost: (host: NewSessionHostOption) => void
  onAddRemoteHost: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const { containerRef, onKeyDown, onPointerMove } = usePickerListboxNavigation({ open })
  const selected = hosts.find((item) => item.hostId === selectedHostId) ?? hosts[0]
  const selectedLabel = selected
    ? selected.isLocal
      ? t('components.newSession.host.thisComputer', 'This computer')
      : translateHostDisplayLabel(selected.entry, t)
    : t('components.newSession.host.thisComputer', 'This computer')
  const isConnectingSelected =
    selected !== undefined && (selected.isConnecting || connectingHostId === selected.hostId)
  const showConnectButton =
    selected !== undefined && !selected.isConnected && selected.connectAction !== null

  const trigger = (
    <Button
      type="button"
      variant="ghost-muted-disclosure"
      size="xs"
      disabled={locked}
      data-new-session-host-trigger=""
      className={TRIGGER_LAYOUT_CLASS}
    >
      {selected?.isLocal !== false ? (
        <Monitor className="size-3.5 shrink-0" aria-hidden />
      ) : (
        <Server className="size-3.5 shrink-0" aria-hidden />
      )}
      <span className={cn('min-w-0 truncate', labelClassName)}>{selectedLabel}</span>
      {selected && !selected.isConnected ? (
        <span
          className={cn(
            'size-1.5 shrink-0 rounded-full',
            isConnectingSelected ? 'bg-agent-working' : 'bg-muted-foreground/50'
          )}
          aria-hidden
        />
      ) : null}
      {!locked ? <ChevronDown className="size-3 shrink-0 opacity-65" aria-hidden /> : null}
    </Button>
  )

  return (
    <div className="flex min-w-0 shrink items-center gap-1">
      {locked ? (
        trigger
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent
            tone="menu"
            align="start"
            side="top"
            sideOffset={8}
            wheelScroll
            className="w-60 max-w-[calc(100vw-24px)]"
          >
            <div
              ref={containerRef}
              onKeyDown={onKeyDown}
              onPointerMove={onPointerMove}
              className="p-1"
            >
              <div
                role="listbox"
                aria-label={t('components.newSession.host.ariaLabel', 'Host')}
                className="max-h-64 overflow-y-auto scrollbar-sleek"
              >
                {hosts.map((host) => {
                  const isSelected = host.hostId === selectedHostId
                  const label = host.isLocal
                    ? t('components.newSession.host.thisComputer', 'This computer')
                    : translateHostDisplayLabel(host.entry, t)
                  const connecting = host.isConnecting || connectingHostId === host.hostId
                  return (
                    <Button
                      key={host.hostId}
                      type="button"
                      variant="picker-item"
                      size="picker-item"
                      role="option"
                      aria-selected={isSelected}
                      aria-pressed={isSelected}
                      onClick={() => {
                        onSelectHost(host.hostId)
                        setOpen(false)
                      }}
                    >
                      {host.isLocal ? (
                        <Monitor className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      ) : (
                        <Server className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      )}
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {!host.isConnected ? (
                        <span className="shrink-0 text-2xs text-muted-foreground">
                          {connecting
                            ? t('components.newSession.host.connecting', 'Connecting…')
                            : t('components.newSession.host.disconnected', 'Offline')}
                        </span>
                      ) : null}
                      {isSelected ? (
                        <Check className="size-3.5 shrink-0 text-foreground" aria-hidden />
                      ) : null}
                    </Button>
                  )
                })}
              </div>
              <div className="my-1 border-t border-border/60" />
              <Button
                type="button"
                variant="picker-item"
                size="picker-item"
                onClick={() => {
                  setOpen(false)
                  onAddRemoteHost()
                }}
              >
                <Plus className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate text-muted-foreground">
                  {t('components.newSession.host.addRemote', 'Add remote host')}
                </span>
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
      {showConnectButton && selected ? (
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={isConnectingSelected}
          onClick={() => onConnectHost(selected)}
        >
          {isConnectingSelected ? (
            <>
              <Loader2 className="size-3 animate-spin" aria-hidden />
              <span>{t('components.newSession.host.connecting', 'Connecting…')}</span>
            </>
          ) : (
            <span>{t('components.newSession.host.connect', 'Connect')}</span>
          )}
        </Button>
      ) : null}
    </div>
  )
}
