import { useMemo, useState } from 'react'
import { DotsThree, SquaresFour } from '@phosphor-icons/react'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command'
import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { openExtensionTab } from './extension-tab-actions'
import { useAvailableExtensionTabs, type ExtensionTabItem } from './extension-tab-catalog'
import { EXTENSION_TAB_SHORTLIST, useRecentExtensionTabs } from './extension-tab-recents'
import type { DockZoneId } from './chat-dock-layout-state'

type Target = { sessionKey: string; zone: DockZoneId }

function useSuggestedTabs() {
  const all = useAvailableExtensionTabs()
  const recent = useRecentExtensionTabs()
  return useMemo(() => {
    if (all.length <= EXTENSION_TAB_SHORTLIST) {
      return { suggested: all, more: false }
    }
    const last = recent.flatMap((key) => all.find((item) => item.tabKey === key) ?? [])
    return {
      suggested: [...last, ...all.filter((item) => !recent.includes(item.tabKey))].slice(
        0,
        EXTENSION_TAB_SHORTLIST
      ),
      more: true
    }
  }, [all, recent])
}

function TabTitle({ item }: { item: ExtensionTabItem }) {
  const Icon = item.icon
  return (
    <>
      <Icon className="size-3.5 shrink-0" />
      <span className="min-w-0 truncate">{item.label}</span>
    </>
  )
}

export function ExtensionTabMenu({ target, onViewAll }: { target: Target; onViewAll: () => void }) {
  const t = useTranslate()
  const { suggested, more } = useSuggestedTabs()
  if (isWebClientLocation()) {
    return null
  }
  return (
    <>
      {suggested.length > 0 ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{t('extensionTabs.group', 'Extension tabs')}</DropdownMenuLabel>
          {suggested.map((item) => (
            <DropdownMenuItem
              key={item.tabKey}
              title={item.name}
              aria-label={item.name}
              onSelect={() => openExtensionTab(item.tabKey, target)}
            >
              <TabTitle item={item} />
            </DropdownMenuItem>
          ))}
          {more ? (
            <DropdownMenuItem onSelect={onViewAll}>
              <DotsThree className="size-3.5" />
              {t('extensionTabs.viewAll', 'View all…')}
            </DropdownMenuItem>
          ) : null}
        </>
      ) : null}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => appStoreActions.openPluginsPage()}>
        <SquaresFour className="size-3.5" />
        {t('extensionTabs.manage', 'Manage extensions…')}
      </DropdownMenuItem>
    </>
  )
}

export function ExtensionTabLauncher({ sessionKey }: { sessionKey: string }) {
  const t = useTranslate()
  const { suggested, more } = useSuggestedTabs()
  const [open, setOpen] = useState(false)
  const target: Target = { sessionKey, zone: 'side' }
  if (!suggested.length) {
    return null
  }
  const row =
    'h-[38px] w-full shrink-0 justify-start gap-2.5 rounded-lg px-2.5 text-sm text-chat-foreground-strong hover:bg-chat-composer-border/30 focus-visible:bg-chat-composer-border/30'
  return (
    <>
      <div className="my-1 h-px bg-chat-composer-border" />
      <div className="px-2.5 text-2xs font-medium text-chat-hint">
        {t('extensionTabs.group', 'Extension tabs')}
      </div>
      {suggested.map((item) => (
        <Button
          key={item.tabKey}
          title={item.name}
          aria-label={item.name}
          variant="ghost"
          className={row}
          onClick={() => openExtensionTab(item.tabKey, target)}
        >
          <TabTitle item={item} />
        </Button>
      ))}
      {more ? (
        <Button variant="ghost" className={row} onClick={() => setOpen(true)}>
          <DotsThree className="size-4" />
          {t('extensionTabs.viewAll', 'View all…')}
        </Button>
      ) : null}
      {open ? <ExtensionTabPicker target={target} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

export function ExtensionTabPicker({ target, onClose }: { target: Target; onClose: () => void }) {
  const t = useTranslate()
  const all = useAvailableExtensionTabs()
  const recent = useRecentExtensionTabs()
  const [query, setQuery] = useState('')
  const groups = [
    {
      title: t('extensionTabs.recent', 'Recently used'),
      items: query.trim()
        ? []
        : recent.flatMap((key) => all.find((item) => item.tabKey === key) ?? [])
    },
    { title: t('extensionTabs.all', 'All extension tabs'), items: all }
  ]
  return (
    <CommandDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      title={t('extensionTabs.group', 'Extension tabs')}
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder={t('extensionTabs.search', 'Search extension tabs…')}
      />
      <CommandList>
        <CommandEmpty>{t('extensionTabs.noMatches', 'No matching extension tabs')}</CommandEmpty>
        {groups.map(({ title, items }, index) =>
          items.length ? (
            <CommandGroup key={title} heading={title}>
              {items.map((item) => (
                <CommandItem
                  key={item.tabKey}
                  value={`${index}/${item.tabKey}`}
                  keywords={[item.title, item.extensionName, item.extensionKey]}
                  title={item.name}
                  onSelect={() => {
                    onClose()
                    openExtensionTab(item.tabKey, target)
                  }}
                >
                  <TabTitle item={item} />
                  {item.label === item.title ? (
                    <span className="ml-auto max-w-[45%] truncate text-xs text-muted-foreground">
                      {item.extensionName}
                    </span>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null
        )}
      </CommandList>
    </CommandDialog>
  )
}
