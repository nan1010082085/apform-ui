#!/usr/bin/env node
/**
 * 从 packages/themes/manifest/tokens.json 生成 docs/guide/themes.md 的 token 表。
 *
 * 用法：
 *   node scripts/gen-theme-docs.mjs
 *   node scripts/gen-theme-docs.mjs --check
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST = resolve(ROOT, 'packages/themes/manifest/tokens.json')
const DOC = resolve(ROOT, 'docs/guide/themes.md')
const START = '<!-- THEME_TOKENS_START -->'
const END = '<!-- THEME_TOKENS_END -->'

const GROUP_LABELS = {
  color: '颜色',
  text: '文字',
  bg: '背景',
  border: '边框',
  fill: '填充 / 遮罩 / 禁用 / 滚动条',
  input: '输入框',
  shadow: '阴影',
  font: '字体',
  size: '尺寸',
  radius: '圆角',
  space: '间距',
  motion: '动效',
  z: '层级',
}

const GROUP_ORDER = [
  'color',
  'text',
  'bg',
  'border',
  'fill',
  'input',
  'shadow',
  'font',
  'size',
  'radius',
  'space',
  'motion',
  'z',
]

function escapeCell(value) {
  return String(value)
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim()
}

function formatDerived(derived) {
  if (!derived) return '—'
  if (derived.fn === 'mix') {
    const weight = Number((derived.weight * 100).toFixed(4))
    return `color-mix(var(${derived.of}) ${weight}%, ${derived.with})`
  }
  if (derived.fn === 'rgb') return `JS rgb(${derived.of})`
  return `var(${derived.of})`
}

function renderTokens(manifest) {
  const lines = []
  for (const group of GROUP_ORDER) {
    const tokens = manifest.tokens.filter((token) => token.group === group)
    if (!tokens.length) continue
    lines.push(`### ${GROUP_LABELS[group] ?? group}（${group} · ${tokens.length}）`, '')
    lines.push('| Token | 默认值 | 派生 | 说明 |')
    lines.push('|---|---|---|---|')
    for (const token of tokens) {
      const doc = [token.doc, token.note].filter(Boolean).join('；')
      lines.push(
        `| \`${escapeCell(token.name)}\` | \`${escapeCell(token.default)}\` | ${escapeCell(formatDerived(token.derived))} | ${escapeCell(doc || '—')} |`,
      )
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const doc = readFileSync(DOC, 'utf8')
const startIndex = doc.indexOf(START)
const endIndex = doc.indexOf(END)
if (startIndex < 0 || endIndex < 0 || endIndex < startIndex) {
  throw new Error(`${DOC} 缺少 ${START} / ${END} 标记`)
}

const replacement = `${START}\n${renderTokens(manifest)}\n${END}`
const next = `${doc.slice(0, startIndex)}${replacement}${doc.slice(endIndex + END.length)}`

if (process.argv.includes('--check')) {
  if (next !== doc) {
    console.error('❌ docs/guide/themes.md 的 token 表已过期，请运行 node scripts/gen-theme-docs.mjs')
    process.exit(1)
  }
  console.log(`✅ themes 文档 token 表与 manifest 一致（${manifest.tokens.length} tokens）`)
} else {
  writeFileSync(DOC, next)
  console.log(`→ updated ${DOC} (${manifest.tokens.length} tokens)`)
}
