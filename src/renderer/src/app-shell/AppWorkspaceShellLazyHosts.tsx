import { memo, Suspense } from 'react'
import { lazyWithRetry as lazy } from '@/app-shell/startup/lazy-with-retry'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useBotShareReceiveRequest } from '@/components/bots/sharing/bot-share-receive-open'
import { useHandToBotRequest } from '@/components/bots/hand-to-bot/hand-to-bot-open'
import { SlackSetupMount } from '@/components/bots/slack/SlackSetupMount'
import { DiscordSetupMount } from '@/components/bots/discord/DiscordSetupMount'
import { TelegramSetupMount } from '@/components/bots/telegram/TelegramSetupMount'
import { SharedBotPendingPage } from '@/components/bots/SharedBotPendingPage'
import { useGitHubInstallMountWanted } from '@/lib/bot-github-install-presence'

const HandToBotFlow = lazy(() =>
  import('../components/bots/hand-to-bot/HandToBotFlow').then((module) => ({
    default: module.HandToBotFlow
  }))
)
const MobileDialog = lazy(() => import('../components/mobile/MobileDialog'))
const BotTemplatesDialog = lazy(() => import('../components/bots/templates/BotTemplatesDialog'))
const BotShareReceiveFlow = lazy(() =>
  import('../components/bots/sharing/BotShareReceiveFlow').then((module) => ({
    default: module.BotShareReceiveFlow
  }))
)
const GitHubInstallMount = lazy(() =>
  import('../components/bots/github/GitHubInstallMount').then((module) => ({
    default: module.GitHubInstallMount
  }))
)

function BotShareReceiveMount(): React.JSX.Element | null {
  const request = useBotShareReceiveRequest()
  return request ? (
    <Suspense fallback={null}>
      <BotShareReceiveFlow key={request.key} request={request} />
    </Suspense>
  ) : null
}

export function MobileDialogMount(): React.JSX.Element | null {
  const open = useAppStoreKey('activeModal', (activeModal) => activeModal === 'mobile')
  return open ? (
    <Suspense fallback={null}>
      <MobileDialog />
    </Suspense>
  ) : null
}

function BotTemplatesMount(): React.JSX.Element | null {
  const open = useAppStoreKey('activeModal', (activeModal) => activeModal === 'bot-templates')
  return open ? (
    <Suspense fallback={null}>
      <BotTemplatesDialog />
    </Suspense>
  ) : null
}

function HandToBotMount(): React.JSX.Element | null {
  const request = useHandToBotRequest()
  return request ? (
    <Suspense fallback={null}>
      <HandToBotFlow key={request.key} request={request} />
    </Suspense>
  ) : null
}

/** Share the exact eager pending page and loading cue with fixtures so cold shared-bot opens never cover the page with a blank layer. */
export function SharedBotPendingPageHost(): React.JSX.Element | null {
  return <SharedBotPendingPage />
}

// Requests arrive through each dialog's own subscription, independently of page layout.
export const BotDialogMounts = memo(function BotDialogMounts(): React.JSX.Element {
  return (
    <>
      <BotShareReceiveMount />
      <BotTemplatesMount />
      <HandToBotMount />
      <SlackSetupMount />
      <DiscordSetupMount />
      <TelegramSetupMount />
      <GitHubInstallMountGate />
    </>
  )
})

function GitHubInstallMountGate(): React.JSX.Element | null {
  return useGitHubInstallMountWanted() ? (
    <Suspense fallback={null}>
      <GitHubInstallMount />
    </Suspense>
  ) : null
}
