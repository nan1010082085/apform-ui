import { useApformScope } from './context'
import { uiMessages } from './ui-messages'

const messages: Record<string, readonly [string, string, string]> = {
  ...uiMessages,
  'dialog.cancel': ['取消', '取消', 'Cancel'],
  'dialog.confirm': ['确定', '確定', 'Confirm'],
  'dialog.close': ['关闭', '關閉', 'Close'],
  'dialog.expand': ['全屏', '全螢幕', 'Fullscreen'],
  'dialog.restore': ['还原', '還原', 'Restore'],
  'dialog.confirmTitle': ['确认操作', '確認操作', 'Confirm action'],
  'dialog.deleteTitle': ['确认删除', '確認刪除', 'Confirm deletion'],
  'dialog.deletePrompt': ['此操作将永久删除{target}，是否继续？', '此操作將永久刪除{target}，是否繼續？', 'Permanently delete {target}?'],
  'search.submit': ['查询', '查詢', 'Search'],
  'search.reset': ['重置', '重設', 'Reset'],
  'search.expand': ['展开', '展開', 'Show more'],
  'search.collapse': ['收起', '收合', 'Show less'],
  'search.enter': ['请输入{label}', '請輸入{label}', 'Enter {label}'],
  'search.select': ['请选择{label}', '請選擇{label}', 'Select {label}'],
  'search.start': ['开始', '開始', 'Start'],
  'search.end': ['结束', '結束', 'End'],
  'actions.more': ['更多', '更多', 'More'],
  'navigation.breadcrumb': ['面包屑', '導覽路徑', 'Breadcrumb'],
  'status.unknown': ['未知状态', '未知狀態', 'Unknown status'],
  'status.pending': ['待审批', '待審批', 'Pending approval'],
  'status.approved': ['已通过', '已通過', 'Approved'],
  'status.rejected': ['已拒绝', '已拒絕', 'Rejected'],
  'status.delegated': ['已转签', '已轉簽', 'Delegated'],
  'status.commented': ['已评论', '已評論', 'Commented'],
  'status.active': ['启用', '啟用', 'Active'],
  'status.inactive': ['停用', '停用', 'Inactive'],
  'status.draft': ['草稿', '草稿', 'Draft'],
  'status.published': ['已发布', '已發布', 'Published'],
  'status.archived': ['已归档', '已封存', 'Archived'],
  'status.running': ['运行中', '執行中', 'Running'],
  'status.completed': ['已完成', '已完成', 'Completed'],
  'status.failed': ['失败', '失敗', 'Failed'],
  'status.cancelled': ['已取消', '已取消', 'Cancelled'],
  'status.waiting': ['等待中', '等待中', 'Waiting'],
}

export type MessageValues = Readonly<Record<string, string | number>>

export function translateDefault(key: string, values: MessageValues = {}, language = 0): string {
  return (messages[key]?.[language] ?? key).replace(/\{([^}]+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
  )
}

/** Use scoped translations with the original Chinese fallback. */
export function useApformText() {
  return useApformScope()?.text ?? translateDefault
}
