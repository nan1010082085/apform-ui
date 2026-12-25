<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

/**
 * PromptOptimizeButton — 提示词优化按钮（纯 UI，不发起网络请求）
 */
import type { ControlShape } from './types'

const apformText = useApformText()

withDefaults(
  defineProps<{
    /** 是否禁用 */
    disabled?: boolean
    /** 是否加载中 */
    loading?: boolean
    /** 悬停提示 */
    tooltip?: string
    /**
     * 按钮外形。平台侧常用 square，终端聊天常用 round。
     * 默认 square，与历史 6px 圆角方块一致。
     */
    shape?: ControlShape
  }>(),
  {
    disabled: false,
    loading: false,
    shape: 'square',
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

/**
 * @param event 原生点击事件
 */
function onClick(event: MouseEvent) {
  if (event.defaultPrevented) return
  emit('click', event)
}
</script>

<template>
  <button
    type="button"
    class="apf-optimize-btn"
    :class="shape === 'round' ? 'apf-optimize-btn--round' : 'apf-optimize-btn--square'"
    :disabled="disabled || loading"
    :aria-busy="loading"
    :aria-label="tooltip ?? apformText('ui.optimizePrompt')"
    :title="tooltip ?? apformText('ui.optimizePrompt')"
    @click="onClick"
  >
    <span v-if="loading" class="apf-optimize-spin" aria-hidden="true" />
    <span v-else aria-hidden="true">✨</span>
  </button>
</template>

<style scoped>
.apf-optimize-btn {
  flex: none;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid var(--apf-border-base);
  background: transparent;
  color: var(--apf-text-muted, #999);
  cursor: pointer;
  font-size: var(--font-size-14, 14px);
  line-height: 1;
}
.apf-optimize-btn--square {
  border-radius: 6px;
}
.apf-optimize-btn--round {
  border-radius: 50%;
}
/* Hover 与业务侧图标按钮对齐，直接消费品牌主色令牌。 */
.apf-optimize-btn:hover:not(:disabled) {
  border-color: var(--apf-color-primary, #0060A2);
  color: var(--apf-color-primary, #0060A2);
  box-shadow: none;
}
.apf-optimize-btn:disabled {
  cursor: not-allowed;
  opacity: .55;
}
.apf-optimize-spin {
  width: 14px;
  height: 14px;
  border: 2px solid color-mix(in srgb, var(--apf-color-primary) 20%, transparent);
  border-top-color: var(--apf-color-primary, #0060A2);
  border-radius: 50%;
  animation: apf-optimize-spin .7s linear infinite;
}
@keyframes apf-optimize-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .apf-optimize-spin {
    animation: none;
    border-top-color: color-mix(in srgb, var(--apf-color-primary) 45%, transparent);
  }
}
</style>
