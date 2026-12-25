<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

import { computed, onBeforeUnmount, ref, nextTick, useSlots } from 'vue'
import type { PendingAttachment } from '../../../types'
import { PromptOptimizeButton } from '../PromptOptimizeButton'
import type { ControlShape, PromptOptimizeConfig, PromptOptimizeSlotProps } from '../PromptOptimizeButton'

const apformText = useApformText()

const props = withDefaults(
  defineProps<{
    disabled: boolean
    placeholder?: string
    supportedInputs?: string[]
    hitlCapable?: boolean
    /** WebSocket 状态（可选） */
    wsStatus?: 'ok' | 'pending' | 'streaming' | 'warn' | 'err' | 'idle'
    wsLabel?: string
    /** 使用 #input 槽时隐藏默认 textarea */
    hideDefaultInput?: boolean
    /** 隐藏默认发送按钮（由业务输入组件自行发送） */
    hideSend?: boolean
    /** 隐藏内置文件选择（业务自行挂载上传） */
    hideFileButton?: boolean
    /** 隐藏底部能力芯片与快捷键提示 */
    hideMeta?: boolean
    /** 撑满父容器宽度（嵌入业务面板） */
    stretch?: boolean
    /**
     * 提示词优化：注入 request 后在发送左侧显示默认 ✨；
     * 可用 #optimize 替换按钮，或用 #actions 替换整块操作区。
     */
    promptOptimize?: PromptOptimizeConfig
    /**
     * 优化 / 发送等操作按钮外形。
     * 平台侧传 square；终端聊天传 round。默认 round。
     */
    actionShape?: ControlShape
  }>(),
  {
    actionShape: 'round',
  },
)

const emit = defineEmits<{
  (e: 'send', content: string, attachmentIds: string[]): void
  (e: 'upload', file: File): void
  (e: 'remove-attachment', id: string): void
  (e: 'ws-click'): void
  /** 优化失败（业务未捕获时抛出） */
  (e: 'optimize-error', error: unknown): void
}>()

const input = ref('')
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const pending = ref<PendingAttachment[]>([])
const uploading = ref(false)
/** 提示词优化进行中 */
const optimizing = ref(false)

const slots = useSlots()
const inputs = computed(() => props.supportedInputs || ['text'])
const supportsFile = computed(() => inputs.value.some((i) => i === 'file' || i === 'image' || i === 'document'))
const hasInputSlot = computed(() => Boolean(slots.input))
const showTextarea = computed(() => !props.hideDefaultInput && !hasInputSlot.value)
const showSend = computed(() => !props.hideSend)
const showFileButton = computed(() => supportsFile.value && !props.hideFileButton)
const showDefaultOptimize = computed(() => Boolean(props.promptOptimize) && !slots.optimize)

const canSend = computed(() => {
  if (props.disabled || uploading.value || optimizing.value) return false
  const hasText = Boolean(input.value.trim())
  const hasDone = pending.value.some((p) => p.status === 'done')
  const hasBusy = pending.value.some((p) => p.status === 'uploading')
  return (hasText || hasDone) && !hasBusy
})

/** 有文本且非禁用/上传/优化中时可优化 */
const canOptimize = computed(() => {
  if (!props.promptOptimize) return false
  if (props.disabled || uploading.value || optimizing.value) return false
  return Boolean(input.value.trim())
})

/**
 * 写入输入框并自适应高度。
 * @param value 新文本
 */
async function setText(value: string) {
  input.value = value
  await nextTick()
  if (textareaRef.value) {
    textareaRef.value.style.height = 'auto'
    textareaRef.value.style.height = Math.min(textareaRef.value.scrollHeight, 220) + 'px'
  }
}

/**
 * 去掉模型偶发包裹的 markdown 代码围栏。
 * @param text 模型原始返回
 */
function stripCodeFence(text: string): string {
  const trimmed = text.trim()
  const fenced = trimmed.match(/^```(?:\w+)?\s*\n?([\s\S]*?)\n?```$/)
  return (fenced ? fenced[1] : trimmed).trim()
}

/**
 * 调用业务注入的 request，成功后直接替换输入框。
 */
