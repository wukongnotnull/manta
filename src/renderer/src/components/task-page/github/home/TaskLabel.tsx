import { cn } from '@/lib/class-names'
export function TaskLabel({
  label,
  color,
  dense
}: {
  label: string
  color?: string
  dense?: boolean
}) {
  const hue = color && /^[a-f0-9]{6}$/i.test(color) ? `#${color}` : null
  return (
    <span
      className={cn(
        'max-w-32 truncate rounded-full border border-border/60 px-1.5 py-0.5 text-[10.5px] text-muted-foreground',
        dense && 'hidden shrink-0 text-[10px] leading-normal @min-[48rem]/rail-page:inline-block'
      )}
      style={
        hue
          ? {
              backgroundColor: `color-mix(in srgb, ${hue} 15%, transparent)`,
              borderColor: `color-mix(in srgb, ${hue} 32%, transparent)`,
              color: `color-mix(in srgb, ${hue} 42%, var(--foreground))`
            }
          : undefined
      }
    >
      {label}
    </span>
  )
}
