import type { SVGProps } from 'react'
import { GoogleLogo } from '@phosphor-icons/react'

export function GoogleIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <GoogleLogo weight="fill" aria-hidden="true" {...props} />
}
