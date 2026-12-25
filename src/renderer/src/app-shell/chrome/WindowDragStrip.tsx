/** Invisible top-edge drag handle: the window title rows are gone, so this thin strip keeps the window movable. */
export function WindowDragStrip(): React.JSX.Element {
  return <div aria-hidden="true" data-window-drag-strip="" />
}
