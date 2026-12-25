import { createApp, h, shallowRef } from 'vue'
import { ApformProvider, AppDialog } from '@apform-ui/core/scoped'
import 'virtual:apform/styles/dialog.css'

const visible = shallowRef(true)
createApp({
  render: () => h(ApformProvider, { class: 'dialog-only', style: 'min-height: 420px' }, {
    default: () => h(AppDialog, {
      modelValue: visible.value,
      title: 'Dialog only',
      'onUpdate:modelValue': (value: boolean) => { visible.value = value },
    }),
  }),
}).mount('#app')
