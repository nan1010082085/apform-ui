import {
  computed,
  inject,
  ref,
  type ComputedRef,
  type InjectionKey,
  type Plugin,
  type Ref,
} from 'vue'
import {
  DEFAULT_STORAGE_KEY,
  normalizeThemePresets,
  resolveThemeClient,
} from './runtime'
import type { ThemeColorScheme, ThemePresetRef } from './types'

export interface ThemePluginOptions {
  presets?: readonly ThemePresetRef[]
  defaultTheme?: string
  storageKey?: string | false
  attribute?: string
  followSystem?: boolean
  target?: HTMLElement
  /** Restore an application-owned target's original theme on unmount. */
  restoreOnUnmount?: boolean
}

export interface ThemeApi {
  theme: Ref<string>
  setTheme(id: string): void
  toggle(): void
  presets: readonly ThemePresetRef[]
  colorScheme: ComputedRef<ThemeColorScheme>
}

const THEME_KEY: InjectionKey<ThemeApi> = Symbol('apf-theme')

function readStorage(key: string | false): string | null {
  if (key === false) return null
  try {
    return typeof window !== 'undefined'
      ? window.localStorage.getItem(key)
      : null
  } catch {
    return null
  }
}

function writeStorage(key: string | false, value: string): void {
  if (key === false) return
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value)
    }
  } catch {
    /* 隐私模式/禁用存储时静默跳过持久化 */
  }
}

interface ThemeRuntime {
  api: ThemeApi
  start(): void
  stop(): void
}

function createThemeRuntime(opts: ThemePluginOptions): ThemeRuntime {
  const presets = normalizeThemePresets(opts.presets)
  const presetMap = new Map(presets.map((preset) => [preset.id, preset]))
  const storageKey = opts.storageKey ?? DEFAULT_STORAGE_KEY
  const attribute = opts.attribute ?? 'data-theme'
  if (!attribute.trim()) throw new Error('theme attribute 不能为空')

  const defaultTheme = opts.defaultTheme
    ?? (presetMap.has('light') ? 'light' : presets[0]?.id)
  if (!defaultTheme || !presetMap.has(defaultTheme)) {
    throw new Error(`默认主题预设不存在: ${defaultTheme ?? '(empty)'}`)
  }

  const hasDarkPreset = presets.some((preset) => preset.colorScheme === 'dark')
  const followSystem = hasDarkPreset && (opts.followSystem ?? true)
  const target = opts.target
    ?? (typeof document !== 'undefined' ? document.documentElement : undefined)

  const storagePreference = readStorage(storageKey)
  const validStored = storagePreference && presetMap.has(storagePreference)
    ? storagePreference
    : null
  const mediaQuery = followSystem
    && typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null

  const initialTheme = resolveThemeClient({
    presets,
    preference: validStored,
    systemDark: mediaQuery?.matches ?? false,
    defaultTheme,
    followSystem,
  })

  const theme = ref(initialTheme)
  let manualSelection = Boolean(validStored)

  const schemeOf = (id: string): ThemeColorScheme =>
    presetMap.get(id)?.colorScheme ?? 'light'

  const applyDom = (id: string): void => {
    if (!target) return
    target.setAttribute(attribute, id)
    target.classList.toggle('dark', schemeOf(id) === 'dark')
  }

  const applyTheme = (
    id: string,
    options: { persist: boolean; manual: boolean },
  ): void => {
    if (!presetMap.has(id)) {
      throw new Error(`未知主题预设: ${id}`)
    }
    theme.value = id
    applyDom(id)
    if (options.manual) manualSelection = true
    if (options.persist) writeStorage(storageKey, id)
  }

  const setTheme = (id: string): void => {
    applyTheme(id, { persist: true, manual: true })
  }

  const findSchemePreset = (scheme: ThemeColorScheme): ThemePresetRef | undefined => {
    const preferredId = scheme === 'dark' ? 'dark' : 'light'
    return presetMap.get(preferredId)
      ?? presets.find((preset) => preset.colorScheme === scheme)
  }

  const toggle = (): void => {
    const nextScheme: ThemeColorScheme = schemeOf(theme.value) === 'dark'
      ? 'light'
      : 'dark'
    const next = findSchemePreset(nextScheme)
    if (next) setTheme(next.id)
  }

  const colorScheme = computed<ThemeColorScheme>(() => schemeOf(theme.value))

  const onSystemChange = (event: MediaQueryListEvent): void => {
    if (!followSystem || manualSelection) return
    const next = resolveThemeClient({
      presets,
      preference: null,
      systemDark: event.matches,
      defaultTheme,
      followSystem: true,
    })
    applyTheme(next, { persist: false, manual: false })
  }

  let started = false
  let previousAttribute: string | null = null
  let previouslyDark = false
  const start = (): void => {
    if (started) return
    started = true
    if (target && opts.restoreOnUnmount) {
      previousAttribute = target.getAttribute(attribute)
      previouslyDark = target.classList.contains('dark')
    }
    applyDom(theme.value)
    mediaQuery?.addEventListener?.('change', onSystemChange)
  }

  const stop = (): void => {
    if (!started) return
    started = false
    mediaQuery?.removeEventListener?.('change', onSystemChange)
    if (target && opts.restoreOnUnmount && target.getAttribute(attribute) === theme.value) {
      if (previousAttribute === null) target.removeAttribute(attribute)
      else target.setAttribute(attribute, previousAttribute)
      target.classList.toggle('dark', previouslyDark)
    }
  }

  return {
    api: {
      theme,
      setTheme,
      toggle,
      presets,
      colorScheme,
    },
    start,
    stop,
  }
}

/** 创建主题插件；install 时应用初始主题，卸载时清理系统偏好监听。 */
export function createThemePlugin(opts: ThemePluginOptions = {}): Plugin {
  return {
    install(app) {
      const runtime = createThemeRuntime(opts)
      app.provide(THEME_KEY, runtime.api)
      runtime.start()
      if (typeof app.onUnmount === 'function') {
        app.onUnmount(() => runtime.stop())
      }
    },
  }
}

/** 读取主题上下文；未安装 createThemePlugin 时直接抛错。 */
export function useTheme(): ThemeApi {
  const context = inject(THEME_KEY)
  if (!context) {
    throw new Error('useTheme() 必须在 app.use(createThemePlugin()) 之后使用')
  }
  return context
}
