<script lang="ts">
const scopeCounter = Symbol.for('@apform-ui/scope-counter/v1')

function nextScopeId() {
  const host = globalThis as typeof globalThis & { [scopeCounter]?: number }
  const id = (host[scopeCounter] ?? 0) + 1
  host[scopeCounter] = id
  return id
}
</script>

<script setup lang="ts">
import { computed, onMounted, provide, shallowRef } from 'vue'
import {
  configProviderContextKey, ID_INJECTION_KEY, localeContextKey,
  namespaceContextKey, ZINDEX_INJECTION_KEY, zIndexContextKey,
} from 'element-plus'
import type { ConfigProviderContext } from 'element-plus'
import zhCN from 'element-plus/es/locale/lang/zh-cn'
import zhTW from 'element-plus/es/locale/lang/zh-tw'
import en from 'element-plus/es/locale/lang/en'
import { scopeKey, type ApformLanguage, type ApformTranslate, type DialogActions } from './context'
import { translateDefault } from './messages'
import { useScopedFeedback } from './feedback'
import ScopedFeedback from './ScopedFeedback.vue'

const props = withDefaults(defineProps<{
  language?: ApformLanguage
  namespace?: string
  translate?: ApformTranslate
  dialogActions?: DialogActions
  zIndex?: number
  idPrefix?: number
}>(), {
  language: 'zh-CN',
  namespace: 'el',
  dialogActions: 'confirm-cancel',
  zIndex: 2000,
})

const languages = { 'zh-CN': zhCN, 'zh-TW': zhTW, en }
const languageIndex = { 'zh-CN': 0, 'zh-TW': 1, en: 2 }
const locale = computed(() => languages[props.language])
const idPrefix = props.idPrefix ?? nextScopeId()
const overlayId = computed(() => `${props.namespace}-popper-container-${idPrefix}`)
const overlayTarget = shallowRef<HTMLElement | null>(null)
const mounted = shallowRef(false)
const locks = shallowRef(0)
const feedback = useScopedFeedback()

const config = computed<ConfigProviderContext>(() => ({
  namespace: props.namespace, locale: locale.value, zIndex: props.zIndex,
}))
provide(configProviderContextKey, config)
provide(localeContextKey, locale)
provide(namespaceContextKey, computed(() => props.namespace))
provide(zIndexContextKey, computed(() => props.zIndex))
provide(ID_INJECTION_KEY, { prefix: idPrefix, current: 0 })
provide(ZINDEX_INJECTION_KEY, { current: 0 })
provide(scopeKey, {
  idPrefix,
  overlayTarget,
  dialogActions: computed(() => props.dialogActions),
  confirm: feedback.confirm,
  message: feedback.message,
  text(key, values = {}) {
    return props.translate?.(key, values) ?? translateDefault(key, values, languageIndex[props.language])
  },
  lockScroll() {
    locks.value++
    let released = false
    return () => {
      if (released) return
      released = true
      locks.value--
    }
  },
})

// Element Plus discovers the popper container in document.body when children mount.
onMounted(() => { mounted.value = true })
</script>

<template>
  <div data-apform-scope>
    <div ref="overlayTarget" :id="overlayId" data-apform-overlays />
    <div data-apform-content :data-apform-locked="locks > 0 ? '' : undefined">
      <slot v-if="mounted" />
    </div>
    <ScopedFeedback v-if="mounted" :feedback="feedback" />
  </div>
</template>
