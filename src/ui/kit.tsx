import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { haptic } from '../lib/feedback'
import { useT } from '../lib/i18n'
import { back } from '../lib/router'
import { Icon, type IconName } from './Icon'

/** Текущее время; перерисовывает компонент каждую секунду */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function IconButton({ icon, label, onClick, active, fill, className = '' }: { icon: IconName; label: string; onClick: () => void; active?: boolean; fill?: boolean; className?: string }) {
  return (
    <button className={`icon-btn ${active ? 'on' : ''} ${className}`} aria-label={label} title={label} aria-pressed={active} onClick={() => { haptic(); onClick() }}>
      <Icon name={icon} fill={fill} size={22} />
    </button>
  )
}

export function Header({ title, parent, children }: { title: string; parent?: string; children?: ReactNode }) {
  const t = useT()
  return (
    <header className={parent ? 'head sub' : 'head'}>
      {parent && <IconButton icon="left" label={t('back')} onClick={() => back(parent)} />}
      <h1>{title}</h1>
      {children}
    </header>
  )
}

export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  const id = useId()
  return (
    <div className="segments" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} role="radio" aria-checked={v === value} onClick={() => { haptic(); onChange(v) }}>
          {v === value && <motion.i layoutId={id} transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  )
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="row" role="switch" aria-checked={value} onClick={() => { haptic(); onChange(!value) }}>
      <span className="row-main">{label}{hint && <small>{hint}</small>}</span>
      <i className="switch" />
    </button>
  )
}

export function Row({ label, value, hint, icon, onClick }: { label: string; value?: ReactNode; hint?: string; icon?: IconName; onClick?: () => void }) {
  const body = (
    <>
      {icon && <Icon name={icon} size={22} />}
      <span className="row-main">{label}{hint && <small>{hint}</small>}</span>
      {value !== undefined && <span className="row-value">{value}</span>}
      {onClick && <Icon name="right" size={18} />}
    </>
  )
  return onClick ? <button className="row" onClick={onClick}>{body}</button> : <div className="row">{body}</div>
}

export function Sheet({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const t = useT()
  const drag = useDragControls()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const items = box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a')
      const [first, last] = [items[0], items[items.length - 1]]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); before?.focus({ preventScroll: true }) }
  }, [open])
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="sheet-layer">
          <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={box} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-label={title}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 360, damping: 38 }}
            drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose() }}>
            <div className="sheet-head" onPointerDown={(e) => { if (!(e.target as Element).closest('button')) drag.start(e) }}>
              <i className="grip" />
              <h2>{title}</h2>
              <IconButton icon="close" label={t('close')} onClick={onClose} />
            </div>
            <div className="sheet-body">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.getElementById('sheets')!,
  )
}

export type Option<T> = { value: T; label: string; hint?: string }
export function Options<T extends string | number>({ value, options, onChange, label }: { value: T; options: Option<T>[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="group" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} className="row" role="radio" aria-checked={o.value === value} onClick={() => { haptic(); onChange(o.value) }}>
          <span className="row-main">{o.label}{o.hint && <small>{o.hint}</small>}</span>
          {o.value === value && <Icon name="check" size={20} />}
        </button>
      ))}
    </div>
  )
}

/** Строка настроек, которая открывает список вариантов */
export function Pick<T extends string | number>({ label, value, options, onChange, hint }: { label: string; value: T; options: Option<T>[]; onChange: (v: T) => void; hint?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Row label={label} value={options.find((o) => o.value === value)?.label} onClick={() => setOpen(true)} />
      <Sheet title={label} open={open} onClose={() => setOpen(false)}>
        {hint && <p className="note">{hint}</p>}
        <Options label={label} value={value} options={options} onChange={(v) => { onChange(v); setOpen(false) }} />
      </Sheet>
    </>
  )
}

export function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="row slider">
      <span className="row-main">{label}</span><span className="row-value">{value}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} style={{ '--at': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />
    </label>
  )
}