async function optimize() {
  if (!canOptimize.value || !props.promptOptimize) return
  const draft = input.value.trim()
  optimizing.value = true
  try {
    const raw = await props.promptOptimize.request(draft)
    const optimized = stripCodeFence(raw || '')
    if (!optimized) throw new Error('优化结果为空')
    await setText(optimized)
  } catch (error) {
    emit('optimize-error', error)
  } finally {
    optimizing.value = false
  }
}

const optimizeSlotProps = computed((): PromptOptimizeSlotProps => ({
  text: input.value,
  setText,
  disabled: props.disabled || uploading.value,
  loading: optimizing.value,
  optimize,
  shape: props.actionShape,
}))

function triggerUpload() {
  if (props.disabled || !supportsFile.value) return
  fileInputRef.value?.click()
}

function onFileChange(event: Event) {
  const el = event.target as HTMLInputElement
  const files = el.files
  if (!files?.length) return
  for (const file of Array.from(files)) {
    emit('upload', file)
  }
  el.value = ''
}

function removePending(id: string) {
  const item = pending.value.find((p) => p.id === id)
  if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl)
  pending.value = pending.value.filter((p) => p.id !== id)
  emit('remove-attachment', id)
}

async function send() {
  if (!canSend.value) return
  const content = input.value.trim()
  const attachmentIds = pending.value.filter((p) => p.status === 'done').map((p) => p.id)
  emit('send', content, attachmentIds)
  input.value = ''
  pending.value.forEach((p) => { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl) })
  pending.value = []
  await nextTick()
  if (textareaRef.value) textareaRef.value.style.height = 'auto'
}

function autoResize(e: Event) {
  const el = e.target as HTMLTextAreaElement
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 220) + 'px'
}

function onEnter(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

onBeforeUnmount(() => {
  pending.value.forEach((p) => { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl) })
})

defineExpose({
  getText: () => input.value,
  setText,
  optimize,
})
</script>

<template>
  <form class="apf-composer" :class="{ 'apf-composer-stretch': stretch }" @submit.prevent="send">
    <div class="apf-composer-field" :class="{ 'apf-disabled': disabled }">
      <!-- 贴合边框的双向流光（顺/逆时针对向绕行） -->
      <svg class="apf-stream-ring" aria-hidden="true" focusable="false">
        <rect class="apf-stream-ring-trail apf-stream-cw" pathLength="100" />
        <rect class="apf-stream-ring-path apf-stream-cw" pathLength="100" />
        <rect class="apf-stream-ring-trail apf-stream-ccw" pathLength="100" />
        <rect class="apf-stream-ring-path apf-stream-ccw" pathLength="100" />
      </svg>
      <slot name="pending">
        <div v-if="pending.length" class="apf-pending-list">
          <div v-for="att in pending" :key="att.id" class="apf-pending-chip" :class="att.status">
            <img v-if="att.previewUrl" :src="att.previewUrl" alt="" class="apf-pending-thumb" />
            <span class="apf-pending-name">{{ att.filename }}</span>
            <span v-if="att.status === 'uploading'" class="apf-pending-status">{{ apformText('ui.uploading') }}</span>
            <span v-else-if="att.status === 'error'" class="apf-pending-status apf-error">{{ att.error || apformText('status.failed') }}</span>
            <button type="button" class="apf-pending-remove" @click="removePending(att.id)">×</button>
          </div>
        </div>
      </slot>
      <slot name="input">
        <textarea
          v-if="showTextarea"
          ref="textareaRef"
          v-model="input"
          :placeholder="placeholder || apformText('ui.inputMessage')"
          :disabled="disabled || optimizing"
          @input="autoResize"
          @keydown="onEnter"
        />
      </slot>
      <div class="apf-composer-footer">
        <div class="apf-composer-tools">
          <slot name="tools" />
          <input ref="fileInputRef" type="file" class="apf-file-input" multiple accept="image/*,.pdf,.txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx" @change="onFileChange" />
          <button
            v-if="showFileButton"
            class="apf-cap-btn"
            :class="actionShape === 'square' ? 'apf-cap-btn--square' : 'apf-cap-btn--round'"
            type="button"
            :aria-label="apformText('ui.attachments')"
            :disabled="disabled || uploading || optimizing"
            @click="triggerUpload"
          >
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M9.2 2.8 4.4 7.6a2.6 2.6 0 0 0 3.7 3.7l5.2-5.2a1.8 1.8 0 0 0-2.5-2.5L5.6 8.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
        <slot name="actions" :can-send="canSend" :send="send" :optimize-props="optimizeSlotProps" :action-shape="actionShape">
          <div class="apf-composer-actions">
            <slot name="optimize" v-bind="optimizeSlotProps">
              <PromptOptimizeButton
                v-if="showDefaultOptimize"
                :disabled="!canOptimize"
                :loading="optimizing"
                :tooltip="promptOptimize?.tooltip"
                :shape="actionShape"
                @click="optimize"
              />
            </slot>
            <button
              v-if="showSend"
              type="submit"
              class="apf-send-btn"
              :class="actionShape === 'square' ? 'apf-send-btn--square' : 'apf-send-btn--round'"
              :disabled="!canSend"
              :title="apformText('ui.send')"
            >↗</button>
          </div>
        </slot>
      </div>
    </div>
    <div v-if="!hideMeta" class="apf-composer-meta">
      <div class="apf-cap-row">
        <span class="apf-cap-chip">{{ apformText('ui.text') }}</span>
        <span v-if="supportsFile" class="apf-cap-chip">{{ apformText('ui.file') }}</span>
        <span v-if="hitlCapable" class="apf-cap-chip">{{ apformText('ui.requiresConfirmation') }}</span>
      </div>
      <div class="apf-meta-right">
        <button v-if="wsStatus" type="button" class="apf-ws-status" :class="wsStatus" @click="emit('ws-click')">
          <i class="apf-ws-dot" />
        </button>
        <small class="apf-hint">{{ apformText('ui.sendShortcut') }}</small>
      </div>
    </div>
  </form>
