<script setup lang="ts">
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu } from 'element-plus'
/**
 * TableRowActions — 表格操作列折叠「更多」
 */
import { computed } from 'vue'
import { useApformScope } from '../../scope/context'
import { useApformText } from '../../scope/messages'
import { AppIcon } from '../AppIcon'

/** 行操作项 */
export interface TableRowAction {
  key: string
  label: string
  /** AppIcon name（仅下拉菜单项） */
  icon?: string
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  loading?: boolean
  onClick?: () => void
  href?: string
  target?: string
  rel?: string
  disabled?: boolean
  hidden?: boolean
}

const props = withDefaults(
  defineProps<{
    actions: TableRowAction[]
    /** 达到该数量时折叠 */
    collapseAt?: number
    /** 折叠时直接展示的按钮数 */
    visibleCount?: number
    moreText?: string
    teleported?: boolean
    appendTo?: string | HTMLElement
  }>(),
  {
    collapseAt: 5,
    visibleCount: 2,
    teleported: undefined,
  },
)

const text = useApformText()
const scope = useApformScope()
const available = computed(() => props.actions.filter((action) => !action.hidden))
const shouldCollapse = computed(() => available.value.length >= props.collapseAt)
const visibleActions = computed(() =>
  shouldCollapse.value ? available.value.slice(0, props.visibleCount) : available.value,
)
const overflowActions = computed(() =>
  shouldCollapse.value ? available.value.slice(props.visibleCount) : [],
)

function activate(action: TableRowAction, event?: Event) {
  if (action.disabled || action.loading) {
    event?.preventDefault()
    return
  }
  action.onClick?.()
}

function activateOverflow(action: TableRowAction, event: MouseEvent | KeyboardEvent) {
  const target = event.target
  if (!action.href || !(target instanceof HTMLElement) || target.closest('a')) {
    activate(action, event)
    return
  }
  target.closest('[role="menuitem"]')?.querySelector<HTMLAnchorElement>('a[href]')?.click()
}
</script>

<template>
  <div class="apf-table-row-actions">
    <template v-for="action in visibleActions" :key="action.key">
      <slot name="action" :action="action" :overflow="false">
        <el-button
          v-if="!action.href"
          link
          :type="action.type ?? 'primary'"
          size="small"
          :loading="action.loading"
          :disabled="action.disabled"
          @click="activate(action)"
        >{{ action.label }}</el-button>
        <a
          v-else
          class="apf-table-row-actions__link"
          :href="action.disabled || action.loading ? undefined : action.href"
          :target="action.target"
          :rel="action.rel ?? (action.target === '_blank' ? 'noopener' : undefined)"
          :aria-disabled="action.disabled || action.loading || undefined"
          @click="activate(action, $event)"
        >{{ action.label }}</a>
      </slot>
    </template>

    <el-dropdown
      v-if="overflowActions.length"
      trigger="click"
      :teleported="teleported"
      :append-to="appendTo ?? scope?.overlayTarget.value ?? undefined"
    >
      <el-button link type="primary" size="small">
        {{ moreText ?? text('actions.more') }}
        <AppIcon name="arrow-down" :size="12" aria-hidden="true" style="margin-left: 2px" />
      </el-button>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="action in overflowActions"
            :key="action.key"
            :disabled="action.disabled || action.loading"
            :style="action.type === 'danger' ? { color: 'var(--apf-color-danger)' } : undefined"
            @click="activateOverflow(action, $event)"
          >
            <slot name="action" :action="action" :overflow="true">
              <AppIcon v-if="action.icon" :name="action.icon" :size="14" style="margin-right: 6px" />
              <a
                v-if="action.href"
                class="apf-table-row-actions__link"
                :href="action.disabled || action.loading ? undefined : action.href"
                :target="action.target"
                :rel="action.rel ?? (action.target === '_blank' ? 'noopener' : undefined)"
                :aria-disabled="action.disabled || action.loading || undefined"
              >{{ action.label }}</a>
              <template v-else>{{ action.label }}</template>
            </slot>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>

<style scoped>
.apf-table-row-actions {
  display: inline-flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--spacing-12px, 12px);
  white-space: nowrap;
}

.apf-table-row-actions__link {
  color: var(--apf-color-primary, #0060a2);
  font-size: var(--apf-font-size-12, 12px);
}

.apf-table-row-actions__link[aria-disabled="true"] {
  color: var(--apf-text-disabled, #a8abb2);
}
</style>
