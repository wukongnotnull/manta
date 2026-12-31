import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import type { NativeChatTranscriptSlot } from '../../../conversation/slots/native-chat-transcript-slots'
import { isImageOperation } from '../../../../../../../shared/native-chat/transcript/images/native-chat-generated-image'
import { galleryAttachment } from '../transcript-image-source'
import {
  NATIVE_CHAT_GALLERY_ITEM_ATTRIBUTE,
  NATIVE_CHAT_GALLERY_ROOT_ATTRIBUTE,
  nativeChatGalleryMessageId,
  type NativeChatGalleryBlock,
  type NativeChatGalleryImage,
  type NativeChatGalleryRecord
} from './native-chat-image-gallery-context'

export type NativeChatGalleryEntry = {
  key: string
  messageId: string
  image: NativeChatGalleryImage
  /** The control that opens this image in the chat, for returning focus near it on close. */
  trigger?: Element
  /** Hands this image to its message's viewer with notes; false when nothing on screen took it.
   *  Absent for images notes can't be drawn on. */
  annotate?: () => boolean
}

export type NativeChatGalleryCapture = {
  entries: NativeChatGalleryEntry[]
  selected: NativeChatGalleryEntry
}

let nextEntryKey = 0

function imageResult(slot: NativeChatTranscriptSlot | undefined, turnKey: string | undefined) {
  if (
    slot?.kind !== 'message' ||
    slot.turnKey !== turnKey ||
    !slot.drawsMessage ||
    slot.folded ||
    slot.receipt ||
    slot.message.role !== 'assistant' ||
    !slot.message.blocks.some(isImageOperation) ||
    !nativeChatGalleryMessageId(slot.message)
  ) {
    return null
  }
  return slot.message
}

// Complete each visible run once, including consecutive results beyond the virtual window.
function completeImageRuns(
  entries: NativeChatGalleryEntry[],
  slots: readonly NativeChatTranscriptSlot[],
  runtimeContext: RuntimeFileOperationArgs | null | undefined
): NativeChatGalleryEntry[] {
  const mounted = Map.groupBy(entries, (entry) => entry.messageId)
  return entries.flatMap((entry) => {
    if (!mounted.has(entry.messageId)) {
      return []
    }
    const row = entry.trigger?.closest<HTMLElement>('[data-native-chat-row-key][data-index]')
    let start = Number(row?.dataset.index)
    const turn = slots[start]?.turnKey
    if (imageResult(slots[start], turn)?.id !== entry.messageId) {
      return [entry]
    }
    while (imageResult(slots[start - 1], turn)) {
      start--
    }
    const run: NativeChatGalleryEntry[] = []
    for (let i = start; i < slots.length; i++) {
      const message = imageResult(slots[i], turn)
      if (!message) {
        break
      }
      const existing = mounted.get(message.id)
      if (existing) {
        run.push(...existing)
        mounted.delete(message.id)
        continue
      }
      for (const block of message.blocks) {
        if (block.type !== 'image-ref') {
          continue
        }
        const image = galleryAttachment(block, runtimeContext)
        // Network images must first pass their thumbnail's approval gate.
        if (
          image &&
          (image.source.kind === 'local' || image.source.url.startsWith('data:image/'))
        ) {
          run.push({ key: `${nextEntryKey++}`, messageId: message.id, image })
        }
      }
    }
    return run
  })
}

export function captureNativeChatGallery(
  root: Element,
  records: WeakMap<Element, NativeChatGalleryRecord>,
  clicked: Element,
  clickedBlock?: NativeChatGalleryBlock,
  slots?: readonly NativeChatTranscriptSlot[],
  runtimeContext?: RuntimeFileOperationArgs | null
): NativeChatGalleryCapture | null {
  const candidates: { element: Element; record: NativeChatGalleryRecord }[] = []
  for (const element of root.querySelectorAll(`[${NATIVE_CHAT_GALLERY_ITEM_ATTRIBUTE}]`)) {
    const record = records.get(element)
    // Cheap checks first; layout is read only for what could join.
    if (
      record &&
      (record.kind === 'image'
        ? record.near && record.ready
        : record.images.length > 0 && element.querySelector('button') !== null)
    ) {
      candidates.push({ element, record })
    }
  }
  const members = candidates.filter(
    ({ element }) =>
      element.closest(`[${NATIVE_CHAT_GALLERY_ROOT_ATTRIBUTE}]`) === root &&
      !element.closest('[inert],[hidden]') &&
      element.getClientRects().length > 0
  )
  const entries: NativeChatGalleryEntry[] = []
  let index = -1
  for (const { element, record } of members) {
    if (record.kind === 'image') {
      if (element === clicked) {
        index = entries.length
      }
      entries.push({
        key: `${nextEntryKey++}`,
        messageId: record.messageId,
        image: record.image,
        trigger: element
      })
      continue
    }
    const clickedAt = element === clicked && clickedBlock ? record.blocks.indexOf(clickedBlock) : -1
    const { annotate } = record
    record.images.forEach((image, at) => {
      if (at === clickedAt) {
        index = entries.length
      }
      const block = record.blocks[at]
      entries.push({
        key: `${nextEntryKey++}`,
        messageId: record.messageId,
        image,
        trigger: element,
        // Web images would need a cross-origin read to draw, so only local ones take notes.
        ...(annotate && block && image.source.kind === 'local'
          ? { annotate: () => annotate(block) }
          : {})
      })
    })
  }
  const selected = entries[index]
  if (!selected) {
    return null
  }
  const images = slots ? completeImageRuns(entries, slots, runtimeContext) : entries
  // One attachment group already steps through its own images, with full notes support.
  if (images.length < 2 || (clickedBlock && images.every((entry) => entry.trigger === clicked))) {
    return null
  }
  return { entries: images, selected }
}
