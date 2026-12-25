<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

/**
 * MessageBubble — 单条消息气泡（含附件预览弹层）
 */
import { computed, ref, watch, useSlots } from 'vue'
import type { Message, MessageAttachment, RunStatusView, WaitingPayload } from '../../../types'
import { isImage } from '../../../utils/attachmentKind'
import MessageParts from '../message/MessageParts.vue'
import MessageAttachmentList from '../message/MessageAttachmentList.vue'
import DocumentSummaryList from '../message/DocumentSummaryList.vue'
import AttachmentPreviewModal from '../message/AttachmentPreviewModal.vue'

const apformText = useApformText()

const props = defineProps<{
  message: Message
  run: RunStatusView | null
  sending: boolean
  /** 品牌标识组件（可选，如 AppMark） */
  brandMark?: any
  /** 会话消息列表（用于向前合并用户附件做摘要匹配 / gallery） */
  sessionMessages?: Message[]
}>()

const emit = defineEmits<{
  (e: 'resume', action: string, payload?: string): void
  (e: 'cancel'): void
  (e: 'retry'): void
  (e: 'open-process'): void
  (e: 'preview', attachment: MessageAttachment): void
}>()

const slots = useSlots()
const hasContentSlot = computed(() => Boolean(slots.content || slots.default))

/** 附件预览弹层状态 */
const previewOpen = ref(false)
const previewAttachment = ref<MessageAttachment | null>(null)

/**
 * 合并附件池：当前消息 + 向前最近一条含附件的用户消息
 */
const previewAttachments = computed(() => {
  const result = [...(props.message.attachments || [])]
  if (!props.sessionMessages?.length) return result

  const currentIndex = props.sessionMessages.findIndex((m) => m.id === props.message.id)
  if (currentIndex <= 0) return result

  for (let i = currentIndex - 1; i >= 0; i--) {
    const prev = props.sessionMessages[i]
    if (prev.role === 'user' && prev.attachments?.length) {
      for (const att of prev.attachments) {
        if (!result.some((a) => a.id === att.id)) result.push(att)
      }
      break
    }
  }
  return result
})

/** 图片 gallery（弹层左右切换） */
const galleryAttachments = computed(() => previewAttachments.value.filter(isImage))

/**
 * 打开附件预览，并向上透传 preview 事件
 * @param attachment 附件
 */
function openPreview(attachment: MessageAttachment) {
  previewAttachment.value = attachment
  previewOpen.value = true
  emit('preview', attachment)
}

const isUser = computed(() => props.message.role === 'user')
const isAssistant = computed(() => props.message.role === 'assistant')

function statusLabel(status: string): string {
  return {
    PENDING: apformText('ui.queued'), RUNNING: apformText('ui.processing'), WAITING_INPUT: apformText('ui.awaitConfirmation'),
    COMPLETED: apformText('ui.complete'), FAILED: apformText('ui.processingFailed'), CANCELLED: apformText('ui.cancelled'),
  }[status] || status
}

function statusClass(status: string): string {
  return {
    RUNNING: 'apf-chip-running', WAITING_INPUT: 'apf-chip-waiting',
    COMPLETED: 'apf-chip-success', FAILED: 'apf-chip-failed', CANCELLED: 'apf-chip-cancelled',
  }[status] || 'apf-chip-cancelled'
}

const defaultWaitingActions = () => [
  { action: 'approve', label: apformText('ui.confirmProceed'), style: 'primary' },
  { action: 'reject', label: apformText('ui.requestChanges'), style: 'danger' },
]

const waiting = computed<WaitingPayload | null>(() => {
  if (props.message.status !== 'WAITING_INPUT') return null
  const fromRun = props.run?.waiting
  if (fromRun) {
    const actions = fromRun.actions?.length ? fromRun.actions : defaultWaitingActions()
    return { prompt: fromRun.prompt || apformText('ui.confirmBeforeProceed'), fields: fromRun.fields || [], actions, dangerous: Boolean(fromRun.dangerous) }
  }
  return { prompt: apformText('ui.confirmBeforeProceed'), fields: [], actions: defaultWaitingActions(), dangerous: false }
})

