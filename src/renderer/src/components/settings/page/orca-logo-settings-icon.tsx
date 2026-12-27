import { createElement } from 'react'
import type { IconProps as LucideProps } from '@phosphor-icons/react'
import logo from '../../../../../../resources/logo.svg'
import { cn } from '@/lib/class-names'

export function OrcaLogoSettingsIcon({ className }: LucideProps): React.JSX.Element {
  return createElement('img', {
    src: logo,
    alt: '',
    'aria-hidden': true,
    className: cn('object-contain invert dark:invert-0', className)
  })
}
