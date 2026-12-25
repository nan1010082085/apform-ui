<script setup lang="ts">
import { computed, reactive, shallowRef } from 'vue'
import { ElButton, ElFormItem, ElInput, ElTable, ElTableColumn, ElTooltip } from '@apform-ui/core/element'
import { Search } from '@apform-ui/core/icons'
import {
  AppDialog, AppPagination, BreadcrumbNav, CardTable, FormDialog, SearchForm,
  StatusTag, TableRowActions, useConfirm, useMessage,
  type ApformLanguage, type SearchFieldConfig, type TableRowAction,
} from '@apform-ui/core/scoped'

defineProps<{ name: string }>()
defineEmits<{ language: [value: ApformLanguage]; theme: [] }>()

const open = shallowRef(false)
const formOpen = shallowRef(false)
const guard = shallowRef(true)
const busy = shallowRef(false)
const fullscreen = shallowRef(false)
const confirmation = shallowRef('')
const terms = shallowRef<Record<string, unknown>>({})
const currentPage = shallowRef(1)
const pageSize = shallowRef(10)
const sizeChanges = shallowRef(0)
const searches = shallowRef(0)
const resets = shallowRef(0)
const form = reactive({ label: '' })
const formSubmits = shallowRef(0)
const formRules = { label: [{ required: true, message: 'Required' }] }
const { confirm } = useConfirm()
const message = useMessage()
const fields: SearchFieldConfig[] = [
  { key: 'query', label: 'Query', type: 'input' },
  { key: 'color', label: 'Color', type: 'select', options: [{ label: 'Blue', value: 'blue' }] },
  { key: 'dates', label: 'Dates', type: 'daterange' },
  { key: 'other', label: 'Other', type: 'date' },
]
const actions = computed<TableRowAction[]>(() => [
  { key: 'preview', label: 'Preview', onClick: () => { open.value = true } },
  { key: 'details', label: 'Details', href: '#details' },
  { key: 'external', label: 'External details', href: '#other', target: '_blank' },
])

async function requestConfirmation() {
  confirmation.value = 'pending'
  confirmation.value = String(await confirm('Save these changes?'))
}

async function canClose() {
  return guard.value
}
</script>

<template>
  <h1>{{ name }}</h1>
  <ElButton :icon="Search" type="primary" data-testid="theme" @click="$emit('theme')">Change color</ElButton>
  <ElButton @click="$emit('language', 'en')">English</ElButton>
  <ElButton @click="$emit('language', 'zh-TW')">繁體中文</ElButton>
  <ElButton @click="requestConfirmation">Open confirmation</ElButton>
  <ElButton @click="message.success('Saved', { duration: 0, showClose: true })">Open message</ElButton>
  <ElButton @click="formOpen = true">Open form</ElButton>
  <ElTooltip content="Product list tooltip"><ElButton>Tooltip</ElButton></ElTooltip>
  <BreadcrumbNav :items="[{ label: 'Products', to: '/' }, { label: 'Current' }]" />
  <SearchForm v-model="terms" :fields="fields" @search="searches++" @reset="resets++" />
  <output data-testid="search-count">{{ searches }} / {{ resets }}</output>
  <CardTable>
    <ElTable :data="[{ label: 'Notebook', status: 'active' }]" row-key="label">
      <ElTableColumn prop="label" label="Product" />
      <ElTableColumn label="Status">
        <template #default="{ row }"><StatusTag :status="row.status" /></template>
      </ElTableColumn>
      <ElTableColumn label="Actions">
        <template #default><TableRowActions :actions="actions" :collapse-at="3" /></template>
      </ElTableColumn>
    </ElTable>
  </CardTable>
  <AppPagination
    v-model:current-page="currentPage"
    v-model:page-size="pageSize"
    :total="105"
    :page-sizes="[10, 20, 50, 100]"
    layout="prev, pager, next, sizes"
    :pager-count="5"
    reset-on-size-change
    @size-change="sizeChanges++"
  />
  <output data-testid="page-state">{{ currentPage }} / {{ pageSize }} / {{ sizeChanges }}</output>
  <output data-testid="confirmation">{{ confirmation }}</output>
  <output data-testid="form-submits">{{ formSubmits }}</output>
  <AppDialog
    v-model="open"
    title="Product preview"
    :loading="busy"
    :close-guard="canClose"
    close-on-click-modal
    @fullscreen-change="fullscreen = $event"
  >
    <output data-testid="fullscreen">{{ fullscreen }}</output>
    <ElButton @click="guard = !guard">{{ guard ? 'Block closing' : 'Allow closing' }}</ElButton>
    <ElButton @click="busy = !busy">{{ busy ? 'Finish' : 'Start' }}</ElButton>
  </AppDialog>
  <FormDialog v-model="formOpen" title="Edit product" :form-data="form" :rules="formRules" @submit="formSubmits++">
    <ElFormItem prop="label" label="Name"><ElInput v-model="form.label" /></ElFormItem>
  </FormDialog>
</template>
