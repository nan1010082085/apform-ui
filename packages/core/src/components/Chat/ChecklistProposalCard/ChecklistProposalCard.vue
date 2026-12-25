<script setup lang="ts">
import { useApformText } from '../../../scope/messages'

/**
 * ChecklistProposalCard — 清单拟办卡
 *
 * 展示行动项列表，支持勾选、行内编辑、批准/拒绝。
 */

import { ref, computed } from 'vue'
import { AppIcon } from '../../AppIcon'
import type { ChecklistProposal, ChecklistProposalItem } from './types'

const apformText = useApformText()

const props = defineProps<{
  proposal: ChecklistProposal
  /** 状态：pending / approved / rejected */
  status?: 'pending' | 'approved' | 'rejected'
  /** 已选中的项 ID 集合（由 composable 管理） */
  selectedIds?: Set<string>
  readonly?: boolean
}>()

const emit = defineEmits<{
  'toggle-item': [itemId: string]
  'toggle-all': []
  approve: [selectedIds: string[]]
  reject: []
  modify: [itemId: string, changes: Partial<ChecklistProposalItem>]
  reset: []
}>()

// ---- 内部选中状态（当无外部 selectedIds 时使用） ----
const internalSelectedIds = ref<Set<string>>(
  new Set(props.proposal.actionItems.map((item) => item.id)),
)

const activeSelectedIds = computed(() => props.selectedIds ?? internalSelectedIds.value)
const selectedCount = computed(() => activeSelectedIds.value.size)
const allSelected = computed(
  () => selectedCount.value === props.proposal.actionItems.length && props.proposal.actionItems.length > 0,
)

// ---- 优先级 ----
const priorityConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  high: { label: 'ui.high', color: '#F56C6C', bgColor: '#fef0f0' },
  medium: { label: 'ui.medium', color: '#E6A23C', bgColor: '#fdf6ec' },
  low: { label: 'ui.low', color: '#67C23A', bgColor: '#f0f9eb' },
}

const typeConfig: Record<string, { icon: string; label: string }> = {
  todo: { icon: 'document', label: 'ui.pending' },
  approval: { icon: 'stamp', label: 'ui.approval' },
  review: { icon: 'view', label: 'ui.review' },
  decision: { icon: 'warning', label: 'ui.decision' },
}

// ---- 行内编辑 ----
const editingId = ref<string | null>(null)
const editForm = ref<Partial<ChecklistProposalItem>>({})

function toggleItem(id: string): void {
  if (props.readonly || props.status === 'approved' || props.status === 'rejected') return
  if (props.selectedIds) {
    emit('toggle-item', id)
  } else {
    if (internalSelectedIds.value.has(id)) {
      internalSelectedIds.value.delete(id)
    } else {
      internalSelectedIds.value.add(id)
    }
  }
}

function toggleAll(): void {
  if (props.readonly || props.status === 'approved' || props.status === 'rejected') return
  if (props.selectedIds) {
    emit('toggle-all')
  } else {
    if (allSelected.value) {
      internalSelectedIds.value.clear()
    } else {
      props.proposal.actionItems.forEach((item) => internalSelectedIds.value.add(item.id))
    }
  }
}

function startEdit(item: ChecklistProposalItem): void {
  editingId.value = item.id
  editForm.value = { ...item }
}

function saveEdit(): void {
  if (editingId.value && editForm.value) {
    emit('modify', editingId.value, editForm.value)
    editingId.value = null
    editForm.value = {}
  }
}

function cancelEdit(): void {
  editingId.value = null
  editForm.value = {}
}

function handleApprove(): void {
  emit('approve', Array.from(activeSelectedIds.value))
}

function handleReject(): void {
  emit('reject')
}

function handleReset(): void {
  emit('reset')
}
</script>