</template>

<style scoped>
.apf-composer { position: relative; flex: none; width: min(960px, calc(100% - 48px)); margin: 0 auto var(--spacing-20px, 20px); padding-top: 14px; }
.apf-composer-stretch { width: 100%; margin: 0; padding-top: 0; }
.apf-composer-field {
  position: relative; display: flex; flex-direction: column;
  border: 1.5px solid var(--apf-border-base); border-radius: var(--radius-lg, 12px);
  background: var(--apf-bg-surface); overflow: hidden;
  transition: border-color .2s ease, box-shadow .2s ease;
}
.apf-composer-field:focus-within, .apf-composer-field:hover:not(.apf-disabled) {
  border-color: var(--apf-color-primary, #0060A2);
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--apf-color-primary) 8%, transparent),
    0 0 20px color-mix(in srgb, var(--apf-color-primary) 16%, transparent);
}
.apf-composer-field.apf-disabled { background: var(--apf-disabled-bg); }

/** 贴合边框的双向流光层（仅描边，不挡交互） */
.apf-stream-ring {
  position: absolute; inset: 0; width: 100%; height: 100%;
  pointer-events: none; overflow: visible; opacity: 0; z-index: 2;
  transition: opacity .25s ease;
}
.apf-composer-field:focus-within .apf-stream-ring,
.apf-composer-field:hover:not(.apf-disabled) .apf-stream-ring { opacity: 1; }
.apf-composer-field.apf-disabled:focus-within .apf-stream-ring,
.apf-composer-field.apf-disabled:hover .apf-stream-ring { opacity: 0; }

