import { useId, useState } from 'react'
import { cn } from '@/lib/class-names'
import { useSettingsTargetReveal } from '../section-layout/settings-target-highlight'
import { DEFAULT_SOURCE_CONTROL_ACTION_COMMAND_TEMPLATES } from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'
import { Info, CaretRight } from '@phosphor-icons/react'
import { SourceControlTextActionAgentPicker } from './text-actions/SourceControlTextActionAgentPicker'
import type { SourceControlAiModelEdits } from '../../../../../shared/source-control/ai/settings/source-control-ai-action-model-edits'
import type {
  SourceControlAiSettings,
  SourceControlAiModelChoice,
  SourceControlAiSettingsPatch
} from '../../../../../shared/source-control/ai/settings/source-control-ai-settings-types'
import {
  useAgentPickerDraftScope,
  invalidateAgentPickerDrafts
} from '../../agent/agent-launch-picker-drafts'
import { canonicalSourceControlActionSelection } from '../../../../../shared/source-control/ai/recipes/source-control-action-selection'
import type { ActionArgumentChoices } from '../../../../../shared/source-control/ai/recipes/source-control-action-argument-document'
import { SourceControlActionAgentPicker } from './SourceControlActionAgentPicker'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import type { CustomAgentId } from '../../../../../shared/source-control/ai/generation/commit-message-agent-spec'
import { isCustomAgentId } from '../../../../../shared/source-control/ai/generation/commit-message-agent-spec'
import type {
  SourceControlActionRecipe,
  AiActionId,
  SourceControlActionLaunchPreferences
} from '../../../../../shared/source-control/ai/recipes/source-control-ai-actions'
import { SourceControlActionVariableChips } from '../../source-control/SourceControlActionVariableChips'
import { Button } from '../../ui/button'
import { Input } from '../../ui/input'
import { Label } from '../../ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover'
import type { ActionRecipeDraftValue } from './source-control-ai-action-recipe-draft'
import {
  getActionDescriptions,
  AI_TEXT_ACTION_ID_SET,
  getSourceControlActionAgentSupportText,
  getSourceControlActionAgentWarningText,
  getSourceControlActionLabel,
  SOURCE_CONTROL_AGENT_ARGS_PLACEHOLDER
} from './source-control-action-recipe-options'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { SourceControlActionOptionField } from '../../agent/launch-settings/AgentChoiceOptionField'

const DEFAULT_AGENT_VALUE = '__default_agent__'

type SourceControlActionRecipeRowProps<ActionId extends AiActionId> = {
  actionId: ActionId
  /** Anchor a settings deep link can scroll to and highlight. */
  sectionId?: string
  source?: SourceControlAiSettings
  /** Lets the text picker save model lists the CLI reports. */
  writeSourceControlAiSettings?: (patch: SourceControlAiSettingsPatch) => Promise<void>
  onTextModelChoiceChange?: (
    actionId: ActionId,
    choice: SourceControlAiModelChoice | undefined,
    agentArgs: string,
    edits: SourceControlAiModelEdits | undefined
  ) => void
  setupDiscardSignal?: number
  selectedAgent: TuiAgent | CustomAgentId | null
  draftValue: ActionRecipeDraftValue
  baseValue: ActionRecipeDraftValue
  isSavingTemplate: boolean
  collapsible?: boolean
  hasUnsavedChanges?: boolean
  defaultAgentLabel?: string
  defaultAgentSupportText?: string
  defaultAgentArgsPlaceholder?: string
  repoOverrideNote?: React.ReactNode
  onAgentChange: (
    actionId: ActionId,
    value: string,
    choice?: Pick<SourceControlActionRecipe, 'surface'>
  ) => void
  surface?: SourceControlActionRecipe['surface']
  /** Launch actions only, for chats and terminals alike; text actions run headless through CLI arguments. */
  launchPreferences?: SourceControlActionLaunchPreferences
  onLaunchPreferencesChange?: (
    actionId: ActionId,
    value: SourceControlActionLaunchPreferences | undefined,
    userArgs?: string,
    argumentChoices?: ActionArgumentChoices | null
  ) => void
  onTemplateChange: (actionId: ActionId, value: string) => void
  onAgentArgsChange: (actionId: ActionId, value: string, commit?: boolean) => void
  onAppendVariable: (actionId: ActionId, variable: string) => void
  onDiscard: (actionId: ActionId) => void
  onSave: (actionId: ActionId) => void
}

function getActionLabel(actionId: AiActionId, t: Translate = translate): string {
  if (actionId === 'conversationName') {
    return t('settings.chat.names.recipe', 'Chat name')
  }
  if (actionId === 'dictationCleanup') {
    return ''
  }
  return getSourceControlActionLabel(actionId, t)
}

