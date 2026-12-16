import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { apformOptionalPeers } from '@apform-ui/core/vite'

const coreSrc = fileURLToPath(new URL('../packages/core/src', import.meta.url))
const coreRoot = fileURLToPath(new URL('../packages/core', import.meta.url))
const themesSrc = fileURLToPath(new URL('../packages/themes/src', import.meta.url))

export default defineConfig({
  plugins: [apformOptionalPeers(), vue()],
  base: '/schema-platform/apform-ui/',
  resolve: {
    alias: [
      {
        find: '@apform-ui/core/docs',
        replacement: `${coreSrc}/docs/index.ts`,
      },
      {
        find: '@apform-ui/core/tokens.css',
        replacement: `${coreSrc}/tokens/tokens.css`,
      },
      {
        find: '@apform-ui/core/design-tokens.css',
        replacement: `${coreSrc}/tokens/design-tokens.css`,
      },
      {
        find: '@apform-ui/core/styles/element-override.css',
        replacement: `${coreRoot}/styles/element-override.css`,
      },
      {
        find: '@apform-ui/core/bpmn.css',
        replacement: `${coreRoot}/dist/bpmn.css`,
      },
      {
        find: '@apform-ui/core/chat.css',
        replacement: `${coreRoot}/dist/chat.css`,
      },
      {
        find: /^@apform-ui\/core$/,
        replacement: `${coreSrc}/index.ts`,
      },
      {
        find: '@apform-ui/core/bpmn',
        replacement: `${coreSrc}/bpmn.ts`,
      },
      {
        find: '@apform-ui/core/chat',
        replacement: `${coreSrc}/chat.ts`,
      },
      {
        find: '@apform-ui/core/chart',
        replacement: `${coreSrc}/chart.ts`,
      },
      {
        find: /^@apform-ui\/themes$/,
        replacement: `${themesSrc}/index.ts`,
      },
    ],
  },
})
