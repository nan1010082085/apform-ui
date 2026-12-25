import { hasInjectionContext, inject, onBeforeUnmount, watch, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue'
import type { MessageOptions } from 'element-plus'
import type { ConfirmOptions } from '../composables/useConfirm'

export type ApformLanguage = 'zh-CN' | 'zh-TW' | 'en'
export type ApformTranslate = (key: string, values: Readonly<Record<string, string | number>>) => string | undefined
export type DialogActions = 'confirm-cancel' | 'close' | 'none'

export interface ApformScope {
  readonly idPrefix: number
  readonly overlayTarget: Readonly<ShallowRef<HTMLElement | null>>
  readonly dialogActions: ComputedRef<DialogActions>
  text(key: string, values?: Readonly<Record<string, string | number>>): string
  lockScroll(): () => void
  confirm(message: string, options: ConfirmOptions): Promise<boolean>
  message(options: Partial<MessageOptions> & { message: string }): void
}

export const scopeKey: InjectionKey<ApformScope> = Symbol.for('@apform-ui/scope/v1')

/** Read the nearest APForm scope when called from setup. */
export function useApformScope(): ApformScope | undefined {
  return hasInjectionContext() ? inject(scopeKey, undefined) : undefined
}

/** Lock the nearest provider's content while an overlay is visible. */
export function useApformScrollLock(visible: () => boolean) {
  const scope = useApformScope()
  if (!scope) return
  let release: (() => void) | undefined
  watch(visible, (open) => {
    if (open) release = scope.lockScroll()
    else {
      release?.()
      release = undefined
    }
  }, { immediate: true })
  onBeforeUnmount(() => release?.())
}
