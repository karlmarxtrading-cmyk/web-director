import { useState } from 'react'
import { catalog } from '../catalog/index.ts'
import { layout } from '../design/compose.ts'
import { readingOrder } from '../design/pick.ts'
import type { TaskTag } from '../design/types.ts'
import { KIND_CONTRACTS, PAGE_ROLES } from '../domain/kinds.ts'
import { duplicateName, pageComponents, pageProgress } from '../domain/project.ts'
import { LIMITS } from '../domain/types.ts'
import type { Page, PageRole } from '../domain/types.ts'
import { pageExtras, removedSlots } from '../rules/evaluate.ts'
import { TASK_LABEL } from '../rules/rank.ts'
import type { ComponentKind } from '../design/types.ts'
import { dispatch, useWork } from '../app/store.ts'
import { fieldId, focusElement, setUi, toggleIn, useUi } from '../app/ui.ts'
import { ComponentForm } from './ComponentForm.tsx'
import { Check, SelectField, TextField } from './fields.tsx'
import { Gallery } from './Gallery.tsx'
import { Picture } from './Picture.tsx'
import { Preview } from './Preview.tsx'
import { PageStyle, StylePicker } from './Style.tsx'

function numbers(project: ReturnType<typeof useWork.getState>['project'], page: Page): Map<string, number> {
  const t = catalog.template(page.templateRef)
  if (!t) return new Map()
  try { return new Map(layout({ template: t, view: 'wide', removed: removedSlots(project, page), extras: pageExtras(project, page) }).slots.map((s) => [s.key, s.number])) } catch { return new Map() }
}

function AddArea({ page }: { page: Page }) {
  const project = useWork((s) => s.project)
  const [anchor, setAnchor] = useState('')
  const [position, setPosition] = useState<'before' | 'after'>('after')
  const [kind, setKind] = useState<ComponentKind>('card')
  const [name, setName] = useState('')
  const t = catalog.template(page.templateRef)
  if (!t) return null
  const list = pageComponents(project, page.id)
  const unused = t.slots.filter((s) => s.optional && !list.some((c) => c.slotKey === s.key))
  const anchors = list.filter((c) => !c.custom).map((c): [string, string] => [c.slotKey, c.label])
  return (
    <details className="more" id={fieldId(page.id, 'areas')}>
      <summary>Tambah area</summary>
      {unused.length > 0 && <div className="choices"><p>Area opsional dari desain ini</p>{unused.map((s) => <button key={s.key} type="button" className="button quiet" onClick={() => dispatch({ op: 'slot/enable', pageId: page.id, slot: { key: s.key, kind: s.kind, name: s.name }, order: readingOrder(t) })}>+ {s.name}</button>)}</div>}
      <p>Area khusus bila tidak ada yang cocok</p>
      <TextField id={`area-nama-${page.id}`} label="Nama area" value={name} max={LIMITS.free} onChange={setName} />
      <SelectField id={`area-jenis-${page.id}`} label="Jenis" value={kind} options={Object.entries(KIND_CONTRACTS).map(([k, v]) => [k, v.name])} onChange={(v) => setKind(v as ComponentKind)} />
      <SelectField id={`area-posisi-${page.id}`} label="Letak" value={position} options={[['before', 'Sebelum'], ['after', 'Sesudah']]} onChange={(v) => setPosition(v as 'before' | 'after')} />
      <SelectField id={`area-acuan-${page.id}`} label="Bagian acuan" value={anchor} empty="Pilih bagian" options={anchors} onChange={setAnchor} />
      <button type="button" className="button" disabled={!anchor || !name.trim()} onClick={() => { if (!dispatch({ op: 'component/addCustom', pageId: page.id, anchor, position, kind, label: name.trim() })) setName('') }}>Tambah area khusus</button>
    </details>
  )
}

