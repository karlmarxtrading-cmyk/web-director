import { useEffect, useRef, useState } from 'react'
import { matchSlots, pickTemplate } from '../design/pick.ts'
import type { TemplateDef } from '../design/types.ts'
import { activeActions, effective, pageComponents } from '../domain/project.ts'
import { pageImpact } from '../domain/reducer.ts'
import { nameKey } from '../domain/text.ts'
import { LIMITS } from '../domain/types.ts'
import type { Component, Page } from '../domain/types.ts'
import type { Checkpoint } from '../domain/ports.ts'
import { parseBackup } from '../infra/backup.ts'
import type { BackupResult } from '../infra/backup.ts'
import { blobExporter } from '../infra/exporter.ts'
import { adopt, dispatch, listCheckpoints, openProject, removeProject, restoreCheckpoint, useWork } from '../app/store.ts'
import { focusElement, setUi, useUi } from '../app/ui.ts'
import { Check, Dialog, SelectField, TextField } from './fields.tsx'
import { Gallery } from './Gallery.tsx'
import { Picture } from './Picture.tsx'

const close = () => setUi({ dialog: null })
const later = (id: string) => requestAnimationFrame(() => requestAnimationFrame(() => focusElement(id)))

function Replace({ page }: { page: Page }) {
  const project = useWork((s) => s.project)
  const [next, setNext] = useState<TemplateDef | null>(null)
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [optional, setOptional] = useState(false)
  const summary = useRef<HTMLHeadingElement>(null)
  const list = pageComponents(project, page.id).filter((c) => !c.custom)
  const filled = (c: Component) => { const e = effective(project, c); return e.purpose.trim() !== '' || e.actionIds.length > 0 || Object.values(e.states).some((v) => v.trim() !== '') }
  const old = list.map((c) => ({ slotKey: c.slotKey, kind: c.kind, label: c.label, filled: filled(c), actionKinds: effective(project, c).actionIds.map((id) => project.actions[id]?.kind ?? 'display') }))
  const matches = next ? matchSlots(old, next) : []
  const choose = (t: TemplateDef) => {
    setNext(t)
    setMapping(Object.fromEntries(matchSlots(old, t).filter((m) => m.chosen).map((m) => [m.to, m.chosen as string])))
    requestAnimationFrame(() => summary.current?.focus())
  }
  const labelOf = (key: string) => list.find((c) => c.slotKey === key)?.label ?? key
  const used = new Set(Object.values(mapping).filter((v) => v && v !== '-'))
  const lost = list.filter((c) => !used.has(c.slotKey))
  const undecided = matches.filter((m) => m.ambiguous && mapping[m.to] === undefined)
  const kept = matches.filter((m) => mapping[m.to] && mapping[m.to] !== '-')
  const added = next ? next.slots.filter((s) => (!mapping[s.key] || mapping[s.key] === '-') && (!s.optional || optional)) : []
  const confirm = () => {
    if (!next) return
    const clean = Object.fromEntries(Object.entries(mapping).filter(([, v]) => v && v !== '-'))
    if (dispatch(pickTemplate(page.id, next, optional ? 'all' : 'core', clean), { checkpoint: `Sebelum mengganti desain ${page.key}` })) return
    close()
    later(`h-${page.id}`)
  }
  return (
    <Dialog title={`Ganti desain ${page.name || page.key}`} onClose={close} wide>
      <p>Tidak ada yang berubah sampai kamu menyetujui ringkasannya.</p>
      {next && (
        <section className="impact" aria-labelledby="dampak-desain">
          <h3 id="dampak-desain" ref={summary} tabIndex={-1}>Dampak memakai {next.name}</h3>
          <div className="impact-grid">
            <div><h4>Dipertahankan</h4>{kept.length ? <ul>{kept.map((m) => <li key={m.to}>{labelOf(mapping[m.to] as string)} menjadi {next.slots.find((s) => s.key === m.to)?.name}</li>)}</ul> : <p>Tidak ada</p>}</div>
            <div><h4>Area baru</h4>{added.length ? <ul>{added.map((s) => <li key={s.key}>{s.name}</li>)}</ul> : <p>Tidak ada</p>}</div>
            <div><h4>Hilang dan diarsipkan</h4>{lost.length ? <ul>{lost.map((c) => <li key={c.id}>{c.label}{filled(c) ? ', berisi jawabanmu' : ''}</li>)}</ul> : <p>Tidak ada</p>}</div>
          </div>
          {matches.filter((m) => m.candidates.length > 0 && !(m.candidates.length === 1 && m.candidates[0] === m.to)).map((m) => (
            <SelectField key={m.to} id={`peta-${m.to}`} label={`Isi untuk ${next.slots.find((s) => s.key === m.to)?.name}`} hint={m.ambiguous ? 'Ada lebih dari satu yang cocok. Pilih sendiri.' : undefined} value={mapping[m.to] ?? ''} empty={m.ambiguous ? 'Belum dipilih' : 'Kosongkan'} options={[...m.candidates.filter((k) => mapping[m.to] === k || !used.has(k)).map((k): [string, string] => [k, labelOf(k)]), ['-', 'Mulai kosong']]} onChange={(v) => setMapping((x) => { const y = { ...x }; if (v) y[m.to] = v; else delete y[m.to]; return y })} />
          ))}
          <Check id="opsional-baru" checked={optional} onChange={setOptional}>Sertakan area opsional desain baru</Check>
          <div className="dialog-actions">
            <button type="button" className="button" disabled={undecided.length > 0} onClick={confirm}>Ganti desain</button>
            <button type="button" className="button quiet" onClick={close}>Batalkan</button>
            {undecided.length > 0 && <p className="hint">Tentukan dulu {undecided.length} pemetaan di atas.</p>}
          </div>
        </section>
      )}
      <Gallery page={page} onPick={choose} {...(page.templateRef ? { current: page.templateRef.id } : {})} />
      <div className="dialog-actions"><button type="button" className="button quiet" onClick={close}>Tutup tanpa mengganti</button></div>
    </Dialog>
  )
}

