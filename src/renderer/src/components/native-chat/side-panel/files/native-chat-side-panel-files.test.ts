import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EDITOR_TAB_SIZE,
  resolveEditorTabSize
} from '../../../../../../shared/editor/editor-typography'
import {
  resolveSidePanelFileTreePosition,
  resolveSidePanelFileTreeSide
} from './native-chat-side-panel-files'
import { resolveSidePanelCustomEditors } from './use-side-panel-custom-editor'
import type { ActivePluginCustomEditor } from '@/store/plugins/file-editors/plugin-custom-editors'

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

function makeCustomEditor(
  overrides: Partial<ActivePluginCustomEditor> & Pick<ActivePluginCustomEditor, 'id' | 'key'>
): ActivePluginCustomEditor {
  return {
    title: overrides.id,
    extensions: ['.docx'],
    filenames: [],
    priority: 'default',
    contentKind: 'bytes',
    frame: 'any',
    pluginKey: 'stablyai.orca-docx',
    pluginName: 'Word Document Viewer',
    ...overrides
  }
}

describe('resolveSidePanelCustomEditors', () => {
  it('activates a default bytes editor for binary files when byteSource exists and respects source override', () => {
    const docx = makeCustomEditor({
      id: 'docx',
      key: 'stablyai.orca-docx/docx',
      priority: 'default',
      contentKind: 'bytes'
    })
    const textOnly = makeCustomEditor({
      id: 'text',
      key: 'acme.text/text',
      priority: 'default',
      contentKind: 'text'
    })

    const resolved = resolveSidePanelCustomEditors({
      editors: [docx, textOnly],
      isBinary: true,
      hasByteSource: true,
      choice: undefined
    })
    expect(resolved.eligible).toEqual([docx])
    expect(resolved.active).toEqual(docx)

    const withoutSource = resolveSidePanelCustomEditors({
      editors: [docx],
      isBinary: true,
      hasByteSource: false,
      choice: undefined
    })
    expect(withoutSource.eligible).toEqual([])
    expect(withoutSource.active).toBeNull()

    const forcedSource = resolveSidePanelCustomEditors({
      editors: [docx],
      isBinary: true,
      hasByteSource: true,
      choice: 'source'
    })
    expect(forcedSource.eligible).toEqual([docx])
    expect(forcedSource.active).toBeNull()
  })

  it('offers option-priority text editors without overriding default preview until selected', () => {
    const optionText = makeCustomEditor({
      id: 'json-tree',
      key: 'acme.json/json-tree',
      extensions: ['.json'],
      priority: 'option',
      contentKind: 'text'
    })

    const initial = resolveSidePanelCustomEditors({
      editors: [optionText],
      isBinary: false,
      hasByteSource: true,
      choice: undefined
    })
    expect(initial.eligible).toEqual([optionText])
    expect(initial.active).toBeNull()

    const picked = resolveSidePanelCustomEditors({
      editors: [optionText],
      isBinary: false,
      hasByteSource: true,
      choice: optionText.key
    })
    expect(picked.active).toEqual(optionText)
  })
})
