import { createApp, h, type App } from 'vue'
import { ElButton, namespaceContextKey } from '@apform-ui/core/element'
import { shallowRef } from 'vue'
import 'virtual:apform/styles/button.css'

const app: App = createApp({ render: () => h(ElButton, { type: 'primary' }, () => 'Button only') })
app.provide(namespaceContextKey, shallowRef('only-el')).mount('#app')
