import { useEffect, useId, useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { useOrcaTeamFeatureBlocked } from '@/lib/orca-team-policy'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { ORCA_CLOUD_TEAM_POLICY_FLAGS } from '../../../../shared/orca-profiles/orca-cloud-team-policy'
import { ArtifactCollection } from './ArtifactCollection'
import { RailPage } from '@/components/rail-page/RailPage'
import { ArtifactDetailDrawer } from './ArtifactDetailDrawer'
import { ArtifactsPageSkeleton } from './ArtifactsPageSkeleton'
import {
  ArtifactsPageAuthState,
  ArtifactsPageEmptyState,
  ArtifactsPageErrorBanner
} from './ArtifactsPageStates'
import { ArtifactsPageControls, type ArtifactListLayout } from './ArtifactsPageControls'
import { ArtifactsPageScaffold } from './ArtifactsPageScaffold'
import { useArtifactPagination } from './useArtifactPagination'
import { useArtifactDeletion } from './use-artifact-deletion'
import { ArtifactLiveRegion } from './ArtifactLiveRegion'
import { clampArtifactListSearchQuery } from './artifact-list-search'
import { appStoreActions } from '@/store/actions'

/** Why after a frame: the pressed control unmounts on commit and drops focus to body. Only then does focus move
 * back to the page. Focus anywhere else is left alone. */
function focusPageIfDropped(pageId: string) {
  requestAnimationFrame(() => {
    const active = document.activeElement
    if (active && active !== document.body) {
      return
    }
    document.getElementById(pageId)?.focus({ preventScroll: true })
  })
}

export default function ArtifactsPage(): React.JSX.Element {
  const t = useTranslate()
  const closePage = appStoreActions.closeArtifactsPage
  const authStatus = useAppStoreKey('orcaProfileAuthStatus')
  const refreshAuth = appStoreActions.refreshCurrentOrcaProfileAuth
  const openSettingsPage = appStoreActions.openSettingsPage
  const openSettingsTarget = appStoreActions.openSettingsTarget
  // Claim publishing is blocked only after settings load; sharing requires explicit capability opt-in.
  const publishingBlockedByTeam = useOrcaTeamFeatureBlocked(
    ORCA_CLOUD_TEAM_POLICY_FLAGS.artifactSharing
  )
  const publishingBlocked = useAppStoreKey('settings', (settings) =>
    settings ? settings.artifactSharingEnabled !== true : false
  )
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [layout, setLayout] = useState<ArtifactListLayout>('grid')
  const signedIn = authStatus?.state === 'connected'
  const needsReconnect = authStatus?.state === 'reconnect-required'
  const openAccountSettings = (): void => {
    openSettingsTarget({ pane: 'orca-account', repoId: null })
    openSettingsPage()
  }
  const {
    accountIdentity,
    artifacts,
    error,
    loading,
    loadingMore,
    nextCursor,
    loadArtifacts,
    loadMoreArtifacts,
    removeArtifact,
    setError
  } = useArtifactPagination(authStatus, refreshAuth)
  const { deleteBusy, deletingSlugs, deleteArtifacts, deletedAnnouncement } = useArtifactDeletion({
    accountIdentity,
    refreshAuth,
    removeArtifact,
    setError
  })
  const pageId = useId()
  const restoreFocus = (): void => focusPageIfDropped(pageId)
  const selectedArtifact =
    selectedSlug === null
      ? null
      : (artifacts.find(({ artifact }) => artifact.slug === selectedSlug) ?? null)

  if (selectedSlug !== null && selectedArtifact === null) {
    // Drop a vanished selection during render so a later reload cannot reopen it.
    setSelectedSlug(null)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented || isImeOwnedKeyboardEvent(event)) {
        return
      }
      const target = event.target
      if (!(target instanceof HTMLElement)) {
        return
      }
      if (target.dataset.escapeClearsValue === 'true') {
        return
      }
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable
      ) {
        event.preventDefault()
        target.blur()
        return
      }
      if (selectedSlug) {
        event.preventDefault()
        setSelectedSlug(null)
        return
      }
      event.preventDefault()
      closePage()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closePage, selectedSlug])

  const errorNotice = error ? (
    <ArtifactsPageErrorBanner
      error={error}
      loading={loading}
      onRetry={() => void loadArtifacts()}
    />
  ) : null
  const onQueryChange = (next: string): void => setQuery(clampArtifactListSearchQuery(next))

  return (
    <RailPage as="main" id={pageId} tabIndex={-1} className="outline-none">
      <ArtifactsPageScaffold
        title={t('auto.components.artifacts.ArtifactsPage.title', 'Artifacts')}
        actions={
          signedIn ? (
            <ArtifactsPageControls
              query={query}
              layout={layout}
              refreshing={loading}
              onQueryChange={onQueryChange}
              onLayoutChange={setLayout}
              onRefresh={() => void loadArtifacts()}
            />
          ) : null
        }
      >
        {!signedIn ? (
          <>
            {errorNotice}
            <ArtifactsPageAuthState
              needsReconnect={needsReconnect}
              configured={authStatus?.configured === true}
              onOpenAccountSettings={openAccountSettings}
            />
          </>
        ) : loading && artifacts.length === 0 ? (
          <>
            {errorNotice}
            <ArtifactsPageSkeleton />
          </>
        ) : artifacts.length === 0 ? (
          <>
            {errorNotice}
            <ArtifactsPageEmptyState
              hasMore={Boolean(nextCursor)}
              loadingMore={loadingMore}
              publishingBlocked={publishingBlocked}
              publishingBlockedByTeam={publishingBlockedByTeam}
              onLoadMore={() => void loadMoreArtifacts()}
              onOpenArtifactsSettings={() => {
                openSettingsTarget({ pane: 'artifacts', repoId: null })
                openSettingsPage()
              }}
            />
          </>
        ) : (
          <ArtifactCollection
            artifacts={artifacts}
            query={query}
            layout={layout}
            onQueryChange={onQueryChange}
            deleteBusy={deleteBusy}
            deletingSlugs={deletingSlugs}
            selectedSlug={selectedSlug}
            selectArtifact={setSelectedSlug}
            deleteArtifacts={deleteArtifacts}
            hasMore={Boolean(nextCursor)}
            loadingMore={loadingMore}
            loadMore={() => void loadMoreArtifacts()}
            notice={errorNotice}
          />
        )}
      </ArtifactsPageScaffold>

      {/* Page-level, not in the list: deleting the last artifact unmounts the list before this reads. */}
      <ArtifactLiveRegion
        message={
          deletedAnnouncement
            ? t('auto.components.artifacts.ArtifactsPage.deleted', '{{count}} artifacts deleted', {
                count: deletedAnnouncement.count,
                defaultValue_one: '{{count}} artifact deleted'
              })
            : ''
        }
        seq={deletedAnnouncement?.seq ?? 0}
      />
      <ArtifactDetailDrawer
        item={selectedArtifact}
        deleting={selectedArtifact ? deletingSlugs.has(selectedArtifact.artifact.slug) : false}
        deleteDisabled={deleteBusy}
        onClose={() => setSelectedSlug(null)}
        onClosed={restoreFocus}
        onDelete={(target) => void deleteArtifacts([target])}
      />
    </RailPage>
  )
}
