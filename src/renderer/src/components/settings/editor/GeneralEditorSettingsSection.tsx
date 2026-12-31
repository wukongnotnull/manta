import { GENERAL_SETTING_ANCHORS } from '../general/general-setting-anchors'
import { getGeneralEditorSettingKeywords } from './general-editor-search'
import { useState } from 'react'
import { PrimarySelectionPasteSetting } from '../input/PrimarySelectionPasteSetting'
import { GeneralAutoSaveSetting } from './GeneralAutoSaveSetting'
import type React from 'react'
import {
  DEFAULT_EDITOR_AUTO_SAVE_DELAY_MS,
  MAX_EDITOR_AUTO_SAVE_DELAY_MS,
  MIN_EDITOR_AUTO_SAVE_DELAY_MS
} from '../../../../../shared/editor/saving/editor-auto-save-delay'
import { clampNumber } from '@/lib/terminal/appearance/terminal-theme'
import { Input } from '../../ui/input'
import { Label } from '../../ui/label'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { CollapseUnchangedRegionsSetting } from './CollapseUnchangedRegionsSetting'
import { SettingsSegmentedControl, SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { useTranslate } from '@/i18n/use-translate'
import { RichMarkdownSpellcheckSetting } from './RichMarkdownSpellcheckSetting'
import { MarkdownDefaultViewSetting } from './MarkdownDefaultViewSetting'
import { DiffFileEncodingSettings } from './DiffFileEncodingSettings'
import { DiffShowWhitespaceSetting } from './DiffShowWhitespaceSetting'
import { EditorWordWrapSetting } from './EditorWordWrapSetting'
import { EditorKeybindingsSetting } from './EditorKeybindingsSetting'
import { EditorJsonSchemasSetting } from './EditorJsonSchemasSetting'
import { EditorFontFamilySetting } from './EditorFontFamilySetting'
import { EditorFormatOnSaveSetting } from './EditorFormatOnSaveSetting'
import { EditorInsertFinalNewlineSetting } from './EditorInsertFinalNewlineSetting'
import { EditorEndOfLineSetting } from './EditorEndOfLineSetting'
import { EditorTypographySettings } from './EditorTypographySettings'
import {
  createAutoSaveDelayDraftState,
  resolveAutoSaveDelayDraftState,
  updateAutoSaveDelayDraftState
} from './auto-save-delay-draft'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'

type GeneralEditorSettingsSectionProps = {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  fontSuggestions: string[]
  onRequestFontSuggestions?: () => void
}

export function GeneralEditorSettingsSection({
  settings,
  updateSettings,
  fontSuggestions,
  onRequestFontSuggestions
}: GeneralEditorSettingsSectionProps): React.JSX.Element {
  const t = useTranslate()
  const delayTitle = t(
    'auto.components.settings.GeneralEditorSettingsSection.89ba15b474',
    'Auto save delay'
  )
  const [autoSaveDelayDraftState, setAutoSaveDelayDraftState] = useState(() =>
    createAutoSaveDelayDraftState(settings.editorAutoSaveDelayMs)
  )

  const resolvedAutoSaveDelayDraftState = resolveAutoSaveDelayDraftState(
    autoSaveDelayDraftState,
    settings.editorAutoSaveDelayMs
  )
  if (resolvedAutoSaveDelayDraftState !== autoSaveDelayDraftState) {
    // Reconcile external settings before paint so drafts cannot lag persisted values.
    setAutoSaveDelayDraftState(resolvedAutoSaveDelayDraftState)
  }
  const autoSaveDelayDraft = resolvedAutoSaveDelayDraftState.draft

  const updateAutoSaveDelayDraft = (draft: string): void => {
    setAutoSaveDelayDraftState((current) =>
      updateAutoSaveDelayDraftState(current, settings.editorAutoSaveDelayMs, draft)
    )
  }

  const commitAutoSaveDelay = (): void => {
    const trimmed = autoSaveDelayDraft.trim()
    if (trimmed === '') {
      setAutoSaveDelayDraftState(createAutoSaveDelayDraftState(settings.editorAutoSaveDelayMs))
      return
    }

    const value = Number(trimmed)
    if (!Number.isFinite(value)) {
      setAutoSaveDelayDraftState(createAutoSaveDelayDraftState(settings.editorAutoSaveDelayMs))
      return
    }

    const next = clampNumber(
      Math.round(value),
      MIN_EDITOR_AUTO_SAVE_DELAY_MS,
      MAX_EDITOR_AUTO_SAVE_DELAY_MS
    )
    updateSettings({ editorAutoSaveDelayMs: next })
    setAutoSaveDelayDraftState((current) =>
      updateAutoSaveDelayDraftState(current, settings.editorAutoSaveDelayMs, String(next))
    )
  }

  return (
    <div
      id="general-editor-settings"
      data-settings-section="general-editor-settings"
      className="space-y-6"
    >
      <SettingsGroup title={t('settings.general.editorGroups.saving', 'Saving')}>
        <GeneralAutoSaveSetting settings={settings} updateSettings={updateSettings} />
        {settings.editorAutoSave ? (
          <SearchableSetting
            id={GENERAL_SETTING_ANCHORS.autoSaveDelay}
            title={delayTitle}
            description={t(
              'auto.components.settings.GeneralEditorSettingsSection.1bec6d8318',
              'How long Orca waits after your last edit before saving automatically.'
            )}
            keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.autoSaveDelay)}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
          >
            <div className="min-w-0 grow basis-44 space-y-0.5">
              <Label>{delayTitle}</Label>
              <p className="text-xs text-muted-foreground">
                {t(
                  'auto.components.settings.GeneralEditorSettingsSection.8112cd6dcf',
                  'How long Orca waits after your last edit before saving automatically. First launch defaults to'
                )}{' '}
                {DEFAULT_EDITOR_AUTO_SAVE_DELAY_MS}{' '}
                {t('auto.components.settings.GeneralEditorSettingsSection.fc5c5306ff', 'ms.')}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Input
                type="number"
                aria-label={delayTitle}
                min={MIN_EDITOR_AUTO_SAVE_DELAY_MS}
                max={MAX_EDITOR_AUTO_SAVE_DELAY_MS}
                step={250}
                value={autoSaveDelayDraft}
                onChange={(e) => updateAutoSaveDelayDraft(e.target.value)}
                onBlur={commitAutoSaveDelay}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitAutoSaveDelay()
                  }
                }}
                variant="numeric"
                className="w-20 text-right"
              />
              <span className="text-xs text-muted-foreground">
                {t('auto.components.settings.GeneralEditorSettingsSection.a5db1d3975', 'ms')}
              </span>
            </div>
          </SearchableSetting>
        ) : null}
        <EditorFormatOnSaveSetting settings={settings} updateSettings={updateSettings} />
        <EditorInsertFinalNewlineSetting settings={settings} updateSettings={updateSettings} />
        <EditorEndOfLineSetting settings={settings} updateSettings={updateSettings} />
      </SettingsGroup>
      <SettingsGroup title={t('settings.content.typography', 'Typography')}>
        <EditorFontFamilySetting
          settings={settings}
          updateSettings={updateSettings}
          fontSuggestions={fontSuggestions}
          onRequestFontSuggestions={onRequestFontSuggestions}
        />
        <EditorTypographySettings settings={settings} updateSettings={updateSettings} />
      </SettingsGroup>
      <SettingsGroup title={t('settings.general.editorGroups.editor', 'Editor')}>
        <EditorKeybindingsSetting settings={settings} updateSettings={updateSettings} />
        <PrimarySelectionPasteSetting settings={settings} updateSettings={updateSettings} />
        <EditorWordWrapSetting settings={settings} updateSettings={updateSettings} />
        <SearchableSetting
          id={GENERAL_SETTING_ANCHORS.minimap}
          title={t('auto.components.settings.GeneralEditorSettingsSection.6690b1ffb9', 'Minimap')}
          description={t(
            'auto.components.settings.GeneralEditorSettingsSection.51161d1647',
            'Show the minimap overview when editing a file.'
          )}
          keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.minimap)}
        >
          <SettingsSwitchRow
            label={t('auto.components.settings.GeneralEditorSettingsSection.6690b1ffb9', 'Minimap')}
            description={t(
              'auto.components.settings.GeneralEditorSettingsSection.51161d1647',
              'Show the minimap overview when editing a file.'
            )}
            checked={settings.editorMinimapEnabled}
            onChange={() =>
              updateSettings({ editorMinimapEnabled: !settings.editorMinimapEnabled })
            }
          />
        </SearchableSetting>
        <SearchableSetting
          id={GENERAL_SETTING_ANCHORS.inlineBlame}
          title={t('settings.general.inlineBlameTitle', 'Inline Git blame')}
          description={t(
            'settings.general.inlineBlameDescription',
            'Show who last changed the cursor line, and when, at the end of the line.'
          )}
          keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.inlineBlame)}
        >
          <SettingsSwitchRow
            label={t('settings.general.inlineBlameTitle', 'Inline Git blame')}
            description={t(
              'settings.general.inlineBlameDescription',
              'Show who last changed the cursor line, and when, at the end of the line.'
            )}
            checked={settings.editorInlineBlame}
            onChange={() => updateSettings({ editorInlineBlame: !settings.editorInlineBlame })}
          />
        </SearchableSetting>
        <EditorJsonSchemasSetting settings={settings} updateSettings={updateSettings} />
      </SettingsGroup>
    </div>
  )
}

