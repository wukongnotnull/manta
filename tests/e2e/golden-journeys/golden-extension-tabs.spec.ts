import { execFile } from 'node:child_process'
import { cpSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'

test.use({ seedTestRepo: false, trace: 'off', screenshot: 'off' })

test('keeps a draft while moving an extension tab and captures the requested session @golden', async ({
  electronApp,
  orcaPage: page
}, info) => {
  // Loading two extension guests, moving one across dock zones, and rendering a CLI screenshot is a multi-process journey.
  test.setTimeout(120_000)
  const { profile, home } = await electronApp.evaluate(({ app, BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].setContentSize(1280, 800)
    return { profile: app.getPath('userData'), home: app.getPath('home') }
  })
  await page.evaluate(() => window.__store!.getState().setActiveView('new-session'))
  const run = async (...args: string[]) => {
    const result = await promisify(execFile)(
      process.execPath,
      [resolve('out/cli/index.js'), 'extension', ...args, '--json'],
      {
        env: {
          PATH: process.env.PATH,
          HOME: home,
          USERPROFILE: home,
          SystemRoot: process.env.SystemRoot,
          ORCA_BACKGROUND_LAUNCH: '1',
          ORCA_USER_DATA_PATH: profile
        },
        timeout: 30_000
      }
    ).catch((error) => {
      if (!error.stdout) {
        throw error
      }
      return error
    })
    return JSON.parse(result.stdout)
  }
  expect(await run('system', 'on')).toMatchObject({ ok: true })
  for (const name of ['json-toolkit', 'usage-dashboard']) {
    const path = join(home, name)
    cpSync(resolve('examples/extensions', name), path, { recursive: true })
    const review = await run('dev', 'load', path)
    expect(review).toMatchObject({
      ok: false,
      error: { code: 'approval_required', data: { pluginKey: `local.${name}` } }
    })
    expect(
      await run('dev', 'load', path, '--approve', review.error.data.approvalFingerprint)
    ).toMatchObject({ ok: true })
  }
  const json = 'local.json-toolkit'
  expect(await run('open', json, '--tab', 'json')).toMatchObject({
    ok: true,
    result: { sessionKey: 'new-session' }
  })
  const guest = (script: string) =>
    electronApp.evaluate(
      ({ webContents }, source) =>
        webContents
          .getAllWebContents()
          .find((w) => w.getType() === 'webview')
          ?.executeJavaScript(source),
      script
    )
  const value = () => guest('document.querySelector("textarea")?.value')
  await expect.poll(() => guest('document.querySelector("textarea")?.disabled')).toBe(false)
  await guest(`const draft = document.querySelector('textarea')
    draft.value = '{"manta":103}'
    draft.dispatchEvent(new Event('input'))`)
  const tab = page.getByRole('tab', { name: /JSON 工具箱/ })
  await tab.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Move to' }).press('ArrowRight')
  await page.getByRole('menuitem', { name: 'Left' }).press('Enter')
  await expect(
    page.locator('[data-chat-dock-zone="left"]').getByRole('tab', { name: /JSON/ })
  ).toBeVisible()
  expect(await value()).toBe('{"manta":103}')
  const close = page.getByRole('button', { name: /Close tab JSON/ })
  await close.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await guest('document.querySelector("#save").click()')
  await expect.poll(() => guest('document.body.innerText')).toContain('草稿保存在本机会话中')
  await close.click()
  await expect(tab).toHaveCount(0)
  expect(await run('open', json, '--panel', 'json', '--session', 'new-session')).toMatchObject({
    ok: true
  })
  await expect.poll(value).toBe('{"manta":103}')
  await page.getByRole('button', { name: 'New tab', exact: true }).click()
  await page.getByRole('menuitem', { name: /用量仪表盘/ }).click()
  await expect(page.getByRole('heading', { name: '当前工作区' })).toBeVisible()
  const output = info.outputPath('usage.png')
  expect(
    await run(
      'shot',
      'local.usage-dashboard',
      '--tab',
      'usage',
      '--session',
      'new-session',
      '--width',
      '320',
      '--out',
      output
    )
  ).toMatchObject({
    ok: true,
    result: { sessionKey: 'new-session', width: 320, settled: true, errors: [] }
  })
  expect(readFileSync(output).readUInt32BE(16)).toBe(320)
  await page.screenshot({ path: info.outputPath('desktop.png') })
})
