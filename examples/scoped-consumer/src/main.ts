import { createApp, type App } from 'vue'
import type { ApformLanguage } from '@apform-ui/core/scoped'
import Example from './Example.vue'
import 'virtual:apform/styles/amber.css'
import 'virtual:apform/styles/ocean.css'

function mount(name: string, language: ApformLanguage): App {
  const app = createApp(Example, { name, language })
  app.mount(`#${name}`)
  return app
}

let amber: App | undefined = mount('amber', 'zh-CN')
if (!location.search.includes('single')) mount('ocean', 'zh-TW')
document.querySelector('#toggle-amber')?.addEventListener('click', () => {
  if (amber) {
    amber.unmount()
    amber = undefined
  } else {
    amber = mount('amber', 'zh-CN')
  }
})
