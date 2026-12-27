import type { SVGProps } from 'react'
import { GithubLogo } from '@phosphor-icons/react'

export function GitHubIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return <GithubLogo weight="fill" aria-hidden="true" {...props} />
}
