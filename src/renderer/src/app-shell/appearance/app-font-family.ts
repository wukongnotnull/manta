import { DEFAULT_APP_FONT_FAMILY } from '../../../../shared/app-lifecycle/appearance/app-font-family'
import { fontFamilyListBuilder } from '../../../../shared/styles/font-family-list'

const APP_FONT_FALLBACKS = [
  DEFAULT_APP_FONT_FAMILY,
  'Segoe UI',
  'Roboto',
  'Helvetica',
  'Arial',
  'PingFang SC',
  'PingFang TC',
  'Hiragino Sans',
  'Apple SD Gothic Neo',
  'Microsoft YaHei',
  'sans-serif'
] as const

export const buildAppFontFamily = fontFamilyListBuilder(APP_FONT_FALLBACKS)
