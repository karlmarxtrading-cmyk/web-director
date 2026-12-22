import { create } from 'zustand'
import type { PrdDocument } from '../compiler/compile.ts'
import { applyCommand, CommandError } from '../domain/reducer.ts'
import { createProject, uiFingerprint } from '../domain/project.ts'
import type { ProjectHead, ProjectRepository } from '../domain/ports.ts'
import { LIMITS } from '../domain/types.ts'
import type { Command, Finding, Project, Remedy } from '../domain/types.ts'
import { blobExporter, PRD_TYPE } from '../infra/exporter.ts'
import { Checker } from '../infra/checker.ts'
import type { WorkerLike } from '../infra/checker.ts'
import { DexieRepository } from '../infra/db.ts'
import { diagnostics } from '../infra/diagnostics.ts'
import { asCopy, validateProject } from '../infra/backup.ts'
import { blocking, capabilityFacts, evaluate } from '../rules/evaluate.ts'
import type { CheckStage } from '../rules/evaluate.ts'
import { randomId } from './ids.ts'
import { Saver } from './saver.ts'
import type { SaveState } from './saver.ts'

export type ExportStatus = 'idle' | 'checking' | 'building' | 'available' | 'failed' | 'stale'
interface History { past: Project[]; future: Project[]; group: string | null; at: number }

export interface WorkState {
  boot: 'loading' | 'choose' | 'ready'
  heads: ProjectHead[]
  project: Project
  save: SaveState | 'new'
  storedRevision: number | null
  history: History
  exportStatus: ExportStatus
  exportNote: string
  document: PrdDocument | null
  downloadNote: string
  notice: string
  /** proyek:revisi terakhir yang diunduh sebagai cadangan. */
  backedUp: string
  /** Desain yang berkasnya tidak cocok dengan manifest. */
  brokenAssets: string[]
}

/** State kerja tunggal. State presentasi berada di ui.ts. */
export const useWork = create<WorkState>()(() => ({
  boot: 'loading', heads: [], project: createProject(randomId()), save: 'new', storedRevision: null, history: { past: [], future: [], group: null, at: 0 },
  exportStatus: 'idle', exportNote: '', document: null, downloadNote: '', notice: '', backedUp: '', brokenAssets: [],
}))
const set = useWork.setState
const get = useWork.getState

