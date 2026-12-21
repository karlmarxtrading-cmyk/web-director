import { useState } from 'react'
import type { Finding, Remedy } from '../domain/types.ts'
import { LIMITS } from '../domain/types.ts'
import { applyRemedy, useWork } from '../app/store.ts'
import { goToFinding } from '../app/ui.ts'
import { TextField } from './fields.tsx'
import { Picture } from './Picture.tsx'

const LEVEL = { block: 'Harus diselesaikan', review: 'Perlu keputusan', suggest: 'Saran' } as const

function Item({ f }: { f: Finding }) {
  const project = useWork((s) => s.project)
  const [choice, setChoice] = useState<Remedy | null>(null)
  const [reason, setReason] = useState('')
  const records = (r: Remedy) => !!r.decision || ['R06', 'R07', 'R08', 'R09', 'R17', 'R23'].includes(f.ruleId)
  const preset = (r: Remedy) => (r.decision && f.ruleId === 'R14' ? (project.pages[f.entityIds[0] ?? '']?.tokenOverrides?.reason ?? '') : '')
  return (
    <li className={`problem ${f.severity}`}>
      <p className="level">{LEVEL[f.severity]}{/^R\d/.test(f.ruleId) ? ` · ${f.ruleId}` : ''}</p>
      <h4>{f.title}</h4>
      <p>{f.explanation}</p>
      <div className="choices">
        <button type="button" className="button quiet" onClick={() => goToFinding(project, f)}>Buka bagian ini</button>
        {f.remedies.map((r) => <button key={r.label} type="button" className="button quiet" aria-expanded={records(r) ? choice === r : undefined} onClick={() => { if (records(r)) { setChoice(r); setReason(preset(r)) } else applyRemedy(f, r) }}>{r.label}</button>)}
      </div>
      {choice && <div className="reason-box">
        <TextField id={`alasan-${f.id}`} label={`Alasan memilih “${choice.label}”`} value={reason} rows={2} max={LIMITS.free} required onChange={setReason} />
        <button type="button" className="button" disabled={!reason.trim() || [...reason.trim()].length > LIMITS.free} onClick={() => { if (!applyRemedy(f, choice, reason.trim())) setChoice(null) }}>Setujui pilihan ini</button>
        <button type="button" className="text-button" onClick={() => setChoice(null)}>Batal</button>
      </div>}
    </li>
  )
}

export function Problems({ findings, id }: { findings: Finding[]; id: string }) {
  const must = findings.filter((f) => f.severity !== 'suggest')
  const conflict = findings.some((f) => ['R07', 'R08', 'R09', 'R23'].includes(f.ruleId))
  if (findings.length === 0) return <p className="ok-line" id={id} tabIndex={-1}><span aria-hidden="true">✓ </span>Tidak ada masalah pada tahap ini.</p>
  const shown = [...must, ...findings.filter((f) => f.severity === 'suggest')]
  return (
    <section className="problems" id={id} tabIndex={-1} aria-label="Ringkasan masalah">
      <h3>{must.length ? `${must.length} hal perlu diselesaikan` : 'Hanya ada saran'}</h3>
      {conflict && <Picture id="state-conflict" className="state-art" />}
      <ol>{shown.slice(0, 60).map((f) => <Item key={f.id} f={f} />)}</ol>
      {shown.length > 60 && <p>{shown.length - 60} masalah lain muncul setelah daftar ini berkurang.</p>}
    </section>
  )
}
