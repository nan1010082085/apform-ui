<script setup lang="ts">
import { ElButton, ElDatePicker, ElInput, ElOption, ElSelect } from 'element-plus'
/**
 * SearchForm — 可折叠通用搜索表单（无业务 schema 依赖）
 */
import { computed, reactive, ref, useId, watch } from 'vue'
import { useApformText } from '../../scope/messages'
import { useApformScope } from '../../scope/context'
import { AppIcon } from '../AppIcon'

/** 搜索字段配置 */
export type SearchFieldConfig = {
  key: string
  label: string
  type: 'input' | 'select' | 'date' | 'daterange'
  options?: Array<{ label: string; value: string | number }>
  placeholder?: string
  startPlaceholder?: string
  endPlaceholder?: string
}

const props = withDefaults(
  defineProps<{
    fields: SearchFieldConfig[]
    modelValue?: Record<string, unknown>
    collapsible?: boolean
    defaultCollapsed?: boolean
    defaultVisibleCount?: number
    teleported?: boolean
    appendTo?: string | HTMLElement
    searchText?: string
    resetText?: string
    expandText?: string
    collapseText?: string
  }>(),
  {
    modelValue: () => ({}),
    collapsible: true,
    defaultCollapsed: false,
    defaultVisibleCount: 3,
    teleported: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [Record<string, unknown>]
  search: [Record<string, unknown>]
  reset: []
}>()

const text = useApformText()
const scope = useApformScope()
const appendTo = computed(() => props.appendTo ?? scope?.overlayTarget.value ?? undefined)
const vueId = useId()
const inputId = scope ? `apform-${scope.idPrefix}-${vueId}` : vueId
const collapsed = ref(props.defaultCollapsed)
const form = reactive<Record<string, unknown>>(Object.create(null))

watch(
  () => props.fields.map(({ key, type }) => {
    const value = props.modelValue[key]
    return { key, type, value: Array.isArray(value) ? [...value] : value }
  }),
  (fields, previous = []) => {
    const keys = new Set(fields.map(({ key }) => key))
    const before = new Map(previous.map((field) => [field.key, field]))
    for (const key of Object.keys(form)) {
      if (!keys.has(key)) delete form[key]
    }
    for (const { key, type, value } of fields) {
      const old = before.get(key)
      const previousValue = old?.value
      const same = Array.isArray(value) && Array.isArray(previousValue)
        ? value.length === previousValue.length && value.every((part, index) => Object.is(part, previousValue[index]))
        : Object.is(value, previousValue)
      if (!old || old.type !== type || !same) form[key] = value ?? (type === 'daterange' ? [] : '')
    }
  },
  { immediate: true },
)

const canCollapse = computed(
  () => props.collapsible && props.fields.length > props.defaultVisibleCount,
)

const visibleFields = computed(() => {
  if (!canCollapse.value || !collapsed.value) return props.fields
  return props.fields.slice(0, props.defaultVisibleCount)
})

function snapshot(): Record<string, unknown> {
  return { ...form }
}

function handleSearch() {
  const values = snapshot()
  emit('update:modelValue', values)
  emit('search', values)
}

function handleReset() {
  for (const field of props.fields) {
    form[field.key] = field.type === 'daterange' ? [] : ''
  }
  const values = snapshot()
  emit('update:modelValue', values)
  emit('reset')
}

defineExpose({
  getValues: snapshot,
  reset: handleReset,
})
</script>

<template>
  <form class="apf-search-form" @submit.prevent="handleSearch">
    <div class="apf-search-form__row">
      <div v-for="field in visibleFields" :key="field.key" class="apf-search-form__field">
        <label class="apf-search-form__label" :for="`${inputId}-${field.key}`">{{ field.label }}</label>
        <el-input
          v-if="field.type === 'input'"
          v-model="form[field.key] as string"
          :id="`${inputId}-${field.key}`"
          clearable
          :placeholder="field.placeholder ?? text('search.enter', { label: field.label })"
        />
        <el-select
          v-else-if="field.type === 'select'"
          v-model="form[field.key] as string | number | undefined"
          :teleported="teleported"
          :append-to="appendTo"
          :id="`${inputId}-${field.key}`"
          clearable
          :placeholder="field.placeholder ?? text('search.select', { label: field.label })"
          style="width: 100%"
        >
          <el-option
            v-for="opt in field.options || []"
            :key="String(opt.value)"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
        <el-date-picker
          v-else-if="field.type === 'date'"
          v-model="form[field.key] as string | number | undefined"
          :teleported="teleported"
          :append-to="appendTo"
          :id="`${inputId}-${field.key}`"
          type="date"
          value-format="YYYY-MM-DD"
          :placeholder="field.placeholder ?? text('search.select', { label: field.label })"
          style="width: 100%"
        />
        <el-date-picker
          v-else
          v-model="form[field.key] as string[] | undefined"
          :teleported="teleported"
          :append-to="appendTo"
          type="daterange"
          value-format="YYYY-MM-DD"
          :id="[`${inputId}-${field.key}`, `${inputId}-${field.key}-end`]"
          :start-placeholder="field.startPlaceholder ?? text('search.start')"
          :end-placeholder="field.endPlaceholder ?? text('search.end')"
          style="width: 100%"
        />
      </div>
      <div class="apf-search-form__actions">
        <el-button type="primary" native-type="submit" @click.prevent="handleSearch">
          <AppIcon name="search" :size="14" style="margin-right: var(--spacing-xs, 4px)" />
          {{ searchText ?? text('search.submit') }}
        </el-button>
        <el-button @click="handleReset">{{ resetText ?? text('search.reset') }}</el-button>
        <el-button v-if="canCollapse" link type="primary" @click="collapsed = !collapsed">
          {{ collapsed ? expandText ?? text('search.expand') : collapseText ?? text('search.collapse') }}
        </el-button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.apf-search-form {
  margin-bottom: var(--spacing-12px, 12px);
}

.apf-search-form__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-12px, 12px) var(--spacing-md, 16px);
  align-items: flex-end;
}

.apf-search-form__field {
  width: var(--form-field-width, 220px);
  display: flex;
  flex-direction: column;
  gap: var(--form-field-gap, 6px);
}

.apf-search-form__label {
  font-size: var(--font-size-13, 13px);
  color: var(--text-color-regular, #606266);
  font-weight: var(--font-weight-medium, 500);
}

.apf-search-form__actions {
  display: flex;
  gap: var(--spacing-sm, 8px);
  align-items: center;
  padding-bottom: 2px;
}
</style>
