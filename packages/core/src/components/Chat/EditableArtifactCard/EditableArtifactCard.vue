<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

/**
 * EditableArtifactCard — 可编辑工件（code/json/html）+ 回传
 */
import { computed, ref, watch } from 'vue'

const apformText = useApformText()

const props = withDefaults(
  defineProps<{
    content: string
    /** artifact 类型：code | json | html */
    artifactType?: string
    language?: string
    sendBackLabel?: string
    hint?: string
  }>(),
  {
    artifactType: 'code',
  },
)

const emit = defineEmits<{
  sendback: [content: string, language: string]
  copy: [content: string]
}>()

const editable = ref(props.content)
const mode = ref<'edit' | 'preview'>('edit')

watch(
  () => props.content,
  (v) => {
    editable.value = v
  },
)

const language = computed(() => props.language || props.artifactType)
const isHtml = computed(() => props.artifactType === 'html')
const isJson = computed(() => props.artifactType === 'json')

const jsonValid = computed(() => {
  if (!isJson.value) return null
  try {
    JSON.parse(editable.value)
    return true
  } catch {
    return false
  }
})

function copy(): void {
  if (!editable.value) return
  navigator.clipboard?.writeText(editable.value)
  emit('copy', editable.value)
}

function formatJson(): void {
  if (!isJson.value) return
  try {
    editable.value = JSON.stringify(JSON.parse(editable.value), null, 2)
  } catch {
    // keep as-is
  }
}

function sendBack(): void {
  if (!editable.value.trim()) return
  emit('sendback', editable.value, language.value)
}
</script>

<template>
  <div class="apf-editable-artifact">
    <div class="apf-editable-artifact__head">
      <div class="apf-editable-artifact__head-left">
        <span class="apf-editable-artifact__title">{{ apformText('ui.artifact') }}</span>
        <span class="apf-editable-artifact__tag">{{ artifactType }}</span>
        <span v-if="isJson && jsonValid === false" class="apf-editable-artifact__tag is-danger">{{ apformText('ui.invalidJson') }}</span>
      </div>
      <div class="apf-editable-artifact__head-right">
        <button
          v-if="isHtml"
          type="button"
          class="apf-editable-artifact__mode"
          :class="{ 'is-active': mode === 'edit' }"
          @click="mode = 'edit'"
        >
          {{ apformText('ui.edit') }}
        </button>
        <button
          v-if="isHtml"
          type="button"
          class="apf-editable-artifact__mode"
          :class="{ 'is-active': mode === 'preview' }"
          @click="mode = 'preview'"
        >
          {{ apformText('ui.preview') }}
        </button>
        <button v-if="isJson" type="button" class="apf-editable-artifact__tool" @click="formatJson">
          {{ apformText('ui.format') }}
        </button>
        <button type="button" class="apf-editable-artifact__tool" :aria-label="apformText('ui.copy')" @click="copy">
          {{ apformText('ui.copy') }}
        </button>
      </div>
    </div>

    <div class="apf-editable-artifact__body">
      <textarea
        v-if="mode === 'edit'"
        v-model="editable"
        class="apf-editable-artifact__editor"
        :placeholder="apformText('ui.editableArtifact', { name: artifactType })"
        spellcheck="false"
      />
      <iframe
        v-else
        class="apf-editable-artifact__preview"
        :srcdoc="editable"
        sandbox="allow-scripts"
        title="artifact preview"
      />
    </div>

    <div class="apf-editable-artifact__footer">
      <span class="apf-editable-artifact__hint">{{ hint ?? apformText('ui.editSendHint') }}</span>
      <button type="button" class="apf-editable-artifact__send" @click="sendBack">
        {{ sendBackLabel ?? apformText('ui.sendToAssistant') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.apf-editable-artifact {
  border: 1px solid var(--apf-border-base, #ebedf3);
  border-radius: var(--apf-radius-md, 8px);
  background: var(--apf-bg-surface, #fff);
  overflow: hidden;
}

.apf-editable-artifact__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--apf-border-base, #ebedf3);
  background: var(--apf-bg-gray, #f7fafa);
}

.apf-editable-artifact__head-left,
.apf-editable-artifact__head-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.apf-editable-artifact__title {
  font-size: 12px;
  font-weight: 600;
  color: var(--apf-text-primary, #333);
}

.apf-editable-artifact__tag {
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  background: var(--apf-color-primary-bg-light, #eef5ff);
  color: var(--apf-color-primary, #0060a2);
}

.apf-editable-artifact__tag.is-danger {
  background: var(--apf-color-danger-bg);
  color: var(--apf-color-danger, #ff5252);
}

.apf-editable-artifact__mode,
.apf-editable-artifact__tool {
  padding: 2px 8px;
  border: 1px solid var(--apf-border-base, #ebedf3);
  border-radius: 4px;
  background: var(--apf-bg-surface, #fff);
  font-size: 11px;
  cursor: pointer;
  color: var(--apf-text-secondary, #666);
  font-family: inherit;
}

.apf-editable-artifact__mode.is-active {
  border-color: var(--apf-color-primary, #0060a2);
  color: var(--apf-color-primary, #0060a2);
}

.apf-editable-artifact__body {
  min-height: 120px;
}

.apf-editable-artifact__editor {
  display: block;
  width: 100%;
  min-height: 160px;
  max-height: 360px;
  padding: 10px 12px;
  border: none;
  resize: vertical;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  outline: none;
  box-sizing: border-box;
  background: transparent;
  color: var(--apf-text-primary, #333);
}

.apf-editable-artifact__preview {
  display: block;
  width: 100%;
  min-height: 200px;
  border: none;
  background: var(--apf-bg-white);
}

.apf-editable-artifact__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid var(--apf-border-base, #ebedf3);
}

.apf-editable-artifact__hint {
  font-size: 11px;
  color: var(--apf-text-muted, #999);
}

.apf-editable-artifact__send {
  padding: 4px 12px;
  border: none;
  border-radius: 6px;
  background: var(--apf-color-primary, #0060a2);
  color: var(--apf-text-inverse);
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
}

.apf-editable-artifact__send:hover {
  background: var(--apf-color-primary-hover, #4581e9);
}
</style>