const displayContent = computed(() => props.message.content || '')

/** 有 #content 时由业务渲染正文（含 loading），不抢占库内 typing */
const showTyping = computed(() =>
  !hasContentSlot.value
  && isAssistant.value
  && props.message.status === 'RUNNING'
  && !displayContent.value
  && !props.message.attachments?.length,
)

const showBody = computed(() =>
  hasContentSlot.value
  || Boolean(displayContent.value)
  || Boolean(props.message.documentSummaries?.length)
  || Boolean(props.message.attachments?.length),
)

const bubbleTone = computed(() => {
  if (isUser.value) return 'apf-user'
  if (props.message.status === 'WAITING_INPUT') return 'apf-waiting'
  if (props.message.status === 'FAILED') return 'apf-failed'
  return ''
})

const inputValue = ref('')

function submit(action: string) {
  emit('resume', action, inputValue.value || undefined)
  inputValue.value = ''
}

function copyContent() {
  const text = displayContent.value || props.message.content
  if (text) navigator.clipboard?.writeText(text)
}

function downloadContent() {
  const text = displayContent.value || props.message.content
  if (!text) return
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'reply.md'
  a.click()
  URL.revokeObjectURL(url)
}

function toolStatus(tool: { error?: string; result?: unknown }): string {
  if (tool.error) return '失败'
  if (tool.result !== undefined) return apformText('ui.complete')
  return '处理中'
}

const thinkingOpen = ref(false)
const thinkingUserToggled = ref(false)
const toolsOpen = ref(false)

const isThinkingStream = computed(() =>
  isAssistant.value && props.message.status === 'RUNNING' && Boolean(props.message.thinking),
)

watch(
  () => [props.message.status, Boolean(props.message.thinking?.trim())] as const,
  ([status, hasThinking]) => {
    if (!hasThinking) { thinkingOpen.value = false; thinkingUserToggled.value = false; return }
    if (status === 'RUNNING') { thinkingOpen.value = true; thinkingUserToggled.value = false; return }
    if (!thinkingUserToggled.value) thinkingOpen.value = false
  },
  { immediate: true },
)

function toggleThinking() { thinkingOpen.value = !thinkingOpen.value; thinkingUserToggled.value = true }
function toggleTools() { toolsOpen.value = !toolsOpen.value }
</script>

