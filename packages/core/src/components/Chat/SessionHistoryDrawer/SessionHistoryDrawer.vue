<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

import { useApformScope, useApformScrollLock } from '../../../scope/context'
import { ElDrawer } from 'element-plus'

const apformText = useApformText()
const apformScope = useApformScope()
/**
 * SessionHistoryDrawer — 会话历史抽屉壳（纯 UI）
 *
 * 默认插槽承载 SessionSidebar 等内容；visible 双向绑定。
 */
const props = withDefaults(
  defineProps<{
    visible: boolean
    title?: string
    size?: string | number
    direction?: 'rtl' | 'ltr' | 'ttb' | 'btt'
  }>(),
  {
    size: 320,
    direction: 'rtl',
  },
)

useApformScrollLock(() => props.visible)

const emit = defineEmits<{
  'update:visible': [value: boolean]
}>()
</script>

<template>
  <el-drawer
    :model-value="visible"
    :title="title ?? apformText('ui.chatHistory')"
    :size="size"
    :direction="direction"
    class="apf-session-history-drawer"
    append-to-body
    :append-to="apformScope?.overlayTarget.value ?? undefined"
    :lock-scroll="!apformScope"
    @update:model-value="emit('update:visible', $event)"
  >
    <slot />
  </el-drawer>
</template>

<style>
.apf-session-history-drawer .el-drawer__body {
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
