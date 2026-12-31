import classic from '../../../../resources/icon.png?asset'
import blue from '../../../../resources/app-icons/manta-blue.png?asset'
import watercolor from '../../../../resources/app-icons/manta-watercolor.png?asset'
import classicMac from '../../../../resources/icon-mac.png?asset'
import blueMac from '../../../../resources/app-icons/manta-blue-mac.png?asset&asarUnpack'
import watercolorMac from '../../../../resources/app-icons/manta-watercolor-mac.png?asset&asarUnpack'
import type { BuiltInAppIconId } from '../../../shared/app-lifecycle/identity/app-icon'

// Finder needs real file paths for the two alternate Dock icons.
export const MAC_APP_ICON_PATHS = {
  classic: classicMac,
  blue: blueMac,
  watercolor: watercolorMac
} satisfies Record<BuiltInAppIconId, string>

export const BUILT_IN_APP_ICON_PATHS: Record<BuiltInAppIconId, string> =
  process.platform === 'darwin' ? MAC_APP_ICON_PATHS : { classic, blue, watercolor }
