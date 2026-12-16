import manifestJson from '../manifest/tokens.json'
import { hexToRgb, mixHex } from './derive'
import type { TokenManifest } from './types'

const manifest = manifestJson as unknown as TokenManifest
const manifestNames = new Set(manifest.tokens.map((token) => token.name))

export interface BuildThemeCssOptions {
  selector?: string
  seed?: Partial<Record<string, string>>
}

/**
 * 构建宿主静态主题 CSS（SSR / 无 color-mix / 固定品牌产物）。
 * 只输出 seed 涉及的值及其可派生项，不重复 core 的全量默认值。
 */
export function buildThemeCss(opts: BuildThemeCssOptions = {}): string {
  const selector = (opts.selector ?? ':root').trim()
  if (!selector || /[;{}\n]/.test(selector)) {
    throw new Error(`非法主题选择器: ${selector}`)
  }

  const values = new Map<string, string>()
  for (const [name, rawValue] of Object.entries(opts.seed ?? {})) {
    if (!manifestNames.has(name)) {
      throw new Error(`未登记的 theme token: ${name}`)
    }
    const value = String(rawValue).trim()
    if (value) values.set(name, value)
  }

  for (const token of manifest.tokens) {
    if (!token.derived || values.has(token.name)) continue
    const source = values.get(token.derived.of)
    if (!source) continue

    if (token.derived.fn === 'mix') {
      values.set(token.name, mixHex(source, token.derived.with, token.derived.weight))
    } else if (token.derived.fn === 'rgb') {
      if (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(source)) {
        values.set(token.name, hexToRgb(source))
      }
    } else {
      values.set(token.name, `var(${token.derived.of})`)
    }
  }

  const lines = manifest.tokens
    .filter((token) => values.has(token.name))
    .map((token) => `  ${token.name}: ${values.get(token.name)};`)
  if (!lines.length) return ''

  return `${selector} {\n${lines.join('\n')}\n}\n`
}
