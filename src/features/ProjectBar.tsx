import { useEffect, useRef, useState } from 'react'
import { backupName, serializeBackup } from '../infra/backup.ts'
import { blobExporter } from '../infra/exporter.ts'
import { prepareOffline } from '../infra/assets.ts'
import type { PrepareState } from '../infra/assets.ts'
import { LIMITS } from '../domain/types.ts'
import { adopt, checker, dispatch, markBackedUp, notify, openProject, redo, retrySave, startNew, undo, useWork } from '../app/store.ts'
import { setUi } from '../app/ui.ts'
import { TextField } from './fields.tsx'

const SAVE_TEXT: Record<string, string> = { new: 'Belum ada isian', dirty: 'Ada perubahan', saving: 'Menyimpan…', saved: 'Tersimpan di perangkat ini', 'memory-only': 'Hanya di memori. Unduh cadangan sebelum menutup.', conflict: 'Proyek ini berubah di tab lain' }

export function downloadBackup(): void {
  const p = useWork.getState().project
  try {
    const r = blobExporter.save(backupName(p), serializeBackup(p), 'application/json')
    if (r.ok) markBackedUp()
    notify(r.ok ? `Cadangan disiapkan: ${backupName(p)}. Berkas ini bisa dibuka lagi dan diubah.` : 'Browser menahan unduhan cadangan. Coba lagi.')
  } catch (e) { notify((e as Error).message) }
}

function Menu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [open])
  const run = (f: () => void) => () => { setOpen(false); button.current?.focus(); f() }
  const project = useWork((s) => s.project)
  return (
    <div className="menu" ref={box} onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); button.current?.focus() } }}>
      <button ref={button} type="button" className="button quiet" aria-expanded={open} aria-controls="menu-proyek" onClick={() => setOpen(!open)}>Menu proyek</button>
      {open && <ul id="menu-proyek">
        <li><button type="button" onClick={run(() => { void startNew() })}>Proyek baru</button></li>
        <li><button type="button" onClick={run(() => setUi({ dialog: { kind: 'open' } }))}>Buka atau pulihkan</button></li>
        <li><button type="button" onClick={run(() => void adopt(project, `${project.name} salinan`))}>Duplikasi proyek</button></li>
        <li><button type="button" onClick={run(downloadBackup)}>Cadangkan ke berkas</button></li>
        <li><button type="button" onClick={run(() => setUi({ dialog: { kind: 'checkpoints' } }))}>Titik perubahan besar</button></li>
        <li><button type="button" className="danger" onClick={run(() => setUi({ dialog: { kind: 'removeProject' } }))}>Hapus proyek</button></li>
      </ul>}
    </div>
  )
}

function Offline() {
  const [state, setState] = useState<PrepareState | 'busy' | null>(null)
  const start = async () => {
    setState('busy')
    // Berkas kode yang dimuat saat diperlukan ikut diambil sekarang.
    const extra: string[] = []
    await import('../generated/validators.js').catch(() => extra.push('Pemeriksa cadangan'))
    checker.warm()
    const r = await prepareOffline(setState)
    if (r.corrupt.length) useWork.setState({ brokenAssets: r.corrupt })
    else useWork.setState({ brokenAssets: [] })
    setState({ ...r, failed: [...r.failed, ...extra] })
  }
  const s = state === 'busy' || state === null ? null : state
  const finished = s !== null && s.done + s.failed.length >= s.total
  return (
    <div className="offline">
      <button type="button" className="text-button" disabled={state === 'busy' || (s !== null && !finished)} onClick={() => void start()}>{finished && s.failed.length ? 'Coba lagi aset yang gagal' : 'Siapkan aset untuk sesi luring'}</button>
      <p role="status" className="hint">{state === 'busy' ? 'Menyiapkan…' : s && (finished ? (s.failed.length ? `Belum siap. Gagal dimuat: ${s.failed.join(', ')}.` : 'Siap luring selama tab ini tetap terbuka. Memuat ulang tanpa jaringan tidak dijamin.') : `${s.done} dari ${s.total} aset`)}</p>
    </div>
  )
}

export function ProjectBar() {
  const s = useWork()
  const [spoken, setSpoken] = useState('')
  useEffect(() => { if (['saved', 'memory-only', 'conflict'].includes(s.save)) setSpoken(SAVE_TEXT[s.save] ?? '') }, [s.save])
  return (
    <div className="project-bar">
      <div className="project-row">
        <TextField id="f-project-name" label="Nama proyek" value={s.project.name} max={LIMITS.projectName} onChange={(name) => dispatch({ op: 'project/update', patch: { name } }, { group: 'name' })} />
        <p className={`save ${s.save}`}><span aria-hidden="true">{s.save === 'saved' ? '✓ ' : ['memory-only', 'conflict'].includes(s.save) ? '▲ ' : ''}</span>{SAVE_TEXT[s.save]}</p>
        <div className="project-tools">
          <button type="button" className="button quiet" disabled={s.history.past.length === 0} onClick={undo}>Urungkan</button>
          <button type="button" className="button quiet" disabled={s.history.future.length === 0} onClick={redo}>Ulangi</button>
          <Menu />
        </div>
      </div>
      <p className="sr" role="status" aria-live="polite">{spoken}</p>
      {s.save === 'memory-only' && <div className="alert"><p>Browser tidak dapat menyimpan. Pekerjaanmu tetap aman selama tab ini terbuka.</p><button type="button" className="button" onClick={downloadBackup}>Unduh cadangan</button><button type="button" className="button quiet" onClick={() => void retrySave()}>Coba simpan lagi</button></div>}
      {s.save === 'conflict' && <div className="alert"><p>{s.storedRevision === null ? 'Proyek ini dihapus di tab lain.' : `Tab lain menyimpan revisi ${s.storedRevision}. Perubahan di tab ini belum ditulis agar tidak saling menimpa.`}</p>
        {s.storedRevision !== null && <button type="button" className="button" onClick={() => { void openProject(s.project.id).then((r) => { if (!r.ok) notify(r.reason ?? '') }) }}>Buka revisi terbaru</button>}
        <button type="button" className="button quiet" onClick={() => void adopt(s.project, `${s.project.name} salinan`)}>Simpan perubahanku sebagai salinan</button></div>}
      <Offline />
      {s.notice && <p className="notice" role="alert">{s.notice} <button type="button" className="text-button" onClick={() => notify('')}>Tutup</button></p>}
    </div>
  )
}
