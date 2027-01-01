import React from 'react'
import { MarkdownCodeCopyButton } from '../../markdown/MarkdownCodeCopyButton'

type CodeBlockCopyButtonProps = React.HTMLAttributes<HTMLPreElement> & {
  children?: React.ReactNode
  wrapInPre?: boolean
}

export default function CodeBlockCopyButton({
  children,
  wrapInPre = true,
  ...props
}: CodeBlockCopyButtonProps): React.JSX.Element {
  function getText(): string {
    // Extract raw text from react-markdown’s nested code children so the clipboard receives no markup.
    let text = ''
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child) && child.props) {
        const inner = (child.props as { children?: React.ReactNode }).children
        text += typeof inner === 'string' ? inner : extractText(inner)
      } else if (typeof child === 'string') {
        text += child
      }
    })

    return text
  }

  return (
    <div
      className={wrapInPre ? 'code-block-wrapper' : 'code-block-wrapper code-block-wrapper-diagram'}
    >
      {wrapInPre ? <pre {...props}>{children}</pre> : children}
      <MarkdownCodeCopyButton getText={getText} />
    </div>
  )
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('')
  }
  if (React.isValidElement(node) && node.props) {
    return extractText((node.props as { children?: React.ReactNode }).children)
  }
  return ''
}
