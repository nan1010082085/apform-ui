import { describe, expect, it } from 'vitest'
import { buildThemeCss } from './build'

describe('buildThemeCss', () => {
  it('derives ladder and rgb from a single primary seed', () => {
    const css = buildThemeCss({
      seed: { '--apf-color-primary': '#7C3AED' },
    })
    expect(css).toContain('--apf-color-primary: #7C3AED;')
    expect(css).toContain('--apf-color-primary-rgb: 124, 58, 237;')
    expect(css).toContain('--apf-color-primary-light-3: #a375f2;')
    expect(css).toContain('--apf-color-primary-dark-2: #632ebe;')
    expect(css).not.toContain('--apf-color-primary-hover:')
    expect(css).not.toContain('--apf-color-primary-lighter:')
  })

  it('emits the 5-variable brand seed plus derived bg-light alias', () => {
    const css = buildThemeCss({
      selector: '.brand',
      seed: {
        '--apf-color-primary': '#7C3AED',
        '--apf-color-primary-rgb': '124, 58, 237',
        '--apf-color-primary-hover': '#8F5BF2',
        '--apf-color-primary-light': '#8F5BF2',
        '--apf-color-primary-lighter': '#F3EEFF',
      },
    })
    expect(css.startsWith('.brand {\n')).toBe(true)
    expect(css).toContain('--apf-color-primary-bg-light: var(--apf-color-primary-lighter);')
    expect(css).toContain('--apf-color-primary-light-9:')
    expect((css.match(/--apf-[\w-]+:/g) ?? [])).toHaveLength(12)
  })

  it('returns empty for an empty seed and validates input', () => {
    expect(buildThemeCss()).toBe('')
    expect(() => buildThemeCss({ seed: { '--apf-nope': '#fff' } })).toThrow('未登记')
    expect(() => buildThemeCss({ selector: ':root; body' })).toThrow('非法主题选择器')
  })
})
