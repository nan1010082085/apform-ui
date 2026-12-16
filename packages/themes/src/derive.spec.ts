import { describe, expect, it } from 'vitest'
import { hexToRgb, mixHex } from './derive'

describe('derive color math', () => {
  it('matches sRGB color-mix quantization for the brand ladder', () => {
    expect(mixHex('#0060A2', '#ffffff', 0.7)).toBe('#4d90be')
    expect(mixHex('#0060A2', '#000000', 0.8)).toBe('#004d82')
    expect(mixHex('#409eff', '#ffffff', 0.7)).toBe('#79bbff')
    expect(mixHex('#409eff', '#000000', 0.8)).toBe('#337ecc')
    expect(hexToRgb('#0060A2')).toBe('0, 96, 162')
  })

  it('handles weight boundaries and shorthand hex', () => {
    expect(mixHex('#0060A2', '#FFFFFF', 0)).toBe('#ffffff')
    expect(mixHex('#0060A2', '#FFFFFF', 1)).toBe('#0060a2')
    expect(mixHex('#f00', '#fff', 0.5)).toBe('#ff8080')
    expect(hexToRgb('#f00')).toBe('255, 0, 0')
  })

  it('throws on invalid colors or weights', () => {
    expect(() => mixHex('0060A2', '#fff', 0.5)).toThrow('非法 hex')
    expect(() => mixHex('#0060A2', '#gggggg', 0.5)).toThrow('非法 hex')
    expect(() => hexToRgb('#12')).toThrow('非法 hex')
    expect(() => mixHex('#000', '#fff', -0.1)).toThrow('权重')
    expect(() => mixHex('#000', '#fff', 1.1)).toThrow('权重')
    expect(() => mixHex('#000', '#fff', Number.NaN)).toThrow('权重')
  })
})
