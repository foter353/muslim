import { create } from 'zustand'

type Toast = { text: string; action?: { label: string; run: () => void }; id: number } | null
export const useToast = create<{ toast: Toast }>()(() => ({ toast: null }))
let timer: ReturnType<typeof setTimeout>
export function toast(text: string, action?: { label: string; run: () => void }, ms = 4500) {
  clearTimeout(timer)
  useToast.setState({ toast: { text, action, id: Date.now() } })
  timer = setTimeout(hideToast, ms)
}
export const hideToast = () => useToast.setState({ toast: null })
