<script setup lang="ts">
import { useApformText } from '../../scope/messages'

import { ElButton, ElButtonGroup, ElDatePicker, ElPopover } from 'element-plus'
/**
 * TimeRangePicker — 全局时间范围选择器
 *
 * 快捷预设 + 自定义 datetimerange，供监控布局顶栏共享。
 */
import { computed, ref, watch } from 'vue'

const apformText = useApformText()

/** 时间范围预设 */
export type TimeRangePreset =
  | '5m'
  | '15m'
  | '1h'
  | '6h'
  | '24h'
  | '7d'
  | '30d'
  | 'custom'

/** 时间范围值 */
export interface TimeRange {
  preset: TimeRangePreset
  start?: string
  end?: string
}

const presetLabels = computed<Record<Exclude<TimeRangePreset, 'custom'>, string>>(() => ({
  '5m': apformText('ui.minutes', { n: 5 }),
  '15m': apformText('ui.minutes', { n: 15 }),
  '1h': apformText('ui.hours', { n: 1 }),
  '6h': apformText('ui.hours', { n: 6 }),
  '24h': apformText('ui.hours', { n: 24 }),
  '7d': apformText('ui.days', { n: 7 }),
  '30d': apformText('ui.days', { n: 30 }),
}))

const PRESET_MS: Record<Exclude<TimeRangePreset, 'custom'>, number> = {
  '5m': 5 * 60 * 1000,
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
}

const props = withDefaults(
  defineProps<{
    /** 当前时间范围 */
    modelValue: TimeRange
    /** 显示快捷按钮组 */
    showPresets?: boolean
    /** 快捷预设列表 */
    presets?: TimeRangePreset[]
    /** 允许自定义范围 */
    allowCustom?: boolean
    /** 尺寸 */
    size?: 'small' | 'default' | 'large'
    /** 禁用 */
    disabled?: boolean
  }>(),
  {
    showPresets: true,
    presets: () => ['5m', '15m', '1h', '6h', '24h', '7d'],
    allowCustom: true,
    size: 'default',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: TimeRange]
  change: [value: TimeRange]
}>()

const popoverVisible = ref(false)
const customRange = ref<[Date, Date] | null>(null)

/**
 * 打开自定义面板时回填已选范围
 */
watch(popoverVisible, (visible) => {
  if (!visible) return
  const { preset, start, end } = props.modelValue
  if (preset === 'custom' && start && end) {
    customRange.value = [new Date(start), new Date(end)]
  }
})

const presetButtons = computed(() =>
  props.presets.filter((p): p is Exclude<TimeRangePreset, 'custom'> => p !== 'custom'),
)

/**
 * 格式化自定义按钮文案
 */
function formatCustomLabel(range: TimeRange): string {
  if (!range.start || !range.end) return apformText('ui.custom')
  const fmt = (iso: string) => {
    const d = new Date(iso)
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mi = String(d.getMinutes()).padStart(2, '0')
    return `${mm}-${dd} ${hh}:${mi}`
  }
  return apformText('ui.customRange', { start: fmt(range.start), end: fmt(range.end) })
}

const customButtonLabel = computed(() =>
  props.modelValue.preset === 'custom'
    ? formatCustomLabel(props.modelValue)
    : apformText('ui.custom'),
)

/**
 * 选择快捷预设
 */
function selectPreset(preset: Exclude<TimeRangePreset, 'custom'>) {
  const end = Date.now()
  const start = end - PRESET_MS[preset]
  const next: TimeRange = {
    preset,
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  }
  emit('update:modelValue', next)
  emit('change', next)
}

/**
 * 确认自定义范围
 */
function confirmCustom() {
  if (!customRange.value) return
  const [start, end] = customRange.value
  const next: TimeRange = {
    preset: 'custom',
    start: start.toISOString(),
    end: end.toISOString(),
  }
  emit('update:modelValue', next)
  emit('change', next)
  popoverVisible.value = false
}
</script>

<template>
  <div
    class="apf-time-range-picker"
    :class="[`apf-time-range-picker--${size}`]"
  >
    <el-button-group v-if="showPresets">
      <el-button
        v-for="preset in presetButtons"
        :key="preset"
        :size="size"
        :disabled="disabled"
        :type="modelValue.preset === preset ? 'primary' : 'default'"
        @click="selectPreset(preset)"
      >
        {{ presetLabels[preset] }}
      </el-button>
    </el-button-group>

    <el-popover
      v-if="allowCustom"
      v-model:visible="popoverVisible"
      placement="bottom-end"
      :width="420"
      trigger="click"
      :disabled="disabled"
    >
      <template #reference>
        <el-button
          :size="size"
          :disabled="disabled"
          :type="modelValue.preset === 'custom' ? 'primary' : 'default'"
          class="apf-time-range-picker__custom"
        >
          {{ customButtonLabel }}
        </el-button>
      </template>
      <div class="apf-time-range-picker__panel">
        <el-date-picker
          v-model="customRange"
          type="datetimerange"
          range-separator="至"
          :start-placeholder="apformText('ui.startTime')"
          :end-placeholder="apformText('ui.endTime')"
          :size="size"
          style="width: 100%"
        />
        <div class="apf-time-range-picker__actions">
          <el-button :size="size" @click="popoverVisible = false">{{ apformText('ui.cancel') }}</el-button>
          <el-button
            type="primary"
            :size="size"
            :disabled="!customRange"
            @click="confirmCustom"
          >
            {{ apformText('dialog.confirm') }}
          </el-button>
        </div>
      </div>
    </el-popover>
  </div>
</template>

<style scoped>
.apf-time-range-picker {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-wrap: wrap;
}

.apf-time-range-picker :deep(.el-button) {
  height: var(--control-height-md);
}

.apf-time-range-picker--small :deep(.el-button) {
  height: var(--control-height-sm);
}

.apf-time-range-picker--large :deep(.el-button) {
  height: var(--control-height-lg);
}

.apf-time-range-picker__panel {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.apf-time-range-picker__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-sm);
}
</style>
