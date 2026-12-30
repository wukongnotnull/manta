import { useSubmitAttempt, useFieldError } from '@/components/ui/field-error'
import React, { useId, useState } from 'react'
import { Folder, SpinnerGap as LoaderCircle } from '@phosphor-icons/react'
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DialogCancel, DialogError } from '@/components/ui/dialog-parts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { RemoteFileBrowser } from '../../host-path-browser/RemoteFileBrowser'
import type { CloneFolderOverride } from '../clone-folder/use-clone-folder-override'
import { CloneFolderNameField } from '../clone-folder/CloneFolderNameField'

type CloneStepProps = {
  cloneUrl: string
  cloneDestination: string
  cloneError: string | null
  cloneFolder?: CloneFolderOverride | null
  cloneProgress: { phase: string; percent: number } | null
  isCloning: boolean
  disableDestinationPicker?: boolean
  runtimeEnvironmentId?: string | null
  cloneTargetLabel?: string | null
  /** No host resolved yet (its server is still coming up): never clone onto this computer. */
  submitDisabled?: boolean
  onUrlChange: (value: string) => void
  onDestChange: (value: string) => void
  onFolderNameChange?: (value: string) => void
  onPickDestination: () => void
  onClone: () => void
}

function getFolderDisplayName(pathValue: string): string {
  const trimmed = pathValue.trim()
  if (!trimmed) {
    return ''
  }
  const withoutTrailing = trimmed.replace(/[\\/]+$/, '')
  if (!withoutTrailing) {
    return trimmed.startsWith('\\') ? '\\' : '/'
  }
  if (/^[A-Za-z]:$/.test(withoutTrailing)) {
    return `${withoutTrailing}\\`
  }
  const lastSep = Math.max(withoutTrailing.lastIndexOf('/'), withoutTrailing.lastIndexOf('\\'))
  return lastSep === -1 ? withoutTrailing : withoutTrailing.slice(lastSep + 1)
}

