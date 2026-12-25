<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

/**
 * SuggestionCard — 智能建议卡（采纳 / 忽略）
 */

import { computed } from 'vue'
import { AppIcon } from '../../AppIcon'
import type { SuggestionItem } from './types'

const apformText = useApformText()

const props = defineProps<{
  suggestion: SuggestionItem
  accepted?: boolean
  dismissed?: boolean
}>()

const emit = defineEmits<{
  accept: [id: string]
  dismiss: [id: string]
}>()

const typeConfig: Record<string, { icon: string; label: string; color: string }> = {
  action: { icon: 'promotion', label: 'ui.operation', color: '#409EFF' },
  optimization: { icon: 'magic-stick', label: 'ui.optimization', color: '#E6A23C' },
  reference: { icon: 'document', label: 'ui.reference', color: '#67C23A' },
}

const priorityConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  high: { label: 'ui.high', color: '#F56C6C', bgColor: '#fef0f0' },
  medium: { label: 'ui.medium', color: '#E6A23C', bgColor: '#fdf6ec' },
  low: { label: 'ui.low', color: '#909399', bgColor: '#f4f4f5' },
}

const currentType = computed(() => typeConfig[props.suggestion.type] ?? typeConfig.action)
const currentPriority = computed(() => priorityConfig[props.suggestion.priority] ?? priorityConfig.medium)
const isActionable = computed(() => !props.accepted && !props.dismissed)

/**
 * 采纳建议
 */
function handleAccept(): void {
  if (!isActionable.value) return
  emit('accept', props.suggestion.id)
}

/**
 * 忽略建议
 */
function handleDismiss(): void {
  if (!isActionable.value) return
  emit('dismiss', props.suggestion.id)
}

/**
 * @param event - 键盘事件
 */
function handleKeydown(event: KeyboardEvent): void {
  if (!isActionable.value) return

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleAccept()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    handleDismiss()
  }
}
</script>

<template>
  <div
    :class="[
      $style.card,
      accepted && $style.accepted,
      dismissed && $style.dismissed,
    ]"
    :tabindex="isActionable ? 0 : -1"
    role="article"
    :aria-label="apformText('ui.suggestion', { name: suggestion.title })"
    @keydown="handleKeydown"
  >
    <div :class="$style.header">
      <div :class="$style.typeBadge" :style="{ color: currentType.color }">
        <AppIcon :name="currentType.icon" :size="14" />
        <span>{{ apformText(currentType.label) }}</span>
      </div>
      <div
        :class="$style.priorityBadge"
        :style="{
          color: currentPriority.color,
          background: currentPriority.bgColor,
        }"
      >
        {{ apformText('ui.priorityLabel', { level: apformText(currentPriority.label) }) }}
      </div>
    </div>

    <div :class="$style.body">
      <div :class="$style.title">{{ suggestion.title }}</div>
      <div :class="$style.description">{{ suggestion.description }}</div>
      <div v-if="suggestion.targetName" :class="$style.target">
        <AppIcon name="connection" :size="12" />
        <span>{{ suggestion.targetName }}</span>
      </div>
    </div>

    <div v-if="isActionable" :class="$style.actions">
      <button
        :class="$style.acceptBtn"
        type="button"
        @click="handleAccept"
      >
        <AppIcon name="check" :size="14" />
        {{ apformText('ui.adopt') }}
      </button>
      <button
        :class="$style.dismissBtn"
        type="button"
        @click="handleDismiss"
      >
        <AppIcon name="close" :size="14" />
        {{ apformText('ui.dismiss') }}
      </button>
    </div>

    <div v-if="accepted" :class="$style.statusBadge">
      <AppIcon name="check" :size="14" />
      {{ apformText('ui.adopted') }}
    </div>
    <div v-if="dismissed" :class="[$style.statusBadge, $style.statusDismissed]">
      <AppIcon name="close" :size="14" />
      {{ apformText('ui.dismissed') }}
    </div>
  </div>
</template>

<style module>
.card {
  border: 1px solid var(--border-color-lighter, #e4e7ed);
  border-radius: 8px;
  padding: 12px;
  background: var(--bg-color, #fff);
  transition: all 0.2s;
  outline: none;
}

.card:hover {
  border-color: var(--apf-color-primary, #0060a2);
}

.card:focus-visible {
  border-color: var(--apf-color-primary, #0060a2);
  outline: 2px solid color-mix(in srgb, var(--apf-color-primary, #0060a2) 35%, transparent);
  outline-offset: 1px;
  box-shadow: none;
}

.accepted {
  border-color: var(--color-success, #67c23a);
  background: var(--color-success-light-9, #f0f9eb);
}

.accepted:hover {
  border-color: var(--color-success, #67c23a);
  box-shadow: 0 2px 8px color-mix(in srgb, var(--apf-color-success) 10%, transparent);
}

.dismissed {
  opacity: 0.5;
  border-color: var(--border-color-lighter, #e4e7ed);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.typeBadge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 500;
}

.priorityBadge {
  font-size: 11px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
}

.body {
  margin-bottom: 8px;
}

.title {
  font-size: 14px;
  font-weight: 600;
  color: var(--apf-text-primary, #303133);
  margin-bottom: 4px;
}

.description {
  font-size: 13px;
  color: var(--text-color-regular, #606266);
  line-height: 1.5;
}

.target {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--text-color-secondary, #909399);
}

.actions {
  display: flex;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border-color-lighter, #ebeef5);
}

.acceptBtn,
.dismissBtn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  border: 1px solid;
  transition: all 0.15s;
  font-family: inherit;
}

.acceptBtn:focus-visible,
.dismissBtn:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--apf-color-primary, #0060a2) 40%, transparent);
  outline-offset: 1px;
  box-shadow: none;
}

.acceptBtn {
  background: var(--apf-color-primary, #0060a2);
  border-color: var(--apf-color-primary, #0060a2);
  color: var(--apf-text-inverse);
}

.acceptBtn:hover {
  background: var(--apf-color-primary-hover, #004c82);
}

.dismissBtn {
  background: transparent;
  border-color: var(--border-color, #dcdfe6);
  color: var(--text-color-regular, #606266);
}

.dismissBtn:hover {
  border-color: var(--apf-color-primary, #0060a2);
  color: var(--apf-color-primary, #0060a2);
}

.statusBadge {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border-color-lighter, #ebeef5);
  font-size: 12px;
  color: var(--color-success, #67c23a);
  font-weight: 500;
}

.statusDismissed {
  color: var(--text-color-secondary, #909399);
}
</style>
