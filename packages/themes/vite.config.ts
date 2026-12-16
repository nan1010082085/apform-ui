import { defineConfig } from 'vitest/config'
import dts from 'vite-plugin-dts'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => ({
  plugins: [
    dts({
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts'],
      entryRoot: 'src',
      outDir: 'dist',
      insertTypesEntry: false,
      rollupTypes: false,
    }),
  ],
  build: {
    lib: {
      entry: {
        index: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        compile: fileURLToPath(new URL('./src/compile.ts', import.meta.url)),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ['vue', '@apform-ui/core/chart'],
    },
    emptyOutDir: true,
  },
  resolve: mode === 'test'
    ? {
        alias: {
          '@apform-ui/core/chart': fileURLToPath(
            new URL('../core/src/chart.ts', import.meta.url),
          ),
        },
      }
    : {},
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.spec.ts'],
    setupFiles: ['./test/setup.ts'],
  },
}))