let repo: ProjectRepository | null = null
const saver = new Saver(() => repo, (save, stored) => {
  set({ save, storedRevision: stored === undefined ? saver.storedRevision : stored })
  if (save === 'saved') void refreshHeads()
})
export const checker = new Checker(typeof Worker === 'undefined' ? null : () => new Worker(new URL('../workers/check.worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike)

export const notify = (notice: string): void => set({ notice })

async function refreshHeads(): Promise<void> {
  try { if (repo) set({ heads: await repo.list() }) } catch { /* daftar lama tetap dipakai */ }
}

export async function boot(make: () => ProjectRepository = () => new DexieRepository()): Promise<void> {
  try {
    repo = make()
    const heads = await repo.list()
    repo.subscribe((e) => {
      void refreshHeads()
      if (e.projectId === get().project.id) saver.external(e.revision)
    })
    set({ heads, boot: heads.length > 0 ? 'choose' : 'ready' })
  } catch (e) {
    diagnostics.note('storage-unavailable', { name: (e as Error).name })
    set({ boot: 'ready', save: 'memory-only' })
  }
  if (get().boot === 'ready') saver.attach(get().project.id, null)
}

const fresh = { exportStatus: 'idle' as const, exportNote: '', document: null, downloadNote: '', history: { past: [], future: [], group: null, at: 0 } }

/** Pekerjaan yang belum tersimpan hanya boleh ditinggalkan setelah revisi itu dicadangkan. */
const mayLeave = (): boolean => {
  const { project: p, backedUp } = get()
  if (!saver.hasPending || backedUp === `${p.id}:${p.revision}`) return true
  notify('Perubahan proyek aktif belum tersimpan. Unduh cadangan atau coba simpan lagi dahulu.')
  return false
}
export const markBackedUp = (): void => { const p = get().project; set({ backedUp: `${p.id}:${p.revision}` }) }
export async function startNew(): Promise<boolean> {
  await saver.flush()
  if (!mayLeave()) return false
  newProject()
  return true
}

export function newProject(): void {
  const project = createProject(randomId())
  saver.attach(project.id, null)
  set({ project, boot: 'ready', save: repo ? 'new' : 'memory-only', storedRevision: null, ...fresh })
}

/** Proyek yang sah menggantikan proyek aktif. Yang cacat tidak pernah menyentuh state kerja. */
export async function openProject(id: string): Promise<{ ok: boolean; reason?: string; raw?: unknown }> {
  await saver.flush()
  if (id !== get().project.id && !mayLeave()) return { ok: false, reason: get().notice }
  let raw: unknown
  try { raw = await repo?.load(id) } catch { return { ok: false, reason: 'Penyimpanan tidak dapat dibaca.' } }
  if (raw === undefined) return { ok: false, reason: 'Proyek tidak ditemukan di perangkat ini.' }
  const v = await validateProject(raw)
  if (!v.ok) return { ok: false, reason: v.reason, raw }
  saver.attach(id, v.project.revision)
  set({ project: v.project, boot: 'ready', save: 'saved', storedRevision: v.project.revision, ...fresh })
  return { ok: true }
}

/** Menyimpan model sebagai proyek baru, dipakai duplikasi, cadangan dan salinan konflik. */
export async function adopt(p: Project, name = p.name): Promise<boolean> {
  if (get().save !== 'conflict') await saver.flush()
  if (p !== get().project && !mayLeave()) return false
  const project = asCopy(p, randomId(), name)
  saver.attach(project.id, null)
  set({ project, boot: 'ready', save: repo ? 'dirty' : 'memory-only', storedRevision: null, ...fresh })
  if (repo) await saver.retry(project)
  return true
}

export async function removeProject(id: string): Promise<void> {
  if (id === get().project.id) saver.attach(id, null)
  await repo?.remove(id)
  await refreshHeads()
  if (id === get().project.id) {
    newProject()
    if (get().heads.length > 0) set({ boot: 'choose' })
  }
}

export const flush = (): Promise<void> => saver.flush()
export const retrySave = async (): Promise<void> => {
  if (!repo) {
    try { const r = new DexieRepository(); await r.list(); repo = r } catch { return notify('Penyimpanan masih tidak tersedia. Unduh cadangan agar pekerjaan aman.') }
  }
  await saver.retry(get().project)
}
export const listCheckpoints = async () => { try { return (await repo?.checkpoints(get().project.id)) ?? [] } catch { return [] } }
export async function restoreCheckpoint(key: string): Promise<void> {
  const v = await validateProject(await repo?.loadCheckpoint(key))
  if (!v.ok) return notify(v.reason)
  dispatch({ op: 'restore', snapshot: v.project }, { checkpoint: 'Sebelum memulihkan titik lama' })
}

export interface DispatchOptions { group?: string; checkpoint?: string }

/** Satu-satunya jalan mengubah proyek. Mengembalikan pesan galat, atau null bila berhasil. */
export function dispatch(command: Command, o: DispatchOptions = {}): string | null {
  const s = get()
  let project: Project
  try {
    project = applyCommand(s.project, { projectId: s.project.id, baseRevision: s.project.revision, seed: randomId(9), command })
  } catch (e) {
    if (!(e instanceof CommandError)) throw e
    notify(e.message)
    return e.message
  }
  if (project === s.project) return null
  if (o.checkpoint && repo && s.save !== 'memory-only') void repo.addCheckpoint(s.project, o.checkpoint).catch(() => diagnostics.note('checkpoint-failed'))
  const now = Date.now()
  const merge = o.group !== undefined && o.group === s.history.group && now - s.history.at < 1500
  const past = merge ? s.history.past : [...s.history.past, s.project].slice(-LIMITS.undo)
  set({ project, notice: '', history: { past, future: [], group: o.group ?? null, at: now }, ...(s.document ? { exportStatus: 'stale' as const } : {}) })
  saver.push(project, o.group === undefined)
  return null
}

function travel(from: 'past' | 'future'): void {
  const s = get()
  const list = s.history[from]
  const target = from === 'past' ? list[list.length - 1] : list[0]
  if (!target) return
  const project = applyCommand(s.project, { projectId: s.project.id, baseRevision: s.project.revision, seed: randomId(9), command: { op: 'restore', snapshot: target } })
  const history: History = from === 'past'
    ? { past: list.slice(0, -1), future: [s.project, ...s.history.future].slice(0, LIMITS.undo), group: null, at: 0 }
    : { past: [...s.history.past, s.project].slice(-LIMITS.undo), future: list.slice(1), group: null, at: 0 }
  set({ project, history, ...(s.document ? { exportStatus: 'stale' as const } : {}) })
  saver.push(project, true)
}
export const undo = (): void => travel('past')
export const redo = (): void => travel('future')

/** Menerapkan usulan yang dipilih pengguna beserta catatan keputusannya. */
export function applyRemedy(f: Finding, r: Remedy, reason = ''): string | null {
  const p = get().project
  const ruleId = f.decides ?? f.ruleId
  if (r.decision) return dispatch({ op: 'decision/record', ruleId, affectedIds: f.entityIds, prior: f.explanation, chosen: r.decision.chosen, reason, inputFingerprint: f.fingerprint })
  if (!r.commands) return null
  const capabilities = f.entityIds.filter((id) => p.capabilities[id])
  if (!['R06', 'R07', 'R08', 'R09', 'R17', 'R23'].includes(ruleId)) return dispatch({ op: 'batch', commands: r.commands, label: r.label })
  // Fakta keputusan diambil dari hasil perubahan, bukan dari keadaan sebelum konflik selesai.
  let after: Project
  try { after = applyCommand(p, { projectId: p.id, baseRevision: p.revision, seed: 'pratinjau', command: { op: 'batch', commands: r.commands, label: r.label } }) } catch (e) { notify((e as Error).message); return (e as Error).message }
  return dispatch({ op: 'batch', label: r.label, commands: [...r.commands, { op: 'decision/record', ruleId, affectedIds: capabilities, prior: f.explanation, chosen: r.label, reason, inputFingerprint: capabilityFacts(after, capabilities) }] }, { checkpoint: `Sebelum: ${r.label}`.slice(0, 80) })
}

export const findingsFor = (p: Project, stage: CheckStage, brokenAssets = get().brokenAssets): Finding[] => evaluate(p, stage, { brokenAssets }).findings

/** F02. */
export function finishPurpose(): Finding[] {
  const list = findingsFor(get().project, 'purpose').filter((f) => f.stage === 'purpose')
  if (list.length === 0 && !get().project.purposeDone) dispatch({ op: 'project/update', patch: { purposeDone: true } })
  return list
}

/** F07. */
export async function finishUi(): Promise<Finding[]> {
  const r = evaluate(get().project, 'pages', { brokenAssets: get().brokenAssets })
  const list = blocking(r.findings)
  if (list.length === 0) {
    const p = get().project
    dispatch({ op: 'batch', label: 'Selesai UI', commands: [...r.obsoleteDecisions.map((id): Command => ({ op: 'decision/archive', decisionId: id })), { op: 'stage/uiPassed', fingerprint: uiFingerprint(p) }] })
  }
  await flush()
  return list
}

let finalizing = false
/** F09. Satu pekerjaan pada satu waktu, satu unduhan untuk satu persetujuan. */
export async function finishEngines(): Promise<Finding[]> {
  if (finalizing) return []
  finalizing = true
  try {
    const pre = evaluate(get().project, 'engines', { brokenAssets: get().brokenAssets })
    if (pre.obsoleteDecisions.length) dispatch({ op: 'batch', label: 'Arsipkan keputusan', commands: pre.obsoleteDecisions.map((id): Command => ({ op: 'decision/archive', decisionId: id })) })
    set({ exportStatus: 'checking', exportNote: 'Memeriksa seluruh proyek…' })
    await flush()
    const snapshot = get().project
    const started = performance.now()
    const out = await checker.run(snapshot, { brokenAssets: get().brokenAssets })
    if (out.status === 'cancelled') { set({ exportStatus: 'idle', exportNote: 'Pemeriksaan dibatalkan.' }); return [] }
    performance.measure('periksa-lengkap', { start: started, end: performance.now() })
    diagnostics.note('finalize', { ms: Math.round(performance.now() - started), via: out.via })
    const now = get().project
    if (now.id !== snapshot.id || now.revision !== snapshot.revision) { set({ exportStatus: get().document ? 'stale' : 'idle', exportNote: 'Isi berubah, periksa kembali.' }); return [] }
    if (!out.result.ok) { set({ exportStatus: 'failed', exportNote: out.result.error ? `Dokumen tidak dapat disusun: ${out.result.error}. Unduh cadangan agar pekerjaan aman.` : 'Masih ada yang perlu diputuskan.' }); return blocking(out.result.findings) }
    set({ exportStatus: 'building' })
    set({ document: out.result.document, exportStatus: 'available', exportNote: '' })
    download('prd')
    return []
  } finally { finalizing = false }
}

/** Unduh ulang memakai dokumen yang sudah dibuat tanpa mengubah revisi. */
export function download(ext: 'prd' | 'md'): void {
  const { document: d, exportStatus } = get()
  if (!d || exportStatus !== 'available') return
  const name = `${d.slug}.${ext}`
  const r = blobExporter.save(name, d.text, PRD_TYPE)
  set({ downloadNote: r.ok ? `Unduhan disiapkan: ${name}. Periksa folder unduhan browser.` : 'Browser menahan unduhan. Pakai Unduh .prd lagi atau salin teks di bawah.' })
}

export const uiStale = (p: Project): boolean => p.uiPassed !== null && p.uiPassed !== uiFingerprint(p)
