#!/usr/bin/env node
/**
 * @apform-ui 主题契约门禁。
 *
 * 1. core 源码引用的每个 var(--apf-*) 必须在 manifest 登记
 * 2. manifest 与 tokens.css 双向一致（未登记新增 token 直接失败）
 * 3. element-override.css 禁止硬编码 --el-* 颜色
 * 4. 组件样式硬编码色零容忍（必须使用 --apf-* 或 color-mix 派生）
 *
 * 用法：
 *   node scripts/check-theme-contract.mjs
 */
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CORE_SRC = join(ROOT, 'packages/core/src')
const CORE_STYLES = join(ROOT, 'packages/core/styles')
const COMPONENTS = join(CORE_SRC, 'components')
const TOKENS_CSS = join(CORE_SRC, 'tokens/tokens.css')
const ELEMENT_OVERRIDE_CSS = join(CORE_STYLES, 'element-override.css')
const MANIFEST = join(ROOT, 'packages/themes/manifest/tokens.json')

const errors = []

function toPosix(path) {
  return path.split(sep).join('/')
}

function rel(path) {
  return toPosix(relative(ROOT, path))
}

function walk(dir, exts, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '__tests__') continue
    const full = join(dir, name)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      walk(full, exts, out)
    } else if (
      exts.some((ext) => name.endsWith(ext))
      && !/\.(spec|test)\.[^.]+$/.test(name)
    ) {
      out.push(full)
    }
  }
  return out
}

function lineNumberAt(source, index) {
  let line = 1
  for (let i = 0; i < index; i++) {
    if (source.charCodeAt(i) === 10) line++
  }
  return line
}

function stripBlockComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
}

function removeVarCalls(source) {
  let out = ''
  let i = 0
  while (i < source.length) {
    if (source.startsWith('var(', i)) {
      let j = i + 4
      let depth = 1
      while (j < source.length && depth > 0) {
        if (source[j] === '(') depth++
        else if (source[j] === ')') depth--
        j++
      }
      const skipped = source.slice(i, j)
      out += skipped.replace(/[^\n]/g, ' ')
      i = j
    } else {
      out += source[i]
      i++
    }
  }
  return out
}

