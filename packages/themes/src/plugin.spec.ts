import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h } from 'vue'
import { createThemePlugin, useTheme, type ThemeApi, type ThemePluginOptions } from './plugin'

type ChangeListener = (event: MediaQueryListEvent) => void

function installMatchMedia(initialDark = false) {
  let matches = initialDark
  const listeners = new Set<ChangeListener>()
  const addEventListener = vi.fn(
    (type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') listeners.add(listener as unknown as ChangeListener)
    },
  )
  const removeEventListener = vi.fn(
    (type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') listeners.delete(listener as unknown as ChangeListener)
    },
  )
  const mediaQuery = {
    get matches() {
      return matches
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener,
    removeEventListener,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => true),
  } as unknown as MediaQueryList

  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery))

  return {
    addEventListener,
    removeEventListener,
    emit(nextDark: boolean) {
      matches = nextDark
      for (const listener of [...listeners]) {
        listener({
          matches: nextDark,
          media: mediaQuery.media,
        } as MediaQueryListEvent)
      }
    },
  }
}

function mountThemeApp(opts: ThemePluginOptions = {}) {
  let api!: ThemeApi
  const mountPoint = document.createElement('div')
  document.body.appendChild(mountPoint)
  const app = createApp(defineComponent({
    setup() {
      api = useTheme()
      return () => h('div', api.theme.value)
    },
  }))
  app.use(createThemePlugin(opts))
  app.mount(mountPoint)
  return {
    app,
    mountPoint,
    api,
  }
}

describe('createThemePlugin / useTheme', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.className = ''
    vi.unstubAllGlobals()
    installMatchMedia(false)
  })

  it('defaults to light and applies the attribute target', () => {
    const { app, mountPoint, api } = mountThemeApp()
    expect(api.theme.value).toBe('light')
    expect(api.colorScheme.value).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    app.unmount()
    mountPoint.remove()
  })

  it('reads and persists localStorage, while storageKey=false skips persistence', () => {
    window.localStorage.setItem('apf-theme', 'dark')
    const first = mountThemeApp()
    expect(first.api.theme.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    first.api.setTheme('light')
    expect(window.localStorage.getItem('apf-theme')).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    first.app.unmount()
    first.mountPoint.remove()

    window.localStorage.setItem('apf-theme', 'dark')
    installMatchMedia(false)
    const second = mountThemeApp({ storageKey: false })
    expect(second.api.theme.value).toBe('light')
    second.api.setTheme('dark')
    expect(window.localStorage.getItem('apf-theme')).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    second.app.unmount()
    second.mountPoint.remove()
  })

  it('follows system preference until the user selects a theme manually', () => {
    const media = installMatchMedia(true)
    const { app, mountPoint, api } = mountThemeApp()
    expect(api.theme.value).toBe('dark')

    media.emit(false)
    expect(api.theme.value).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    api.setTheme('dark')
    media.emit(false)
    expect(api.theme.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    app.unmount()
    mountPoint.remove()
  })

  it('respects followSystem=false', () => {
    installMatchMedia(true)
    const { app, mountPoint, api } = mountThemeApp({ followSystem: false })
    expect(api.theme.value).toBe('light')
    app.unmount()
    mountPoint.remove()
  })

  it('toggles light/dark round-trip', () => {
    const { app, mountPoint, api } = mountThemeApp()
    api.toggle()
    expect(api.theme.value).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    api.toggle()
    expect(api.theme.value).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    app.unmount()
    mountPoint.remove()
  })

  it('removes the system listener on unmount', () => {
    const media = installMatchMedia(false)
    const { app, mountPoint } = mountThemeApp()
    expect(media.addEventListener).toHaveBeenCalledTimes(1)
    const registered = media.addEventListener.mock.calls[0][1]

    app.unmount()
    mountPoint.remove()
    expect(media.removeEventListener).toHaveBeenCalledTimes(1)
    expect(media.removeEventListener.mock.calls[0][1]).toBe(registered)
  })

  it('restores one application target independently on unmount', () => {
    const first = document.createElement('section')
    const second = document.createElement('section')
    first.setAttribute('data-theme', 'original')
    const options = { followSystem: false, storageKey: false as const, restoreOnUnmount: true }
    const a = mountThemeApp({ ...options, target: first, defaultTheme: 'dark' })
    const b = mountThemeApp({ ...options, target: second, defaultTheme: 'light' })
    expect(first.classList.contains('dark')).toBe(true)
    a.app.unmount()
    expect(first.getAttribute('data-theme')).toBe('original')
    expect(first.classList.contains('dark')).toBe(false)
    expect(second.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    b.app.unmount()
    expect(second.hasAttribute('data-theme')).toBe(false)
    a.mountPoint.remove()
    b.mountPoint.remove()
  })

  it('supports custom presets, invalid ids, and missing plugin errors', () => {
    const { app, mountPoint, api } = mountThemeApp({
      presets: [
        { id: 'light', colorScheme: 'light' },
        { id: 'dark', colorScheme: 'dark' },
        { id: 'brand-dark', colorScheme: 'dark' },
      ],
      defaultTheme: 'light',
    })
    api.setTheme('brand-dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('brand-dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(() => api.setTheme('missing')).toThrow('未知主题预设')
    app.unmount()
    mountPoint.remove()

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => {
      const broken = createApp(defineComponent({
        setup() {
          useTheme()
          return () => h('div')
        },
      }))
      broken.mount(document.createElement('div'))
    }).toThrow('useTheme()')
    warn.mockRestore()

    expect(() => {
      const broken = createApp(defineComponent({ render: () => h('div') }))
      broken.use(createThemePlugin({ defaultTheme: 'missing' }))
    }).toThrow('默认主题预设不存在')
  })
})
