<script setup lang="ts">
import { ElAlert } from 'element-plus'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useApformScope } from './context'
import type { useScopedFeedback } from './feedback'

const props = defineProps<{ feedback: ReturnType<typeof useScopedFeedback> }>()
const target = useApformScope()?.overlayTarget
const { confirmation, settle, messages, closeMessage } = props.feedback
</script>

<template>
  <ConfirmDialog
    v-for="item in confirmation ? [confirmation] : []"
    :key="item.id"
    :model-value="true"
    :title="item.options.title"
    :type="item.options.type === 'success' ? 'info' : item.options.type"
    :message="item.message"
    :confirm-text="item.options.confirmButtonText"
    :cancel-text="item.options.cancelButtonText"
    @confirm="settle(item.id, true)"
    @update:model-value="(visible) => { if (!visible) settle(item.id, false) }"
  />
  <Teleport v-if="target && messages.length" :to="target">
    <div :class="$style.messages" data-apform-pass-through>
      <ElAlert
        v-for="message in messages"
        :key="message.id"
        :class="message.customClass"
        :title="message.repeat > 1 ? `${message.message} ×${message.repeat}` : message.message"
        :type="message.type"
        :closable="message.showClose ?? false"
        show-icon
        @close="closeMessage(message.id)"
      />
    </div>
  </Teleport>
</template>

<style module>
.messages {
  position: absolute;
  inset: var(--apf-space-md, 16px) 0 auto;
  z-index: 4000;
  display: grid;
  justify-content: center;
  gap: var(--apf-space-sm, 8px);
}

.messages > * { pointer-events: auto; }
</style>
