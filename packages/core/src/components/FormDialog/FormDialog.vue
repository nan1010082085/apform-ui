<template>
  <AppDialog
    :model-value="modelValue"
    :title="title"
    :width="width"
    :loading="loading || validating"
    actions="confirm-cancel"
    :show-fullscreen-btn="showFullscreenBtn"
    :cancel-text="cancelText"
    :confirm-text="confirmText"
    @update:model-value="$emit('update:modelValue', $event)"
    @confirm="handleConfirm"
    @cancel="handleCancel"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      :label-width="labelWidth"
    >
      <slot :form="formData" />
    </el-form>
    <template v-if="$slots.footer" #footer="footer">
      <slot name="footer" v-bind="footer" />
    </template>
  </AppDialog>
</template>

<script setup lang="ts">
import { ElForm } from 'element-plus'
import { ref, shallowRef, watch, onBeforeUnmount } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import AppDialog from '../AppDialog/AppDialog.vue'

const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  width?: string
  loading?: boolean
  labelWidth?: string
  formData: Record<string, unknown>
  rules?: FormRules
  showFullscreenBtn?: boolean
  cancelText?: string
  confirmText?: string
}>(), {
  width: '500px',
  loading: false,
  labelWidth: '100px',
  rules: () => ({}),
  showFullscreenBtn: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: Record<string, unknown>]
  cancel: []
}>()

const formRef = ref<FormInstance>()

const validating = shallowRef(false)
let validationRun = 0

async function handleConfirm() {
  if (!formRef.value || validating.value || props.loading) return
  const run = ++validationRun
  validating.value = true
  try {
    await formRef.value.validate()
    if (run === validationRun && props.modelValue) emit('submit', { ...props.formData })
  } catch (error) {
    if (error instanceof Error) throw error
  } finally {
    if (run === validationRun) validating.value = false
  }
}

onBeforeUnmount(() => { validationRun++ })

function handleCancel() {
  emit('cancel')
}

watch(() => props.modelValue, (visible) => {
  validationRun++
  validating.value = false
  if (visible) {
    formRef.value?.clearValidate()
  }
})
</script>
