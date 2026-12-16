import type { ThemeColorScheme, ThemePresetRef } from './types'

export const DEFAULT_STORAGE_KEY = 'apf-theme'

export const DEFAULT_THEME_PRESETS: readonly ThemePresetRef[] = [
  { id: 'light', label: '明亮', colorScheme: 'light' },
  { id: 'dark', label: '暗色', colorScheme: 'dark' },
]

const THEME_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/

/** 校验并规范预置主题列表（白名单来源） */
export function normalizeThemePresets(
  input?: readonly ThemePresetRef[],
): ThemePresetRef[] {
  const source = input?.length ? input : DEFAULT_THEME_PRESETS
  const seen = new Set<string>()
  return source.map((preset) => {
    if (!THEME_ID_RE.test(preset.id)) {
      throw new Error(`非法主题 id: ${preset.id}`)
    }
    if (seen.has(preset.id)) {
      throw new Error(`主题 id 重复: ${preset.id}`)
    }
    seen.add(preset.id)
    const colorScheme: ThemeColorScheme = preset.colorScheme ?? 'light'
    return {
      id: preset.id,
      ...(preset.label ? { label: preset.label } : {}),
      colorScheme,
    }
  })
}

export interface ThemeResolutionInput {
  presets: readonly ThemePresetRef[]
  preference?: string | null
  systemDark?: boolean
  defaultTheme?: string
  followSystem?: boolean
}

/**
 * 纯函数解析初始主题；插件与内联防 FOUC 脚本共用这一实现。
 * 注意：该函数会被 `.toString()` 注入 `<script>`，函数体不得引用模块级变量。
 */
export function resolveThemeClient(config: ThemeResolutionInput): string {
  const presets = config.presets || []
  const ids = presets.map((preset) => preset.id)
  if (
    config.preference
    && ids.indexOf(config.preference) >= 0
  ) {
    return config.preference
  }
  if (config.followSystem && config.systemDark) {
    const dark = presets.find(
      (preset) => preset.colorScheme === 'dark' && preset.id === 'dark',
    ) || presets.find((preset) => preset.colorScheme === 'dark')
    if (dark) return dark.id
  }
  if (
    config.defaultTheme
    && ids.indexOf(config.defaultTheme) >= 0
  ) {
    return config.defaultTheme
  }
  return presets[0]?.id || 'light'
}
