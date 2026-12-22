import { activeActions } from '../domain/project.ts'
import type { Action, Page, Project } from '../domain/types.ts'

export interface Edge { from: string; to: string; action: Action }

/** Relasi antarhalaman dari aksi aktif. Tujuan cadangan riwayat dihitung sebagai jalur. */
export function edges(p: Project): Edge[] {
  const out: Edge[] = []
  for (const { action, pageId } of activeActions(p)) {
    const t = action.target
    if (t.type === 'page' && p.pages[t.pageId]) out.push({ from: pageId, to: t.pageId, action })
    if (t.type === 'history' && p.pages[t.fallbackPageId]) out.push({ from: pageId, to: t.fallbackPageId, action })
  }
  return out
}

export const allows = (roleIds: readonly string[], role: string | null): boolean => role === null || roleIds.length === 0 || roleIds.includes(role)

/** Peran yang dihitung. Tanpa peran berarti satu pengunjung umum (null). */
export const audiences = (p: Project): (string | null)[] => (p.roles.length === 0 ? [null] : p.roles.map((r) => r.id))

export function reachable(p: Project, role: string | null, list: readonly Edge[] = edges(p)): Set<string> {
  const next = new Map<string, string[]>()
  for (const e of list) if (allows(e.action.roleIds, role)) next.set(e.from, [...(next.get(e.from) ?? []), e.to])
  const seen = new Set<string>()
  const open = (id: string) => allows(p.pages[id]?.roleIds ?? [], role)
  const queue = p.pageOrder.filter((id) => (id === p.startPageId || p.pages[id]?.entryMode === 'external') && open(id))
  for (const id of queue) seen.add(id)
  while (queue.length) {
    const id = queue.shift() as string
    for (const to of next.get(id) ?? []) {
      if (!seen.has(to) && open(to)) {
        seen.add(to)
        queue.push(to)
      }
    }
  }
  return seen
}

/** Halaman yang masih punya jalur ke sedikitnya satu halaman akhir. */
export function canFinish(p: Project, role: string | null, list: readonly Edge[] = edges(p)): Set<string> {
  const back = new Map<string, string[]>()
  for (const e of list) if (allows(e.action.roleIds, role)) back.set(e.to, [...(back.get(e.to) ?? []), e.from])
  const open = (id: string) => allows(p.pages[id]?.roleIds ?? [], role)
  const queue = p.pageOrder.filter((id) => p.pages[id]?.terminal && open(id))
  const seen = new Set(queue)
  while (queue.length) {
    for (const from of back.get(queue.shift() as string) ?? []) {
      if (!seen.has(from) && open(from)) {
        seen.add(from)
        queue.push(from)
      }
    }
  }
  return seen
}

/** Peran yang dituju sebuah halaman. */
export const intended = (p: Project, page: Page): (string | null)[] => audiences(p).filter((r) => allows(page.roleIds, r))
