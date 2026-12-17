import { defineFixture } from '@/component-fixtures/component-fixture'
import { useState } from 'react'
import { GitHubIssueLabelSelector } from './IssueSelectors'

function LabelPicker() {
  const [selected, setSelected] = useState(['bug'])
  return (
    <div className="p-3">
      <GitHubIssueLabelSelector
        labels={['bug', 'documentation', 'platform:workspace-synchronization']}
        selectedLabels={selected}
        loading={false}
        error={null}
        disabled={false}
        onChange={setSelected}
      />
    </div>
  )
}

export const multiSelect = defineFixture({
  width: 320,
  render: () => <LabelPicker />,
  interact: (frame) => frame.querySelector<HTMLButtonElement>('button')?.click()
})

// Why: gh's unknown fallback is one stderr line, usually a request URL with no break points.
const LONG_URL_ERROR =
  'GitHub request failed: Get "https://ghe.engineeringplatform.example.internal/api/v3/repos/platformteam/widgetplatformservice/labels": EOF'

export const longUrlError = defineFixture({
  width: 320,
  render: () => (
    <div className="p-3">
      <GitHubIssueLabelSelector
        labels={[]}
        selectedLabels={[]}
        loading={false}
        error={LONG_URL_ERROR}
        disabled={false}
        onChange={() => {}}
      />
    </div>
  ),
  interact: async (frame) => {
    frame.querySelector('button')?.click()
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
})
