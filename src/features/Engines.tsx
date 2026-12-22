import { useMemo, useState } from 'react'
import { catalog, CUSTOM_ENGINE, searchEngines } from '../catalog/index.ts'
import type { EngineDef } from '../catalog/types.ts'
import { ACTION_KINDS } from '../domain/kinds.ts'
import { activeActions } from '../domain/project.ts'
import { LIMITS } from '../domain/types.ts'
import type { Capability, DataSource, Finding } from '../domain/types.ts'
import { recommendations } from '../rules/evaluate.ts'
import { activeCapabilities, alternatives, engineOf, fieldsOf, missingFields, needsNetwork, OFFLINE_BEHAVIOR, offlineExceptions } from '../rules/resolver.ts'
import { dispatch, useWork } from '../app/store.ts'
import { fieldId, focusElement, goTo, setUi, toggleIn, useUi } from '../app/ui.ts'
import type { EngineFilter } from '../app/ui.ts'
import { Check, SelectField, TextField } from './fields.tsx'
import { Picture } from './Picture.tsx'
import { Limits } from './Purpose.tsx'

function OfflineExceptions({ c }: { c: Capability }) {
  const project = useWork((s) => s.project)
  const list = offlineExceptions(c)
  const others = activeCapabilities(project).filter((x) => x.id !== c.id && (needsNetwork(x) || list.includes(x.key)))
  const set = (config: Record<string, string>, typed?: string) => dispatch({ op: 'capability/update', capabilityId: c.id, patch: { config } }, typed ? { group: `${c.id}.${typed}` } : {})
  return (
    <fieldset className="plain" id={fieldId(c.id, 'config.exceptions')} tabIndex={-1}><legend>Yang boleh memerlukan jaringan</legend>
      {others.length === 0 && <p className="hint">Belum ada kemampuan terpilih yang memerlukan jaringan.</p>}
      {others.map((x) => (
        <div key={x.id}>
          <Check id={fieldId(c.id, `ex-${x.key}`)} checked={list.includes(x.key)} onChange={(on) => set({ exceptions: (on ? [...list, x.key] : list.filter((k) => k !== x.key)).sort().join(',') })}>{x.name}</Check>
          {list.includes(x.key) && <SelectField id={fieldId(c.id, `config.offline.${x.key}`)} label={`${x.name} saat jaringan putus`} value={c.config[`offline.${x.key}`] ?? ''} empty="Pilih perilaku" options={Object.entries(OFFLINE_BEHAVIOR)} onChange={(v) => set({ [`offline.${x.key}`]: v })} />}
        </div>
      ))}
      <TextField id={fieldId(c.id, 'config.offlineMessage')} label="Pesan saat jaringan putus" value={c.config['offlineMessage'] ?? ''} max={LIMITS.free} onChange={(v) => set({ offlineMessage: v }, 'offlineMessage')} />
    </fieldset>
  )
}

function Scope({ c }: { c: Capability }) {
  const project = useWork((s) => s.project)
  const actions = activeActions(project)
  const seen = new Set<string>()
  const list = actions.filter((x) => !seen.has(x.action.id) && seen.add(x.action.id))
  const set = (patch: Partial<Pick<Capability, 'scope' | 'globalReason'>>, typed?: string) => dispatch({ op: 'capability/update', capabilityId: c.id, patch }, typed ? { group: `${c.id}.${typed}` } : {})
  return (
    <fieldset className="plain" id={fieldId(c.id, 'scope')} tabIndex={-1}><legend>Dipakai untuk apa?</legend>
      <label className="radio"><input type="radio" name={`cakupan-${c.id}`} checked={c.scope === 'actions'} onChange={() => set({ scope: 'actions' })} /> Tindakan tertentu</label>
      <label className="radio"><input type="radio" name={`cakupan-${c.id}`} checked={c.scope === 'global'} onChange={() => set({ scope: 'global' })} /> Seluruh aplikasi</label>
      {c.scope === 'global' ? <TextField id={fieldId(c.id, 'globalReason')} label="Alasan berlaku untuk seluruh aplikasi" value={c.globalReason} max={LIMITS.free} required onChange={(globalReason) => set({ globalReason }, 'globalReason')} />
        : list.length === 0 ? <p className="hint">Belum ada tindakan pada halamanmu.</p>
          : <ul className="bindings">{list.map(({ action: a, component, pageId }) => (
            <li key={a.id}>
              <Check id={fieldId(c.id, `bind-${a.id}`)} checked={c.bindings.includes(a.id)} onChange={(linked) => dispatch({ op: 'capability/link', capabilityId: c.id, actionId: a.id, linked })}>{a.label || ACTION_KINDS[a.kind].name}<span className="where"> · {project.pages[pageId]?.name}, {component.label}</span></Check>
              {c.bindings.includes(a.id) && <button type="button" className="text-button" onClick={() => goTo(project, a.id, 'label')}>Lihat tindakan<span className="sr"> {a.label}</span></button>}
            </li>))}</ul>}
    </fieldset>
  )
}

