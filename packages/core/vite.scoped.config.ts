import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [
    vue(),
    dts({
      include: ['src'],
      exclude: ['src/**/*.spec.ts', 'src/**/*.test.ts', 'src/docs/**'],
      outDir: 'dist',
      entryRoot: 'src',
      beforeWriteFile(path) {
        if (/(?:^|\/)dist\/(?:index|chat|bpmn|chart)\.d\.ts$/.test(path)) return false
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/scoped.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'scoped',
      cssFileName: 'scoped',
    },
    rollupOptions: {
      external: [/^vue(\/|$)/, /^element-plus(\/|$)/, /^@element-plus\/icons-vue$/, /^@iconify\//],
    },
  },
})
