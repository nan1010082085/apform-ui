import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { apformScopedStyles } from '@apform-ui/core/styles/scoped'

const components = [
  'alert', 'button', 'date-picker', 'dialog', 'dropdown', 'form', 'input',
  'loading', 'pagination', 'select', 'table', 'tag', 'tooltip',
]

export default defineConfig(({ mode }) => ({
  plugins: [vue(), apformScopedStyles({
    amber: { root: '.amber-scope', namespace: 'amber-el', components },
    ocean: { root: '.ocean-scope', namespace: 'ocean-el', components },
    button: { root: '.button-only', namespace: 'only-el', components: ['button'], apform: false },
    dialog: { root: '.dialog-only', components: ['button', 'dialog'] },
  })],
  build: {
    outDir: mode === 'button' || mode === 'dialog' ? `dist-${mode}` : 'dist',
    rollupOptions: {
      input: mode === 'button' || mode === 'dialog' ? `${mode}.html` : ['index.html', 'button.html', 'dialog.html'],
    },
  },
}))
