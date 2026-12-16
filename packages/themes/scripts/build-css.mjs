#!/usr/bin/env node
/**
 * 编译 manifest + presets → dist/*.css / tokens.json。
 * 前置：vite build 已产出 dist/compile.js。
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileThemes } from '../dist/compile.js'

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(PACKAGE_ROOT, 'dist')

if (!existsSync(join(DIST, 'compile.js'))) {
  throw new Error('缺少 dist/compile.js，请先运行 vite build')
}

const manifest = JSON.parse(
  readFileSync(join(PACKAGE_ROOT, 'manifest/tokens.json'), 'utf8'),
)
const presets = readdirSync(join(PACKAGE_ROOT, 'presets'))
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) =>
    JSON.parse(readFileSync(join(PACKAGE_ROOT, 'presets', name), 'utf8')),
  )

const compiled = compileThemes({ manifest, presets })
mkdirSync(DIST, { recursive: true })

const outputs = {
  'derive.css': compiled.deriveCss,
  'light.css': compiled.lightCss,
  'dark.css': compiled.darkCss,
  'examples.css': compiled.examplesCss,
  'themes.css': compiled.themesCss,
  'tokens.json': compiled.tokensJson,
}

for (const [name, content] of Object.entries(outputs)) {
  writeFileSync(join(DIST, name), content)
}

console.log(
  `[themes/build-css] ${presets.length} presets → ${Object.keys(outputs).join(', ')}`,
)
