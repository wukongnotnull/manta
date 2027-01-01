import { Copy, ArrowSquareOut as ExternalLink } from '@phosphor-icons/react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { LocalOnlyMenuHint } from '@/components/ui/local-only-menu-hint'
import {
  isRevealOrEditorOpenBlocked,
  type LocalPathOpenOwner
} from '@/lib/files/os-open/local-path-open-guard'
import {
  getRevealInFileManagerLabel,
  revealInFileManager
} from '@/lib/files/os-open/reveal-in-file-manager'
import { useTranslate } from '@/i18n/use-translate'

export function FileLocationMenuItems({
  file,
  revealOwner,
  onCopyPath
}: {
  file: { filePath: string; relativePath: string }
  revealOwner: LocalPathOpenOwner
  onCopyPath?: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const revealBlocked = isRevealOrEditorOpenBlocked(revealOwner)

  return (
    <>
      <DropdownMenuItem
        disabled={revealBlocked}
        onSelect={() => void revealInFileManager(file.filePath, revealOwner)}
      >
        <ExternalLink />
        {getRevealInFileManagerLabel(t)}
        {revealBlocked ? <LocalOnlyMenuHint /> : null}
      </DropdownMenuItem>
      <DropdownMenuItem
        onSelect={onCopyPath ?? (() => void window.api.ui.writeClipboardText(file.filePath))}
      >
        <Copy />
        {t('auto.components.editor.EditorPanelHeader.7c08a1f990', 'Copy Path')}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => void window.api.ui.writeClipboardText(file.relativePath)}>
        <Copy />
        {t('auto.components.editor.EditorPanelHeader.269ce4842b', 'Copy Relative Path')}
      </DropdownMenuItem>
    </>
  )
}
