/**
 * @apform-ui/core/chart — 图表色板读取入口
 *
 * 独立入口避免消费方为读取色板而加载整个 core 主包。
 */
export { chartPalette, resolveChartPalette } from './tokens/chartPalette'
export type { ChartPalette } from './tokens/chartPalette'