function RemovePage({ page }: { page: Page }) {
  const project = useWork((s) => s.project)
  const impact = pageImpact(project, page.id)
  const rest = project.pageOrder.filter((x) => x !== page.id)
  const options = rest.map((x): [string, string] => [x, `${project.pages[x]?.key} ${project.pages[x]?.name || 'tanpa nama'}`])
  const [mode, setMode] = useState<'' | 'move' | 'remove'>('')
  const [to, setTo] = useState('')
  const [start, setStart] = useState('')
  const ready = (impact.inbound.length === 0 || mode === 'remove' || (mode === 'move' && to !== '')) && (!impact.isStart || impact.isLast || start !== '')
  const go = () => {
    if (dispatch({ op: 'page/remove', pageId: page.id, redirectTo: mode === 'move' ? to : null, removeActions: mode === 'remove', newStart: start || null }, { checkpoint: `Sebelum menghapus ${page.key}` })) return
    close()
    later('judul-halaman')
  }
  return (
    <Dialog title={`Hapus ${page.name || page.key}?`} onClose={close}>
      {impact.inbound.length > 0 ? <>
        <p>{impact.inbound.length} tindakan menuju halaman ini:</p>
        <ul>{impact.inbound.map((a) => <li key={a.id}>{a.key} {a.label}</li>)}</ul>
        <fieldset className="plain"><legend>Apa yang dilakukan pada tindakan itu?</legend>
          <label className="radio"><input type="radio" name="dampak" checked={mode === 'move'} disabled={rest.length === 0} onChange={() => setMode('move')} /> Pindahkan ke halaman lain</label>
          <label className="radio"><input type="radio" name="dampak" checked={mode === 'remove'} onChange={() => setMode('remove')} /> Hapus juga tindakannya</label>
        </fieldset>
        {mode === 'move' && <SelectField id="tujuan-baru" label="Halaman pengganti" value={to} empty="Pilih halaman" options={options} onChange={setTo} />}
      </> : <p>Tidak ada tindakan yang menuju halaman ini.</p>}
      {impact.sharedKeys.length > 0 && <p>Definisi bersama yang dipakai di sini: {impact.sharedKeys.join(', ')}. Halaman lain tetap memakainya.</p>}
      {impact.isLast ? <p>Ini halaman terakhir. Kamu perlu membuat halaman baru sebelum bisa menyelesaikan PRD.</p> : impact.isStart && <SelectField id="awal-baru" label="Halaman awal pengganti" value={start} empty="Pilih halaman" options={options} onChange={setStart} />}
      <div className="dialog-actions"><button type="button" className="button danger-fill" disabled={!ready} onClick={go}>Hapus halaman</button><button type="button" className="button quiet" onClick={close}>Batalkan</button></div>
    </Dialog>
  )
}

