#!/usr/bin/env node
/** Verify clean Vue consumers using the packed artifacts or exact npm versions. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const core = join(root, 'packages/core')
const themes = join(root, 'packages/themes')
const coreVersion = JSON.parse(readFileSync(join(core, 'package.json'))).version
const themesVersion = JSON.parse(readFileSync(join(themes, 'package.json'))).version
const fromRegistry = process.argv.includes('--registry')
const browser = process.argv.includes('--browser')

function run(cmd, args, cwd, stdio = 'inherit') {
  const result = spawnSync(cmd, args, { cwd, stdio, encoding: 'utf8' })
  if (result.status !== 0) {
    if (result.stdout) console.error(result.stdout)
    if (result.stderr) console.error(result.stderr)
    throw new Error(`${cmd} ${args.join(' ')} failed (${result.status})`, { cause: result.error })
  }
  return result.stdout
}

function pack(path, temp) {
  const json = run('npm', ['pack', '--json', '--pack-destination', temp], path, 'pipe')
  const [tarball] = JSON.parse(json)
  assert(tarball.files.some(({ path }) => path === 'LICENSE'), 'Package is missing LICENSE')
  return `file:${join(temp, tarball.filename)}`
}

async function verifyConsumer(temp, elementVersion, packages) {
  const dir = join(temp, `ep-${elementVersion}`)
  cpSync(join(root, 'examples/scoped-consumer'), dir, { recursive: true })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: 'apform-test-consumer',
    private: true,
    type: 'module',
    dependencies: {
      ...packages,
      vue: '^3.5.13',
      'element-plus': elementVersion,
    },
    devDependencies: {
      vite: '6.4.3',
      '@vitejs/plugin-vue': '5.2.4',
      typescript: '5.7.3',
      'vue-tsc': '2.2.12',
    },
  }, null, 2))
  run('npm', ['install', '--include=dev', '--strict-peer-deps', '--no-fund', '--no-audit', '--no-package-lock', '--registry=https://registry.npmjs.org/'], dir)
  run('npm', ['ls', 'vue', 'element-plus', '@apform-ui/core', '@apform-ui/themes'], dir)
  run('node', ['compat.mjs', coreVersion, themesVersion], dir)
  const requireFrom = createRequire(join(dir, 'package.json'))
  run('node', [requireFrom.resolve('vue-tsc/bin/vue-tsc.js'), '--noEmit'], dir)
  const viteDir = dirname(requireFrom.resolve('vite/package.json'))
  for (const mode of ['button', 'dialog']) {
    run('node', [join(viteDir, 'bin/vite.js'), 'build', '--mode', mode], dir)
  }
  run('node', [join(viteDir, 'bin/vite.js'), 'build'], dir)
  if (browser) {
    const { preview } = await import(pathToFileURL(join(viteDir, 'dist/node/index.js')))
    const server = await preview({ root: dir, preview: { host: '127.0.0.1', port: 0 } })
    try {
      const { verifyInBrowser } = await import('./verify-scoped-browser.mjs')
      await verifyInBrowser(`http://127.0.0.1:${server.httpServer.address().port}`)
    } finally {
      await new Promise((resolve) => server.httpServer.close(resolve))
    }
  }
}

const temp = mkdtempSync(join(tmpdir(), 'apform-consumer-'))
try {
  if (!fromRegistry) {
    if (!existsSync(join(core, 'dist/scoped.d.ts'))) run('pnpm', ['build:core'], root)
    if (!existsSync(join(themes, 'dist/index.js'))) run('pnpm', ['build:themes'], root)
  }
  const packages = {
    '@apform-ui/core': fromRegistry ? coreVersion : pack(core, temp),
    '@apform-ui/themes': fromRegistry ? themesVersion : pack(themes, temp),
  }
  for (const version of ['2.14.2', '2.14.10']) await verifyConsumer(temp, version, packages)
  console.log(`Verified core ${coreVersion} and themes ${themesVersion} from ${fromRegistry ? 'npm registry' : 'tarballs'}`)
} finally {
  if (process.env.APFORM_KEEP_CONSUMERS === '1') console.log(`Consumer paths: ${temp}`)
  else rmSync(temp, { recursive: true, force: true })
}