function Config({ c }: { c: Capability }) {
  const showErrors = useUi((s) => s.problems === 'engines')
  const missing = new Set(missingFields(c).map((f) => f.key))
  const set = (k: string, v: string, typed: boolean) => dispatch({ op: 'capability/update', capabilityId: c.id, patch: { config: { [k]: v } } }, typed ? { group: `${c.id}.${k}` } : {})
  return (
    <div className="config">
      {c.engineRef === 'X' && <TextField id={fieldId(c.id, 'name')} label="Nama kemampuan" value={c.name} max={LIMITS.free} required onChange={(name) => dispatch({ op: 'capability/update', capabilityId: c.id, patch: { name } }, { group: `${c.id}.name` })} />}
      {fieldsOf(c).map((f) => f.options
        ? <SelectField key={f.key} id={fieldId(c.id, `config.${f.key}`)} label={f.label} value={c.config[f.key] ?? ''} empty="Pilih satu" options={f.options} error={showErrors && missing.has(f.key) ? 'Pilih satu.' : undefined} onChange={(v) => set(f.key, v, false)} />
        : <TextField key={f.key} id={fieldId(c.id, `config.${f.key}`)} label={f.label} hint={f.hint} value={c.config[f.key] ?? ''} max={LIMITS.free} required error={showErrors && missing.has(f.key) ? 'Isi bagian ini.' : undefined} onChange={(v) => set(f.key, v, true)} />)}
      {c.engineRef === 'E18' && c.config['mode'] === 'partial' && <OfflineExceptions c={c} />}
      <Scope c={c} />
    </div>
  )
}

const needText = (e: EngineDef): string => e.depends.length === 0 ? 'Tidak memerlukan kemampuan lain.' : e.depends.map((d) => `${d.reason} ${alternatives(d.need).map((alt) => alt.map((l) => catalog.engine(l.requires)?.name).join(' dan ')).join(' atau ')}.`).join(' ')

function EngineCard({ e, c, note, findings }: { e: EngineDef; c: Capability | undefined; note?: string | undefined; findings: Finding[] }) {
  const active = !!c?.active
  const open = useUi((s) => (c ? s.openEngines.includes(c.id) : false))
  const custom = e.id === 'X'
  const heading = c ? `h-${c.id}` : `h-${e.id}`
  const add = () => {
    if (dispatch({ op: 'capability/add', engineRef: e.id, origin: note ? 'suggested' : 'manual', name: e.name })) return
    const made = Object.values(useWork.getState().project.capabilities).find((x) => x.engineRef === e.id)
    if (made) toggleIn('openEngines', made.id, true)
  }
  const incomplete = c && active ? missingFields(c).length : 0
  return (
    <li className={`engine${active ? ' active' : ''}`}>
      <div className="engine-head">
        {!custom && <Picture id={`engine-${e.id}`} className="engine-art" />}
        <div>
          <h3 id={heading} tabIndex={-1}>{custom ? c?.name || e.name : e.name}</h3>
          <p>{custom ? e.purpose : e.example}</p>
          {active && <p className="state-line"><span aria-hidden="true">✓ </span>Dipilih{c?.origin === 'suggested' ? ' dari usulan' : ''}{incomplete ? ` · ${incomplete} isian belum lengkap` : ''}</p>}
          {!active && note && <p className="reason">{note}</p>}
          {findings.map((f) => <p key={f.id} className="error"><span aria-hidden="true">▲ </span>{f.explanation}</p>)}
        </div>
      </div>
      <div className="engine-actions">
        {active && c ? <>
          <button type="button" className="button quiet" aria-expanded={open} aria-controls={`isi-${c.id}`} onClick={() => toggleIn('openEngines', c.id)}>{open ? 'Tutup pengaturan' : 'Atur'}<span className="sr"> {c.name}</span></button>
          <button type="button" className="text-button danger" onClick={() => setUi({ dialog: { kind: 'release', capabilityId: c.id } })}>Lepaskan<span className="sr"> {c.name}</span></button>
        </> : <button type="button" className="button" onClick={c ? () => dispatch({ op: 'capability/toggle', capabilityId: c.id, active: true }) : add}>{c ? 'Pakai lagi' : 'Pakai'}<span className="sr"> {c?.name || e.name}</span></button>}
      </div>
      {!custom && <details className="more"><summary>Kapan diperlukan<span className="sr">: {e.name}</span></summary>
        <dl>
          <dt>Nama teknis</dt><dd>{e.id} · {e.tech}</dd><dt>Fungsi</dt><dd>{e.purpose}</dd><dt>Diperlukan ketika</dt><dd>{e.when}</dd><dt>Pemicu</dt><dd>{e.trigger}</dd><dt>Konsekuensi</dt><dd>{e.impact}</dd><dt>Batas</dt><dd>{e.limits}</dd>
          <dt>Pengaturan</dt><dd>{e.fields.map((f) => f.label).join(', ')}.</dd><dt>Ketergantungan</dt><dd>{needText(e)}</dd><dt>Alternatif</dt><dd>{e.alternatives}</dd><dt>Contoh uji</dt><dd>{e.tests.success} {e.tests.failure}</dd>
        </dl></details>}
      {active && open && c && <div id={`isi-${c.id}`}><Config c={c} /></div>}
    </li>
  )
}

