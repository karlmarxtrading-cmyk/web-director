import { useMemo, useState } from 'react'
import { catalog } from '../catalog/index.ts'
import { pickTemplate } from '../design/pick.ts'
import type { TemplateDef } from '../design/types.ts'
import type { Page } from '../domain/types.ts'
import { asset, assetUrl } from '../infra/assets.ts'
import { DEVICE_LABEL, rankReason, rankTemplates, TASK_LABEL } from '../rules/rank.ts'
import { dispatch, useWork } from '../app/store.ts'
import { focusElement, setUi, toggleIn, useUi } from '../app/ui.ts'
import type { UiState } from '../app/ui.ts'
import { SelectField, TextField } from './fields.tsx'
import { Picture } from './Picture.tsx'
import { useWide } from './Preview.tsx'

function Card({ t, reason, wide, selected, onPick }: { t: TemplateDef; reason: string; wide: boolean; selected: boolean; onPick: () => void }) {
  const [failed, setFailed] = useState(0)
  const [asText, setAsText] = useState(false)
  const broken = useWork((s) => s.brokenAssets.includes(t.id))
  const a = asset(`${t.id}-${wide ? 'wide' : 'narrow'}`)
  const failing = failed % 2 === 1
  return (
    <li className={`design${selected ? ' selected' : ''}`}>
      <div className={`design-art ${wide ? 'wide' : 'narrow'}`}>
        {failing || broken
          ? <div className="asset-failed"><p>Gambar {t.name} gagal dimuat.</p><button type="button" className="button quiet" onClick={() => setFailed(failed + 1)}>Coba lagi</button></div>
          : <img src={failed ? `${assetUrl(a.id)}?coba=${failed}` : assetUrl(a.id)} width={a.width} height={a.height} loading="lazy" decoding="async" alt="" onError={() => setFailed(failed + 1)} />}
      </div>
      <h4>{t.name}</h4>
      <p>{t.fits} · {t.tradeoff}</p>
      {reason && <p className="reason">{reason}</p>}
      <details className="more" onToggle={(e) => setAsText(e.currentTarget.open)}><summary>Baca susunannya</summary><p>{t.composition}</p><p>{t.mobile}</p><ul>{t.slots.map((s) => <li key={s.key}>{s.name}{s.optional ? ' (opsional)' : ''}</li>)}</ul></details>
      <button type="button" className="button" disabled={broken || (failing && !asText)} aria-pressed={selected} onClick={onPick}>{selected ? <><span aria-hidden="true">✓ </span>Dipilih<span className="sr">, desain {t.name}</span></> : <>Pilih desain{' '}<span className="sr">{t.name}</span></>}</button>
      {failing && !asText && <p className="hint">Buka “Baca susunannya” untuk memilih lewat uraian teks.</p>}
    </li>
  )
}

export function Gallery({ page, onPick, current }: { page: Page; onPick?: (t: TemplateDef) => void; current?: string }) {
  const constraints = useWork((s) => s.project.targetConstraints)
  const profile = useWork((s) => s.project.profile)
  const g = useUi((s) => s.gallery)
  const wide = useWide()
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState('')
  const set = (patch: Partial<UiState['gallery']>) => setUi({ gallery: { ...g, ...patch } })
  const ranked = useMemo(() => {
    const list = catalog.templates.filter((t) => (!g.task || t.task === g.task) && (!g.density || t.density === g.density) && (!g.device || t.device.includes(g.device)) && (!g.profile || t.profile === g.profile) && (!query || `${t.id} ${t.name} ${t.fits} ${TASK_LABEL[t.task]}`.toLowerCase().includes(query.trim().toLowerCase())))
    return rankTemplates({ task: page.task ?? constraints.task, density: constraints.density, device: constraints.device, profile: profile?.id ?? null }, list)
  }, [g, query, page.task, constraints, profile])
  const pick = (t: TemplateDef) => {
    if (onPick) { setChosen(t.id); onPick(t); return }
    if (dispatch(pickTemplate(page.id, t, g.optional), { checkpoint: `Sebelum memilih desain ${page.key}` })) return
    toggleIn('openPages', page.id, true)
    requestAnimationFrame(() => requestAnimationFrame(() => focusElement(`h-${page.id}`)))
  }
  return (
    <div className="gallery" id={`f-${page.id}-template`} tabIndex={-1}>
      <h3>{onPick ? 'Pilih desain pengganti' : `Pilih desain untuk ${page.name || page.key}`}</h3>
      <div className="filters">
        <TextField id={`cari-${page.id}`} label="Cari desain" value={query} onChange={setQuery} />
        <SelectField id={`g-task-${page.id}`} label="Tugas" value={g.task} empty="Semua tugas" options={Object.entries(TASK_LABEL)} onChange={(v) => set({ task: v as typeof g.task })} />
        <SelectField id={`g-density-${page.id}`} label="Kepadatan" value={g.density} empty="Semua" options={[['lapang', 'Lapang'], ['sedang', 'Sedang'], ['padat', 'Padat']]} onChange={(v) => set({ density: v as typeof g.density })} />
        <SelectField id={`g-device-${page.id}`} label="Perangkat" value={g.device} empty="Semua" options={Object.entries(DEVICE_LABEL)} onChange={(v) => set({ device: v as typeof g.device })} />
        <SelectField id={`g-profile-${page.id}`} label="Gaya" value={g.profile} empty="Semua gaya" options={catalog.profiles.map((p) => [p.id, p.name] as const)} onChange={(v) => set({ profile: v as typeof g.profile })} />
      </div>
      {!onPick && (
        <fieldset className="plain optional-choice"><legend>Area yang langsung dipakai</legend>
          <label><input type="radio" name={`opsi-${page.id}`} checked={g.optional === 'all'} onChange={() => set({ optional: 'all' })} /> Semua area seperti gambar</label>
          <label><input type="radio" name={`opsi-${page.id}`} checked={g.optional === 'core'} onChange={() => set({ optional: 'core' })} /> Area inti saja</label>
        </fieldset>
      )}
      <p className="hint" role="status">{ranked.length} desain</p>
      {ranked.length === 0
        ? <div className="empty"><Picture id="state-empty-filter" /><p>Tidak ada desain yang cocok dengan saringan ini.</p><button type="button" className="button quiet" onClick={() => { set({ task: '', density: '', device: '', profile: '' }); setQuery('') }}>Tampilkan semua desain</button></div>
        : <ul className="designs">{ranked.map((r) => <Card key={r.template.id} t={r.template} reason={rankReason(r)} wide={wide} selected={(chosen || current) === r.template.id} onPick={() => pick(r.template)} />)}</ul>}
    </div>
  )
}
