import type { SVGProps } from 'react'
import { DiscordLogo } from '@phosphor-icons/react'

export function DiscordIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <DiscordLogo weight="fill" aria-hidden="true" {...props} />
}
