/**
 * AppDialog 文档元数据
 */
import type { ComponentDoc } from '../../docs/types'

/** AppDialog 文档 */
export const AppDialogDoc: ComponentDoc = {
  name: 'AppDialog',
  titleZh: '弹框',
  description:
    '通用弹框，基于 Element Plus Dialog，支持全屏、拖拽与自定义页脚。点击「确定」只触发 confirm，不会自动关闭，需宿主在回调里关。',
  props: [
    { name: 'modelValue', type: 'boolean', required: true, description: '是否显示（v-model）' },
    { name: 'title', type: 'string', required: true, description: '标题文案' },
    { name: 'width', type: 'string', default: "'580px'", description: '非全屏时的宽度' },
    { name: 'destroyOnClose', type: 'boolean', default: 'true', description: '关闭时销毁内容' },
    { name: 'loading', type: 'boolean', default: 'false', description: '确认按钮 loading' },
    { name: 'draggable', type: 'boolean', default: 'true', description: '是否可拖拽（全屏时禁用）' },
    { name: 'appendToBody', type: 'boolean', default: 'true', description: '是否挂载到 body' },
    { name: 'appendTo', type: 'string | HTMLElement', description: '指定弹框挂载目标，优先于实例目标' },
    { name: 'lockScroll', type: 'boolean', default: 'true', description: '打开时锁定当前作用域的内容滚动' },
    { name: 'actions', type: "'confirm-cancel' | 'close' | 'none'", description: '覆盖实例的默认页脚操作' },
    { name: 'showFooter', type: 'boolean', default: 'true', description: '为 false 时隐藏整个页脚' },
    { name: 'closeGuard', type: '(reason: DialogCloseReason) => boolean | void | Promise<boolean | void>', description: '返回 false 保持打开' },
    { name: 'beforeClose', type: 'DialogBeforeCloseFn', description: 'Element Plus 原有的回调式关闭钩子' },
    { name: 'showFullscreenBtn', type: 'boolean', default: 'true', description: '是否显示全屏按钮' },
    { name: 'closeOnClickModal', type: 'boolean', default: 'false', description: '点击遮罩是否关闭' },
    { name: 'closeOnPressEscape', type: 'boolean', default: 'true', description: '按 Esc 触发关闭守卫' },
    { name: 'cancelText', type: 'string', default: "'取消'", description: '取消按钮文案' },
    { name: 'confirmText', type: 'string', default: "'确定'", description: '确认按钮文案' },
    { name: 'closeText', type: 'string', description: '关闭按钮文案和可访问名称' },
    { name: 'fullscreenText', type: 'string', description: '全屏按钮的可访问名称' },
    { name: 'restoreText', type: 'string', description: '还原按钮的可访问名称' },
  ],
  emits: [
    { name: 'update:modelValue', payload: 'boolean', description: '显示状态变更' },
    { name: 'confirm', description: '点击确认（不会自动关闭，由宿主处理）' },
    { name: 'cancel', description: '点击取消' },
    { name: 'close', description: '弹框关闭回调' },
    { name: 'fullscreen-change', payload: 'boolean', description: '全屏或还原完成后可据此更新内容布局' },
    { name: 'close-error', payload: 'unknown', description: '关闭守卫抛出的异常' },
  ],
  slots: [
    { name: 'default', description: '弹框主体内容' },
    { name: 'footer', description: '自定义页脚，可使用作用域参数 close、confirm、busy' },
  ],
}