function extractRgbCalls(value) {
  const calls = []
  for (let i = 0; i < value.length; i++) {
    const match = value.slice(i).match(/^rgba?\(/i)
    if (!match) continue
    let j = i + match[0].length
    let depth = 1
    while (j < value.length && depth > 0) {
      if (value[j] === '(') depth++
      else if (value[j] === ')') depth--
      j++
    }
    if (depth === 0) {
      calls.push(value.slice(i, j))
      i = j - 1
    }
  }
  return calls
}

function declarationValue(line) {
  let value = line
  const open = value.lastIndexOf('{')
  if (open >= 0) value = value.slice(open + 1)
  const close = value.indexOf('}')
  if (close >= 0) value = value.slice(0, close)
  value = value.trim()
  if (!value || value.endsWith('{') || value.startsWith('/*')) return ''
  if (value.includes(':')) {
    const colonIndex = value.indexOf(':')
    const before = value.slice(0, colonIndex).trim()
    if (/^(--)?[\w-]+$/.test(before)) {
      value = value.slice(colonIndex + 1).trim()
    }
  }
  return value
}

function extractStyleBlocks(source, file) {
  if (!file.endsWith('.vue')) return [{ content: source, lineOffset: 0 }]
  const blocks = []
  for (const match of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    blocks.push({
      content: match[1],
      lineOffset: lineNumberAt(source, match.index ?? 0),
    })
  }
  return blocks
}

function collectHardcodedColors() {
  const files = walk(COMPONENTS, ['.vue', '.css', '.scss'])
  const entries = []

  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    const blocks = extractStyleBlocks(source, file)
    for (const block of blocks) {
      const withoutComments = stripBlockComments(block.content)
      const withoutVars = removeVarCalls(withoutComments)
      const lines = withoutVars.split(/\r?\n/)

      lines.forEach((rawLine, index) => {
        const value = declarationValue(rawLine)
        if (!value) return
        const line = block.lineOffset + index
        const snippet = rawLine.replace(/\s+/g, ' ').trim()

        for (const _match of value.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
          entries.push({ file: rel(file), line, kind: 'hex', snippet })
        }

        for (const call of extractRgbCalls(value)) {
          const args = call.slice(call.indexOf('(') + 1, -1)
          if (/var\(/i.test(args)) continue
          if (!/\d/.test(args)) continue
          entries.push({ file: rel(file), line, kind: 'rgba', snippet })
        }
      })
    }
  }

  entries.sort((a, b) =>
    a.file.localeCompare(b.file)
    || a.line - b.line
    || a.kind.localeCompare(b.kind)
    || a.snippet.localeCompare(b.snippet),
  )

  return entries
}

function summarize(entries) {
  return {
    hex: entries.filter((e) => e.kind === 'hex').length,
    rgba: entries.filter((e) => e.kind === 'rgba').length,
    hexLines: new Set(entries.filter((e) => e.kind === 'hex').map((e) => `${e.file}:${e.line}`)).size,
    rgbaLines: new Set(entries.filter((e) => e.kind === 'rgba').map((e) => `${e.file}:${e.line}`)).size,
  }
}

if (!existsSync(MANIFEST)) {
  console.error(`❌ 缺少主题契约清单：${rel(MANIFEST)}`)
  process.exit(1)
}

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
const manifestNames = new Set(manifest.tokens.map((token) => token.name))

if (manifest.tokens.length !== manifestNames.size) {
  errors.push('manifest/tokens.json 存在重复 token')
}
if (manifest.tokens.length !== 163) {
  errors.push(`manifest/tokens.json 应收录 163 个 token，实际 ${manifest.tokens.length}`)
}

// 1) core 源码的 var(--apf-*) 必须在 manifest 登记
const coreFiles = [
  ...walk(CORE_SRC, ['.ts', '.vue', '.css', '.scss', '.js', '.mjs']),
  ...walk(CORE_STYLES, ['.css', '.scss']),
]
for (const file of coreFiles) {
  const source = readFileSync(file, 'utf8')
  const withoutComments = stripBlockComments(source)
  for (const match of withoutComments.matchAll(/var\(\s*(--apf-[\w-]+)/g)) {
    if (!manifestNames.has(match[1])) {
      errors.push(`${rel(file)}:${lineNumberAt(withoutComments, match.index ?? 0)} 引用了未登记 token ${match[1]}`)
    }
  }
}

// 2) manifest ↔ tokens.css 双向一致
const tokensCss = readFileSync(TOKENS_CSS, 'utf8')
const declaredNames = new Set(
  [...tokensCss.matchAll(/^\s*(--apf-[\w-]+)\s*:/gm)].map((m) => m[1]),
)

for (const token of manifest.tokens) {
  if (!declaredNames.has(token.name) && token.declaredIn !== 'preset') {
    errors.push(`manifest 登记了 ${token.name}，但 core tokens.css 未声明（也未标记 declaredIn: "preset"）`)
  }
}
for (const name of declaredNames) {
  if (!manifestNames.has(name)) {
    errors.push(`core tokens.css 新增了未登记 token ${name}，请同步 packages/themes/manifest/tokens.json`)
  }
}

// 3) element-override.css 禁止硬编码 EP 颜色
const overrideSource = stripBlockComments(readFileSync(ELEMENT_OVERRIDE_CSS, 'utf8'))
for (const match of overrideSource.matchAll(/(--el-[\w-]+)\s*:\s*([^;]+);/g)) {
  const value = match[2].trim()
  if (/(#[0-9a-fA-F]{3,8}\b|\brgba?\()/.test(value) && !value.includes('var(')) {
    errors.push(`${rel(ELEMENT_OVERRIDE_CSS)}:${lineNumberAt(overrideSource, match.index ?? 0)} ${match[1]} 硬编码颜色 ${value}`)
  }
}

// 4) 组件硬编码色零容忍
const currentEntries = collectHardcodedColors()
const currentSummary = summarize(currentEntries)

for (const entry of currentEntries) {
  errors.push(
    `${entry.file}:${entry.line} 组件样式出现硬编码颜色（${entry.kind}）：${entry.snippet}`,
  )
}

if (errors.length) {
  console.error(`❌ check-theme-contract 失败（${errors.length} 项）：\n`)
  for (const error of errors.slice(0, 80)) console.error(`  - ${error}`)
  if (errors.length > 80) console.error(`  … 其余 ${errors.length - 80} 项省略`)
  process.exit(1)
}

console.log(
  `[check-theme-contract] OK · ${manifest.tokens.length} tokens · `
  + `组件硬编码色 hex=${currentSummary.hex}, rgba=${currentSummary.rgba}`,
)