function DataSources() {
  const sources = useWork((s) => s.project.dataSources)
  const [name, setName] = useState('')
  const list = Object.values(sources)
  const edit = (d: DataSource, patch: Partial<DataSource>, typed?: string) => dispatch({ op: 'data/update', dataId: d.id, patch }, typed ? { group: `${d.id}.${typed}` } : {})
  return (
    <details className="more" id="sumber-data">
      <summary>Sumber data ({list.length})</summary>
      <p className="hint">Tulis jenis datanya saja. Jangan memasukkan data orang sungguhan.</p>
      {list.map((d) => (
        <fieldset key={d.id} className="action"><legend>{d.key} {d.name}</legend>
          <TextField id={fieldId(d.id, 'name')} label="Nama data" value={d.name} max={LIMITS.free} onChange={(v) => edit(d, { name: v }, 'name')} />
          <SelectField id={fieldId(d.id, 'origin')} label="Asal" value={d.origin} options={[['bundled', 'Bawaan aplikasi'], ['local', 'Disimpan di perangkat'], ['session', 'Hanya selama sesi'], ['service', 'Layanan'], ['user', 'Diisi pengguna']]} onChange={(v) => edit(d, { origin: v as DataSource['origin'] })} />
          <TextField id={fieldId(d.id, 'fields')} label="Isi atau bidang" value={d.fields} max={LIMITS.free} onChange={(v) => edit(d, { fields: v }, 'fields')} />
          <SelectField id={fieldId(d.id, 'sensitivity')} label="Kepekaan" value={d.sensitivity} options={[['public', 'Umum'], ['internal', 'Internal'], ['personal', 'Data pribadi']]} onChange={(v) => edit(d, { sensitivity: v as DataSource['sensitivity'] })} />
          <TextField id={fieldId(d.id, 'retention')} label="Masa simpan" value={d.retention} max={LIMITS.free} onChange={(v) => edit(d, { retention: v }, 'retention')} />
          <TextField id={fieldId(d.id, 'owner')} label="Pemilik dan izin" value={d.owner} max={LIMITS.free} onChange={(v) => edit(d, { owner: v }, 'owner')} />
          <button type="button" className="text-button danger" onClick={() => dispatch({ op: 'data/remove', dataId: d.id })}>Hapus {d.name}</button>
        </fieldset>
      ))}
      <TextField id="data-baru" label="Data baru" value={name} max={LIMITS.free} onChange={setName} />
      <button type="button" className="button quiet" disabled={!name.trim()} onClick={() => { if (!dispatch({ op: 'data/add', name: name.trim() })) setName('') }}>Tambah data</button>
    </details>
  )
}

const FILTERS: [EngineFilter, string][] = [['semua', 'Semua'], ['disarankan', 'Disarankan'], ['dipilih', 'Dipilih'], ['keputusan', 'Perlu keputusan']]

