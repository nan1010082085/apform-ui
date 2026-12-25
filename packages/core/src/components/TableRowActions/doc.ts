/**
 * TableRowActions 文档元数据
 */
import type { ComponentDoc } from '../../docs/types'

/** TableRowActions 文档 */
export const TableRowActionsDoc: ComponentDoc = {
  name: 'TableRowActions',
  titleZh: '表格行操作',
  description:
    '表格操作列：操作数达到 collapseAt 时折叠为「可见按钮 + 更多」下拉，避免操作列过宽。',
  props: [
    {
      name: 'actions',
      type: 'TableRowAction[]',
      required: true,
      description: '操作项可配置回调、链接、打开目标、禁用和隐藏状态。下拉项支持图标',
    },
    {
      name: 'collapseAt',
      type: 'number',
      default: '5',
      description: '达到该数量时开始折叠',
    },
    {
      name: 'visibleCount',
      type: 'number',
      default: '2',
      description: '折叠时直接展示的按钮数',
    },
    { name: 'moreText', type: 'string', description: '覆盖更多菜单按钮的实例文案' },
    { name: 'appendTo', type: 'string | HTMLElement', description: '指定更多菜单的挂载目标' },
    { name: 'teleported', type: 'boolean', description: '更多菜单是否传送到弹层' },
  ],
  slots: [{ name: 'action', description: '自定义操作内容，可读取 action 和 overflow' }],
}
