import { z } from 'zod'
import { DOCK_ZONE_IDS, NATIVE_CHAT_SIDE_PANEL_KINDS } from '../native-chat/chat-dock-layout'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { salvagedOptional, salvagingArray } from '../validation/zod-salvage'

const dockZoneIdSchema = lazyZodSchema(() => z.enum(DOCK_ZONE_IDS))
const dockZoneStateSchema = lazyZodSchema(() =>
  z.object({
    tabs: z
      .array(
        z.object({
          id: z.string().min(1),
          kind: z.enum(NATIVE_CHAT_SIDE_PANEL_KINDS)
        })
      )
      .min(1),
    activeTabId: z.string().nullable()
  })
)
export const persistedChatDockLayoutSchema = lazyZodSchema(() =>
  z.object({
    version: z.literal(1),
    extensionTabs: salvagedOptional(
      'extensionTabs',
      salvagingArray(
        z.object({
          zone: dockZoneIdSchema,
          index: z.number().int().nonnegative(),
          id: z.string().min(1).max(1024),
          active: z.boolean()
        })
      )
    ),
    zones: z.partialRecord(dockZoneIdSchema, dockZoneStateSchema),
    sizes: z.partialRecord(dockZoneIdSchema, z.number().finite().min(0).max(1)),
    expandedZone: dockZoneIdSchema.nullable(),
    visible: z.boolean(),
    launcherSummoned: z.boolean()
  })
)
