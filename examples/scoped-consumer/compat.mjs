import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as upstream from 'element-plus'
import * as element from '@apform-ui/core/element'
import * as upstreamIcons from '@element-plus/icons-vue'
import * as icons from '@apform-ui/core/icons'
import { zhCN, zhTW, en } from '@apform-ui/core/locale'
import english from '@apform-ui/core/locale/en'
import french from '@apform-ui/core/locale/fr'
import { EP_SUPPORTED_VERSIONS, AppDialog } from '@apform-ui/core/scoped'
import { apformOptionalPeers } from '@apform-ui/core/vite'
import { compileScopedStyles, elementStyleFiles } from '@apform-ui/core/styles/scoped'
import { createThemePlugin } from '@apform-ui/themes'

const require = createRequire(import.meta.url)
const { default: installer, ...named } = upstream
const { ElementPlus, ...exported } = element
assert.equal(ElementPlus, installer)
assert.deepEqual(Object.keys(exported).sort(), Object.keys(named).sort())
for (const key of Object.keys(named)) assert.equal(exported[key], named[key], key)
for (const key of Object.keys(upstreamIcons)) assert.equal(icons[key], upstreamIcons[key], key)
assert.deepEqual([zhCN.name, zhTW.name, en.name], ['zh-cn', 'zh-tw', 'en'])
assert.equal(en, english)
assert.equal(french.name, 'fr')
assert(EP_SUPPORTED_VERSIONS.includes(upstream.version))
assert.equal(typeof AppDialog, 'object')
assert.equal(typeof apformOptionalPeers, 'function')
assert.equal(typeof createThemePlugin, 'function')

const installedCore = require.resolve('@apform-ui/core/package.json')
assert.equal(require(installedCore).version, process.argv[2])
const installedThemes = join(dirname(fileURLToPath(import.meta.resolve('@apform-ui/themes'))), '../package.json')
assert.equal(require(installedThemes).version, process.argv[3])
for (const entry of ['apform-ui', 'scoped', 'chat', 'bpmn', 'chart']) {
  assert(existsSync(join(dirname(installedCore), 'dist', `${entry}.js`)), entry)
}
for (const name of ['echarts', 'xlsx', 'pdfjs-dist', 'vue-virtual-scroller', '@vue-flow/core']) {
  assert.throws(() => require.resolve(name), { code: 'MODULE_NOT_FOUND' })
}

const ep = dirname(require.resolve('element-plus/package.json'))
const entries = readdirSync(join(ep, 'es/components'))
  .filter((name) => existsSync(join(ep, 'es/components', name, 'style/css.mjs')))
const individual = elementStyleFiles(entries)
assert.deepEqual(elementStyleFiles(['button']).map((file) => basename(file)), ['base.css', 'el-button.css'])
const full = compileScopedStyles({ root: '.catalog', namespace: 'catalog-el', components: 'all', apform: 'all' })
assert(full.css.includes('@scope (.catalog)'))
assert(full.css.includes('.catalog-el-dialog'))
assert(full.css.includes('--catalog-el-color-primary'))
console.log(`Element Plus ${upstream.version}: ${Object.keys(named).length} identical named exports, ${Object.keys(icons).length} icons, ${entries.length} style entries (${individual.length} distinct files)`)
