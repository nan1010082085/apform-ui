<template>
  <AppDialog
    :model-value="modelValue"
    :title="title ?? text('dialog.confirmTitle')"
    :width="width"
    :loading="loading"
    actions="confirm-cancel"
    :cancel-text="cancelText"
    :confirm-text="confirmText"
    @update:model-value="$emit('update:modelValue', $event)"
    @confirm="handleConfirm"
  >
    <div :class="$style.content">
      <AppIcon v-if="type === 'warning'" name="warning" :class="$style.icon" :style="{ color: 'var(--apf-color-warning)' }" />
      <AppIcon v-else-if="type === 'danger'" name="circle-close-filled" :class="$style.icon" :style="{ color: 'var(--apf-color-danger)' }" />
      <AppIcon v-else name="info-filled" :class="$style.icon" :style="{ color: 'var(--apf-color-primary)' }" />
      <p :class="$style.message">{{ message }}</p>
    </div>
    <template v-if="$slots.footer" #footer="footer">
      <slot name="footer" v-bind="footer" />
    </template>
  </AppDialog>
</template>

<script setup lang="ts">
import { useApformText } from '../../scope/messages'
import AppDialog from '../AppDialog/AppDialog.vue'
import AppIcon from '../AppIcon/AppIcon.vue'

withDefaults(defineProps<{
  modelValue: boolean
  title?: string
  width?: string
  loading?: boolean
  message: string
  type?: 'info' | 'warning' | 'danger'
  cancelText?: string
  confirmText?: string
}>(), {
  width: '400px',
  loading: false,
  type: 'warning',
})

const text = useApformText()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
}>()

function handleConfirm() {
  emit('confirm')
  emit('update:modelValue', false)
}
</script>

<style module>
.content {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-12px, 12px);
}

.icon {
  font-size: var(--font-size-24, 24px);
  flex-shrink: 0;
}

.message {
  margin: 0;
  color: var(--apf-text-secondary);
  line-height: 1.6;
}
</style>
