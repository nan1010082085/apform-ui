#!/usr/bin/env node
/**
 * 从 core tokens.css 引导 @apform-ui/themes 契约清单。
 *
 * 用法（ui 根目录）：
 *   node packages/themes/scripts/bootstrap-manifest.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const TOKENS_CSS = resolve(ROOT, 'packages/core/src/tokens/tokens.css')
const ELEMENT_OVERRIDE_CSS = resolve(ROOT, 'packages/core/styles/element-override.css')
const OUTPUT = resolve(ROOT, 'packages/themes/manifest/tokens.json')

const tokensCss = readFileSync(TOKENS_CSS, 'utf8')
const overrideCss = readFileSync(ELEMENT_OVERRIDE_CSS, 'utf8')

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/** @type {{ name: string, default: string, section: string }[]} */
const rawTokens = []
const seenTokens = new Set()
let section = ''
for (const line of tokensCss.split(/\r?\n/)) {
  const heading = line.match(/^\s*\/\*\s*-+\s*(.*?)\s*-+\s*\*\/\s*$/)
  if (heading) {
    section = heading[1]
    continue
  }
  const decl = line.match(/^\s*(--apf-[\w-]+)\s*:\s*([^;]+);/)
  if (decl && !seenTokens.has(decl[1])) {
    seenTokens.add(decl[1])
    rawTokens.push({ name: decl[1], default: decl[2].trim(), section })
  }
}

const cleanCss = stripComments(tokensCss)
const overrideClean = stripComments(overrideCss)

const declaredNames = new Set(
  [...tokensCss.matchAll(/^\s*(--apf-[\w-]+)\s*:/gm)].map((m) => m[1]),
)

/** Layer B + Layer C 别名解析表（自己 → 直接目标） */
const aliasTarget = new Map()
for (const match of cleanCss.matchAll(/^\s*(--(?!apf-)[\w-]+)\s*:\s*var\((--apf-[\w-]+)\)\s*;/gm)) {
  aliasTarget.set(match[1], match[2])
}
for (const match of cleanCss.matchAll(/^\s*(--(?!apf-)[\w-]+)\s*:\s*var\((--(?!apf-)[\w-]+)\)\s*;/gm)) {
  aliasTarget.set(match[1], match[2])
}

/** @param {string} name */
function resolveApfTarget(name, seen = new Set()) {
  if (name.startsWith('--apf-')) return declaredNames.has(name) ? name : null
  if (seen.has(name)) return null
  seen.add(name)
  const next = aliasTarget.get(name)
  return next ? resolveApfTarget(next, seen) : null
}

/** @type {Map<string, string[]>} */
const aliasesByToken = new Map()
/** @param {string} token @param {string} alias */
function addAlias(token, alias) {
  if (!token || !declaredNames.has(token)) return
  const list = aliasesByToken.get(token) ?? []
  if (!list.includes(alias)) list.push(alias)
  aliasesByToken.set(token, list)
}

for (const [alias, direct] of aliasTarget) {
  const token = resolveApfTarget(direct)
  if (token) addAlias(token, alias)
}

for (const match of overrideClean.matchAll(/^\s*(--el-[\w-]+)\s*:\s*var\((--[\w-]+)\)\s*;/gm)) {
  const token = resolveApfTarget(match[2])
  if (token) addAlias(token, match[1])
}

const MIX_RULES = {
  '--apf-color-primary-light-3': { fn: 'mix', of: '--apf-color-primary', weight: 0.7, with: '#ffffff' },
  '--apf-color-primary-light-5': { fn: 'mix', of: '--apf-color-primary', weight: 0.5, with: '#ffffff' },
  '--apf-color-primary-light-7': { fn: 'mix', of: '--apf-color-primary', weight: 0.3, with: '#ffffff' },
  '--apf-color-primary-light-8': { fn: 'mix', of: '--apf-color-primary', weight: 0.2, with: '#ffffff' },
  '--apf-color-primary-light-9': { fn: 'mix', of: '--apf-color-primary', weight: 0.1, with: '#ffffff' },
  '--apf-color-primary-dark-2': { fn: 'mix', of: '--apf-color-primary', weight: 0.8, with: '#000000' },
}

const RGB_RULES = {
  '--apf-color-primary-rgb': '--apf-color-primary',
  '--apf-color-success-rgb': '--apf-color-success',
  '--apf-color-warning-rgb': '--apf-color-warning',
  '--apf-color-danger-rgb': '--apf-color-danger',
  '--apf-color-info-rgb': '--apf-color-info',
}

