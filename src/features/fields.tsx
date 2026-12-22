import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { codePoints } from '../domain/text.ts'

interface TextProps { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string | undefined; max?: number; rows?: number; required?: boolean; error?: string | undefined; placeholder?: string }

/** Isian teks. Teks yang terlalu panjang tetap disimpan dan ditandai, tidak dipotong. */
export function TextField({ id, label, value, onChange, hint, max, rows, required, error, placeholder }: TextProps) {
  const n = codePoints(value.trim())
  const over = max !== undefined && n > max
  const near = max !== undefined && n > max * 0.8
  const message = over ? `${n} dari ${max} karakter. Kurangi ${n - max} karakter.` : error
  const describe = [hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(' ') || undefined
  const common = { id, value, 'aria-describedby': describe, 'aria-invalid': message ? true : undefined, 'aria-required': required, placeholder, autoComplete: 'off' }
  return (
    <div className="field">
      <label htmlFor={id}>{label}{required === false && <span className="optional"> opsional</span>}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {rows ? <textarea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} /> : <input {...common} type="text" onChange={(e) => onChange(e.target.value)} />}
      {near && !over && <p className="count">{n} dari {max}</p>}
      {message && <p className="error" id={`${id}-error`}><span aria-hidden="true">▲ </span>{message}</p>}
    </div>
  )
}

interface SelectProps { id: string; label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (v: string) => void; hint?: string | undefined; empty?: string; error?: string | undefined }
export function SelectField({ id, label, value, options, onChange, hint, empty, error }: SelectProps) {
  const describe = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <select id={id} value={value} aria-describedby={describe} aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {error && <p className="error" id={`${id}-error`}><span aria-hidden="true">▲ </span>{error}</p>}
    </div>
  )
}

export function Check({ id, checked, onChange, children, hint }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: ReactNode; hint?: string }) {
  return (
    <div className="check-row">
      <input id={id} type="checkbox" checked={checked} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id}>{children}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  )
}

/** Dialog bawaan browser: fokus terjaga di dalam, Escape membatalkan, fokus kembali ke pemicu. */
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const d = ref.current
    const from = document.activeElement as HTMLElement | null
    if (d && !d.open) d.showModal()
    return () => { d?.close(); if (from?.isConnected) from.focus() }
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'dialog wide' : 'dialog'} aria-labelledby="judul-dialog" onCancel={(e) => { e.preventDefault(); close.current() }}>
      <h2 id="judul-dialog" tabIndex={-1}>{title}</h2>
      {children}
    </dialog>
  )
}
