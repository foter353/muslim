import { AnimatePresence, motion } from 'motion/react'
import { hideToast, useToast } from '../lib/toast'

export function Toast() {
  const toast = useToast((s) => s.toast)
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id} className="toast" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} onClick={hideToast}>
            <span>{toast.text}</span>
            {toast.action && <button onClick={toast.action.run}>{toast.action.label}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
