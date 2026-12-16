/**
 * 图表色板独立入口。
 * 只打包 CHART_COLORS 与 CSS 读取逻辑，供 @apform-ui/themes 与 MetricChart 共用。
 */
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    dts({
      include: [
        'src/chart.ts',
        'src/tokens/chartPalette.ts',
        'src/tokens/index.ts',
      ],
      exclude: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
      outDir: 'dist',
      entryRoot: 'src',
      rollupTypes: true,
      insertTypesEntry: false,
    }),
  ],
  build: {
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/chart.ts'),
      name: 'ApformUIChart',
      fileName: 'chart',
    },
    rollupOptions: {
      output: {
        assetFileNames: () => 'chart.css',
      },
    },
  },
})
