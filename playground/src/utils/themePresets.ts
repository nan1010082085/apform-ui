import type { DocsLocale } from '../locale'

const PRESET_LABELS: Record<string, Record<DocsLocale, string>> = {
  light: { zh: '明亮', en: 'Light' },
  dark: { zh: '暗色', en: 'Dark' },
  brand: { zh: '品牌示例', en: 'Brand' },
  'brand-dark': { zh: '品牌暗色', en: 'Brand dark' },
}

/**
 * 解析主题预设的本地化名称
 * @param preset 主题预设
 * @param locale 文档语言
 */
export function themePresetLabel(
  preset: { id: string; label?: string },
  locale: DocsLocale,
): string {
  return PRESET_LABELS[preset.id]?.[locale] ?? preset.label ?? preset.id
}
