import type { SVGProps } from 'react'
import { SlackLogo } from '@phosphor-icons/react'

export function SlackIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <SlackLogo weight="fill" aria-hidden="true" {...props} />
}
