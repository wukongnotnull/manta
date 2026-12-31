import Svg, { Path } from 'react-native-svg'
import { MANTA_MARK_PATH } from '../../../../src/shared/app-lifecycle/identity/manta-mark'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'

type Props = {
  size?: number
  color?: string
}

export function MantaLogo({ size = 24, color }: Props) {
  const colors = useMobileColors()
  return (
    <Svg width={(size * 80) / 72} height={size} viewBox="10 17 80 72">
      <Path fill={color ?? colors.textPrimary} d={MANTA_MARK_PATH} />
    </Svg>
  )
}
