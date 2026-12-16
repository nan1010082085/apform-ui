import {
  DEFAULT_STORAGE_KEY,
  normalizeThemePresets,
  resolveThemeClient,
} from './runtime'
import type { ThemePresetRef } from './types'

export interface ThemeInitOptions {
  presets?: readonly ThemePresetRef[]
  defaultTheme?: string
  storageKey?: string | false
  attribute?: string
  followSystem?: boolean
}

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/**
 * 生成可安全内联到 `<head>` 的主题初始化脚本，阻止首帧 FOUC。
 * 解析逻辑与 createThemePlugin 共用 resolveThemeClient。
 */
export function themeInitScript(opts: ThemeInitOptions = {}): string {
  const presets = normalizeThemePresets(opts.presets)
  const ids = new Set(presets.map((preset) => preset.id))
  const defaultTheme = opts.defaultTheme
    ?? (ids.has('light') ? 'light' : presets[0]?.id)
  if (!defaultTheme || !ids.has(defaultTheme)) {
    throw new Error(`默认主题预设不存在: ${defaultTheme ?? '(empty)'}`)
  }

  const attribute = opts.attribute ?? 'data-theme'
  if (!/^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test(attribute)) {
    throw new Error(`非法 theme attribute: ${attribute}`)
  }

  const storageKey = opts.storageKey ?? DEFAULT_STORAGE_KEY
  if (storageKey !== false && !storageKey.trim()) {
    throw new Error('theme storageKey 不能为空，或传 false 关闭持久化')
  }

  const followSystem = presets.some((preset) => preset.colorScheme === 'dark')
    && (opts.followSystem ?? true)
  const config = {
    presets: presets.map(({ id, colorScheme }) => ({ id, colorScheme })),
    defaultTheme,
    followSystem,
  }
  const storageRead = storageKey === false
    ? 'var s=null;'
    : `var s=null;try{s=window.localStorage.getItem(${safeJson(storageKey)})}catch(e){}`
  const resolveSource = resolveThemeClient.toString()

  const code = [
    '(function(){',
    `var c=${safeJson(config)};`,
    `var r=${resolveSource};`,
    storageRead,
    "var m=false;try{m=!!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){}",
    `var id=r({presets:c.presets,preference:s,systemDark:m,defaultTheme:c.defaultTheme,followSystem:c.followSystem});`,
    `var root=document.documentElement;root.setAttribute(${safeJson(attribute)},id);`,
    'var p=null;for(var i=0;i<c.presets.length;i++){if(c.presets[i].id===id){p=c.presets[i];break}}',
    "root.classList.toggle('dark',!!p&&p.colorScheme==='dark');",
    '})();',
  ].join('')

  return `<script>${code}</script>`
}
