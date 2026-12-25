/**
 * AppPagination 文档元数据
 */
import type { ComponentDoc } from '../../docs/types'

/** AppPagination 文档 */
export const AppPaginationDoc: ComponentDoc = {
  name: 'AppPagination',
  titleZh: '分页',
  description:
    '默认显示总数、每页条数、页码和翻页按钮，可覆盖布局。总数为 0 时隐藏分页器。',
  props: [
    { name: 'pageSizes', type: 'number[]', default: '[10, 20, 50]', description: '支持选择的每页条数' },
    { name: 'layout', type: 'string', description: 'Element Plus 分页布局，按逗号分隔' },
    { name: 'pagerCount', type: 'number', description: '可见页码数，使用 Element Plus 的合法奇数值' },
    { name: 'teleported', type: 'boolean', description: '每页条数选择菜单是否传送到弹层' },
    { name: 'resetOnSizeChange', type: 'boolean', default: 'false', description: '改变每页条数时通过 v-model 回到第一页' },
    {
      name: 'currentPage',
      type: 'number',
      required: true,
      description: '当前页，从 1 开始（支持 v-model:current-page）',
    },
    {
      name: 'pageSize',
      type: 'number',
      default: '10',
      description: '每页条数，可选 10 / 20 / 50（支持 v-model:page-size）',
    },
    {
      name: 'total',
      type: 'number',
      required: true,
      description: '总条数；为 0 时不渲染分页器',
    },
    {
      name: 'size',
      type: "'default' | 'small'",
      default: "'default'",
      description: '尺寸；small 用于弹窗 / 侧栏等紧凑场景',
    },
  ],
  emits: [
    {
      name: 'update:currentPage',
      payload: 'page: number',
      description: '当前页变更',
    },
    {
      name: 'update:pageSize',
      payload: 'size: number',
      description: '每页条数变更',
    },
    {
      name: 'currentChange',
      payload: 'page: number',
      description: '当前页变更（同 update:currentPage）',
    },
    {
      name: 'sizeChange',
      payload: 'size: number',
      description: '每页条数变更（同 update:pageSize）',
    },
  ],
  slots: [],
}
