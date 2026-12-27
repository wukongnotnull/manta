export function ManagedRuntimeLinkButton(
  props: Omit<React.ComponentProps<'button'>, 'className' | 'type'>
): React.JSX.Element {
  return (
    // oxlint-disable-next-line manta/shared-controls -- composite control with custom layout and states, not a shared Button treatment.
    <button
      type="button"
      className="rounded-sm text-foreground underline-offset-2 outline-none hover:underline focus-visible:shadow-control-focus disabled:pointer-events-none disabled:opacity-50"
      {...props}
    />
  )
}
