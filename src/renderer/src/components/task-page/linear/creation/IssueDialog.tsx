import { ImeInput } from '@/lib/text-input/ime/ime-text-field'
import type { TaskPageComposerActionsModel } from '../../use-task-page-composer-actions'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { isScreenSubmitShortcut } from '@/lib/keyboard/screen-submit-shortcut'
import { useTranslate } from '@/i18n/use-translate'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import {
  CaretDown as ChevronDown,
  Check,
  X,
  SpinnerGap as LoaderCircle
} from '@phosphor-icons/react'
import { TaskPageLinearIssueAttributes } from './IssueAttributes'
export function TaskPageLinearIssueDialog({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element | null {
  const t = useTranslate()
  const {
    submitShortcutLabel,
    availableTeams,
    newLinearIssueOpen,
    setNewLinearIssueOpen,
    newLinearIssueTitle,
    setNewLinearIssueTitle,
    newLinearIssueBody,
    setNewLinearIssueBody,
    newLinearIssueTeamId,
    setNewLinearIssueTeamId,
    newLinearIssueSubmitting,
    newLinearIssueTargetTeam,
    handleCreateNewLinearIssue
  } = model
  return (
    <Dialog
      open={newLinearIssueOpen}
      onOpenChange={(open) => {
        if (!newLinearIssueSubmitting) {
          setNewLinearIssueOpen(open)
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-2xl bg-background border-border shadow-2xl p-0 overflow-hidden flex flex-col gap-0 rounded-xl"
        onKeyDown={(event) => {
          if (isScreenSubmitShortcut(event)) {
            event.preventDefault()
            void handleCreateNewLinearIssue()
          }
        }}
      >
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-3 bg-muted/10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t('auto.components.TaskPage.c11105dac5', 'New Issue')}
            </span>
            <span className="text-muted-foreground/40 text-xs">/</span>
            {availableTeams.length > 1 ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="combobox" size="sm">
                    {newLinearIssueTargetTeam?.key ??
                      t('auto.components.TaskPage.d7f16d0e32', 'Select Team')}
                    <ChevronDown className="size-3 text-muted-foreground" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-64 p-1 popover-scroll-content scrollbar-sleek"
                >
                  <div className="text-[10px] font-semibold text-muted-foreground px-2 py-1.5 uppercase tracking-wider">
                    {t('auto.components.TaskPage.4f3cb99f41', 'Switch Team')}
                  </div>
                  {availableTeams.map((team) => (
                    <Button
                      key={team.id}
                      type="button"
                      onClick={() => setNewLinearIssueTeamId(team.id)}
                      variant="picker-item"
                      size="picker-item"
                      className="justify-between"
                      aria-pressed={newLinearIssueTeamId === team.id}
                    >
                      <span>
                        {team.key} — {team.name}
                      </span>
                      {newLinearIssueTeamId === team.id && <Check className="size-3" />}
                    </Button>
                  ))}
                </PopoverContent>
              </Popover>
            ) : (
              <span className="text-xs font-medium text-foreground">
                {newLinearIssueTargetTeam?.key ?? ''} — {newLinearIssueTargetTeam?.name ?? ''}
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={t('auto.components.TaskPage.b6795e65fd', 'Close')}
            onClick={() => setNewLinearIssueOpen(false)}
            disabled={newLinearIssueSubmitting}
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex flex-col px-6 py-4 gap-3">
          <ImeInput
            autoFocus
            value={newLinearIssueTitle}
            onChange={(e) => setNewLinearIssueTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void handleCreateNewLinearIssue()
              }
            }}
            placeholder={t('auto.components.TaskPage.d9151fd4e9', 'Issue title')}
            disabled={newLinearIssueSubmitting}
            className="text-lg font-semibold bg-transparent border-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 p-0 placeholder:text-muted-foreground text-foreground w-full"
          />

          <textarea
            value={newLinearIssueBody}
            onChange={(e) => setNewLinearIssueBody(e.target.value)}
            placeholder={t('auto.components.TaskPage.9bc8aea407', 'Add description...')}
            rows={5}
            disabled={newLinearIssueSubmitting}
            className="w-full min-w-0 text-sm bg-transparent border-none outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 p-0 placeholder:text-muted-foreground text-foreground resize-none max-h-60 overflow-y-auto scrollbar-sleek py-1"
          />

          <TaskPageLinearIssueAttributes model={model} />
        </div>

        <div className="flex items-center justify-between border-t border-border/60 px-6 py-4 bg-muted/5">
          <span className="text-[10px] text-muted-foreground/60 font-medium">
            {t('auto.components.TaskPage.shortcutToSubmit', '{{shortcut}} to submit.', {
              shortcut: submitShortcutLabel
            })}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setNewLinearIssueOpen(false)}
              disabled={newLinearIssueSubmitting}
            >
              {t('auto.components.TaskPage.ff69a30681', 'Cancel')}
            </Button>
            <Button
              size="sm"
              onClick={() => void handleCreateNewLinearIssue()}
              disabled={
                !newLinearIssueTargetTeam || !newLinearIssueTitle.trim() || newLinearIssueSubmitting
              }
            >
              {newLinearIssueSubmitting ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin mr-1" />
                  {t('auto.components.TaskPage.8ff6fdc368', 'Creating…')}
                </>
              ) : (
                t('auto.components.TaskPage.e15ba2d2eb', 'Create issue')
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