export function EditorDiffSettings({
  settings,
  updateSettings
}: Pick<GeneralEditorSettingsSectionProps, 'settings' | 'updateSettings'>): React.JSX.Element {
  const t = useTranslate()
  const viewTitle = t(
    'auto.components.settings.GeneralEditorSettingsSection.b11d620d45',
    'Default diff view'
  )
  const wrapTitle = t(
    'auto.components.settings.GeneralEditorSettingsSection.6f33c2a32f',
    'Wrap lines in diffs'
  )
  const treeTitle = t(
    'auto.components.settings.GeneralEditorSettingsSection.3f63d16992',
    'Default diff file tree'
  )
  return (
    <>
      <SettingsGroup title={t('settings.general.editorGroups.diffs', 'Diffs')}>
        <SearchableSetting
          id={GENERAL_SETTING_ANCHORS.diffView}
          title={viewTitle}
          description={t(
            'auto.components.settings.GeneralEditorSettingsSection.b492397d34',
            'Preferred presentation format for showing git diffs by default.'
          )}
          keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.diffView)}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
        >
          <div className="min-w-0 grow basis-44 space-y-0.5">
            <Label>{viewTitle}</Label>
            <p className="text-xs text-muted-foreground">
              {t(
                'auto.components.settings.GeneralEditorSettingsSection.b492397d34',
                'Preferred presentation format for showing git diffs by default.'
              )}
            </p>
          </div>
          <SettingsSegmentedControl
            ariaLabel={viewTitle}
            value={settings.diffDefaultView}
            onChange={(option) => updateSettings({ diffDefaultView: option })}
            options={[
              {
                value: 'inline',
                label: t(
                  'auto.components.settings.GeneralEditorSettingsSection.05b6df93b3',
                  'Inline'
                )
              },
              {
                value: 'side-by-side',
                label: t(
                  'auto.components.settings.GeneralEditorSettingsSection.12cbc0d0d6',
                  'Side-by-side'
                )
              }
            ]}
          />
        </SearchableSetting>
        <SearchableSetting
          id={GENERAL_SETTING_ANCHORS.diffTree}
          title={treeTitle}
          description={t(
            'auto.components.settings.GeneralEditorSettingsSection.1b87897af9',
            'Show or hide the file tree when opening combined diff views.'
          )}
          keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.diffTree)}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
        >
          <div className="min-w-0 grow basis-44 space-y-0.5">
            <Label>{treeTitle}</Label>
            <p className="text-xs text-muted-foreground">
              {t(
                'auto.components.settings.GeneralEditorSettingsSection.1b87897af9',
                'Show or hide the file tree when opening combined diff views.'
              )}
            </p>
          </div>
          <SettingsSegmentedControl
            ariaLabel={treeTitle}
            value={settings.combinedDiffFileTreeVisibleByDefault ? 'shown' : 'hidden'}
            onChange={(option) =>
              updateSettings({ combinedDiffFileTreeVisibleByDefault: option === 'shown' })
            }
            options={[
              {
                value: 'shown',
                label: t(
                  'auto.components.settings.GeneralEditorSettingsSection.73a09aad63',
                  'Shown'
                )
              },
              {
                value: 'hidden',
                label: t(
                  'auto.components.settings.GeneralEditorSettingsSection.5a1ea6eaa2',
                  'Hidden'
                )
              }
            ]}
          />
        </SearchableSetting>
        <DiffShowWhitespaceSetting settings={settings} updateSettings={updateSettings} />
        <CollapseUnchangedRegionsSetting settings={settings} updateSettings={updateSettings} />
        <SearchableSetting
          id={GENERAL_SETTING_ANCHORS.diffWrap}
          title={wrapTitle}
          description={t(
            'auto.components.settings.GeneralEditorSettingsSection.4aa4d9fb73',
            'Wrap long lines in diff editors instead of requiring horizontal scrolling.'
          )}
          keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.diffWrap)}
          className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
        >
          <div className="min-w-0 grow basis-44 space-y-0.5">
            <Label>{wrapTitle}</Label>
            <p className="text-xs text-muted-foreground">
              {t(
                'auto.components.settings.GeneralEditorSettingsSection.4aa4d9fb73',
                'Wrap long lines in diff editors instead of requiring horizontal scrolling.'
              )}
            </p>
          </div>
          <SettingsSegmentedControl
            ariaLabel={wrapTitle}
            value={settings.diffWordWrap ? 'on' : 'off'}
            onChange={(option) => updateSettings({ diffWordWrap: option === 'on' })}
            options={[
              {
                value: 'off',
                label: t('auto.components.settings.GeneralEditorSettingsSection.bf16ef0af2', 'Off')
              },
              {
                value: 'on',
                label: t('auto.components.settings.GeneralEditorSettingsSection.3f6892f307', 'On')
              }
            ]}
          />
        </SearchableSetting>
      </SettingsGroup>
      <SettingsGroup title={t('settings.content.encoding', 'File encoding')}>
        <DiffFileEncodingSettings settings={settings} updateSettings={updateSettings} />
      </SettingsGroup>
    </>
  )
}