export function CloneStep({
  cloneUrl,
  cloneDestination,
  cloneError,
  cloneFolder,
  cloneProgress,
  isCloning,
  disableDestinationPicker = false,
  runtimeEnvironmentId,
  cloneTargetLabel,
  onUrlChange,
  onDestChange,
  onFolderNameChange,
  onPickDestination,
  onClone,
  submitDisabled = false
}: CloneStepProps): React.JSX.Element {
  const t = useTranslate()
  const urlFieldId = useId()
  const [browsingDestination, setBrowsingDestination] = useState(false)
  const canBrowseRemoteDestination = Boolean(runtimeEnvironmentId)
  const [attempted, setAttempted] = useSubmitAttempt()
  const urlError = useFieldError(attempted && !cloneUrl.trim())
  const destError = useFieldError(
    attempted && !cloneDestination.trim()
      ? t(
          'auto.components.sidebar.CreateProjectLocationField.95548e33bf',
          'Choose parent folder...'
        )
      : null
  )
  const canClone =
    !!cloneUrl.trim() &&
    !!cloneDestination.trim() &&
    (!cloneFolder || !!cloneFolder.name.trim()) &&
    !isCloning
  const submit = (): void => {
    setAttempted(true)
    if (canClone && !submitDisabled) {
      onClone()
    }
  }
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const destinationPickerLabel = canBrowseRemoteDestination
    ? t('auto.components.sidebar.AddRepoSteps.a93ef169b5', 'Browse host filesystem')
    : t('auto.components.sidebar.AddRepoSteps.569326d9cc', 'Choose folder')
  const folderDisplayName = getFolderDisplayName(cloneDestination)
  const openDestinationPicker = (): void => {
    if (canBrowseRemoteDestination) {
      setBrowsingDestination(true)
      return
    }
    onPickDestination()
  }

  if (browsingDestination && runtimeEnvironmentId) {
    return (
      <>
        <DialogHeader variant="edge" className="text-left">
          <DialogTitle>
            {t('auto.components.sidebar.AddRepoSteps.a93ef169b5', 'Browse host filesystem')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'auto.components.sidebar.AddRepoSteps.fe8e629fe3',
              'Navigate to a directory and click Select to choose it.'
            )}
          </DialogDescription>
        </DialogHeader>
        <RemoteFileBrowser
          runtimeEnvironmentId={runtimeEnvironmentId}
          initialPath={cloneDestination || '~'}
          onSelect={(path) => {
            onDestChange(path)
            setBrowsingDestination(false)
          }}
          onCancel={() => setBrowsingDestination(false)}
        />
      </>
    )
  }

  const destinationButton = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      {...destError.props}
      className="min-w-0 max-w-full"
      onClick={openDestinationPicker}
      disabled={isCloning || (disableDestinationPicker && !canBrowseRemoteDestination)}
      aria-label={
        folderDisplayName
          ? `${destinationPickerLabel}: ${cloneDestination.trim()}`
          : destinationPickerLabel
      }
    >
      <Folder className="size-4 shrink-0" />
      <span className="truncate">{folderDisplayName || destinationPickerLabel}</span>
    </Button>
  )

  return (
    <>
      <DialogHeader variant="edge" className="text-left">
        <DialogTitle>
          {t('auto.components.sidebar.AddRepoSteps.c05f88a31f', 'Clone from URL')}
        </DialogTitle>
        <DialogDescription>
          {cloneTargetLabel
            ? t(
                'auto.components.sidebar.AddRepoSteps.cloneOnHostDescription',
                'Enter the Git URL and choose where to clone it on {{value0}}.',
                { value0: cloneTargetLabel }
              )
            : t(
                'auto.components.sidebar.AddRepoSteps.5b2ea674b1',
                'Enter the Git URL and choose where to clone it.'
              )}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor={urlFieldId} variant="dialog-field">
            {t('auto.components.sidebar.AddRepoSteps.3d4acbe693', 'Git URL')}
          </Label>
          <Input
            id={urlFieldId}
            {...urlError.props}
            value={cloneUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t(
              'auto.components.sidebar.AddRepoSteps.b698a4a29d',
              'https://github.com/user/repo.git'
            )}
            autoComplete="off"
            spellCheck={false}
            disabled={isCloning}
            autoFocus
          />
          {urlError.hint}
        </div>

        {cloneFolder && onFolderNameChange && (
          <CloneFolderNameField
            attempted={attempted}
            cloneFolder={cloneFolder}
            disabled={isCloning}
            onChange={onFolderNameChange}
            onKeyDown={handleKeyDown}
          />
        )}

        {destError.hint}

        {cloneError && <DialogError className="[overflow-wrap:anywhere]">{cloneError}</DialogError>}

        {isCloning && cloneProgress && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">{cloneProgress.phase}</span>
              <span className="shrink-0 tabular-nums">{cloneProgress.percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={cloneProgress.phase}
              aria-valuenow={cloneProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-control-secondary"
            >
              <div
                className="h-full rounded-full bg-foreground transition-[width] duration-300 ease-swift motion-reduce:transition-none"
                style={{ width: `${cloneProgress.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <DialogFooter variant="edge" className="flex-row flex-wrap items-center justify-end">
        <div className="mr-auto -ml-2.5 flex min-w-0 max-w-[60%] items-center">
          {folderDisplayName ? (
            <Tooltip>
              <TooltipTrigger asChild>{destinationButton}</TooltipTrigger>
              <TooltipContent side="top" sideOffset={4} className="max-w-xs">
                <span className="break-all font-mono">{cloneDestination.trim()}</span>
              </TooltipContent>
            </Tooltip>
          ) : (
            destinationButton
          )}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <DialogCancel size="default" />
          <Button
            type="button"
            variant="strong"
            onClick={submit}
            disabled={isCloning || submitDisabled}
          >
            {isCloning ? (
              <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" />
            ) : null}
            {isCloning
              ? t('auto.components.sidebar.AddRepoSteps.69f5b5380d', 'Cloning...')
              : t('auto.components.sidebar.AddRepoSteps.32a7256d85', 'Clone')}
          </Button>
        </div>
      </DialogFooter>
    </>
  )
}
