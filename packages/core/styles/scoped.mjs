import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

const require = createRequire(import.meta.url)
const library = fileURLToPath(new URL('../', import.meta.url))
const localOverlayStyles = `
  :scope[data-apform-scope] { position: relative; isolation: isolate; }
  :scope[data-apform-scope]:focus-within { z-index: 1; }
  :scope > [data-apform-content] { position: relative; z-index: 0; }
  :scope > [data-apform-content][data-apform-locked] { overflow: hidden; }
  :scope > [data-apform-overlays] { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
  :scope > [data-apform-overlays] > :not([data-apform-pass-through]) { pointer-events: auto; }
  :scope > [data-apform-overlays] > :is(.el-overlay, .el-image-viewer__wrapper, .el-message, .el-notification) {
    position: absolute;
  }
  :scope > [data-apform-overlays] .el-overlay-dialog { position: absolute; }
  :scope > [data-apform-overlays] .el-dialog { max-width: calc(100% - 1.5rem); }
  :scope > [data-apform-overlays] .el-dialog.is-fullscreen { max-width: 100%; }
`

/** Resolve the transitive CSS dependencies from the consumer's Element Plus. */
export function elementStyleFiles(components, resolveFrom = require) {
  const entry = dirname(resolveFrom.resolve('element-plus/package.json'))
  if (components === 'all') return [join(entry, 'theme-chalk/index.css')]
  const visited = new Set()
  const css = new Set()

  function visit(name) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`Invalid Element Plus style name: ${name}`)
    if (visited.has(name)) return
    visited.add(name)
    const manifest = join(entry, 'es/components', name, 'style/css.mjs')
    if (!existsSync(manifest)) throw new Error(`Element Plus has no style entry for ${name}`)
    const source = readFileSync(manifest, 'utf8')
    for (const [, specifier] of source.matchAll(/\bimport\s+["']([^"']+)["']/g)) {
      const dependency = /^\.\.\/\.\.\/([^/]+)\/style\/css\.mjs$/.exec(specifier)
      if (dependency) visit(dependency[1])
      else if (specifier.startsWith('element-plus/theme-chalk/')) css.add(join(entry, specifier.slice('element-plus/'.length)))
      else throw new Error(`Unrecognized Element Plus style dependency: ${specifier}`)
    }
  }

  visit('base')
  for (const name of components) visit(name)
  return [...css]
}

/** Compile scoped styles using the caller's installed peer version. */
export function compileScopedStyles(options, resolveFrom = require) {
  const { root, namespace = 'el', components = [], apform = true } = options
  const roots = selectorParser().astSync(root)
  if (!roots.nodes.length || roots.nodes.some((selector) => !selector.nodes.length)) throw new Error('A scope root selector is required')
  if (!/^[a-z][a-z0-9-]*$/.test(namespace)) throw new Error(`Invalid Element Plus namespace: ${namespace}`)

  const files = elementStyleFiles(components, resolveFrom)
  if (apform) files.push(
    join(library, 'src/tokens/tokens.css'),
    join(library, 'src/tokens/design-tokens.css'),
    ...(apform === 'all' ? [join(library, 'dist/apform-ui.css')] : []),
    join(library, 'styles/element-override.css'),
    join(library, 'dist/scoped.css'),
  )

  const parsed = postcss.parse(files.map((file) => readFileSync(file, 'utf8')).join('\n') + localOverlayStyles)
  const scoped = postcss.atRule({ name: 'scope', params: `(${roots}) to ([data-apform-scope])` })
  const result = postcss.root()
  const keyframes = new Map()
  parsed.walkAtRules((rule) => {
    if (rule.name === 'import' && /['"]\.\/tokens\.css['"]/.test(rule.params)) rule.remove()
    if (/keyframes$/.test(rule.name)) {
      const name = `apform-${namespace}-${rule.params}`
      keyframes.set(rule.params, name)
      rule.params = name
    }
  })

  const rename = (value) => value.replace(/^el-/, `${namespace}-`)
  const scopeSelectors = selectorParser((selectors) => {
    selectors.walkClasses((node) => { node.value = rename(node.value) })
    selectors.walkAttributes((node) => {
      if (node.attribute === 'class' && node.value?.startsWith('el-')) node.setValue(rename(node.value))
    })
    selectors.walkPseudos((node) => {
      if (node.value === ':root') node.replaceWith(selectorParser().astSync(':where(:scope)').first.first)
    })
  })
  parsed.walkRules((rule) => {
    if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return
    rule.selector = scopeSelectors.processSync(rule.selector)
  })
  parsed.walkDecls((declaration) => {
    declaration.prop = declaration.prop.replace(/^--el-/, `--${namespace}-`)
    declaration.value = declaration.value.replace(/\bvar\(\s*--el-/g, `var(--${namespace}-`)
    if (/^(?:-webkit-)?animation(?:-name)?$/.test(declaration.prop)) {
      declaration.value = declaration.value.replace(/[-\w]+/g, (token) => keyframes.get(token) ?? token)
    }
  })

  for (const node of [...parsed.nodes]) {
    if (node.type === 'atrule' && (/keyframes$/.test(node.name) || node.name === 'font-face')) result.append(node)
    else scoped.append(node)
  }
  result.append(scoped)
  return { css: result.toString(), files }
}

/** Expose one virtual CSS import per configured APForm scope. */
export function apformScopedStyles(scopes) {
  const prefix = 'virtual:apform/styles/'
  let resolveFrom = require
  return {
    name: 'apform-scoped-styles',
    configResolved(config) {
      resolveFrom = createRequire(join(config.root, 'package.json'))
    },
    resolveId(id) {
      if (id.startsWith(prefix) && id.endsWith('.css')) return `\0${id}`
    },
    load(id) {
      if (!id.startsWith(`\0${prefix}`)) return
      const name = id.slice(prefix.length + 1, -4)
      if (!Object.prototype.hasOwnProperty.call(scopes, name)) throw new Error(`Unknown APForm style scope: ${name}`)
      const { css, files } = compileScopedStyles(scopes[name], resolveFrom)
      for (const file of files) this.addWatchFile(file)
      return css
    },
  }
}
