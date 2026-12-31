import type React from 'react'

export function SettingsInstructions({
  steps
}: {
  steps: readonly { key: string; title: string; description: string }[]
}): React.JSX.Element {
  return (
    <ol className="space-y-3">
      {steps.map((step, index) => (
        <li key={step.key} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
          >
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-footnote font-medium">{step.title}</p>
            <p className="text-settings-detail leading-relaxed text-muted-foreground">
              {step.description}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
