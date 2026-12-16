import { beforeEach, describe, expect, it, vi } from 'vitest'
import { themeInitScript } from './ssr'

function runInitScript(html: string): void {
  const match = html.match(/^<script>([\s\S]*)<\/script>$/)
  if (!match) throw new Error('themeInitScript 返回了非单个 script 标签')
  new Function(match[1])()
}

function setSystemDark(dark: boolean): void {
  vi.stubGlobal('matchMedia', vi.fn(() => ({
    matches: dark,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })))
}

describe('themeInitScript', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.className = ''
    setSystemDark(false)
  })

  it('reads persisted light/dark and falls back on invalid values', () => {
    window.localStorage.setItem('apf-theme', 'dark')
    runInitScript(themeInitScript())
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    window.localStorage.setItem('apf-theme', 'light')
    runInitScript(themeInitScript())
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    window.localStorage.setItem('apf-theme', 'not-allowed')
    runInitScript(themeInitScript())
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('follows system preference when storage is empty', () => {
    setSystemDark(true)
    runInitScript(themeInitScript())
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    document.documentElement.removeAttribute('data-theme')
    document.documentElement.className = ''
    setSystemDark(false)
    runInitScript(themeInitScript())
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('supports storageKey=false and custom presets/attribute', () => {
    window.localStorage.setItem('apf-theme', 'dark')
    runInitScript(themeInitScript({ storageKey: false }))
    expect(document.documentElement.dataset.theme).toBe('light')

    setSystemDark(true)
    runInitScript(themeInitScript({
      attribute: 'data-color-theme',
      storageKey: false,
      presets: [
        { id: 'light', colorScheme: 'light' },
        { id: 'brand-dark', colorScheme: 'dark' },
      ],
    }))
    expect(document.documentElement.getAttribute('data-color-theme')).toBe('brand-dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('keeps the script safe for inline <head> injection and validates options', () => {
    const html = themeInitScript({
      storageKey: '</script><script>alert(1)</script>',
    })
    expect(html.match(/<\/script>/gi)).toHaveLength(1)
    expect(html).not.toContain('</script><script>')
    expect(html).toContain('\\u003c/script\\u003e')

    expect(() => themeInitScript({ attribute: 'data theme' })).toThrow('非法 theme attribute')
    expect(() => themeInitScript({ defaultTheme: 'missing' })).toThrow('默认主题预设不存在')
    expect(() => themeInitScript({ presets: [{ id: 'bad id' }] })).toThrow('非法主题 id')
  })
})
