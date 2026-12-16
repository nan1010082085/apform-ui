/** 令牌分组 */
export type TokenGroup =
  | 'color'
  | 'text'
  | 'bg'
  | 'border'
  | 'fill'
  | 'input'
  | 'shadow'
  | 'size'
  | 'radius'
  | 'space'
  | 'font'
  | 'motion'
  | 'z'

/** 派生公式 */
export type DerivedRule =
  | { fn: 'mix'; of: string; weight: number; with: string }
  | { fn: 'rgb'; of: string }
  | { fn: 'alias'; of: string }

/** manifest 中的单个令牌 */
export interface TokenEntry {
  name: string
  group: TokenGroup
  type: string
  default: string
  aliases: string[]
  derived: DerivedRule | null
  doc?: string
  note?: string
  declaredIn?: 'preset'
}

/** manifest 契约 */
export interface TokenManifest {
  schemaVersion: number
  coreRange: string
  tokens: TokenEntry[]
}

export type ThemeColorScheme = 'light' | 'dark'

/** 预置主题（可 extends 另一预设） */
export interface ThemePreset {
  id: string
  label?: string
  colorScheme?: ThemeColorScheme
  extends?: string
  overrides?: Record<string, string>
}

/** 运行时/防 FOUC 只需的预设信息 */
export interface ThemePresetRef {
  id: string
  label?: string
  colorScheme?: ThemeColorScheme
}

