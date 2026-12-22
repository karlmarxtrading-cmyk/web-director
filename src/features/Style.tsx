import { useState } from 'react'
import { catalog } from '../catalog/index.ts'
import { tokenLabel } from '../compiler/compile.ts'
import { failingPairs, isHex, templateTokens } from '../design/tokens.ts'
import type { Tokens } from '../design/types.ts'
import type { Page } from '../domain/types.ts'
import { dispatch, useWork } from '../app/store.ts'
import { SelectField, TextField } from './fields.tsx'

const COLORS: (keyof Tokens)[] = ['canvas', 'surface', 'ink', 'muted', 'line', 'primary', 'onPrimary', 'accent', 'onAccent']
const RANGE: Partial<Record<keyof Tokens, [number, number]>> = { bodySize: [12, 28], headSize: [16, 120], notationSize: [12, 64], space: [2, 96], radius: [0, 48], maxWidth: [320, 1920], motionMs: [0, 1000] }

/** Nilai yang belum sah tetap di kolom sampai benar, supaya model hanya memuat token yang dapat digambar. */
function TokenInput({ id, k, value, onCommit }: { id: string; k: keyof Tokens; value: Tokens[keyof Tokens]; onCommit: (v: string | number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? String(value)
  const range = RANGE[k]
  const n = Number(text)
  const ok = range ? text.trim() !== '' && Number.isFinite(n) && n >= range[0] && n <= range[1] : isHex(text)
  return (
    <TextField id={id} label={tokenLabel(k)} value={text} error={ok ? undefined : range ? `Isi angka ${range[0]} sampai ${range[1]}.` : 'Isi warna seperti #3034C9.'} onChange={(v) => {
      const m = Number(v)
      const valid = range ? v.trim() !== '' && Number.isFinite(m) && m >= range[0] && m <= range[1] : isHex(v)
      setDraft(valid ? null : v)
      if (valid) onCommit(range ? m : v.toUpperCase())
    }} />
  )
}

export function TokenFields({ prefix, tokens, onChange }: { prefix: string; tokens: Tokens; onChange: (patch: Partial<Tokens>, typed: string) => void }) {
  return (
    <div className="token-grid">
      {[...COLORS, ...(Object.keys(RANGE) as (keyof Tokens)[])].map((k) => <TokenInput key={k} id={`${prefix}-${k}`} k={k} value={tokens[k]} onCommit={(v) => onChange({ [k]: v }, k)} />)}
      <SelectField id={`${prefix}-elevation`} label={tokenLabel('elevation')} value={tokens.elevation} options={[['none', 'Tanpa bayangan'], ['tipis', 'Tipis'], ['sedang', 'Sedang']]} onChange={(v) => onChange({ elevation: v as Tokens['elevation'] }, 'elevation')} />
      <SelectField id={`${prefix}-bg`} label={tokenLabel('textBackground')} value={tokens.textBackground} options={[['solid', 'Polos'], ['image', 'Di atas gambar']]} onChange={(v) => onChange({ textBackground: v as Tokens['textBackground'] }, 'bg')} />
    </div>
  )
}

const Swatches = ({ t }: { t: Tokens }) => (
  <svg className="swatches" viewBox="0 0 120 20" width="120" height="20" aria-hidden="true">
    {([t.canvas, t.surface, t.ink, t.primary, t.accent, t.line]).map((c, i) => <rect key={i} x={i * 20} width="20" height="20" fill={c} stroke="#17171B" strokeWidth="0.5" />)}
  </svg>
)

/** Pilihan arah visual proyek. Tidak pernah dipilih otomatis. */
export function StylePicker() {
  const project = useWork((s) => s.project)
  const [again, setAgain] = useState(false)
  const first = project.pageOrder.map((id) => project.pages[id]).find((p) => p?.templateRef)
  const template = catalog.template(first?.templateRef ?? null)
  if (!template) return null
  const p = project.profile
  const set = (id: Parameters<typeof catalog.profile>[0], tokens: Tokens, source: string) => { dispatch({ op: 'profile/set', profile: { id, tokens, source } }); setAgain(false) }
  const own = templateTokens(template, catalog.profiles)
  return (
    <section className="style-picker" aria-labelledby="judul-gaya">
      <h3 id="judul-gaya" tabIndex={-1}>Arah visual proyek</h3>
      {p && !again ? (
        <>
          <p><strong>{catalog.profile(p.id).name}.</strong> {p.source}. Semua halaman mengikuti gaya ini. <Swatches t={p.tokens} /></p>
          <button type="button" className="button quiet" onClick={() => setAgain(true)}>Ganti arah visual</button>
          <details className="more"><summary>Sesuaikan warna dan ukuran</summary>
            {failingPairs(p.tokens).map((f) => <p key={f.label} className="error"><span aria-hidden="true">▲ </span>{f.label}: {f.ratio.toFixed(2)}:1, minimal 4,5:1.</p>)}
            <TokenFields prefix="gaya" tokens={p.tokens} onChange={(patch, typed) => dispatch({ op: 'profile/set', profile: { ...p, source: p.source.endsWith('disesuaikan pemilik') ? p.source : `${p.source}, disesuaikan pemilik`, tokens: { ...p.tokens, ...patch } } }, { group: `profil.${typed}` })} />
          </details>
        </>
      ) : (
        <ul className="styles">
          <li><button type="button" className="style-option" onClick={() => set(template.profile, own, `Mengikuti contoh ${template.name}`)}><strong>Ikuti gaya contoh</strong><Swatches t={own} /><span>Menyalin warna, huruf dan jarak dari {template.name}.</span></button></li>
          {catalog.profiles.map((x) => <li key={x.id}><button type="button" className="style-option" aria-pressed={p?.id === x.id} onClick={() => set(x.id, x.tokens, `Profil ${x.name}`)}><strong>{x.name}</strong><Swatches t={x.tokens} /><span>{x.principle}</span></button></li>)}
        </ul>
      )}
    </section>
  )
}

/** Pengecualian gaya satu halaman, selalu beserta alasan. */
export function PageStyle({ page }: { page: Page }) {
  const profile = useWork((s) => s.project.profile)
  const template = catalog.template(page.templateRef)
  if (!profile || !template) return null
  const o = page.tokenOverrides
  const save = (tokens: Partial<Tokens>, reason: string, typed?: string) => {
    const diff = Object.fromEntries(Object.entries(tokens).filter(([k, v]) => profile.tokens[k as keyof Tokens] !== v)) as Partial<Tokens>
    dispatch({ op: 'page/update', pageId: page.id, patch: { tokenOverrides: Object.keys(diff).length || typed === 'reason' ? { tokens: diff, reason } : null } }, typed ? { group: `${page.id}.gaya.${typed}` } : {})
  }
  return (
    <details className="more" id={`f-${page.id}-tokens`}>
      <summary>Gaya halaman ini</summary>
      {!o ? <><p>Mengikuti gaya proyek.</p><button type="button" className="button quiet" onClick={() => save(templateTokens(template, catalog.profiles), '')}>Pakai gaya asli {template.name}</button></>
        : <>
          <p>Diganti: {Object.keys(o.tokens).map((k) => tokenLabel(k as keyof Tokens)).join(', ') || 'belum ada'}.</p>
          <TextField id={`f-${page.id}-tokenReason`} label="Alasan pengecualian" value={o.reason} max={1000} required onChange={(reason) => save(o.tokens, reason, 'reason')} />
          <button type="button" className="button quiet" onClick={() => dispatch({ op: 'page/update', pageId: page.id, patch: { tokenOverrides: null } })}>Ikuti gaya proyek</button>
          <TokenFields prefix={`gaya-${page.id}`} tokens={{ ...profile.tokens, ...o.tokens }} onChange={(patch, typed) => save({ ...o.tokens, ...patch }, o.reason, typed)} />
        </>}
    </details>
  )
}