function PageBlock({ page, index }: { page: Page; index: number }) {
  const project = useWork((s) => s.project)
  const open = useUi((s) => s.openPages.includes(page.id))
  const showErrors = useUi((s) => s.problems !== 'none')
  const id = (k: string) => fieldId(page.id, k)
  const template = catalog.template(page.templateRef)
  const progress = pageProgress(project, page.id)
  const edit = (patch: Extract<Parameters<typeof dispatch>[0], { op: 'page/update' }>['patch'], typed?: string) => dispatch({ op: 'page/update', pageId: page.id, patch }, typed ? { group: `${page.id}.${typed}` } : {})
  const order = numbers(project, page)
  const list = [...pageComponents(project, page.id)].sort((a, b) => (order.get(a.slotKey) ?? 999) - (order.get(b.slotKey) ?? 999))
  const dup = page.name.trim() !== '' && duplicateName(project, page.name, page.id)
  const total = project.pageOrder.length
  const copyName = () => { for (let n = 2; ; n++) { const name = `${(page.name || page.key).slice(0, 70)} ${n}`; if (!duplicateName(project, name)) return name } }
  return (
    <article className="page" aria-labelledby={`h-${page.id}`}>
      <header className="page-head">
        <h3 id={`h-${page.id}`} tabIndex={-1}><span className="page-no">{index + 1}</span> {page.name || 'Halaman tanpa nama'}{project.startPageId === page.id && <span className="tag">Halaman awal</span>}</h3>
        <p className="page-progress">{progress ? `${progress.done}/${progress.total} bagian lengkap` : 'Pilih desain'}</p>
        <div className="page-tools">
          <button type="button" className="button quiet" aria-expanded={open} aria-controls={`isi-${page.id}`} onClick={() => toggleIn('openPages', page.id)}>{open ? 'Ringkas' : 'Buka'}<span className="sr"> {page.name || page.key}</span></button>
          <button type="button" className="button quiet" disabled={index === 0} onClick={() => dispatch({ op: 'page/move', pageId: page.id, by: -1 })}>Naik<span className="sr"> {page.name || page.key}</span></button>
          <button type="button" className="button quiet" disabled={index === total - 1} onClick={() => dispatch({ op: 'page/move', pageId: page.id, by: 1 })}>Turun<span className="sr"> {page.name || page.key}</span></button>
        </div>
      </header>
      {open && <div id={`isi-${page.id}`} className="page-body">
        <div className="page-meta">
          <TextField id={id('name')} label="Nama halaman" value={page.name} max={LIMITS.pageName} required error={dup ? 'Nama ini sudah dipakai halaman lain.' : showErrors && !page.name.trim() ? 'Beri nama halaman.' : undefined} onChange={(name) => edit({ name }, 'name')} />
          <SelectField id={id('role')} label="Fungsi halaman" value={page.role} options={Object.entries(PAGE_ROLES)} onChange={(v) => edit({ role: v as PageRole })} />
          <SelectField id={id('task')} label="Tugas utama di halaman ini" value={page.task ?? ''} empty="Belum ditentukan" options={Object.entries(TASK_LABEL)} onChange={(v) => edit({ task: (v || null) as TaskTag | null })} />
        </div>
        {!template ? <>
          {page.templateRef && <p className="error">Desain {page.templateRef.id} versi {page.templateRef.version} tidak ada di katalog ini. Isian lama tetap tersimpan.</p>}
          <Gallery page={page} />
        </> : <>
          <div className="workspace">
            <div className="workspace-art"><p className="design-name">{template.name} · <button type="button" className="text-button" id={id('template')} onClick={() => setUi({ dialog: { kind: 'replace', pageId: page.id } })}>Ganti desain</button></p><Preview page={page} /></div>
            <div className="workspace-form">
              {list.map((c) => <ComponentForm key={c.id} component={c} number={order.get(c.slotKey) ?? null} />)}
              <AddArea page={page} />
            </div>
          </div>
          {project.pageOrder.find((x) => project.pages[x]?.templateRef) === page.id && <StylePicker />}
          <PageStyle page={page} />
        </>}
        <details className="more" id={id('flow')}>
          <summary>Alur dan akses halaman</summary>
          {project.startPageId !== page.id && <button type="button" className="button quiet" onClick={() => dispatch({ op: 'page/start', pageId: page.id })}>Jadikan halaman awal</button>}
          <Check id={id('reach')} checked={page.entryMode === 'external'} onChange={(on) => edit({ entryMode: on ? 'external' : 'internal' })} hint="Misalnya dari tautan undangan">Orang bisa masuk langsung dari luar</Check>
          {page.entryMode === 'external' && <TextField id={id('entryNote')} label="Dari mana mereka masuk?" value={page.entryNote} max={LIMITS.free} required onChange={(entryNote) => edit({ entryNote }, 'entryNote')} />}
          <Check id={id('terminal')} checked={page.terminal} onChange={(terminal) => edit({ terminal })}>Alur boleh berakhir di sini</Check>
          {page.terminal && <TextField id={id('terminalNote')} label="Petunjuk keluar" hint="Apa yang bisa dilakukan orang setelah selesai?" value={page.terminalNote} max={LIMITS.free} required onChange={(terminalNote) => edit({ terminalNote }, 'terminalNote')} />}
          <Check id={id('finish')} checked={page.mustComplete} onChange={(mustComplete) => edit({ mustComplete })}>Alur dari halaman ini harus bisa diselesaikan</Check>
          {project.roles.map((r) => <Check key={r.id} id={id(`role-${r.id}`)} checked={page.roleIds.includes(r.id)} onChange={(on) => edit({ roleIds: on ? [...page.roleIds, r.id] : page.roleIds.filter((x) => x !== r.id) })}>Hanya untuk {r.name}</Check>)}
        </details>
        <div className="page-actions">
          <button type="button" className="button quiet" onClick={() => dispatch({ op: 'page/duplicate', pageId: page.id, name: copyName() }, { checkpoint: 'Sebelum duplikasi halaman' })}>Duplikasi halaman</button>
          <button type="button" className="button quiet danger" onClick={() => setUi({ dialog: { kind: 'removePage', pageId: page.id } })}>Hapus halaman</button>
        </div>
      </div>}
    </article>
  )
}

