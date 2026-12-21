import type { Diagnostics } from '../domain/ports.ts'

export function memoryDiagnostics(limit = 200): Diagnostics {
  const list: { at: number; event: string; detail: Record<string, number | string> }[] = []
  return {
    note(event, detail = {}) {
      list.push({ at: Date.now(), event, detail })
      if (list.length > limit) list.shift()
    },
    entries: () => [...list],
  }
}
export const diagnostics = memoryDiagnostics()
