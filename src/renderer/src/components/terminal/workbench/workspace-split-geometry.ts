import type { WorkspaceSplitColumn } from '@/lib/workspace/split-view/workspace-split-state'

export const MIN_SPLIT_PANE_WIDTH_PX = 320

const leftVar = (index: number): string => `--workspace-split-left-${index}`
const widthVar = (index: number): string => `--workspace-split-width-${index}`

/** Column edges as variables on the row, so a drag moves every surface without rendering any. */
export function splitColumnVariables(
  columns: readonly WorkspaceSplitColumn[]
): Record<string, string> {
  const variables: Record<string, string> = {}
  let left = 0
  columns.forEach((column, index) => {
    variables[leftVar(index)] = `${left * 100}%`
    variables[widthVar(index)] = `${column.fraction * 100}%`
    left += column.fraction
  })
  return variables
}

export function splitColumnStyle(index: number): React.CSSProperties {
  return { left: `var(${leftVar(index)})`, right: 'auto', width: `var(${widthVar(index)})` }
}

export function splitSeamStyle(index: number): React.CSSProperties {
  return { position: 'absolute', top: 0, bottom: 0, left: `var(${leftVar(index)})` }
}