.apf-stream-ring-trail,
.apf-stream-ring-path {
  x: 0.75px; y: 0.75px;
  width: calc(100% - 1.5px); height: calc(100% - 1.5px);
  rx: 7px; ry: 7px;
  fill: none; stroke-linecap: round; stroke-dashoffset: 0;
}
/** 拖尾：同色青绿，长而轻 */
.apf-stream-ring-trail {
  stroke: color-mix(in srgb, var(--apf-color-primary) 26%, transparent); stroke-width: 1.3;
  stroke-dasharray: 28 72;
}
.apf-stream-ring-trail.apf-stream-ccw {
  stroke: color-mix(in srgb, var(--apf-color-primary) 18%, transparent); stroke-dasharray: 22 78;
}
/** 亮头：青白高光 */
.apf-stream-ring-path {
  stroke: var(--apf-color-primary); stroke-width: 2;
  stroke-dasharray: 9 91;
  filter:
    drop-shadow(0 0 2px color-mix(in srgb, var(--apf-color-primary) 70%, transparent))
    drop-shadow(0 0 6px color-mix(in srgb, var(--apf-color-primary) 26%, transparent));
}
.apf-stream-ring-path.apf-stream-ccw {
  stroke: var(--apf-color-primary-hover); stroke-width: 1.7;
  stroke-dasharray: 7 93;
  filter:
    drop-shadow(0 0 2px color-mix(in srgb, var(--apf-color-primary-hover) 65%, transparent))
    drop-shadow(0 0 5px color-mix(in srgb, var(--apf-color-primary) 20%, transparent));
}
.apf-composer-field:focus-within .apf-stream-cw,
.apf-composer-field:hover:not(.apf-disabled) .apf-stream-cw {
  animation: apf-stream-cw 2.8s linear infinite;
}
.apf-composer-field:focus-within .apf-stream-ccw,
.apf-composer-field:hover:not(.apf-disabled) .apf-stream-ccw {
  animation: apf-stream-ccw 3.2s linear infinite;
}
@keyframes apf-stream-cw {
  to { stroke-dashoffset: -100; }
}
@keyframes apf-stream-ccw {
  to { stroke-dashoffset: 100; }
}
@media (prefers-reduced-motion: reduce) {
  .apf-composer-field:focus-within,
  .apf-composer-field:hover:not(.apf-disabled) {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--apf-color-primary) 10%, transparent);
  }
  .apf-stream-ring { display: none; }
}
.apf-pending-list { display: flex; flex-wrap: wrap; gap: var(--spacing-sm, 8px); padding: var(--spacing-12px, 12px) 14px 0; }
.apf-pending-chip {
  display: inline-flex; align-items: center; gap: var(--form-field-gap, 6px); max-width: 100%;
  padding: var(--spacing-xs, 4px) var(--spacing-sm, 8px); border: 1px solid var(--apf-border-base); border-radius: var(--border-radius-full, 999px);
  background: var(--apf-bg-gray); font-size: var(--font-size-12, 12px);
}
.apf-pending-chip.error {
  border-color: color-mix(in srgb, var(--apf-color-danger) 35%, var(--apf-border-base));
  color: var(--apf-color-danger);
}
.apf-pending-thumb { width: var(--icon-size-xl, 24px); height: var(--icon-size-xl, 24px); border-radius: var(--border-radius-md, 4px); object-fit: cover; }
.apf-pending-name { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.apf-pending-status { color: var(--apf-text-muted); font-size: var(--font-size-11, 11px); }
.apf-pending-status.apf-error { color: var(--apf-color-danger); }
.apf-pending-remove { border: 0; background: transparent; color: var(--apf-text-muted); cursor: pointer; font-size: var(--font-size-14, 14px); line-height: 1; padding: 0 2px; }
.apf-file-input { display: none; }
textarea {
  display: block; width: 100%; min-height: var(--composer-textarea-min-height, 96px); max-height: var(--composer-textarea-max-height, 220px); resize: none;
  padding: var(--spacing-md, 16px) 18px var(--spacing-10px, 10px); border: 0; border-radius: 0; outline: none;
  background: transparent; line-height: var(--line-height-normal, 1.5); font-size: var(--font-size-14, 14px); box-shadow: none;
}
textarea:disabled { color: var(--apf-text-muted); }
.apf-composer-footer {
  display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-10px, 10px);
  flex: none; min-height: var(--toolbar-height, 48px); padding: 6px var(--spacing-12px, 12px) var(--spacing-10px, 10px); border-top: 1px solid transparent;
}
.apf-composer-tools { display: flex; align-items: center; gap: var(--spacing-sm, 8px); min-width: 0; flex: 1; }
.apf-cap-btn {
  display: inline-grid; place-items: center;
  width: var(--control-height-sm, 28px); height: var(--control-height-sm, 28px); padding: 0;
  border: 1px solid var(--apf-border-base);
  background: var(--apf-bg-surface); color: var(--apf-text-secondary); cursor: pointer;
}
.apf-cap-btn--round { border-radius: 50%; }
.apf-cap-btn--square { border-radius: 6px; }
.apf-cap-btn:hover:not(:disabled) { border-color: var(--apf-color-primary, #0060A2); color: var(--apf-color-primary, #0060A2); }
.apf-cap-btn:disabled { cursor: not-allowed; opacity: .55; }
.apf-composer-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm, 8px);
  flex: none;
}
.apf-send-btn {
  flex: none; width: var(--control-height-md, 32px); height: var(--control-height-md, 32px); display: grid; place-items: center;
  padding: 0; border: 0;
  background: var(--apf-color-primary, #0060A2); color: var(--apf-text-inverse); cursor: pointer; font-size: var(--font-size-18, 18px); line-height: 1;
}
.apf-send-btn--round { border-radius: 50%; }
.apf-send-btn--square { border-radius: 6px; }
.apf-send-btn:hover:not(:disabled) { background: var(--apf-color-primary-hover, #4581E9); }
.apf-send-btn:disabled { background: var(--apf-border-base); cursor: not-allowed; }
.apf-composer-meta {
  display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-12px, 12px);
  margin-top: var(--spacing-sm, 8px); padding: 0 2px;
}
.apf-cap-row { display: flex; flex-wrap: wrap; gap: var(--form-field-gap, 6px); min-width: 0; }
.apf-cap-chip {
  display: inline-flex; align-items: center; padding: 2px var(--spacing-sm, 8px);
  border-radius: var(--border-radius-full, 999px); border: 1px solid var(--apf-border-base);
  background: var(--apf-bg-surface); color: var(--apf-text-secondary); font-size: var(--font-size-11, 11px);
}
.apf-meta-right { display: flex; align-items: center; gap: var(--spacing-10px, 10px); flex: none; min-width: 0; }
.apf-ws-status {
  display: inline-flex; align-items: center; justify-content: center;
  width: var(--icon-size-lg, 20px); height: var(--icon-size-lg, 20px); padding: 0; border: 0; border-radius: 50%;
  background: transparent; cursor: pointer;
}
.apf-ws-dot { display: block; width: 8px; height: 8px; border-radius: 50%; background: var(--apf-text-disabled); }
.apf-ws-status.ok .apf-ws-dot { background: var(--apf-color-success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--apf-color-success) 16%, transparent); }
.apf-ws-status.pending .apf-ws-dot { background: var(--apf-color-warning); animation: apf-ws-pulse 1.1s ease-in-out infinite; }
.apf-ws-status.streaming .apf-ws-dot { background: var(--apf-color-info); box-shadow: 0 0 0 3px color-mix(in srgb, var(--apf-color-info) 18%, transparent); animation: apf-ws-pulse 0.9s ease-in-out infinite; }
.apf-ws-status.warn .apf-ws-dot { background: var(--apf-color-warning); }
.apf-ws-status.err .apf-ws-dot { background: var(--apf-color-danger); box-shadow: 0 0 0 3px color-mix(in srgb, var(--apf-color-danger) 14%, transparent); }
.apf-ws-status.idle .apf-ws-dot { background: var(--apf-text-disabled); }
@keyframes apf-ws-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .45; transform: scale(.85); } }
.apf-hint { flex: none; color: var(--apf-text-muted); font-size: var(--font-size-11, 11px); text-align: right; white-space: nowrap; }
@media (max-width: 600px) {
  .apf-composer-tools { gap: var(--spacing-xs, 4px); }
  textarea { min-height: var(--composer-textarea-min-height-mobile, 84px); padding: 14px 14px var(--spacing-sm, 8px); }
  .apf-composer-meta { flex-direction: column; align-items: flex-start; }
  .apf-meta-right { width: 100%; justify-content: space-between; }
  .apf-hint { display: none; }
}
</style>
