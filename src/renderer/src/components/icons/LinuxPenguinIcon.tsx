import type { SVGProps } from 'react'
import { LinuxLogo } from '@phosphor-icons/react'

export function LinuxPenguinIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <LinuxLogo weight="fill" aria-hidden="true" {...props} />
}