<template>
  <div :class="[
    $style.card,
    status === 'approved' && $style.cardApproved,
    status === 'rejected' && $style.cardRejected,
  ]">
    <!-- Header -->
    <div :class="$style.header">
      <div :class="$style.titleRow">
        <AppIcon name="circle-check-filled" :size="16" :style="{ color: '#409EFF' }" />
        <span :class="$style.title">{{ apformText('ui.smartDraft') }}</span>
        <span v-if="proposal.documentTitle" :class="$style.docTitle">{{ proposal.documentTitle }}</span>
      </div>

      <!-- Pending: show count badge -->
      <div v-if="!status || status === 'pending'" :class="$style.countBadge">
        {{ selectedCount }}/{{ apformText('ui.itemsCount', { n: proposal.actionItems.length }) }}
      </div>

      <!-- Approved / Rejected: show status badge -->
      <div v-else-if="status === 'approved'" :class="[$style.statusBadge, $style.statusApproved]">
        <AppIcon name="check" :size="12" />
        {{ apformText('ui.approvalApproved') }}
      </div>
      <div v-else-if="status === 'rejected'" :class="[$style.statusBadge, $style.statusRejected]">
        <AppIcon name="close" :size="12" />
        {{ apformText('ui.approvalRejected') }}
      </div>
    </div>

    <!-- Summary -->
    <div v-if="proposal.summary" :class="$style.summary">
      {{ proposal.summary }}
    </div>

    <!-- Select All (only in pending state) -->
    <div v-if="(!status || status === 'pending') && !readonly" :class="$style.selectAllRow">
      <label :class="$style.checkbox" @click="toggleAll">
        <span :class="[$style.checkboxInner, allSelected && $style.checked]">
          <AppIcon v-if="allSelected" name="check" :size="10" />
        </span>
        <span>{{ apformText('ui.selectAll') }}</span>
      </label>
    </div>

    <!-- Item List -->
    <div :class="$style.itemList">
      <div
        v-for="item in proposal.actionItems"
        :key="item.id"
        :class="[
          $style.item,
          activeSelectedIds.has(item.id) && $style.itemSelected,
          editingId === item.id && $style.itemEditing,
        ]"
      >
        <!-- Item Header -->
        <div :class="$style.itemHeader" @click="toggleItem(item.id)">
          <label :class="$style.checkbox" @click.stop>
            <span :class="[$style.checkboxInner, activeSelectedIds.has(item.id) && $style.checked]">
              <AppIcon v-if="activeSelectedIds.has(item.id)" name="check" :size="10" />
            </span>
          </label>

          <div :class="$style.itemBadges">
            <span
              v-if="item.priority"
              :class="$style.priorityBadge"
              :style="{ color: priorityConfig[item.priority]?.color, background: priorityConfig[item.priority]?.bgColor }"
            >
              {{ apformText(priorityConfig[item.priority]?.label ?? item.priority) }}
            </span>
            <span v-if="item.type" :class="$style.typeBadge">
              <AppIcon :name="typeConfig[item.type]?.icon ?? 'document'" :size="12" />
              {{ apformText(typeConfig[item.type]?.label ?? item.type) }}
            </span>
          </div>

          <div :class="$style.itemTitle">{{ item.title }}</div>

          <button
            v-if="!readonly && (!status || status === 'pending')"
            :class="$style.editBtn"
            @click.stop="startEdit(item)"
          >
            <AppIcon name="edit" :size="12" />
          </button>
        </div>

        <!-- Edit Form -->
        <div v-if="editingId === item.id" :class="$style.editForm">
          <div :class="$style.editRow">
            <label>{{ apformText('ui.title') }}</label>
            <input v-model="editForm.title" :class="$style.editInput" />
          </div>
          <div :class="$style.editRow">
            <label>{{ apformText('ui.description') }}</label>
            <textarea v-model="editForm.description" :class="$style.editTextarea" rows="2" />
          </div>
          <div :class="$style.editRowInline">
            <div :class="$style.editRow">
              <label>{{ apformText('ui.owner') }}</label>
              <input v-model="editForm.assignee" :class="$style.editInput" :placeholder="apformText('ui.optional')" />
            </div>
            <div :class="$style.editRow">
              <label>{{ apformText('ui.dueDate') }}</label>
              <input v-model="editForm.deadline" :class="$style.editInput" :placeholder="apformText('ui.optional')" />
            </div>
          </div>
          <div :class="$style.editRowInline">
            <div :class="$style.editRow">
              <label>{{ apformText('ui.priority') }}</label>
              <select v-model="editForm.priority" :class="$style.editSelect">
                <option value="high">{{ apformText('ui.high') }}</option>
                <option value="medium">{{ apformText('ui.medium') }}</option>
                <option value="low">{{ apformText('ui.low') }}</option>
              </select>
            </div>
            <div :class="$style.editRow">
              <label>{{ apformText('ui.type') }}</label>
              <select v-model="editForm.type" :class="$style.editSelect">
                <option value="todo">{{ apformText('ui.pending') }}</option>
                <option value="approval">{{ apformText('ui.approval') }}</option>
                <option value="review">{{ apformText('ui.review') }}</option>
                <option value="decision">{{ apformText('ui.decision') }}</option>
              </select>
            </div>
          </div>
          <div :class="$style.editActions">
            <button :class="$style.saveBtn" @click="saveEdit">{{ apformText('ui.save') }}</button>
            <button :class="$style.cancelBtn" @click="cancelEdit">{{ apformText('ui.cancel') }}</button>
          </div>
        </div>

        <!-- Item Body (view mode) -->
        <div v-else :class="$style.itemBody">
          <div :class="$style.itemDesc">{{ item.description }}</div>
          <div :class="$style.itemMeta">
            <span v-if="item.assignee">
              <AppIcon name="user" :size="12" />
              {{ item.assignee }}
            </span>
            <span v-if="item.deadline">
              <AppIcon name="clock" :size="12" />
              {{ item.deadline }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Approval Chain -->
    <div v-if="proposal.approvalChain?.length" :class="$style.chain">
      <span :class="$style.chainLabel">{{ apformText('ui.approvalChain') }}</span>
      <template v-for="(person, i) in proposal.approvalChain" :key="i">
        <span :class="$style.chainPerson">{{ person }}</span>
        <span v-if="i < proposal.approvalChain!.length - 1" :class="$style.chainArrow">→</span>
      </template>
    </div>

    <!-- Action Buttons -->
    <div v-if="!readonly" :class="$style.actions">
      <!-- Pending: approve / reject -->
      <template v-if="!status || status === 'pending'">
        <button :class="$style.approveBtn" @click="handleApprove">
          <AppIcon name="check" :size="14" />
          {{ apformText('ui.executeItems', { n: selectedCount }) }}
        </button>
        <button :class="$style.rejectBtn" @click="handleReject">
          <AppIcon name="close" :size="14" />
          {{ apformText('ui.declineExecution') }}
        </button>
      </template>
      <!-- Approved / Rejected: reset -->
      <template v-else>
        <button :class="$style.resetBtn" @click="handleReset">
          <AppIcon name="refresh" :size="14" />
          {{ apformText('ui.reviewAgain') }}
        </button>
      </template>
    </div>
  </div>
</template>

<style module src="./ChecklistProposalCard.module.scss" />
