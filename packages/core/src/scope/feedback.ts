import { computed, onBeforeUnmount, shallowRef } from 'vue'
import type { ApformScope } from './context'
import type { ConfirmOptions } from '../composables/useConfirm'

interface PendingConfirm {
  id: number
  message: string
  options: ConfirmOptions
  resolve(value: boolean): void
}

type MessageInput = Parameters<ApformScope['message']>[0]
type ScopedMessage = MessageInput & { id: number; repeat: number }

/** Keep deferred confirmations and message timers inside a provider. */
export function useScopedFeedback() {
  const confirmations = shallowRef<PendingConfirm[]>([])
  const messages = shallowRef<ScopedMessage[]>([])
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  const confirmation = computed(() => confirmations.value[0])
  let nextMessage = 0
  let nextConfirmation = 0
  let disposed = false

  function confirm(message: string, options: ConfirmOptions): Promise<boolean> {
    if (disposed) return Promise.resolve(false)
    return new Promise((resolve) => {
      confirmations.value = [...confirmations.value, { id: ++nextConfirmation, message, options, resolve }]
    })
  }

  function settle(id: number, value: boolean) {
    const [pending, ...remaining] = confirmations.value
    if (!pending || pending.id !== id) return
    confirmations.value = remaining
    pending.resolve(value)
  }

  function closeMessage(id: number) {
    const current = messages.value.find((message) => message.id === id)
    if (!current) return
    clearTimeout(timers.get(id))
    timers.delete(id)
    messages.value = messages.value.filter((message) => message.id !== id)
    current.onClose?.()
  }

  function message(input: MessageInput) {
    if (disposed) return
    const grouped = input.grouping && messages.value.find((item) => item.message === input.message)
    const id = grouped ? grouped.id : ++nextMessage
    const item = { ...input, id, repeat: grouped ? grouped.repeat + 1 : 1 }
    messages.value = grouped
      ? messages.value.map((current) => current.id === id ? item : current)
      : [...messages.value, item]
    clearTimeout(timers.get(id))
    const duration = input.duration ?? 3000
    if (duration > 0) timers.set(id, setTimeout(() => closeMessage(id), duration))
    else timers.delete(id)
  }

  onBeforeUnmount(() => {
    disposed = true
    for (const { resolve } of confirmations.value) resolve(false)
    confirmations.value = []
    for (const timeout of timers.values()) clearTimeout(timeout)
    timers.clear()
    messages.value = []
  })

  return { confirmation, confirm, settle, messages, message, closeMessage }
}
