import {
  Folder,
  GitBranch,
  Globe,
  ListChecks,
  Maximize2,
  MessagesSquare,
  Minimize2,
  PanelRight,
  Plus,
  Terminal,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  NATIVE_CHAT_SIDE_PANEL_KINDS,
  type NativeChatSidePanelKind,
  type NativeChatSidePanelState
} from './native-chat-side-panel-state'

const KIND_ICONS = {
  changes: GitBranch,
  browser: Globe,
  files: Folder,
  terminal: Terminal,
  'side-chat': MessagesSquare,
  'background-tasks': ListChecks
} as const

function kindLabel(t: ReturnType<typeof useTranslate>, kind: NativeChatSidePanelKind): string {
  switch (kind) {
    case 'changes':
      return t('components.native-chat.sidePanel.changes', 'Changes')
    case 'browser':
      return t('components.native-chat.sidePanel.browser', 'Browser')
    case 'files':
      return t('components.native-chat.sidePanel.files', 'Files')
    case 'terminal':
      return t('components.native-chat.sidePanel.terminal', 'Terminal')
    case 'side-chat':
      return t('components.native-chat.sidePanel.sideChat', 'Side chat')
    case 'background-tasks':
      return t('components.native-chat.sidePanel.backgroundTasks', 'Background tasks')
  }
}

function SidePanelEmptyContent({
  title,
  body
}: {
  title: string
  body: string
}): React.JSX.Element {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
      <div className="text-sm font-medium text-chat-foreground-strong">{title}</div>
      <p className="m-0 max-w-64 text-xs leading-relaxed text-chat-hint">{body}</p>
    </div>
  )
}

function NativeChatSidePanelContent({
  kind
}: {
  kind: NativeChatSidePanelKind
}): React.JSX.Element {
  const t = useTranslate()
  const label = kindLabel(t, kind)
  return (
    <SidePanelEmptyContent
      title={label}
      body={t(
        'components.native-chat.sidePanel.contentPending',
        'This session tool opens here as the panel integrations land.'
      )}
    />
  )
}

export function NativeChatSidePanel({
  state,
  onOpenKind,
  onCloseTab,
  onHide,
  onToggleExpanded
}: {
  state: NativeChatSidePanelState
  onOpenKind: (kind: NativeChatSidePanelKind) => void
  onCloseTab: (tabId: string) => void
  onHide: () => void
  onToggleExpanded: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId) ?? state.tabs[0] ?? null
  const newTabLabel = t('components.native-chat.sidePanel.newTab', 'New tab')
  const hideLabel = t('components.native-chat.sidePanel.hide', 'Hide side panel')
  const expanded = state.expanded === true
  const expandLabel = expanded
    ? t('components.native-chat.sidePanel.restore', 'Restore side panel')
    : t('components.native-chat.sidePanel.expand', 'Expand side panel')
  return (
    <aside
      aria-label={t('components.native-chat.sidePanel.panel', 'Side panel')}
      className={cn(
        'flex min-h-0 flex-col border-l border-chat-composer-border bg-chat-canvas',
        expanded ? 'min-w-0 flex-1' : 'shrink-0'
      )}
      style={expanded ? undefined : { width: state.width }}
    >
      <div className="flex h-[var(--orca-pane-title-height)] shrink-0 items-center gap-0.5 border-b border-chat-composer-border px-2">
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto scrollbar-none">
          {state.tabs.map((tab) => {
            const Icon = KIND_ICONS[tab.kind]
            const active = tab.id === activeTab?.id
            return (
              <div
                key={tab.id}
                className={cn(
                  'group flex h-7 max-w-36 shrink-0 items-center gap-1 rounded-md px-2 text-xs select-none',
                  active
                    ? 'bg-chat-composer-border/45 text-chat-foreground-strong'
                    : 'text-chat-hint hover:bg-chat-composer-border/25 hover:text-chat-foreground-strong'
                )}
              >
                <button
                  type="button"
                  className="flex min-w-0 items-center gap-1.5"
                  onClick={() => onOpenKind(tab.kind)}
                  title={kindLabel(t, tab.kind)}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{kindLabel(t, tab.kind)}</span>
                </button>
                <button
                  type="button"
                  aria-label={t('components.native-chat.sidePanel.closeTab', 'Close tab')}
                  className="rounded-sm opacity-0 transition-opacity group-hover:opacity-100 hover:text-chat-foreground-strong"
                  onClick={() => onCloseTab(tab.id)}
                >
                  <X className="size-3" />
                </button>
              </div>
            )
          })}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="chat-tool" size="icon-sm" aria-label={newTabLabel}>
              <Plus className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4}>
            {NATIVE_CHAT_SIDE_PANEL_KINDS.map((kind) => {
              const Icon = KIND_ICONS[kind]
              return (
                <DropdownMenuItem key={kind} onSelect={() => onOpenKind(kind)}>
                  <Icon className="size-3.5" />
                  {kindLabel(t, kind)}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="min-w-0 flex-1" />
        <div className="flex shrink-0 items-center gap-0.5">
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
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="chat-tool"
                size="icon-sm"
                aria-label={hideLabel}
                onClick={onHide}
              >
                <PanelRight className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" sideOffset={4}>
              {hideLabel}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
      {activeTab ? (
        <NativeChatSidePanelContent kind={activeTab.kind} />
      ) : (
        <SidePanelEmptyContent
          title={t('components.native-chat.sidePanel.emptyTitle', 'Open a session tool')}
          body={t(
            'components.native-chat.sidePanel.emptyBody',
            'Use + to open Changes, Browser, Files, Terminal, Side chat, or Background tasks here.'
          )}
        />
      )}
    </aside>
  )
}
