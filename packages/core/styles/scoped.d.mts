export interface ScopedStyleOptions {
  root: string
  namespace?: string
  components?: readonly string[] | 'all'
  apform?: boolean | 'all'
}

export function elementStyleFiles(components: readonly string[] | 'all', resolveFrom?: NodeJS.Require): string[]
export function compileScopedStyles(options: ScopedStyleOptions, resolveFrom?: NodeJS.Require): { css: string; files: string[] }
export function apformScopedStyles(scopes: Readonly<Record<string, ScopedStyleOptions>>): {
  name: string
  configResolved(config: { root: string }): void
  resolveId(id: string): string | undefined
  load(this: { addWatchFile(file: string): void }, id: string): string | undefined
}
