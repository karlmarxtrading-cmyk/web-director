import { finalizeSteps } from '../compiler/compile.ts'
import type { FinalResult } from '../compiler/compile.ts'
import { catalog } from '../catalog/index.ts'
import type { Project } from '../domain/types.ts'
import type { CheckContext } from '../rules/evaluate.ts'
import type { CheckRequest, CheckResponse } from '../workers/protocol.ts'

export interface WorkerLike { postMessage(m: CheckRequest): void; terminate(): void; onmessage: ((e: MessageEvent<CheckResponse>) => void) | null; onerror: ((e: ErrorEvent) => void) | null }
export type CheckOutcome = { status: 'done'; result: FinalResult; via: 'worker' | 'main' } | { status: 'cancelled' }

/** Menjalankan pemeriksaan di worker. Bila worker gagal, langkah murni yang sama berjalan bertahap di thread utama. */
export class Checker {
  private worker: WorkerLike | null = null
  private broken = false
  private next = 0
  private cancelCurrent: (() => void) | null = null
  private readonly make: (() => WorkerLike) | null
  private readonly timeout: number

  constructor(make: (() => WorkerLike) | null, timeout = 20_000) {
    this.make = make
    this.timeout = timeout
  }

  /** Menyiapkan worker lebih awal agar tersedia saat jaringan putus. */
  warm(): boolean {
    if (this.worker) return true
    if (!this.make || this.broken) return false
    try { this.worker = this.make(); return true } catch { this.broken = true; return false }
  }

  cancel(): void {
    this.cancelCurrent?.()
    this.cancelCurrent = null
  }

  async run(project: Project, ctx: CheckContext = {}): Promise<CheckOutcome> {
    this.cancel()
    const requestId = ++this.next
    let cancelled = false
    const stopped = new Promise<{ status: 'cancelled' }>((r) => { this.cancelCurrent = () => { cancelled = true; r({ status: 'cancelled' }) } })
    if (this.warm() && this.worker) {
      const w = this.worker
      const answer = await Promise.race([stopped, new Promise<CheckResponse | null>((resolve) => {
        const timer = setTimeout(() => resolve(null), this.timeout)
        const finish = (v: CheckResponse | null) => { clearTimeout(timer); resolve(v) }
        w.onerror = () => finish(null)
        w.onmessage = (e) => {
          const m = e.data
          // Jawaban permintaan lama dibuang.
          if (m.requestId === requestId && m.projectId === project.id && m.revision === project.revision && m.catalogVersion === catalog.version) finish(m)
        }
        try { w.postMessage({ requestId, projectId: project.id, revision: project.revision, catalogVersion: catalog.version, project, ctx }) } catch { finish(null) }
      })])
      if (answer && 'status' in answer) return answer
      if (answer) return { status: 'done', result: answer.result, via: 'worker' }
      w.terminate()
      this.worker = null
      this.broken = true
    }
    const steps = finalizeSteps(project, ctx)
    for (;;) {
      await new Promise((r) => setTimeout(r, 0))
      if (cancelled) return { status: 'cancelled' }
      const s = steps.next()
      if (s.done) return { status: 'done', result: s.value, via: 'main' }
    }
  }
}
