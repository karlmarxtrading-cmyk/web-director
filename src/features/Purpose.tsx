import { QUALITY } from '../catalog/quality.ts'
import type { Density, Device, TaskTag } from '../design/types.ts'
import { LIMITS } from '../domain/types.ts'
import type { TargetConstraints } from '../domain/types.ts'
import { DEVICE_LABEL, TASK_LABEL } from '../rules/rank.ts'
import { dispatch, useWork } from '../app/store.ts'
import { useUi } from '../app/ui.ts'
import { Check, SelectField, TextField } from './fields.tsx'

export function Limits() {
  const c = useWork((s) => s.project.targetConstraints)
  const set = (patch: Partial<TargetConstraints>) => dispatch({ op: 'constraints/update', patch })
  return <>
    <SelectField id="f-account" label="Akun di aplikasi ini" value={c.account} options={[['unspecified', 'Belum ditentukan'], ['forbidden', 'Dilarang, tidak boleh ada akun'], ['allowed', 'Boleh'], ['required', 'Diwajibkan']]} onChange={(v) => set({ account: v as TargetConstraints['account'] })} />
    <SelectField id="f-data-limit" label="Batas data" value={c.data} options={[['unspecified', 'Belum ditentukan'], ['device-only', 'Tidak boleh keluar dari perangkat'], ['services-allowed', 'Boleh dikirim ke layanan yang disebut']]} onChange={(v) => set({ data: v as TargetConstraints['data'] })} />
  </>
}

export function Purpose() {
  const purpose = useWork((s) => s.project.purpose)
  const c = useWork((s) => s.project.targetConstraints)
  const showErrors = useUi((s) => s.problems !== 'none')
  const set = (patch: Partial<TargetConstraints>, typed?: string) => dispatch({ op: 'constraints/update', patch }, typed ? { group: `konteks.${typed}` } : {})
  return (
    <div className="purpose">
      <TextField id="f-purpose" label="Ceritakan apa yang dilakukan orang di aplikasimu" hint="Contoh: Siswa memilih topik, menjawab soal, lalu membaca pembahasan." value={purpose} rows={4} max={LIMITS.purpose} required error={showErrors && !purpose.trim() ? 'Tulis dulu apa yang ingin dibuat.' : undefined} onChange={(v) => dispatch({ op: 'project/update', patch: { purpose: v } }, { group: 'purpose' })} />
      <p className="hint">Isian disimpan sebagai teks biasa di browser ini. Jangan menulis rahasia bila perangkat dipakai bersama.</p>
      <details className="more" id="konteks">
        <summary>Tambah konteks, boleh dilewati</summary>
        <div className="context-grid">
          <TextField id="f-audience" label="Pengguna sasaran" value={c.audience} max={LIMITS.free} onChange={(audience) => set({ audience }, 'audience')} />
          <TextField id="f-mainTask" label="Tugas utama" value={c.mainTask} max={LIMITS.free} onChange={(mainTask) => set({ mainTask }, 'mainTask')} />
          <SelectField id="f-task" label="Jenis tugas" value={c.task ?? ''} empty="Belum ditentukan" options={Object.entries(TASK_LABEL)} onChange={(v) => set({ task: (v || null) as TaskTag | null })} />
          <SelectField id="f-device" label="Perangkat utama" value={c.device ?? ''} empty="Belum ditentukan" options={Object.entries(DEVICE_LABEL)} onChange={(v) => set({ device: (v || null) as Device | null })} />
          <SelectField id="f-density" label="Kepadatan tampilan" value={c.density ?? ''} empty="Belum ditentukan" options={[['lapang', 'Lapang'], ['sedang', 'Sedang'], ['padat', 'Padat']]} onChange={(v) => set({ density: (v || null) as Density | null })} />
          <TextField id="f-prohibitions" label="Larangan" value={c.prohibitions} max={LIMITS.free} onChange={(prohibitions) => set({ prohibitions }, 'prohibitions')} />
          <Limits />
        </div>
        <fieldset className="plain"><legend>Target mutu</legend>
          {QUALITY.map((q) => <Check key={q.id} id={`mutu-${q.id}`} checked={c.quality.includes(q.id)} onChange={(on) => set({ quality: on ? [...c.quality, q.id] : c.quality.filter((x) => x !== q.id) })}>{q.label}</Check>)}
        </fieldset>
      </details>
    </div>
  )
}