<template>
  <div class="apf-message" :class="[message.role, message.status && isAssistant ? `apf-st-${message.status}` : '']">
    <component v-if="isAssistant && brandMark" :is="brandMark" variant="ai" size="sm" />
    <div class="apf-bubble-wrap">
      <p v-if="isAssistant && message.tip" class="apf-tip">{{ message.tip }}</p>

      <!-- 正文 -->
      <div v-if="showTyping" class="apf-typing">
        <span class="apf-status-text">{{ apformText('ui.processing') }}</span>
        <span class="apf-dots"><i /><i /><i /></span>
      </div>

      <div v-else-if="showBody" class="apf-result-wrap">
        <div class="apf-bubble apf-message-content" :class="bubbleTone">
          <MessageAttachmentList
            v-if="!hasContentSlot && message.attachments?.length"
            :attachments="message.attachments"
            @preview="openPreview"
          />
          <slot name="content">
            <slot>
              <MessageParts v-if="displayContent" :content="displayContent" />
            </slot>
          </slot>
          <DocumentSummaryList
            v-if="!hasContentSlot && message.documentSummaries?.length"
            :summaries="message.documentSummaries"
            :attachments="previewAttachments"
            @preview="openPreview"
          />
          <p v-if="!hasContentSlot && isAssistant && message.status === 'RUNNING' && displayContent" class="apf-inline-progress">{{ apformText('ui.stillProcessing') }}</p>
        </div>

        <div v-if="!hasContentSlot && isAssistant && message.status === 'COMPLETED'" class="apf-result-actions">
          <button class="apf-icon-btn" type="button" :aria-label="apformText('ui.copy')" @click="copyContent">
            <svg viewBox="0 0 16 16" width="14" height="14"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 10.5V3.5h7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
          </button>
          <button class="apf-icon-btn" type="button" :aria-label="apformText('ui.download')" @click="downloadContent">
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M8 2.5v7.2M5.2 7.5 8 10.3l2.8-2.8M3.5 13h9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button v-if="message.thinking || message.toolCalls?.length" class="apf-text-link" type="button" @click="emit('open-process')">{{ apformText('ui.processingInfo') }}</button>
        </div>

        <div v-if="!hasContentSlot && isAssistant && message.status === 'FAILED'" class="apf-fail-actions">
          <button class="apf-icon-btn" type="button" :aria-label="apformText('ui.retry')" @click="emit('retry')">
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.2 8a4.8 4.8 0 0 1 8.3-3.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M12.8 8a4.8 4.8 0 0 1-8.3 3.2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M11.2 2.6v2.6h-2.6M4.8 13.4v-2.6h2.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>

      <div v-else-if="!hasContentSlot && isAssistant && message.status === 'WAITING_INPUT' && !showBody" class="apf-bubble apf-waiting-hint">{{ apformText('ui.confirmContinue') }}</div>
      <div v-else-if="!hasContentSlot && isAssistant && message.status === 'FAILED' && !showBody" class="apf-bubble apf-failed-hint">{{ apformText('ui.processingFailed') }}</div>
      <div v-else-if="!hasContentSlot && isAssistant && message.status === 'CANCELLED' && !showBody" class="apf-bubble apf-cancelled-hint">{{ apformText('ui.cancelled') }}</div>

      <!-- 附件预览弹层（Bubble 内嵌，避免宿主漏接） -->
      <AttachmentPreviewModal
        v-if="!hasContentSlot"
        v-model="previewOpen"
        v-model:attachment="previewAttachment"
        :gallery="galleryAttachments"
      />

      <!-- 思考过程（#content 时由业务步骤区渲染） -->
      <div v-if="!hasContentSlot && isAssistant && message.thinking?.trim()" class="apf-detail-block" :class="{ open: thinkingOpen, streaming: isThinkingStream }">
        <button type="button" class="apf-detail-summary" :aria-expanded="thinkingOpen" @click="toggleThinking">
          <span class="apf-chevron" /><span>{{ apformText('ui.thoughtProcess') }}</span>
          <span v-if="isThinkingStream" class="apf-live-dot" />
        </button>
        <div class="apf-detail-collapse">
          <div class="apf-detail-collapse-inner">
            <div class="apf-detail-content" :class="{ streaming: isThinkingStream }">{{ message.thinking }}</div>
          </div>
        </div>
      </div>

      <!-- 处理步骤 -->
      <div v-if="!hasContentSlot && isAssistant && message.toolCalls?.length" class="apf-detail-block" :class="{ open: toolsOpen }">
        <button type="button" class="apf-detail-summary" :aria-expanded="toolsOpen" @click="toggleTools">
          <span class="apf-chevron" /><span>{{ apformText('ui.stepCount', { n: message.toolCalls.length }) }}</span>
        </button>
        <div class="apf-detail-collapse">
          <div class="apf-detail-collapse-inner">
            <div v-for="tool in message.toolCalls" :key="tool.id || tool.name" class="apf-tool-row">
              <strong>{{ tool.name }}</strong>
              <span :class="{ 'apf-err': Boolean(tool.error) }">{{ toolStatus(tool) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 状态芯片 -->
      <template v-if="!hasContentSlot">
        <span v-if="isAssistant && message.status !== 'COMPLETED' && message.status !== 'CANCELLED'" class="apf-chip" :class="statusClass(message.status)">
          <i />{{ statusLabel(message.status) }}
        </span>
        <span v-else-if="isAssistant && message.status === 'COMPLETED'" class="apf-chip apf-chip-success"><i />{{ apformText('ui.complete') }}</span>
      </template>

      <!-- 确认操作 -->
      <div v-if="!hasContentSlot && waiting" class="apf-inline-approval" :class="{ 'apf-dangerous-approval': waiting.dangerous }">
        <div class="apf-approval-head">
          <span class="apf-approval-title">{{ apformText('ui.yourConfirmation') }}</span>
          <span v-if="waiting.dangerous" class="apf-approval-danger-tag">{{ apformText('ui.risky') }}</span>
        </div>
        <p class="apf-approval-prompt">{{ waiting.prompt }}</p>
        <div class="apf-approval-actions">
          <button v-for="a in waiting.actions" :key="a.action" type="button" class="apf-approval-btn" :class="a.style === 'danger' ? 'apf-approval-btn-danger' : 'apf-approval-btn-primary'" :disabled="sending" @click="submit(a.action)">{{ a.label }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/**
 * width:100% + max-width：在 MessageList（flex column）里铺满对话列，避免 margin:auto 把行收成内容宽。
 * 行距由列表 gap 负责，此处不再 margin-bottom。
 */
.apf-message {
  display: flex;
  gap: var(--spacing-12px, 12px);
  width: 100%;
  max-width: 1040px;
  margin: 0;
  box-sizing: border-box;
  align-items: flex-start;
}
.apf-message.user { justify-content: flex-end; }
.apf-bubble-wrap { display: flex; flex-direction: column; gap: var(--spacing-12px, 12px); max-width: 880px; min-width: 0; width: 100%; }
.apf-message.user .apf-bubble-wrap { align-items: flex-end; max-width: 720px; }
.apf-result-wrap { display: flex; flex-direction: column; align-items: stretch; width: fit-content; max-width: 100%; animation: apf-msg-in .28s ease both; }
.apf-message.user .apf-result-wrap { align-items: flex-end; }
@keyframes apf-msg-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.apf-tip { margin: 0; padding: 0 2px; color: var(--apf-text-muted); font-size: var(--font-size-12, 12px); }
.apf-bubble {
  margin: 0; padding: var(--spacing-12px, 12px) var(--spacing-md, 16px); width: fit-content; max-width: 100%;
  font-size: var(--font-size-14, 14px); line-height: 1.7; background: var(--apf-bg-surface);
  border: 1px solid var(--apf-border-base); border-radius: 14px; word-break: break-word;
  box-shadow: var(--apf-shadow-sm);
}
.apf-bubble.apf-user {
  background: var(--apf-color-primary-bg-light);
  border-color: color-mix(in srgb, var(--apf-color-primary) 24%, var(--apf-border-base));
}
.apf-bubble.apf-waiting {
  border-color: color-mix(in srgb, var(--apf-color-warning) 35%, var(--apf-border-base));
  background: linear-gradient(180deg, var(--apf-color-warning-bg) 0%, var(--apf-bg-white) 48%);
}
.apf-bubble.apf-failed {
  border-color: color-mix(in srgb, var(--apf-color-danger) 35%, var(--apf-border-base));
  background: var(--apf-color-danger-bg);
}
.apf-message-content > :first-child { margin-top: 0; }
.apf-message-content > :last-child { margin-bottom: 0; }
.apf-inline-progress { margin: var(--spacing-10px, 10px) 0 0; font-size: var(--font-size-12, 12px); color: var(--apf-color-info, #0060A2); }
.apf-detail-block {
  width: fit-content; max-width: 100%; color: var(--apf-text-muted); font-size: var(--font-size-12, 12px);
  border: 1px solid var(--apf-border-light, var(--apf-border-base)); border-radius: var(--border-radius-8, 8px);
  background: color-mix(in srgb, var(--apf-bg-white) 55%, transparent); padding: 0 var(--spacing-sm, 8px);
  transition: width .28s ease, background .22s ease, border-color .22s ease, box-shadow .22s ease;
}
.apf-detail-block.open { width: 100%; background: color-mix(in srgb, var(--apf-bg-white) 72%, transparent); }
.apf-detail-block.streaming { border-color: color-mix(in srgb, var(--apf-color-info, #0060A2) 28%, var(--apf-border-base)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--apf-color-info, #0060A2) 10%, transparent); }
.apf-detail-summary {
  display: inline-flex; align-items: center; gap: var(--form-field-gap, 6px); width: 100%;
  margin: 0; padding: 5px 2px; border: 0; background: transparent;
  color: inherit; font: inherit; font-weight: var(--font-weight-semibold, 600); cursor: pointer; text-align: left; border-radius: var(--border-radius-6, 6px);
}
.apf-detail-summary:hover { color: var(--apf-text-secondary); }
.apf-chevron {
  display: inline-block; width: 0; height: 0; border-style: solid;
  border-width: 4px 0 4px 6px; border-color: transparent transparent transparent currentColor;
  opacity: .7; transition: transform .22s ease; flex: none;
}
.apf-detail-block.open .apf-chevron { transform: rotate(90deg); }
.apf-live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--apf-color-info, #0060A2); animation: apf-blink 1.4s infinite both; margin-left: 2px; }
.apf-detail-collapse { display: grid; grid-template-rows: 0fr; overflow: hidden; transition: grid-template-rows .3s ease; }
.apf-detail-block.open .apf-detail-collapse { grid-template-rows: 1fr; }
.apf-detail-collapse-inner { overflow: hidden; min-height: 0; }
.apf-detail-content {
  margin: 0; padding: 0; background: transparent; border-radius: var(--border-radius-8, 8px); white-space: pre-wrap;
  line-height: 1.55; color: var(--apf-text-secondary); max-height: 14em; overflow: hidden;
  opacity: 0; transform: translateY(-4px);
  transition: opacity .22s ease, transform .22s ease, padding .22s ease, margin .22s ease, background-color .22s ease;
}
.apf-detail-block.open .apf-detail-content {
  margin: 0 0 var(--spacing-sm, 8px); padding: var(--spacing-sm, 8px) var(--spacing-10px, 10px); background: var(--apf-bg-page);
  overflow-y: auto; opacity: 1; transform: none; transition-delay: .04s;
}
.apf-detail-block.open .apf-detail-content.streaming {
  max-height: 6.4em;
  mask-image: linear-gradient(180deg, transparent 0%, var(--apf-text-title) 22%, var(--apf-text-title) 100%);
  -webkit-mask-image: linear-gradient(180deg, transparent 0%, var(--apf-text-title) 22%, var(--apf-text-title) 100%);
}
.apf-tool-row { display: flex; justify-content: space-between; gap: var(--spacing-md, 16px); margin: 0 0 var(--spacing-sm, 8px); padding: 6px var(--spacing-sm, 8px); background: var(--apf-bg-page); border-radius: var(--border-radius-8, 8px); }
.apf-err { color: var(--apf-color-danger, #E50113); }
.apf-waiting-hint {
  color: var(--apf-color-warning, #F09700);
  background: color-mix(in srgb, var(--apf-color-warning) 12%, var(--apf-bg-white));
  border-color: color-mix(in srgb, var(--apf-color-warning) 35%, var(--apf-border-base));
}
.apf-failed-hint {
  color: var(--apf-color-danger, #E50113);
  background: color-mix(in srgb, var(--apf-color-danger) 6%, var(--apf-bg-white));
  border-color: color-mix(in srgb, var(--apf-color-danger) 35%, var(--apf-border-base));
}
.apf-cancelled-hint {
  color: var(--apf-text-muted, #909399);
  background: var(--apf-bg-gray);
  border-color: var(--apf-border-base);
}
.apf-typing { display: flex; align-items: center; gap: var(--spacing-10px, 10px); padding: var(--spacing-12px, 12px) 15px; background: var(--apf-bg-surface); border: 1px solid var(--apf-border-base); border-radius: 14px; }
.apf-status-text { font-size: var(--font-size-13, 13px); color: var(--apf-text-muted); }
.apf-dots { display: inline-flex; gap: var(--spacing-xs, 4px); }
.apf-dots i { width: 6px; height: 6px; background: var(--apf-color-info, #0060A2); border-radius: 50%; animation: apf-blink 1.4s infinite both; }
.apf-dots i:nth-child(2) { animation-delay: .2s; }
.apf-dots i:nth-child(3) { animation-delay: .4s; }
@keyframes apf-blink { 0%, 80%, 100% { opacity: .3; } 40% { opacity: 1; } }
.apf-result-actions, .apf-fail-actions { display: flex; align-items: center; gap: var(--spacing-xs, 4px); margin-top: var(--spacing-xs, 4px); }
.apf-text-link { border: 0; background: transparent; color: var(--apf-text-muted); font-size: var(--font-size-12, 12px); cursor: pointer; padding: var(--spacing-xs, 4px) 6px; border-radius: var(--border-radius-6, 6px); }
.apf-text-link:hover { color: var(--apf-color-primary, #0060A2); background: var(--apf-color-primary-bg-light, #e8f4ff); }
.apf-icon-btn { display: inline-grid; place-items: center; width: var(--control-height-sm, 28px); height: var(--control-height-sm, 28px); padding: 0; border: 0; border-radius: var(--border-radius-6, 6px); background: transparent; color: var(--apf-text-muted); cursor: pointer; }
.apf-icon-btn:hover { color: var(--apf-color-primary, #0060A2); background: var(--apf-color-primary-bg-light, #e8f4ff); }
.apf-inline-approval {
  margin-top: var(--spacing-xs, 4px);
  padding: 14px;
  width: min(100%, 520px);
  background: var(--apf-bg-surface);
  border: 1px solid var(--apf-border-base);
  border-radius: var(--apf-radius-md);
}
.apf-inline-approval.apf-dangerous-approval {
  background: color-mix(in srgb, var(--apf-color-danger-bg, #fff8f7) 75%, var(--apf-bg-white));
  border-color: color-mix(in srgb, var(--apf-color-danger, #E50113) 30%, var(--apf-border-base));
}
.apf-approval-head { display: flex; align-items: center; gap: var(--spacing-sm, 8px); margin-bottom: var(--form-field-gap, 6px); }
.apf-approval-title { font-weight: var(--font-weight-bold, 700); font-size: var(--font-size-13, 13px); }
.apf-approval-danger-tag { font-size: var(--font-size-10, 10px); font-weight: var(--font-weight-bold, 700); color: var(--apf-text-inverse); background: var(--apf-color-danger, #E50113); padding: 1px 6px; border-radius: 3px; }
.apf-approval-prompt { margin: 0 0 var(--spacing-10px, 10px); font-size: var(--font-size-13, 13px); line-height: 1.55; color: var(--apf-text-secondary); }
.apf-approval-actions { display: flex; gap: var(--spacing-sm, 8px); justify-content: flex-end; flex-wrap: wrap; }
.apf-approval-btn { padding: 6px var(--spacing-md, 16px); border-radius: var(--apf-radius-md); font-size: var(--font-size-13, 13px); cursor: pointer; border: 1px solid transparent; }
.apf-approval-btn-primary { background: var(--apf-color-primary, #0060A2); color: var(--apf-text-inverse); }
.apf-approval-btn-primary:hover { background: var(--apf-color-primary-hover, #4581E9); }
.apf-approval-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.apf-approval-btn-danger { background: var(--apf-color-danger, #E50113); color: var(--apf-text-inverse); }
.apf-approval-btn-danger:hover { opacity: 0.9; }
.apf-approval-btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }
.apf-chip {
  display: inline-flex; align-items: center; gap: var(--form-field-gap, 6px); width: fit-content;
  padding: 3px var(--spacing-sm, 8px); border-radius: var(--border-radius-full, 999px); font-size: var(--font-size-11, 11px); font-weight: var(--font-weight-semibold, 600);
  background: var(--apf-bg-gray); color: var(--apf-text-secondary); animation: apf-chip-in .24s ease both;
}
.apf-chip i { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.apf-chip-running { color: var(--apf-color-info, #0060A2); background: var(--apf-color-info-bg); }
.apf-chip-waiting { color: var(--apf-color-warning, #F09700); background: var(--apf-color-warning-bg); }
.apf-chip-success { color: var(--apf-color-primary, #0060A2); background: var(--apf-color-primary-bg-light, #e8f4ff); }
.apf-chip-failed { color: var(--apf-color-danger, #E50113); background: var(--apf-color-danger-bg, #fff8f7); }
.apf-chip-cancelled { color: var(--apf-text-muted, #909399); }
@keyframes apf-chip-in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .apf-result-wrap, .apf-chip, .apf-live-dot, .apf-dots i { animation: none; }
  .apf-detail-block, .apf-detail-collapse, .apf-detail-content, .apf-chevron { transition: none; }
}
</style>