export function addPage(after: string | null): void {
  const before = new Set(useWork.getState().project.pageOrder)
  if (dispatch({ op: 'page/add', name: '', role: before.size === 0 ? 'awal' : 'tugas', after })) return
  const id = useWork.getState().project.pageOrder.find((x) => !before.has(x))
  if (!id) return
  setUi({ openPages: [id] })
  requestAnimationFrame(() => requestAnimationFrame(() => focusElement(fieldId(id, 'name'))))
}

export function Pages() {
  const project = useWork((s) => s.project)
  const [role, setRole] = useState('')
  const open = useUi((s) => s.openPages)
  const last = [...project.pageOrder].reverse().find((id) => open.includes(id)) ?? null
  return (
    <section id="halaman" className="stage" aria-labelledby="judul-halaman">
      <h2 id="judul-halaman" tabIndex={-1}>Halaman dan fungsinya</h2>
      <p className="lead">Pilih satu layar utuh, lalu jelaskan untuk apa setiap bagiannya.</p>
      {project.pageOrder.length === 0 && <div className="empty"><Picture id="state-empty-project" /><p>Belum ada halaman.</p></div>}
      {project.pageOrder.map((id, i) => { const page = project.pages[id]; return page ? <PageBlock key={id} page={page} index={i} /> : null })}
      <button type="button" className="button" id="tambah-halaman" onClick={() => addPage(last)}>{project.pageOrder.length === 0 ? 'Buat halaman pertama' : 'Tambah halaman'}</button>
      <details className="more">
        <summary>Perpindahan halaman dan peran</summary>
        <figure className="diagram"><Picture id="diagram-page-flow" /><figcaption>Tindakan di satu halaman membuka halaman lain. Mengubah urutan atau nama tidak mengubah tujuannya.</figcaption></figure>
        <p className="hint">Peran diperlukan hanya bila orang yang berbeda melihat halaman yang berbeda.</p>
        <ul className="roles">{project.roles.map((r) => <li key={r.id}>{r.name} <button type="button" className="text-button danger" onClick={() => dispatch({ op: 'role/remove', roleId: r.id })}>Hapus peran {r.name}</button></li>)}</ul>
        <TextField id="peran-baru" label="Peran baru" value={role} max={LIMITS.pageName} onChange={setRole} />
        <button type="button" className="button quiet" disabled={!role.trim()} onClick={() => { if (!dispatch({ op: 'role/add', name: role.trim() })) setRole('') }}>Tambah peran</button>
      </details>
    </section>
  )
}