export function Engines({ findings }: { findings: Finding[] }) {
  const project = useWork((s) => s.project)
  const filter = useUi((s) => s.engineFilter)
  const queryText = useUi((s) => s.engineQuery)
  const recs = useMemo(() => new Map(recommendations(project).map((r) => [r.engine, r])), [project])
  const caps = Object.values(project.capabilities)
  const byRef = new Map(caps.filter((c) => c.engineRef !== 'X').map((c) => [c.engineRef, c]))
  const issues = (c: Capability | undefined) => (c ? findings.filter((f) => f.entityIds.includes(c.id)) : [])
  const visible = (e: EngineDef, c: Capability | undefined) => filter === 'semua' || (filter === 'disarankan' && recs.has(e.id) && !c?.active) || (filter === 'dipilih' && !!c?.active) || (filter === 'keputusan' && (issues(c).length > 0 || (!c?.active && !!recs.get(e.id)?.required)))
  const list = searchEngines(queryText).filter((e) => visible(e, byRef.get(e.id)))
  const customs = caps.filter((c) => c.engineRef === 'X' && visible(CUSTOM_ENGINE, c) && (!queryText || c.name.toLowerCase().includes(queryText.toLowerCase())))
  const count = activeCapabilities(project).length
  return (
    <section id="engine" className="stage" aria-labelledby="judul-engine">
      <h2 id="judul-engine" tabIndex={-1}>Kemampuan di balik layar</h2>
      <p className="lead">Pilih yang benar-benar diperlukan tindakan pada halamanmu.</p>
      <div className="engine-tools">
        <TextField id="cari-engine" label="Cari kemampuan" hint="Coba: masuk, bayar, unduh" value={queryText} onChange={(v) => setUi({ engineQuery: v })} />
        <div role="group" aria-label="Saring kemampuan" className="tabs">{FILTERS.map(([k, l]) => <button key={k} type="button" className="tab" aria-pressed={filter === k} onClick={() => setUi({ engineFilter: k })}>{l}</button>)}</div>
      </div>
      <p className="hint" role="status">{list.length + customs.length} kemampuan tampil, {count} dipilih</p>
      {list.length + customs.length === 0 && <div className="empty"><Picture id="state-empty-filter" /><p>Tidak ada kemampuan yang cocok.</p><button type="button" className="button quiet" onClick={() => setUi({ engineFilter: 'semua', engineQuery: '' })}>Tampilkan semua</button></div>}
      <ul className="engines">
        {customs.map((c) => <EngineCard key={c.id} e={engineOf(c)} c={c} findings={issues(c)} />)}
        {list.map((e) => { const c = byRef.get(e.id); const r = recs.get(e.id); return <EngineCard key={e.id} e={e} c={c} note={r ? `${r.required ? 'Dibutuhkan.' : 'Disarankan.'} ${r.reason}` : undefined} findings={issues(c)} /> })}
      </ul>
      <div className="engine-extra">
        <button type="button" className="button quiet" onClick={() => {
          const before = new Set(Object.keys(project.capabilities))
          if (dispatch({ op: 'capability/add', engineRef: 'X', origin: 'manual', name: '' })) return
          const c = Object.values(useWork.getState().project.capabilities).find((x) => !before.has(x.id))
          if (c) { toggleIn('openEngines', c.id, true); requestAnimationFrame(() => requestAnimationFrame(() => focusElement(fieldId(c.id, 'name')))) }
        }}>Tambah kemampuan khusus</button>
        <div id="f-engines" tabIndex={-1}>
          <Check id="tanpa-engine" checked={project.noEngineConfirmed} onChange={(v) => dispatch({ op: 'project/update', patch: { noEngineConfirmed: v } })} hint="Untuk aplikasi yang hanya menampilkan isi dan berpindah halaman">Tidak memerlukan engine tambahan</Check>
        </div>
      </div>
      <details className="more"><summary>Bagaimana kemampuan saling bergantung?</summary>
        <figure className="diagram"><Picture id="diagram-dependency" /><figcaption>Sebuah tindakan memakai kemampuan, dan kemampuan itu dapat memerlukan kemampuan lain. Kebutuhan selalu ditampilkan sebagai usulan.</figcaption></figure>
        <figure className="diagram"><Picture id="diagram-local-network" /><figcaption>Kemampuan lokal bekerja di perangkat. Kemampuan jaringan berhenti ketika koneksi putus, sehingga perlu perilaku cadangan.</figcaption></figure>
      </details>
      <DataSources />
      <details className="more"><summary>Batas akun dan data</summary><Limits /></details>
    </section>
  )
}
