import type { SVGProps } from 'react'
import { TelegramLogo } from '@phosphor-icons/react'

export function TelegramIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <TelegramLogo weight="fill" aria-hidden="true" {...props} />
}
