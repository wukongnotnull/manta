import type {
  PluginDeclarativeChild,
  PluginDeclarativeNode
} from '../../../../../shared/plugins/declarative/plugin-declarative-catalog'
import { pluginDeclarativeGestureId } from '@/components/plugins/declarative/plugin-declarative-gesture-geometry'

export const EXTENSION_SETTLE_MS = 500

type SettleRecord = { signature: string; since: number }
const GRANTING: ReadonlySet<string> = new Set([
  'Button',
  'IconButton',
  'ListItem',
  'Link',
  'Markdown'
])

export type ExtensionGestureStability = {
  observe: (tree: PluginDeclarativeNode | null, now: number) => void
  isSettled: (gestureId: string, now: number) => boolean
}

function textOf(children: PluginDeclarativeChild[]): string {
  return children
    .map((child) => (typeof child === 'string' ? child : `<${child.type}>`))
    .join('')
    .slice(0, 256)
}

function signatureOf(node: PluginDeclarativeNode, path: string): string {
  const props: Record<string, unknown> = node.props
  const visible = ['label', 'title', 'description', 'icon', 'href', 'variant', 'tone', 'content']
    .map((name) => String(props[name] ?? ''))
    .join('\u0000')
  return `${path}\u0001${node.type}\u0001${visible}\u0001${textOf(node.children)}`
}

function callbackOf(node: PluginDeclarativeNode): string | null {
  const props: object = node.props
  const onPress: unknown = 'onPress' in props ? props.onPress : undefined
  const id: unknown =
    typeof onPress === 'object' && onPress !== null && '$callback' in onPress
      ? onPress.$callback
      : null
  return typeof id === 'string' ? id : null
}

export function extensionGestureIdOf(node: PluginDeclarativeNode): string | null {
  if (!GRANTING.has(node.type)) {
    return null
  }
  if (node.type === 'Link' && node.props.href) {
    return pluginDeclarativeGestureId.href(node.props.href)
  }
  if (node.type === 'Markdown') {
    return pluginDeclarativeGestureId.markdown(node.props.content)
  }
  const callback = callbackOf(node)
  return callback === null ? null : pluginDeclarativeGestureId.callback(callback)
}

export function createExtensionGestureStability(): ExtensionGestureStability {
  let records = new Map<string, SettleRecord & { gestureId: string }>()
  return {
    observe(tree, now) {
      const next = new Map<string, SettleRecord & { gestureId: string }>()
      const stack: { node: PluginDeclarativeNode; path: string }[] = tree
        ? [{ node: tree, path: '' }]
        : []
      for (let item = stack.pop(); item; item = stack.pop()) {
        const { node, path } = item
        const gestureId = extensionGestureIdOf(node)
        if (gestureId !== null) {
          const signature = signatureOf(node, path)
          const previous = records.get(path)
          next.set(path, {
            gestureId,
            signature,
            since:
              previous?.signature === signature && previous.gestureId === gestureId
                ? previous.since
                : now
          })
        }
        node.children.forEach((child, index) => {
          if (typeof child !== 'string') {
            stack.push({ node: child, path: `${path}/${child.key ?? `#${index}`}` })
          }
        })
      }
      records = next
    },
    isSettled(gestureId, now) {
      let found = false
      for (const record of records.values()) {
        if (record.gestureId === gestureId) {
          if (now - record.since < EXTENSION_SETTLE_MS) {
            return false
          }
          found = true
        }
      }
      return found
    }
  }
}
