import { useState } from 'react'
import { catalog } from '../catalog/index.ts'
import { ACTION_KINDS, KIND_CONTRACTS } from '../domain/kinds.ts'
import { componentGaps, effective } from '../domain/project.ts'
import { LIMITS } from '../domain/types.ts'
import type { ActionKind, Component } from '../domain/types.ts'
import { dispatch, useWork } from '../app/store.ts'
import { fieldId, toggleIn, useUi } from '../app/ui.ts'
import { ActionForm } from './ActionForm.tsx'
import { Check, TextField } from './fields.tsx'

export function ComponentForm({ component: c, number }: { component: Component; number: number | null }) {
  const project = useWork((s) => s.project)
  const open = useUi((s) => s.openComponents.includes(c.id))
  const showErrors = useUi((s) => s.problems !== 'none')
  const [confirmShare, setConfirmShare] = useState(false)
  const e = effective(project, c)
  const contract = KIND_CONTRACTS[c.kind]
  const gaps = componentGaps(project, c)
  const page = project.pages[c.pageId]
  const slot = catalog.template(page?.templateRef ?? null)?.slots.find((s) => s.key === c.slotKey)
  const id = (k: string) => fieldId(c.id, k)
  const error = (path: string) => (showErrors ? gaps.find((g) => g.path === path && !g.actionId)?.message : undefined)
  const status = !c.active ? 'dikeluarkan' : gaps.length === 0 ? 'lengkap' : 'belum lengkap'
  const users = e.shared ? Object.values(project.components).filter((x) => x.definitionRef === e.shared?.id) : []
  const sharable = Object.values(project.shared).filter((s) => s.kind === c.kind && s.id !== c.definitionRef)
  const edit = (patch: Parameters<typeof dispatch>[0] & { op: 'component/update' }, typed: string) => dispatch(patch, { group: `${c.id}.${typed}` })
  const first = (slot?.allowedActions[0] ?? (contract.needsAction ? 'navigate' : 'display')) as ActionKind
  const defaultKind = (c.kind === 'form' ? 'validate' : c.kind === 'nav' || (c.kind === 'list' && ACTION_KINDS[first].target === 'page') ? 'navigate' : first) as ActionKind
  return (
    <section className={`component${c.active ? '' : ' off'}${open ? ' open' : ''}`}>
      <h4>
        <button type="button" id={`h-${c.id}`} className="component-head" aria-expanded={open} aria-controls={`isi-${c.id}`} aria-label={`${number ?? ''}${number ? ', ' : ''}${c.label}, ${status}`} onClick={() => toggleIn('openComponents', c.id)}>
          <span className="num" aria-hidden="true">{number ?? '–'}</span>
          <span className="component-name">{c.label || contract.name}</span>
          <span className={`state ${gaps.length === 0 && c.active ? 'ok' : ''}`}>{status}</span>
        </button>
      </h4>
      {open && <div id={`isi-${c.id}`} className="component-body">
        <p className="kind-line">{c.key} · {contract.name}</p>
        {(slot?.optional || c.custom) && (c.custom
          ? <button type="button" className="text-button danger" onClick={() => dispatch({ op: 'component/removeCustom', componentId: c.id })}>Hapus area tambahan</button>
          : <Check id={id('active')} checked={c.active} onChange={(active) => dispatch({ op: 'component/update', componentId: c.id, patch: { active } })}>Pakai area opsional ini</Check>)}
        {c.active && <>
          {e.shared && (
            <div className="shared-note">
              <p><strong>Definisi bersama: {e.shared.name}.</strong> Perubahan berlaku di {users.map((u) => `${project.pages[u.pageId]?.name || project.pages[u.pageId]?.key}`).join(', ')}.</p>
              <button type="button" className="button quiet" onClick={() => dispatch({ op: 'shared/detach', componentId: c.id })}>Pisahkan salinan</button>
            </div>
          )}
          <TextField id={id('purpose')} label="Untuk apa bagian ini?" hint={contract.question} value={e.purpose} rows={2} max={LIMITS.free} required error={error('purpose')} onChange={(purpose) => edit({ op: 'component/update', componentId: c.id, patch: { purpose } }, 'purpose')} />
          <TextField id={id('label')} label="Nama bagian" value={c.label} max={LIMITS.free} required onChange={(label) => edit({ op: 'component/update', componentId: c.id, patch: { label } }, 'label')} />
          {contract.fields.map((f) => <TextField key={f.key} id={id(`states.${f.key}`)} label={f.label} hint={f.hint} value={e.states[f.key] ?? ''} max={LIMITS.free} required={f.required} error={error(`states.${f.key}`)} onChange={(v) => edit({ op: 'component/update', componentId: c.id, patch: { states: { [f.key]: v } } }, `states.${f.key}`)} />)}
          {Object.values(project.dataSources).length > 0 && (
            <fieldset className="plain"><legend>Sumber data yang dipakai</legend>
              {Object.values(project.dataSources).map((d) => <Check key={d.id} id={id(`data-${d.id}`)} checked={e.dataRefs.includes(d.id)} onChange={(on) => dispatch({ op: 'component/update', componentId: c.id, patch: { dataRefs: on ? [...e.dataRefs, d.id] : e.dataRefs.filter((x) => x !== d.id) } })}>{d.key} {d.name}</Check>)}
            </fieldset>
          )}
          {e.actionIds.map((aid) => { const a = project.actions[aid]; return a ? <ActionForm key={aid} action={a} component={c} allowed={slot?.allowedActions ?? null} /> : null })}
          {error('actions') && <p className="error"><span aria-hidden="true">▲ </span>{error('actions')}</p>}
          <button type="button" className="button quiet" id={id('actions')} onClick={() => dispatch({ op: 'action/add', componentId: c.id, kind: defaultKind, label: '' })}>{c.kind === 'nav' ? 'Tambah item menu' : c.kind === 'toolbar' ? 'Tambah perintah' : e.actionIds.length ? 'Tambah tindakan lain' : 'Tambah tindakan'}</button>
          {!contract.needsAction && e.actionIds.length === 0 && <p className="hint">Tanpa tindakan, bagian ini hanya dibaca.</p>}
          <details className="more">
            <summary>Pakai di halaman lain</summary>
            {!e.shared && <button type="button" className="button quiet" onClick={() => dispatch({ op: 'shared/create', componentId: c.id, name: c.label || contract.name })}>Jadikan definisi bersama</button>}
            {sharable.length > 0 && !confirmShare && <button type="button" className="button quiet" onClick={() => setConfirmShare(true)}>Pakai definisi bersama</button>}
            {confirmShare && <div className="choices"><p>Isian bagian ini diganti dan disimpan di arsip.</p>{sharable.map((s) => <button key={s.id} type="button" className="button quiet" onClick={() => { dispatch({ op: 'shared/use', componentId: c.id, sharedId: s.id }); setConfirmShare(false) }}>{s.key} {s.name}</button>)}<button type="button" className="text-button" onClick={() => setConfirmShare(false)}>Batal</button></div>}
            {!e.shared && sharable.length === 0 && <p className="hint">Definisi bersama membuat satu isian berlaku di beberapa halaman.</p>}
          </details>
        </>}
      </div>}
    </section>
  )
}
