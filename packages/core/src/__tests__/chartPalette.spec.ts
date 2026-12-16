import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { CHART_COLORS } from '../tokens'
import { chartPalette, resolveChartPalette } from '../chart'
import { MetricChart } from '../components/MetricChart'

const echartsMock = vi.hoisted(() => {
  const setOption = vi.fn()
  const instance = {
    setOption,
    resize: vi.fn(),
    dispose: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  }
  return {
    setOption,
    module: {
      init: vi.fn(() => instance),
    },
  }
})

vi.mock('../utils/optionalPeers', () => ({
  tryLoadEcharts: vi.fn(async () => echartsMock.module),
}))

class ResizeObserverStub {
  observe() {}
  disconnect() {}
  unobserve() {}
}

describe('chartPalette helpers', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('style')
  })

  it('falls back to CHART_COLORS when CSS variables are absent', () => {
    const palette = chartPalette()
    expect(palette.primary).toBe(CHART_COLORS.primary)
    expect(palette.series).toEqual([...CHART_COLORS.series])
    expect(palette.tooltipBg).toBe(CHART_COLORS.tooltipBg)
  })

  it('reads --apf-* from computed style and keeps the same shape', () => {
    const el = document.createElement('div')
    el.style.setProperty('--apf-color-primary', '#7C3AED')
    el.style.setProperty('--apf-color-success', '#00AA55')
    el.style.setProperty('--apf-color-warning', '#FFAA00')
    el.style.setProperty('--apf-color-danger', '#DD2222')
    el.style.setProperty('--apf-color-info', '#3366FF')
    el.style.setProperty('--apf-border-base', '#222222')
    el.style.setProperty('--apf-border-light', '#333333')
    el.style.setProperty('--apf-bg-white', '#141414')
    el.style.setProperty('--apf-text-title', '#F5F5F5')

    const palette = chartPalette(el)
    expect(palette).toMatchObject({
      primary: '#7C3AED',
      success: '#00AA55',
      warning: '#FFAA00',
      danger: '#DD2222',
      info: '#3366FF',
      axisLine: '#222222',
      splitLine: '#333333',
      tooltipBg: '#141414',
      tooltipText: '#F5F5F5',
    })
    expect(palette.series).toHaveLength(8)
    expect(palette.series.slice(0, 3)).toEqual([
      '#7C3AED',
      '#00AA55',
      '#FFAA00',
    ])
    expect(palette.series[3]).toBe(CHART_COLORS.series[3])
  })

  it('merges explicit palette overrides', () => {
    const palette = resolveChartPalette(undefined, {
      primary: '#123456',
      series: ['#123456', '#654321'],
    })
    expect(palette.primary).toBe('#123456')
    expect(palette.success).toBe(CHART_COLORS.success)
    expect(palette.series).toEqual(['#123456', '#654321'])
  })
})

describe('MetricChart palette', () => {
  beforeEach(() => {
    echartsMock.setOption.mockClear()
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    document.documentElement.removeAttribute('style')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.removeAttribute('style')
  })

  const baseProps = {
    title: '请求量',
    unit: 'count' as const,
    series: [
      {
        name: 'QPS',
        data: [[1700000000000, 42]] as [number, number][],
      },
    ],
  }

  it('uses CHART_COLORS when no palette/CSS variables are present', async () => {
    const wrapper = mount(MetricChart, { props: baseProps })
    await flushPromises()

    const calls = echartsMock.setOption.mock.calls
    const option = calls[calls.length - 1]?.[0] as {
      series: Array<{ itemStyle: { color: string } }>
      tooltip: { backgroundColor: string }
      xAxis: { axisLine: { lineStyle: { color: string } } }
    }
    expect(option.series[0].itemStyle.color).toBe(CHART_COLORS.series[0])
    expect(option.tooltip.backgroundColor).toBe(CHART_COLORS.tooltipBg)
    expect(option.xAxis.axisLine.lineStyle.color).toBe(CHART_COLORS.axisLine)
    wrapper.unmount()
  })

  it('reads theme CSS variables and honors explicit palette props', async () => {
    document.documentElement.style.setProperty('--apf-color-primary', '#7C3AED')
    document.documentElement.style.setProperty('--apf-bg-white', '#141414')

    const wrapper = mount(MetricChart, {
      props: {
        ...baseProps,
        palette: { danger: '#FF3333' },
      },
    })
    await flushPromises()

    const calls = echartsMock.setOption.mock.calls
    const option = calls[calls.length - 1]?.[0] as {
      series: Array<{ itemStyle: { color: string } }>
      tooltip: { backgroundColor: string }
    }
    expect(option.series[0].itemStyle.color).toBe('#7C3AED')
    expect(option.tooltip.backgroundColor).toBe('#141414')
    wrapper.unmount()
  })
})
