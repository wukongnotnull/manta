import type React from 'react'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../shared/orca-profiles/constants'
import { setRendererUiLanguage } from '@/i18n/i18n'
import type { UiLanguage } from '../../../../../shared/i18n/ui-language'
import { SidebarSettingsHelpMenu } from './SidebarSettingsHelpMenu'

const POLL_LIMIT = 250

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

function HelpMenuAnchor(): React.JSX.Element {
  // Mirrors the sidebar footer: the help button at the bottom, its menu opening upward.
  return (
    <div className="flex h-[420px] items-end bg-background p-2">
      <SidebarSettingsHelpMenu />
    </div>
  )
}

async function openHelpMenu(frame: HTMLElement): Promise<void> {
  frame
    .querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')
    ?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
  // The items chunk is lazy; wait for it rather than settling on the empty menu.
  for (let attempt = 0; attempt < POLL_LIMIT; attempt += 1) {
    if (frame.ownerDocument.querySelector('[role="menuitem"]')) {
      return
    }
    await sleep(20)
  }
}

function helpMenuFixture(locale: UiLanguage, width: number) {
  return defineFixture({
    width,
    store: { settings: { ...getDefaultSettings('/tmp'), uiLanguage: locale } },
    render: () => <HelpMenuAnchor />,
    interact: async (frame) => {
      Reflect.set(window.api, 'updater', {
        ...window.api.updater,
        getVersion: async () => '1.4.276'
      })
      await setRendererUiLanguage(locale)
      await openHelpMenu(frame)
    }
  })
}

// The prototype's row: Language between Keyboard Shortcuts and the separator, current language as its gloss.
export const menuWithLanguageZh = helpMenuFixture('zh', 300)

export const menuWithLanguageEn = helpMenuFixture('en', 300)

/** Click-through: the Language row opens the searchable language grid dialog. */
export const languageGridDialog = defineFixture({
  width: 700,
  store: { settings: { ...getDefaultSettings('/tmp'), uiLanguage: 'zh' } },
  render: () => <HelpMenuAnchor />,
  interact: async (frame) => {
    await setRendererUiLanguage('zh')
    await openHelpMenu(frame)
    for (let attempt = 0; attempt < POLL_LIMIT; attempt += 1) {
      const languageItem = Array.from(
        frame.ownerDocument.querySelectorAll<HTMLElement>('[role="menuitem"]')
      ).find((item) => item.textContent?.includes('语言'))
      if (languageItem) {
        languageItem.click()
        break
      }
      await sleep(20)
    }
    // The dialog chunk warms while the menu is open; wait for the grid's radios.
    for (let attempt = 0; attempt < POLL_LIMIT; attempt += 1) {
      if (frame.ownerDocument.querySelector('[role="dialog"] [role="radio"]')) {
        return
      }
      await sleep(20)
    }
  }
})

export const downloadingZh = defineFixture({
  ...menuWithLanguageZh,
  store: {
    ...menuWithLanguageZh.store,
    updateStatus: { state: 'downloading', version: '1.4.281', percent: 56 }
  }
})
export const readyZh = defineFixture({
  ...menuWithLanguageZh,
  store: { ...menuWithLanguageZh.store, updateStatus: { state: 'downloaded', version: '1.4.281' } }
})

export const retryDownloadZh = defineFixture({
  ...menuWithLanguageZh,
  store: {
    ...menuWithLanguageZh.store,
    updateStatus: {
      state: 'error',
      message: 'Connection interrupted',
      failurePhase: 'download',
      version: '1.4.281'
    }
  }
})
