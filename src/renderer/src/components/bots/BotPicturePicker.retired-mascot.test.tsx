// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { BotPicturePicker } from './BotPicturePicker'
import { readAvatarCapability } from './avatar-generation-capability-store'

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(window, 'api')
})

describe('BotPicturePicker with no image agent found', () => {
  it('still offers Generate, and Esc returns to the Bot tab', async () => {
    Reflect.set(window, 'api', { avatarGeneration: { capability: async () => ({ agents: [] }) } })
    render(
      <TooltipProvider>
        <BotPicturePicker
          value={{ kind: 'mascot', index: 0 }}
          custom={null}
          onChange={() => {}}
          onUpload={() => {}}
          color={null}
          onColorChange={() => {}}
        />
      </TooltipProvider>
    )
    const generate = screen.getByRole('tab', { name: 'Generate', selected: false })
    fireEvent.click(generate)
    const field = screen.getByRole('textbox', { name: 'Picture description' })
    fireEvent.change(field, { target: { value: 'a fox' } })

    await waitFor(() => expect(readAvatarCapability()).toEqual([]))
    expect(screen.getByText('Needs Codex or Grok signed in.')).toBeTruthy()
    const send = screen.getByRole('button', { name: 'Generate' })
    expect(send.hasAttribute('disabled')).toBe(true)
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(generate.getAttribute('aria-selected')).toBe('false')
  })
})
