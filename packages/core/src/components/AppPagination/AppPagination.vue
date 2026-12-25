<script setup lang="ts">
import { ElPagination } from 'element-plus'
/**
 * AppPagination — 全站统一分页器
 *
 * 默认每页 10 条，可选 10/20/50；layout / background 固定一致。
 * total === 0 时不渲染。
 */
import { useApformScope } from '../../scope/context'
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS, PAGINATION_LAYOUT } from '../../utils/pagination'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** 当前页（从 1 开始） */
    currentPage: number
    /** 每页条数 */
    pageSize?: number
    /** 总条数 */
    total: number
    /** 紧凑尺寸（弹窗 / 侧栏等） */
    size?: 'default' | 'small'
    pageSizes?: number[]
    layout?: string
    pagerCount?: number
    teleported?: boolean
    resetOnSizeChange?: boolean
  }>(),
  {
    pageSize: DEFAULT_PAGE_SIZE,
    size: 'default',
    pageSizes: () => [...PAGE_SIZE_OPTIONS],
    layout: PAGINATION_LAYOUT,
    teleported: undefined,
  },
)

const scope = useApformScope()

const emit = defineEmits<{
  'update:currentPage': [page: number]
  'update:pageSize': [size: number]
  currentChange: [page: number]
  sizeChange: [size: number]
}>()

/**
 * @param page 新页码
 */
function onCurrentChange(page: number) {
  emit('update:currentPage', page)
  emit('currentChange', page)
}

/**
 * @param size 新每页条数
 */
function onSizeChange(size: number) {
  if (props.resetOnSizeChange && props.currentPage !== 1) emit('update:currentPage', 1)
  emit('update:pageSize', size)
  emit('sizeChange', size)
}
</script>

<template>
  <div v-if="props.total > 0" :class="$style.pagination" data-testid="app-pagination">
    <el-pagination
      :current-page="props.currentPage"
      :page-size="props.pageSize"
      :page-sizes="props.pageSizes"
      :total="props.total"
      :layout="props.layout"
      :pager-count="props.pagerCount"
      :teleported="props.teleported ?? (scope ? true : undefined)"
      :size="props.size"
      background
      @current-change="onCurrentChange"
      @size-change="onSizeChange"
    />
  </div>
</template>

<style module>
.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--spacing-20px, 20px);
  padding-bottom: var(--spacing-sm, 8px);
}
</style>
