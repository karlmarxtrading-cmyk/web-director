import { useState } from 'react'
import { ACTION_KINDS } from '../domain/kinds.ts'
import { pageComponents } from '../domain/project.ts'
import { LIMITS } from '../domain/types.ts'
import type { Action, ActionKind, Component, Target } from '../domain/types.ts'
import { dispatch, useWork } from '../app/store.ts'
import { fieldId, goTo } from '../app/ui.ts'
import { Check, SelectField, TextField } from './fields.tsx'

export const kindOptions = (allowed: readonly string[] | null): [string, string][] =>
  (Object.keys(ACTION_KINDS) as ActionKind[]).filter((k) => !allowed || allowed.includes(k)).map((k) => [k, ACTION_KINDS[k].name])

export function ActionForm({ action: a, component, allowed }: { action: Action; component: Component; allowed: readonly string[] | null }) {
  const project = useWork((s) => s.project)
  const [newPage, setNewPage] = useState<string | null>(null)
  const def = ACTION_KINDS[a.kind]
  const id = (k: string) => fieldId(a.id, k)
  const edit = (patch: Partial<Action>, typed?: string) => dispatch({ op: 'action/update', actionId: a.id, patch }, typed ? { group: `${a.id}.${typed}` } : {})
  const text = (k: 'label' | 'trigger' | 'guards' | 'success' | 'failure' | 'recovery', label: string, hint?: string, required = true) =>
    <TextField id={id(k)} label={label} hint={hint} value={a[k]} max={LIMITS.free} required={required} onChange={(v) => edit({ [k]: v }, k)} />
  const pages = project.pageOrder.map((x): [string, string] => [x, `${project.pages[x]?.key} ${project.pages[x]?.name || 'tanpa nama'}`])
  const toPage = (v: string) => {
    if (v === '+') { setNewPage(''); return }
    setNewPage(null)
    const t: Target = !v ? { type: 'none' } : def.target === 'history' ? { type: 'history', fallbackPageId: v } : { type: 'page', pageId: v }
    edit({ target: t })
  }
  const pageValue = a.target.type === 'page' ? a.target.pageId : a.target.type === 'history' ? a.target.fallbackPageId : ''
  const linked = a.capabilityIds.map((k) => project.capabilities[k]).filter((k) => k?.active)
  return (
    <fieldset className="action" id={`h-${a.id}`} tabIndex={-1}>
      <legend>{a.key} · {a.label || 'Tindakan tanpa nama'}</legend>
      {text('label', component.kind === 'nav' ? 'Tulisan pada menu' : 'Nama tindakan', 'Misalnya: Periksa jawaban')}
      <SelectField id={id('kind')} label="Apa yang terjadi?" value={a.kind} options={kindOptions(allowed ? [...allowed, a.kind] : null)} onChange={(v) => edit({ kind: v as ActionKind })} />
      {(def.target === 'page' || def.target === 'history' || def.optionalPage) && (
        <SelectField id={id('target')} label={def.target === 'history' ? 'Halaman cadangan bila tidak ada riwayat' : def.optionalPage ? 'Setelah berhasil' : 'Halaman tujuan'} value={newPage === null ? pageValue : '+'} empty={def.optionalPage ? 'Tetap di halaman ini' : 'Pilih halaman'} options={[...pages, ['+', 'Tambah tujuan baru…']]} onChange={toPage} />
      )}
      {newPage !== null && (
        <div className="inline-add">
          <TextField id={id('newPage')} label="Nama halaman baru" value={newPage} max={LIMITS.pageName} onChange={setNewPage} />
          <button type="button" className="button" disabled={!newPage.trim()} onClick={() => { if (!dispatch({ op: 'action/newPage', actionId: a.id, name: newPage.trim() })) setNewPage(null) }}>Buat kerangka halaman</button>
        </div>
      )}
      {def.target === 'url' && <TextField id={id('target')} label="Alamat luar" hint="Harus diawali https://" value={a.target.type === 'url' ? a.target.url : ''} onChange={(url) => edit({ target: { type: 'url', url } }, 'url')} />}
      {def.target === 'component' && (
        <SelectField id={id('target')} label="Bagian tujuan di halaman ini" value={a.target.type === 'component' ? a.target.componentId : ''} empty="Pilih bagian" options={pageComponents(project, component.pageId).filter((c) => c.active && c.id !== component.id).map((c) => [c.id, `${c.key} ${c.label}`])} onChange={(v) => edit({ target: v ? { type: 'component', componentId: v } : { type: 'none' } })} />
      )}
      {text('trigger', 'Kapan ini terjadi?', 'Misalnya: Siswa menekan Periksa')}
      {text('success', 'Hasil jika berhasil', 'Tulis apa yang dilihat orang setelahnya')}
      <Check id={id('canFail')} checked={a.canFail} onChange={(canFail) => edit({ canFail })}>Tindakan ini bisa gagal</Check>
      {a.canFail && <>
        {text('failure', 'Pesan jika gagal', 'Misalnya: Pilih satu jawaban')}
        {text('recovery', 'Cara memulihkan', 'Misalnya: fokus kembali ke pilihan jawaban')}
        <Check id={id('preventDouble')} checked={a.preventDouble} onChange={(preventDouble) => edit({ preventDouble })}>Cegah proses ganda bila ditekan dua kali</Check>
      </>}
      {['save', 'create', 'update', 'delete', 'approve', 'import', 'upload', 'custom'].includes(a.kind) && a.kind !== 'delete' && <Check id={id('permanent')} checked={a.permanent} onChange={(permanent) => edit({ permanent })}>Hasilnya harus tetap ada setelah aplikasi ditutup</Check>}
      <Check id={id('destructive')} checked={a.destructive} onChange={(destructive) => edit({ destructive })}>Menghapus atau merusak data</Check>
      {a.destructive && <SelectField id={id('safety')} label="Pengaman" value={a.safety} options={[['none', 'Belum ada'], ['confirm', 'Minta konfirmasi dahulu'], ['undo', 'Bisa dibatalkan setelahnya']]} onChange={(v) => edit({ safety: v as Action['safety'] })} />}
      <details className="more">
        <summary>Syarat{project.roles.length > 0 ? ' dan peran' : ''}</summary>
        {text('guards', 'Syarat sebelum berjalan', 'Kosongkan bila tidak ada', false)}
        {project.roles.map((r) => <Check key={r.id} id={id(`role-${r.id}`)} checked={a.roleIds.includes(r.id)} onChange={(on) => edit({ roleIds: on ? [...a.roleIds, r.id] : a.roleIds.filter((x) => x !== r.id) })}>Hanya untuk {r.name}</Check>)}
      </details>
      {linked.length > 0 && <p className="linked" id={id('capabilityIds')} tabIndex={-1}>Dilayani: {linked.map((k) => k && <button key={k.id} type="button" className="text-button" onClick={() => goTo(project, k.id, 'open')}>{k.name}</button>)}</p>}
      <button type="button" className="text-button danger" onClick={() => dispatch({ op: 'action/remove', actionId: a.id })}>Hapus tindakan {a.key}</button>
    </fieldset>
  )
}
