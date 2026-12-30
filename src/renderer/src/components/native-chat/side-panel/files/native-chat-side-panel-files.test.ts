import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EDITOR_TAB_SIZE,
  resolveEditorTabSize
} from '../../../../../../shared/editor/editor-typography'
import {
  resolveSidePanelFileTreePosition,
  resolveSidePanelFileTreeSide
} from './native-chat-side-panel-files'

describe('side panel files settings resolution', () => {
  it('normalizes persisted file tree position values', () => {
    expect(resolveSidePanelFileTreePosition(undefined)).toBe('auto')
    expect(resolveSidePanelFileTreePosition('left')).toBe('left')
    expect(resolveSidePanelFileTreePosition('right')).toBe('right')
    expect(resolveSidePanelFileTreePosition('auto')).toBe('auto')
    expect(resolveSidePanelFileTreePosition('unexpected')).toBe('auto')
  })

  it('resolves explicit and automatic file tree sides by dock context', () => {
    expect(resolveSidePanelFileTreeSide('left', { dockZone: 'side', expanded: false })).toBe('left')
    expect(resolveSidePanelFileTreeSide('right', { dockZone: 'left', expanded: true })).toBe(
      'right'
    )
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'side', expanded: false })).toBe(
      'right'
    )
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'right', expanded: false })).toBe(
      'right'
    )
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'side', expanded: true })).toBe('left')
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'left', expanded: false })).toBe('left')
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'top', expanded: false })).toBe('left')
    expect(resolveSidePanelFileTreeSide('auto', { dockZone: 'bottom', expanded: false })).toBe(
      'left'
    )
    expect(resolveSidePanelFileTreeSide(undefined)).toBe('left')
  })

  it('normalizes persisted editor tab sizes to supported options', () => {
    expect(resolveEditorTabSize(undefined)).toBe(DEFAULT_EDITOR_TAB_SIZE)
    expect(resolveEditorTabSize(2)).toBe(2)
    expect(resolveEditorTabSize(4)).toBe(4)
    expect(resolveEditorTabSize(8)).toBe(8)
    expect(resolveEditorTabSize(3)).toBe(DEFAULT_EDITOR_TAB_SIZE)
    expect(resolveEditorTabSize(0)).toBe(DEFAULT_EDITOR_TAB_SIZE)
  })
})
