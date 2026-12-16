import { CHART_COLORS } from './index'

/** 图表色板形状；@apform-ui/themes 直接转发本实现 */
export interface ChartPalette {
  primary: string
  success: string
  warning: string
  danger: string
  info: string
  series: string[]
  axisLine: string
  splitLine: string
  tooltipBg: string
  tooltipText: string
}

const STATIC_SERIES_EXTENSION = [
  CHART_COLORS.danger,
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F97316',
]

function fallbackPalette(): ChartPalette {
  return {
    primary: CHART_COLORS.primary,
    success: CHART_COLORS.success,
    warning: CHART_COLORS.warning,
    danger: CHART_COLORS.danger,
    info: CHART_COLORS.info,
    series: [...CHART_COLORS.series],
    axisLine: CHART_COLORS.axisLine,
    splitLine: CHART_COLORS.splitLine,
    tooltipBg: CHART_COLORS.tooltipBg,
    tooltipText: CHART_COLORS.tooltipText,
  }
}

/**
 * 从元素的计算样式读取 `--apf-*` 图表色板；无 DOM 或未定义时回落 CHART_COLORS。
 * 这是全仓唯一实现，MetricChart 与 @apform-ui/themes 共用。
 */
export function chartPalette(el?: HTMLElement | null): ChartPalette {
  const fallback = fallbackPalette()
  if (
    typeof document === 'undefined'
    || typeof getComputedStyle !== 'function'
  ) {
    return fallback
  }

  const target = el ?? document.documentElement
  if (!target) return fallback
  const styles = getComputedStyle(target)
  const rootStyles = target === document.documentElement
    ? null
    : getComputedStyle(document.documentElement)
  const read = (name: string, value: string) =>
    styles.getPropertyValue(name).trim()
    || rootStyles?.getPropertyValue(name).trim()
    || value

  const primary = read('--apf-color-primary', fallback.primary)
  const success = read('--apf-color-success', fallback.success)
  const warning = read('--apf-color-warning', fallback.warning)
  const danger = read('--apf-color-danger', fallback.danger)
  const info = read('--apf-color-info', fallback.info)

  return {
    primary,
    success,
    warning,
    danger,
    info,
    series: [primary, success, warning, ...STATIC_SERIES_EXTENSION],
    axisLine: read('--apf-border-base', fallback.axisLine),
    splitLine: read('--apf-border-light', fallback.splitLine),
    tooltipBg: read('--apf-bg-white', fallback.tooltipBg),
    tooltipText: read('--apf-text-title', fallback.tooltipText),
  }
}

/** 合并 CSS 色板与显式 override，避免覆盖丢失数组。 */
export function resolveChartPalette(
  el?: HTMLElement | null,
  override?: Partial<ChartPalette>,
): ChartPalette {
  const base = chartPalette(el)
  if (!override) return base
  return {
    ...base,
    ...override,
    series: override.series ? [...override.series] : base.series,
  }
}
