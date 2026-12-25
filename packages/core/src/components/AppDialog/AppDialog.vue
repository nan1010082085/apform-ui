<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, useSlots, watch, shallowRef } from 'vue'
import { ElButton, ElDialog } from 'element-plus'
import type { DialogBeforeCloseFn } from 'element-plus'
import { FullScreen, ScaleToOriginal, Close } from '@element-plus/icons-vue'
import { useApformScope, type DialogActions } from '../../scope/context'
import { useApformText } from '../../scope/messages'

export type DialogCloseReason = 'cancel' | 'close' | 'dismiss'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  width?: string
  destroyOnClose?: boolean
  loading?: boolean
  draggable?: boolean
  appendToBody?: boolean
  appendTo?: string | HTMLElement
  lockScroll?: boolean
  showFullscreenBtn?: boolean
  closeOnClickModal?: boolean
  closeOnPressEscape?: boolean
  cancelText?: string
  confirmText?: string
  closeText?: string
  fullscreenText?: string
  restoreText?: string
  actions?: DialogActions
  showFooter?: boolean
  beforeClose?: DialogBeforeCloseFn
  closeGuard?: (reason: DialogCloseReason) => boolean | void | Promise<boolean | void>
}>(), {
  width: '580px',
  destroyOnClose: true,
  loading: false,
  draggable: true,
  appendToBody: true,
  lockScroll: true,
  showFullscreenBtn: true,
  closeOnClickModal: false,
  closeOnPressEscape: true,
  showFooter: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
  cancel: []
  close: []
  'fullscreen-change': [value: boolean]
  'close-error': [error: unknown]
}>()

const slots = useSlots()
const scope = useApformScope()
const text = useApformText()
const fullscreen = shallowRef(false)
const pending = shallowRef(false)
const actions = computed(() => props.actions ?? scope?.dialogActions.value ?? 'confirm-cancel')
const appendTo = computed(() => props.appendTo ?? scope?.overlayTarget.value ?? 'body')
let releaseScroll: (() => void) | undefined
let focusOrigin: HTMLElement | null = null
let lifecycle = 0
let leaving: number | undefined
let confirming = false

function setFullscreen(value: boolean) {
  if (fullscreen.value === value) return
  fullscreen.value = value
  emit('fullscreen-change', value)
}

function restoreFocus() {
  releaseScroll?.()
  releaseScroll = undefined
  if (focusOrigin?.isConnected && document.activeElement === document.body) {
    focusOrigin.focus({ preventScroll: true })
  }
  focusOrigin = null
}

watch(() => props.modelValue, (visible) => {
  lifecycle++
  pending.value = false
  if (visible && typeof document !== 'undefined') {
    leaving = undefined
    const active = document.activeElement
    if (active instanceof HTMLElement && !scope?.overlayTarget.value?.contains(active)) focusOrigin = active
    if (props.lockScroll && scope && !releaseScroll) releaseScroll = scope.lockScroll()
  }
}, { immediate: true, flush: 'sync' })

onBeforeUnmount(() => {
  lifecycle++
  releaseScroll?.()
})

async function requestClose(reason: DialogCloseReason, done?: Parameters<DialogBeforeCloseFn>[0]) {
  if (!props.modelValue || props.loading || pending.value) return
  const request = lifecycle
  pending.value = true
  let accepted = false
  try {
    accepted = !props.closeGuard || await props.closeGuard(reason) !== false
  } catch (error) {
    if (request === lifecycle) emit('close-error', error)
  } finally {
    if (request === lifecycle) pending.value = false
  }
  if (!accepted || request !== lifecycle) return
  if (done && props.beforeClose) {
    props.beforeClose((cancel) => { if (request === lifecycle) done(cancel) })
  } else if (done) done()
  else emit('update:modelValue', false)
  if (reason === 'cancel') emit('cancel')
}

function handleConfirm() {
  if (props.loading || pending.value || confirming) return
  confirming = true
  emit('confirm')
  void nextTick(() => { confirming = false })
}

function handleClosed() {
  if (props.modelValue) return
  setFullscreen(false)
  restoreFocus()
}

function handleModelUpdate(value: boolean) {
  if (!value && leaving !== lifecycle) return
  emit('update:modelValue', value)
  // Element Plus completes its own escape and backdrop close after the transition.
  if (!value) void nextTick(handleClosed)
}

function handleClose() {
  leaving = lifecycle
  emit('close')
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    :width="fullscreen ? '100%' : width"
    :fullscreen="fullscreen"
    :style="fullscreen ? { margin: 0 } : undefined"
    :destroy-on-close="destroyOnClose"
    :draggable="draggable && !fullscreen"
    :append-to="appendTo"
    :append-to-body="appendToBody"
    :lock-scroll="scope ? false : lockScroll"
    :close-on-click-modal="closeOnClickModal"
    :close-on-press-escape="closeOnPressEscape"
    :before-close="(done) => requestClose('dismiss', done)"
    :show-close="false"
    @update:model-value="handleModelUpdate"
    @close="handleClose"
  >
    <template #header="{ titleId, titleClass }">
      <div :class="$style.header">
        <span :id="titleId" :class="[titleClass, $style.title]">{{ title }}</span>
        <div :class="$style.headerRight">
          <el-button
            v-if="showFullscreenBtn"
            :class="$style.headerBtn"
            :icon="fullscreen ? ScaleToOriginal : FullScreen"
            :aria-label="fullscreen ? restoreText ?? text('dialog.restore') : fullscreenText ?? text('dialog.expand')"
            text
            @click="setFullscreen(!fullscreen)"
          />
          <el-button
            :class="$style.headerBtn"
            :icon="Close"
            :aria-label="closeText ?? text('dialog.close')"
            :disabled="loading || pending"
            text
            @click="requestClose('close')"
          />
        </div>
      </div>
    </template>
    <div :class="[$style.body, fullscreen && $style.fullscreenBody]">
      <slot />
    </div>
    <template v-if="showFooter && (slots.footer || actions !== 'none')" #footer>
      <div :class="$style.footer">
        <slot name="footer" :close="() => requestClose('close')" :confirm="handleConfirm" :busy="loading || pending">
          <el-button v-if="actions === 'close'" :disabled="loading || pending" @click="requestClose('close')">
            {{ closeText ?? text('dialog.close') }}
          </el-button>
          <template v-else>
            <el-button :disabled="loading || pending" @click="requestClose('cancel')">
              {{ cancelText ?? text('dialog.cancel') }}
            </el-button>
            <el-button type="primary" :loading="loading" :disabled="pending" @click="handleConfirm">
              {{ confirmText ?? text('dialog.confirm') }}
            </el-button>
          </template>
        </slot>
      </div>
    </template>
  </el-dialog>
</template>

<style module>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: var(--apf-space-md, 16px);
}

.title {
  font-size: var(--font-size-16, 16px);
  font-weight: var(--font-weight-semibold, 600);
  color: var(--apf-text-inverse);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.headerRight {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs, 4px);
  flex-shrink: 0;
}

.headerBtn {
  width: var(--apf-control-height-md, 32px);
  height: var(--apf-control-height-md, 32px);
  font-size: var(--font-size-16, 16px);
  color: var(--apf-text-inverse) !important;
}

.headerBtn:hover {
  background: transparent !important;
  color: var(--apf-text-inverse) !important;
}

.body {
  max-height: calc(100vh - 220px);
  overflow-y: auto;
  overflow-x: hidden;
}

.fullscreenBody {
  max-height: 100%;
}

.footer {
  display: flex;
  justify-content: flex-end;
  padding-right: var(--spacing-20px, 20px);
}
</style>
