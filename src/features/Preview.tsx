import { useEffect, useMemo, useState } from 'react'
import { catalog } from '../catalog/index.ts'
import { compose, layout } from '../design/compose.ts'
import { templateTokens } from '../design/tokens.ts'
import type { ViewName } from '../design/types.ts'
import { componentGaps, pageComponents } from '../domain/project.ts'
import { canonical } from '../domain/text.ts'
import type { Page } from '../domain/types.ts'
import { assetUrl } from '../infra/assets.ts'
import { pageExtras, pageTokens, removedSlots } from '../rules/evaluate.ts'
import { useWork } from '../app/store.ts'
import { focusElement, setUi, toggleIn, useUi } from '../app/ui.ts'

const query = (q: string) => (typeof matchMedia === 'undefined' ? null : matchMedia(q))
export function useWide(min = 640): boolean {
  const [wide, setWide] = useState(() => query(`(min-width:${min}px)`)?.matches ?? true)
  useEffect(() => {
    const m = query(`(min-width:${min}px)`)
    const on = () => setWide(m?.matches ?? true)
    m?.addEventListener('change', on)
    return () => m?.removeEventListener('change', on)
  }, [min])
  return wide
}

/** Pratinjau hasil pewarisan gaya. Aset statis dipakai selama desain belum berubah. */
export function Preview({ page }: { page: Page }) {
  const project = useWork((s) => s.project)
  const pref = useUi((s) => s.view)
  const open = useUi((s) => s.openComponents)
  const wideScreen = useWide()
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const view: ViewName = pref === 'auto' ? (wideScreen ? 'wide' : 'narrow') : pref
  const template = catalog.template(page.templateRef)
  const tokens = pageTokens(project, page)
  const removed = removedSlots(project, page)
  const extras = pageExtras(project, page)
  const key = canonical([page.templateRef, tokens, removed, extras, view])
  const art = useMemo(() => {
    if (!template) return null
    const own = templateTokens(template, catalog.profiles)
    try {
      const c = compose({ template, tokens: tokens ?? own, view, removed, extras })
      const plain = removed.length === 0 && extras.length === 0 && canonical(tokens ?? own) === canonical(own)
      // Nomor mengikuti susunan lebar pada kedua ukuran, sehingga satu nomor selalu berarti satu bagian.
      const numbers = new Map(layout({ template, view: 'wide', removed, extras }).slots.map((s) => [s.key, s.number]))
      const slots = c.slots.map((s) => ({ ...s, number: numbers.get(s.key) ?? s.number })).sort((a, b) => a.number - b.number)
      return { c, slots, plain }
    } catch { return null }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key merangkum semua masukan komposisi
  }, [key])
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!art || !template) return
    if (art.plain) { setUrl(assetUrl(`${template.id}-${view}`)); return }
    const u = URL.createObjectURL(new Blob([art.c.svg], { type: 'image/svg+xml' }))
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [art, template, view])
  useEffect(() => setFailed(false), [url])

  if (!template || !art) return <p className="error">Susunan gambar tidak dapat dihitung. Isian tetap dapat diubah.</p>
  const [, , W, H] = art.c.viewBox
  const bySlot = new Map(pageComponents(project, page.id).filter((c) => c.active).map((c) => [c.slotKey, c]))
  const pick = (id: string) => { toggleIn('openComponents', id, true); requestAnimationFrame(() => requestAnimationFrame(() => focusElement(`h-${id}`))) }
  return (
    <div className="preview">
      <div className="preview-bar" role="group" aria-label="Ukuran pratinjau">
        {([['wide', 'Layar lebar'], ['narrow', 'Ponsel']] as const).map(([v, l]) => <button key={v} type="button" className="tab" aria-pressed={view === v} onClick={() => setUi({ view: v })}>{l}</button>)}
        {!wideScreen && <button type="button" className="tab" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? 'Perkecil' : 'Perbesar'}</button>}
      </div>
      <div className={`frame ${view}${zoom ? ' zoomed' : ''}`} tabIndex={zoom ? 0 : undefined} role={zoom ? 'region' : undefined} aria-label={zoom ? 'Pratinjau diperbesar, dapat digulir' : undefined}>
        <div className="canvas">
          {failed
            ? <div className="asset-failed"><p>{template.composition} {template.mobile}</p><button type="button" className="button quiet" onClick={() => { setAttempt((n) => n + 1); setFailed(false) }}>Coba muat gambar lagi</button></div>
            : url && <img key={attempt} src={url} width={W} height={H} alt={`Pratinjau ${page.name || page.key}: ${template.name}. ${art.slots.map((s) => `${s.number}, ${bySlot.get(s.key)?.label ?? s.name}`).join('; ')}.`} onError={() => setFailed(true)} />}
          {!failed && (
            <svg className="marks" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              {art.slots.map((s) => {
                const c = bySlot.get(s.key)
                if (!c) return null
                const [x, y, w, h] = s.rect
                const on = open.includes(c.id)
                const r = view === 'wide' ? 24 : 13
                const cx = Math.max(x - r * 0.75, r + 2)
                const cy = Math.max(y + r * 0.5, r + 2)
                const done = componentGaps(project, c).length === 0
                return (
                  <g key={s.key} className={`mark${on ? ' on' : ''}${wideScreen ? ' live' : ''}`} data-slot={s.key} {...(wideScreen ? { onClick: () => pick(c.id) } : {})}>
                    <rect x={x} y={y} width={w} height={h} rx={8} />
                    <circle cx={cx} cy={cy} r={r} />
                    <text x={cx} y={cy} dy="0.35em" fontSize={r * (done ? 1.05 : 1.15)} textAnchor="middle">{done ? '✓' : s.number}</text>
                  </g>
                )
              })}
            </svg>
          )}
        </div>
      </div>
    </div>
  )
}