function RemoveProject() {
  const project = useWork((s) => s.project)
  const [name, setName] = useState('')
  return (
    <Dialog title="Hapus proyek dari perangkat ini?" onClose={close}>
      <p>Proyek, simpanan dan titik perubahannya dihapus permanen. Berkas yang sudah diunduh tidak ikut terhapus. Proyek lain tidak berubah.</p>
      <TextField id="konfirmasi-nama" label={`Ketik nama proyek: ${project.name}`} value={name} onChange={setName} />
      <div className="dialog-actions"><button type="button" className="button danger-fill" disabled={nameKey(name) !== nameKey(project.name)} onClick={() => { void removeProject(project.id).then(close) }}>Hapus permanen</button><button type="button" className="button quiet" onClick={close}>Batalkan</button></div>
    </Dialog>
  )
}

export function OpenList() {
  const heads = useWork((s) => s.heads)
  const [error, setError] = useState('')
  const open = async (id: string) => { const r = await openProject(id); if (r.ok) { close(); later('judul-tujuan') } else setError(r.reason ?? 'Tidak dapat dibuka.') }
  return <>
    {error && <p className="error" role="alert">{error}</p>}
    {heads.length === 0 ? <p>Belum ada proyek tersimpan di perangkat ini.</p> : <ul className="project-list">{heads.map((h) => <li key={h.id}><button type="button" className="button quiet" onClick={() => void open(h.id)}><strong>{h.name}</strong><span>Revisi {h.revision} · {new Date(h.updatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span></button></li>)}</ul>}
  </>
}

export function RestoreFile() {
  const [result, setResult] = useState<BackupResult | null>(null)
  const read = async (file: File | undefined) => {
    if (!file) return
    // Ukuran diperiksa sebelum isi dibaca.
    if (file.size > LIMITS.importBytes) { setResult({ status: 'rejected', reason: 'Berkas melebihi 10 MiB. Proyek aktif tidak berubah.' }); return }
    try { setResult(await parseBackup(await file.text())) } catch { setResult({ status: 'rejected', reason: 'Berkas tidak dapat dibaca.' }) }
  }
  return (
    <section aria-labelledby="judul-pulihkan">
      <h3 id="judul-pulihkan">Pulihkan dari berkas cadangan</h3>
      <div className="field"><label htmlFor="berkas-cadangan">Berkas .director.json</label><input id="berkas-cadangan" type="file" accept=".json,application/json" onChange={(e) => void read(e.target.files?.[0])} /></div>
      <div role="status">
        {result?.status === 'rejected' && <p className="error"><span aria-hidden="true">▲ </span>{result.reason} Proyek aktif tidak berubah.</p>}
        {result?.status === 'readonly' && <div className="shared-note"><p><strong>{result.summary.name}</strong>, {result.summary.pages} halaman. Skema {result.summary.schemaVersion}, katalog {result.summary.catalogVersion}.</p><p>{result.reason} Isinya hanya bisa dilihat ringkasannya di sini.</p><button type="button" className="button quiet" onClick={() => blobExporter.save('cadangan-asli.director.json', result.original, 'application/json')}>Simpan berkas asli</button></div>}
        {result?.status === 'ok' && <div className="shared-note">
          <Picture id="state-recovery" className="state-art" />
          <p><strong>{result.project.name}</strong>, {result.project.pageOrder.length} halaman, revisi {result.project.revision}.</p>
          {result.migration.length > 0 && <><p>Berkas ini dari versi lama. Yang akan disesuaikan pada salinan:</p><ul>{result.migration.map((m) => <li key={m}>{m}</li>)}</ul><button type="button" className="button quiet" onClick={() => blobExporter.save('cadangan-asli.director.json', result.original, 'application/json')}>Simpan berkas asli</button></>}
          <button type="button" className="button" onClick={() => { void adopt(result.project).then((ok) => { close(); if (ok) later('judul-tujuan') }) }}>Buka sebagai salinan baru</button>
        </div>}
      </div>
    </section>
  )
}

function Release({ capabilityId }: { capabilityId: string }) {
  const project = useWork((s) => s.project)
  const c = project.capabilities[capabilityId]
  if (!c) return null
  const hit = activeActions(project).filter((x) => c.bindings.includes(x.action.id))
  return (
    <Dialog title={`Lepaskan ${c.name}?`} onClose={close}>
      {hit.length ? <><p>Tindakan berikut kehilangan kemampuan ini:</p><ul>{hit.map((x) => <li key={x.action.id + x.component.id}>{x.action.label}, di {project.pages[x.pageId]?.name}</li>)}</ul></> : <p>Tidak ada tindakan yang memakainya.</p>}
      <p>Pengaturannya disimpan dan kembali bila kemampuan ini dipakai lagi.</p>
      <div className="dialog-actions"><button type="button" className="button" onClick={() => { dispatch({ op: 'capability/toggle', capabilityId, active: false }); close(); later(`h-${capabilityId}`) }}>Lepaskan</button><button type="button" className="button quiet" onClick={close}>Batalkan</button></div>
    </Dialog>
  )
}

function Checkpoints() {
  const [list, setList] = useState<Checkpoint[] | null>(null)
  useEffect(() => { void listCheckpoints().then(setList) }, [])
  return (
    <Dialog title="Titik perubahan besar" onClose={close}>
      <p>Sepuluh keadaan terakhir sebelum perubahan besar. Memulihkan membuat revisi baru dan bisa diurungkan.</p>
      {list === null ? <p>Memuat…</p> : list.length === 0 ? <p>Belum ada titik tersimpan.</p> : <ul className="project-list">{list.map((c) => <li key={c.key}><button type="button" className="button quiet" onClick={() => void restoreCheckpoint(c.key).then(close)}><strong>{c.label}</strong><span>Revisi {c.revision} · {new Date(c.createdAt).toLocaleTimeString('id-ID', { timeStyle: 'short' })}</span></button></li>)}</ul>}
      <div className="dialog-actions"><button type="button" className="button quiet" onClick={close}>Tutup</button></div>
    </Dialog>
  )
}

export function Dialogs() {
  const dialog = useUi((s) => s.dialog)
  const pages = useWork((s) => s.project.pages)
  if (!dialog) return null
  if (dialog.kind === 'replace' || dialog.kind === 'removePage') {
    const page = pages[dialog.pageId]
    return page ? dialog.kind === 'replace' ? <Replace page={page} /> : <RemovePage page={page} /> : null
  }
  if (dialog.kind === 'removeProject') return <RemoveProject />
  if (dialog.kind === 'release') return <Release capabilityId={dialog.capabilityId} />
  if (dialog.kind === 'checkpoints') return <Checkpoints />
  return <Dialog title="Buka atau pulihkan proyek" onClose={close}><OpenList /><RestoreFile /><div className="dialog-actions"><button type="button" className="button quiet" onClick={close}>Tutup</button></div></Dialog>
}

