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
  const destinationFieldId = useId()
  const [browsingDestination, setBrowsingDestination] = useState(false)
  const canBrowseRemoteDestination = Boolean(runtimeEnvironmentId)
  const [attempted, setAttempted] = useSubmitAttempt()
  const urlError = useFieldError(attempted && !cloneUrl.trim())
  const destError = useFieldError(attempted && !cloneDestination.trim())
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

        <div className="space-y-1.5">
          <Label htmlFor={destinationFieldId} variant="dialog-field">
            {t('auto.components.sidebar.AddRepoSteps.cloneParentFolder', 'Parent folder')}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={destinationFieldId}
              {...destError.props}
              value={cloneDestination}
              onChange={(e) => onDestChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                runtimeEnvironmentId
                  ? t(
                      'auto.components.sidebar.AddRepoSteps.remoteCloneParentPlaceholder',
                      '/home/user/projects'
                    )
                  : t('auto.components.sidebar.AddRepoSteps.2ce3f6edf8', '/path/to/destination')
              }
              className="min-w-0 flex-1"
              autoComplete="off"
              spellCheck={false}
              disabled={isCloning}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="shrink-0"
                  onClick={() => {
                    if (canBrowseRemoteDestination) {
                      setBrowsingDestination(true)
                      return
                    }
                    onPickDestination()
                  }}
                  disabled={isCloning || (disableDestinationPicker && !canBrowseRemoteDestination)}
                  aria-label={destinationPickerLabel}
                >
                  <Folder className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={4}>
                {destinationPickerLabel}
              </TooltipContent>
            </Tooltip>
          </div>
          {destError.hint}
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

      <DialogFooter variant="edge">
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
      </DialogFooter>
    </>
  )
}
