import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const upstream = join(dirname(require.resolve('element-plus/package.json')), 'es/locale/lang')
const output = fileURLToPath(new URL('../dist/locales/', import.meta.url))
mkdirSync(output, { recursive: true })

for (const entry of readdirSync(upstream)) {
  if (!entry.endsWith('.d.ts')) continue
  const locale = entry.slice(0, -5)
  const source = `element-plus/es/locale/lang/${locale}`
  writeFileSync(join(output, entry), `export { default } from '${source}'\n`)
  writeFileSync(join(output, `${locale}.js`), `export { default } from '${source}.mjs'\n`)
}