const TOKEN_DOCS = {
  '--apf-color-primary': '品牌主色 — 换肤必改项',
  '--apf-color-primary-rgb': '主色 RGB 通道 — 换肤时显式提供',
  '--apf-color-primary-hover': '品牌悬停色 — 设计值，不参与派生',
  '--apf-color-primary-light': '品牌浅色 — 设计值，不参与派生',
  '--apf-color-primary-lighter': '品牌更浅色/浅底 — 设计值，不参与派生',
  '--apf-color-primary-bg-light': '品牌浅底 — 跟随 primary-lighter',
}

/** @param {string} name */
function groupOf(name) {
  if (name.startsWith('--apf-font-') || name.startsWith('--apf-line-height-')) return 'font'
  if (name.startsWith('--apf-color-')) return 'color'
  if (name.startsWith('--apf-text-')) return 'text'
  if (name.startsWith('--apf-bg-')) return 'bg'
  if (name.startsWith('--apf-border-')) return 'border'
  if (
    name === '--apf-fill'
    || name.startsWith('--apf-fill-')
    || name === '--apf-mask'
    || name.startsWith('--apf-mask-')
    || name.startsWith('--apf-disabled-')
    || name.startsWith('--apf-scrollbar-')
  ) return 'fill'
  if (name.startsWith('--apf-input-border-') || name.startsWith('--apf-input-bg-')) return 'input'
  if (name.startsWith('--apf-shadow-') || name === '--apf-overlay-bg') return 'shadow'
  if (name.startsWith('--apf-radius-')) return 'radius'
  if (name.startsWith('--apf-space-')) return 'space'
  return 'size'
}

/** @param {string} name @param {string} value @param {string} group */
function typeOf(name, value, group) {
  if (group === 'color' || group === 'text' || group === 'bg' || group === 'border' || group === 'fill' || group === 'input') {
    return name.endsWith('-rgb') ? 'rgb-triplet' : 'color'
  }
  if (group === 'shadow') return 'shadow'
  if (name.startsWith('--apf-font-family-')) return 'font-family'
  if (name.startsWith('--apf-font-weight-')) return 'font-weight'
  if (name.startsWith('--apf-font-size-')) return 'font-size'
  if (name.startsWith('--apf-line-height-')) return 'line-height'
  if (['small', 'default', 'large'].includes(value)) return 'keyword'
  return 'length'
}

const tokens = rawTokens.map(({ name, default: value, section: tokenSection }) => ({
  name,
  group: groupOf(name),
  type: typeOf(name, value, groupOf(name)),
  default: value,
  aliases: aliasesByToken.get(name) ?? [],
  derived: MIX_RULES[name]
    ?? (RGB_RULES[name] ? { fn: 'rgb', of: RGB_RULES[name] } : null)
    ?? (value.match(/^var\((--apf-[\w-]+)\)$/)?.[1]
      ? { fn: 'alias', of: value.match(/^var\((--apf-[\w-]+)\)$/)[1] }
      : null),
  ...(TOKEN_DOCS[name]
    ? { doc: TOKEN_DOCS[name] }
    : tokenSection
      ? { doc: tokenSection.replace(/（[^）]*）/g, '').trim() }
      : {}),
  ...(name.endsWith('-rgb')
    ? { note: 'CSS 无法派生，需 buildThemeCss 或宿主显式提供' }
    : {}),
}))

if (tokens.length !== 163) {
  throw new Error(`期望 163 个 --apf-* token，实际 ${tokens.length}`)
}
if (new Set(tokens.map((token) => token.name)).size !== tokens.length) {
  throw new Error('tokens.css 存在重复的 --apf-* 默认声明')
}

const layerBAliases = [...aliasTarget].filter(([alias, direct]) => !alias.startsWith('--c-') && !alias.startsWith('--radius') && direct.startsWith('--apf-'))
const manifestAliases = new Set(tokens.flatMap((token) => token.aliases))
const missingLayerB = layerBAliases.map(([alias]) => alias).filter((alias) => !manifestAliases.has(alias))
if (missingLayerB.length) {
  throw new Error(`Layer B 别名未覆盖：${missingLayerB.join(', ')}`)
}

const unresolvedFormulas = tokens.filter(
  (token) => token.derived && !declaredNames.has(token.derived.of),
)
if (unresolvedFormulas.length) {
  throw new Error(`派生公式引用了未声明 token：${unresolvedFormulas.map((t) => `${t.name}→${t.derived.of}`).join(', ')}`)
}

const manifest = {
  schemaVersion: 1,
  coreRange: '>=1.24.0 <2.0.0',
  tokens,
}

mkdirSync(dirname(OUTPUT), { recursive: true })
writeFileSync(OUTPUT, `${JSON.stringify(manifest, null, 2)}\n`)

const derivedCount = tokens.filter((token) => token.derived).length
console.log(`[bootstrap-manifest] ${tokens.length} tokens · ${manifestAliases.size} aliases · ${derivedCount} derived → ${OUTPUT}`)