export function EditorMarkdownSettings({
  settings,
  updateSettings
}: Pick<GeneralEditorSettingsSectionProps, 'settings' | 'updateSettings'>): React.JSX.Element {
  const t = useTranslate()
  return (
    <SettingsGroup title={t('settings.general.editorGroups.markdown', 'Markdown')}>
      <MarkdownDefaultViewSetting settings={settings} />
      <RichMarkdownSpellcheckSetting settings={settings} updateSettings={updateSettings} />
      <SearchableSetting
        id={GENERAL_SETTING_ANCHORS.reviewNotes}
        title={t(
          'auto.components.settings.GeneralEditorSettingsSection.8b3f8e6b83',
          'Markdown review notes'
        )}
        description={t(
          'auto.components.settings.GeneralEditorSettingsSection.5f02e6fb21',
          'Show local markdown review note controls in markdown files.'
        )}
        keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.reviewNotes)}
      >
        <SettingsSwitchRow
          label={t(
            'auto.components.settings.GeneralEditorSettingsSection.8b3f8e6b83',
            'Markdown review notes'
          )}
          description={t(
            'auto.components.settings.GeneralEditorSettingsSection.f80603d293',
            'Show note controls in Markdown views and include notes in agent handoffs.'
          )}
          checked={settings.markdownReviewToolsEnabled}
          onChange={() =>
            updateSettings({ markdownReviewToolsEnabled: !settings.markdownReviewToolsEnabled })
          }
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
