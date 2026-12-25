<script setup lang="ts">
import { shallowRef } from 'vue'
import { ApformProvider, type ApformLanguage } from '@apform-ui/core/scoped'
import ProductList from './ProductList.vue'

const props = defineProps<{ name: string; language: ApformLanguage }>()
const locale = shallowRef(props.language)
const alternate = shallowRef(false)
</script>

<template>
  <ApformProvider
    :class="`${name}-scope`"
    :namespace="`${name}-el`"
    :language="locale"
    :style="{ '--apf-color-primary': alternate ? '#883322' : name === 'amber' ? '#345993' : '#147254' }"
    dialog-actions="close"
  >
    <ProductList
      :name="name"
      @language="locale = $event"
      @theme="alternate = !alternate"
    />
  </ApformProvider>
</template>

<style scoped>
.amber-scope, .ocean-scope {
  min-height: 410px;
  padding: 0.75rem;
  margin: 1rem auto;
  width: min(100%, 72rem);
  box-sizing: border-box;
  border: 1px solid #ddd;
}
</style>
