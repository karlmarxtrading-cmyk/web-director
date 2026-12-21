import type { Project } from './types.ts'

export interface ProjectHead { id: string; name: string; revision: number; updatedAt: number }
export interface Checkpoint { key: string; projectId: string; label: string; revision: number; createdAt: number }
export type SaveOutcome = { status: 'saved'; revision: number } | { status: 'conflict'; storedRevision: number | null }

/** Batas penyimpanan proyek. Adapter dapat diganti tanpa mengubah domain atau tampilan. */
export interface ProjectRepository {
  list(): Promise<ProjectHead[]>
  load(id: string): Promise<unknown>
  /** Tulis bersyarat. base null berarti proyek belum pernah tersimpan. */
  save(project: Project, base: number | null): Promise<SaveOutcome>
  remove(id: string): Promise<void>
  addCheckpoint(project: Project, label: string): Promise<void>
  checkpoints(id: string): Promise<Checkpoint[]>
  loadCheckpoint(key: string): Promise<unknown>
  getSetting(key: string): Promise<unknown>
  setSetting(key: string, value: unknown): Promise<void>
  /** Perubahan dari tab lain. */
  subscribe(cb: (e: { projectId: string; revision: number | null }) => void): () => void
  close(): void
}

export interface FileExporter { save(name: string, text: string, type: string): { ok: true } | { ok: false; reason: string } }

/** Catatan teknis lokal. Tidak pernah memuat isi proyek dan tidak dikirim ke mana pun. */
export interface Diagnostics { note(event: string, detail?: Record<string, number | string>): void; entries(): { at: number; event: string; detail: Record<string, number | string> }[] }
