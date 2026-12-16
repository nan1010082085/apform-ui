import { afterEach, describe, expect, it } from 'vitest'
import { chartPalette as coreChartPalette } from '@apform-ui/core/chart'
import { chartPalette } from './chart'

describe('chartPalette', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('style')
  })

  it('直接复用 core 的唯一实现', () => {
    expect(chartPalette).toBe(coreChartPalette)
  })

  it('reads CSS variables from an element and inherits root fallback', () => {
    document.documentElement.style.setProperty('--apf-color-primary', '#409eff')
    document.documentElement.style.setProperty('--apf-bg-white', '#1d1e1f')

    const el = document.createElement('div')
    document.body.appendChild(el)
    el.style.setProperty('--apf-color-success', '#00AA55')
    el.style.setProperty('--apf-border-base', '#222222')
    el.style.setProperty('--apf-border-light', '#333333')
    el.style.setProperty('--apf-text-title', '#F5F5F5')

    const palette = chartPalette(el)
    expect(palette.primary).toBe('#409eff')
    expect(palette.success).toBe('#00AA55')
    expect(palette.axisLine).toBe('#222222')
    expect(palette.splitLine).toBe('#333333')
    expect(palette.tooltipBg).toBe('#1d1e1f')
    expect(palette.tooltipText).toBe('#F5F5F5')
    expect(palette.series[0]).toBe('#409eff')
    expect(palette.series[1]).toBe('#00AA55')
    el.remove()
  })

  it('在无 CSS 变量时返回同一份 CHART_COLORS 兜底', () => {
    expect(chartPalette()).toEqual(coreChartPalette())
    expect(chartPalette().series).toHaveLength(8)
  })
})
