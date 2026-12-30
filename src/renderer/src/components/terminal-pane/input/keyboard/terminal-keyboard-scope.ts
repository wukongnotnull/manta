function nodeBelongsToScope(node: Node | null, scope: HTMLElement): boolean {
  if (!(node instanceof Node) || !scope.contains(node)) {
    return false
  }
  const element = node instanceof Element ? node : node.parentElement
  const closestPaneRoot = element?.closest('.terminal-pane-root')
  return !closestPaneRoot || closestPaneRoot === scope || !scope.contains(closestPaneRoot)
}

export function keyboardEventBelongsToScope(event: KeyboardEvent, scope: HTMLElement): boolean {
  const target = event.target
  if (target instanceof Node && nodeBelongsToScope(target, scope)) {
    return true
  }
  return nodeBelongsToScope(scope.ownerDocument.activeElement, scope)
}
