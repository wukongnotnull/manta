import { getOrcaCliCommandNameForPlatform } from '../../../../../../shared/cli/orca-cli-command-name'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { useTranslate } from '@/i18n/use-translate'
import { SettingsExampleList, SettingsUsageHelp } from '../../section-layout/SettingsUsageHelp'
import { MOBILE_EMULATOR_SETTING_ANCHORS } from './mobile-emulator-search'

const EMULATOR_CLI_COMMANDS = [
  'emulator list --json',
  'emulator attach "iPhone 16 Pro" --json',
  'emulator tap 0.5 0.7 --json',
  'emulator type "hello" --json'
] as const

export function MobileEmulatorHelp(): React.JSX.Element {
  const t = useTranslate()
  const cli = getOrcaCliCommandNameForPlatform(getRendererAppPlatform())
  const examples = [
    t(
      'settings.content.emulatorExampleSetup',
      'Use Manta CLI to sign in with a test account in the active emulator and review onboarding.'
    ),
    t(
      'settings.content.emulatorExampleCheckout',
      'Use Manta CLI to test mobile checkout from search to confirmation and capture any errors.'
    ),
    t(
      'settings.content.emulatorExampleCamera',
      'Use Manta CLI to scan a test QR code in the emulator and verify account linking.'
    )
  ]
  const commandsTitle = t(
    'auto.components.settings.MobileEmulatorAgentControlRow.c7f3fe0a6e',
    'Common emulator commands'
  )
  return (
    <SettingsUsageHelp
      id={MOBILE_EMULATOR_SETTING_ANCHORS.help}
      title={t('settings.help.emulator', 'Mobile emulator help')}
      description={t(
        'auto.components.settings.MobileEmulatorExamples.4daa95f25a',
        'Paste any of these into Claude Code, Codex, or another agent in a project where the Orca CLI skill is installed.'
      )}
    >
      <section>
        <h3 className="text-sm font-medium">
          {t(
            'auto.components.settings.MobileEmulatorExamples.0820b3f84f',
            'Try it — example prompts'
          )}
        </h3>
        <SettingsExampleList examples={examples.map((prompt) => ({ prompt }))} />
      </section>
      <section>
        <h3 className="text-sm font-medium">{commandsTitle}</h3>
        <p className="mt-1 text-settings-detail text-muted-foreground">
          {t(
            'auto.components.settings.MobileEmulatorAgentControlRow.8af7a8bc38',
            'Commands target the active emulator for the current worktree. Coordinates are normalized from 0..1.'
          )}
        </p>
        <SettingsExampleList
          command
          label={commandsTitle}
          examples={EMULATOR_CLI_COMMANDS.map((command) => ({ prompt: `${cli} ${command}` }))}
        />
      </section>
    </SettingsUsageHelp>
  )
}