export function SourceControlActionRecipeRow<ActionId extends AiActionId>({
  actionId,
  sectionId,
  source,
  onTextModelChoiceChange,
  writeSourceControlAiSettings,
  setupDiscardSignal,
  selectedAgent,
  draftValue,
  baseValue,
  isSavingTemplate,
  collapsible = false,
  hasUnsavedChanges,
  defaultAgentLabel,
  defaultAgentSupportText,
  defaultAgentArgsPlaceholder,
  repoOverrideNote,
  onAgentChange,
  surface,
  launchPreferences,
  onLaunchPreferencesChange,
  onTemplateChange,
  onAgentArgsChange,
  onAppendVariable,
  onDiscard,
  onSave
}: SourceControlActionRecipeRowProps<ActionId>): React.JSX.Element {
  const t = useTranslate()
  const fieldIdPrefix = useId()
  const [open, setOpen] = useState(false)
  const expanded = !collapsible || open
  const revealRef = useSettingsTargetReveal<HTMLDivElement>(() => setOpen(true))
  const draftScope = useAgentPickerDraftScope(setupDiscardSignal)
  const isLaunchAction = !AI_TEXT_ACTION_ID_SET.has(actionId)
  // The picker's Permissions and Arguments need the row's full width, under its header row.
  const [launchFields, setLaunchFields] = useState<HTMLDivElement | null>(null)
  const templateDirty =
    hasUnsavedChanges ?? JSON.stringify(draftValue) !== JSON.stringify(baseValue)
  const status = templateDirty
    ? t(
        'auto.components.settings.SourceControlAiActionRecipeDefaults.817128d94e',
        'Unsaved changes'
      )
    : baseValue.commandInputTemplate !== DEFAULT_SOURCE_CONTROL_ACTION_COMMAND_TEMPLATES[actionId]
      ? t('settings.sourceControl.customTemplate', 'Custom template')
      : null
  const agentArgsPlaceholder =
    (!selectedAgent && defaultAgentArgsPlaceholder) || SOURCE_CONTROL_AGENT_ARGS_PLACEHOLDER
  const agentWarningText = getSourceControlActionAgentWarningText(actionId, selectedAgent, t)
  const defaultAgentHint = !selectedAgent && defaultAgentSupportText
  const agentSupportText =
    !defaultAgentHint && !agentWarningText
      ? getSourceControlActionAgentSupportText(actionId, t)
      : null
  const supportLabel = t('settings.content.supportedAgents', 'Supported agents')

  return (
    <div
      id={sectionId}
      ref={collapsible ? revealRef : undefined}
      data-settings-section={sectionId}
      data-settings-search-title={collapsible ? getActionLabel(actionId, t) : undefined}
      className={cn('@container/recipe scroll-mt-8', expanded ? 'py-4' : 'py-1')}
    >
      <div
        className={cn(
          'flex flex-col @min-[480px]/recipe:flex-row @min-[480px]/recipe:justify-between',
          expanded
            ? 'gap-3 @min-[480px]/recipe:items-start'
            : 'gap-1 @min-[480px]/recipe:items-center'
        )}
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-1">
            {collapsible ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={expanded}
                aria-controls={fieldIdPrefix}
                onClick={() => setOpen(!open)}
                className="-ms-2 h-auto min-h-8 min-w-0 flex-1 flex-wrap justify-start px-2 py-1 text-start text-footnote whitespace-normal"
              >
                <CaretRight
                  aria-hidden
                  className={cn(
                    'size-3.5 text-muted-foreground transition-transform motion-reduce:transition-none',
                    expanded && 'rotate-90'
                  )}
                />
                <span>{getActionLabel(actionId, t)}</span>
                {status ? (
                  <span className="text-settings-detail font-normal text-muted-foreground">
                    {status}
                  </span>
                ) : null}
              </Button>
            ) : (
              <h4 className="text-footnote font-medium text-foreground">
                {getActionLabel(actionId, t)}
              </h4>
            )}
            {expanded && agentSupportText ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="muted-field-icon"
                    size="icon-xs"
                    className="size-5"
                    aria-label={supportLabel}
                  >
                    <Info aria-hidden className="size-3.5" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  aria-label={supportLabel}
                  className="w-80 max-w-[calc(100vw-2rem)]"
                >
                  <p className="p-3 text-settings-detail">{agentSupportText}</p>
                </PopoverContent>
              </Popover>
            ) : null}
          </div>
          {expanded ? (
            <p className="text-settings-detail text-muted-foreground">
              {getActionDescriptions()[actionId]}
            </p>
          ) : null}
          {expanded && actionId === 'commitMessage' ? (
            // The global Commit message model is also the other text actions' fallback.
            <p className="text-settings-detail text-muted-foreground">
              {t(
                'auto.components.settings.source.control.action.recipe.options.commitMessageSharedModel',
                'Pull request details, Branch name and Chat name inherit this model when set to “Same as default”.'
              )}
            </p>
          ) : null}
        </div>
        <div className="flex w-full shrink-0 flex-col items-start gap-1 @min-[480px]/recipe:w-[220px] @min-[480px]/recipe:items-end">
          {isLaunchAction ? (
            <SourceControlActionAgentPicker
              draftScope={draftScope}
              launchDefaultsContainer={launchFields}
              agent={selectedAgent && !isCustomAgentId(selectedAgent) ? selectedAgent : null}
              surface={surface}
              disabled={isSavingTemplate}
              selection={canonicalSourceControlActionSelection({
                ...draftValue,
                agentId: selectedAgent,
                surface,
                launchPreferences
              })}
              onSetupPick={(selection, previous, argumentsAuthored) =>
                onLaunchPreferencesChange?.(
                  actionId,
                  selection.source.authoredPreferences,
                  argumentsAuthored || selection.current.agentArgs !== previous.current.agentArgs
                    ? selection.current.agentArgs
                    : undefined,
                  selection.current.argumentChoices !== previous.current.argumentChoices
                    ? (selection.current.argumentChoices ?? null)
                    : undefined
                )
              }
              onPick={(agent, choice) =>
                onAgentChange(actionId, agent ?? DEFAULT_AGENT_VALUE, choice)
              }
            />
          ) : (
            <SourceControlTextActionAgentPicker
              actionId={actionId}
              agent={selectedAgent}
              source={source}
              draft={draftValue}
              draftScope={draftScope}
              disabled={isSavingTemplate}
              defaultAgentLabel={defaultAgentLabel}
              onAgentChange={(value) => onAgentChange(actionId, value)}
              onChange={(choice, agentArgs, edits) =>
                onTextModelChoiceChange?.(actionId, choice, agentArgs, edits)
              }
              writeSourceControlAiSettings={writeSourceControlAiSettings}
            />
          )}
          {agentWarningText ? (
            <p className="text-settings-detail text-destructive">{agentWarningText}</p>
          ) : defaultAgentHint ? (
            <p className="text-settings-detail text-muted-foreground">{defaultAgentHint}</p>
          ) : null}
        </div>
      </div>
      <div id={fieldIdPrefix} hidden={!expanded}>
        <div className="mt-3 grid min-w-0 grid-cols-1 items-start gap-3">
          {isLaunchAction ? <div ref={setLaunchFields} className="min-w-0 empty:hidden" /> : null}
          {!isLaunchAction ? (
            <SourceControlActionOptionField
              label={t('auto.components.settings.AgentsPane.cfb3f35775', 'Arguments')}
              controlId={`${fieldIdPrefix}-arguments`}
            >
              <Input
                id={`${fieldIdPrefix}-arguments`}
                value={draftValue.agentArgs ?? ''}
                spellCheck={false}
                placeholder={agentArgsPlaceholder}
                onChange={(event) => onAgentArgsChange(actionId, event.target.value)}
                variant="code"
                className="h-8"
              />
            </SourceControlActionOptionField>
          ) : null}
          <div className="min-w-0 space-y-2">
            <Label variant="settings" htmlFor={`${fieldIdPrefix}-command-template`}>
              {t(
                'auto.components.settings.SourceControlAiActionRecipeDefaults.fb09da4345',
                'Command template'
              )}
            </Label>
            <textarea
              id={`${fieldIdPrefix}-command-template`}
              value={draftValue.commandInputTemplate}
              rows={3}
              spellCheck={false}
              onChange={(event) => onTemplateChange(actionId, event.target.value)}
              className="w-full resize-y rounded-lg bg-control-field px-2.5 py-2 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:shadow-control-focus"
            />
            <SourceControlActionVariableChips
              actionId={actionId}
              onInsert={(variable) => onAppendVariable(actionId, variable)}
            />
          </div>
        </div>
        <div className="mt-3 space-y-2">
          {repoOverrideNote}
          <div className="flex items-center justify-between gap-3">
            <p className="text-settings-detail text-muted-foreground">
              {templateDirty
                ? t(
                    'auto.components.settings.SourceControlAiActionRecipeDefaults.817128d94e',
                    'Unsaved changes'
                  )
                : t(
                    'auto.components.settings.SourceControlAiActionRecipeDefaults.9d3cc627f8',
                    'Saved'
                  )}
            </p>
            <div className="flex items-center gap-2">
              {templateDirty ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    invalidateAgentPickerDrafts(draftScope)
                    onDiscard(actionId)
                  }}
                  disabled={isSavingTemplate}
                >
                  {t(
                    'auto.components.settings.SourceControlAiActionRecipeDefaults.b3914ecbbc',
                    'Discard'
                  )}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onSave(actionId)}
                disabled={!templateDirty || isSavingTemplate}
              >
                {isSavingTemplate
                  ? t(
                      'auto.components.settings.SourceControlAiActionRecipeDefaults.4f549a5fa8',
                      'Saving...'
                    )
                  : t(
                      'auto.components.settings.SourceControlAiActionRecipeDefaults.d18d665e12',
                      'Save'
                    )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
