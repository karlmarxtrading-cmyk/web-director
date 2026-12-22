import { create } from 'zustand'
import type { Density, Device, ProfileId, TaskTag } from '../design/types.ts'
import type { Finding, Project } from '../domain/types.ts'

export type EngineFilter = 'semua' | 'disarankan' | 'dipilih' | 'keputusan'

/** State presentasi. Tidak pernah masuk model, cadangan atau dokumen hasil. */
export interface UiState {
  openPages: string[]
  openComponents: string[]
  openEngines: string[]
  view: 'auto' | 'wide' | 'narrow'
  gallery: { task: TaskTag | ''; density: Density | ''; device: Device | ''; profile: ProfileId | ''; optional: 'all' | 'core' }
  engineFilter: EngineFilter
  engineQuery: string
  problems: 'none' | 'purpose' | 'pages' | 'engines'
  lastFocus: { projectId: string; fieldId: string; entityId: string } | null
  dialog: { kind: 'replace'; pageId: string } | { kind: 'removePage'; pageId: string } | { kind: 'removeProject' } | { kind: 'open' } | { kind: 'release'; capabilityId: string } | { kind: 'checkpoints' } | null
}
export const useUi = create<UiState>()(() => ({
  openPages: [], openComponents: [], openEngines: [], view: 'auto', gallery: { task: '', density: '', device: '', profile: '', optional: 'all' }, engineFilter: 'semua', engineQuery: '', problems: 'none', lastFocus: null, dialog: null,
}))
export const setUi = useUi.setState
export const toggleIn = (key: 'openPages' | 'openComponents' | 'openEngines', id: string, open?: boolean): void =>
  setUi((s) => { const has = s[key].includes(id); const want = open ?? !has; return want === has ? {} : { [key]: want ? [...s[key], id] : s[key].filter((x) => x !== id) } })

export const fieldId = (entity: string, path: string): string => `f-${entity}-${path}`

export function focusElement(id: string): boolean {
  const el = document.getElementById(id)
  if (!el) return false
  // Isian di dalam rincian tertutup dibuka dahulu.
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'center' })
  return document.activeElement === el
}

/** Membuka pemilik lalu memindahkan fokus. Urutan cadangan: isian, bagian, halaman, tahap. */
export function goTo(p: Project, entityId: string, path: string): void {
  const action = p.actions[entityId]
  const component = p.components[entityId] ?? (action?.componentId ? p.components[action.componentId] : Object.values(p.components).find((c) => action?.sharedId && c.definitionRef === action.sharedId))
  const pageId = component?.pageId ?? (p.pages[entityId] ? entityId : null)
  if (pageId) toggleIn('openPages', pageId, true)
  if (component) toggleIn('openComponents', component.id, true)
  const cap = p.capabilities[entityId]
  if (cap) { toggleIn('openEngines', cap.id, true); setUi({ engineFilter: 'semua', engineQuery: '' }) }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const tries = [fieldId(entityId, path), `h-${entityId}`, component && `h-${component.id}`, pageId && `h-${pageId}`, cap ? 'judul-engine' : p.purposeDone ? 'judul-halaman' : 'judul-tujuan', 'judul-tujuan']
    for (const id of tries) if (id && focusElement(id)) return
  }))
}
export function goToFinding(p: Project, f: Finding): void {
  const id = f.entityIds[0]
  if (id && f.ruleId !== 'R19') {
    // Konflik antarkemampuan menuju kemampuan yang dapat diubah.
    goTo(p, id, f.fieldPath)
    return
  }
  const target = f.fieldPath === 'purpose' ? 'f-purpose' : f.fieldPath === 'review' ? 'f-review' : f.fieldPath.startsWith('profile') ? 'judul-gaya' : f.fieldPath === 'engines' ? 'f-engines' : 'judul-halaman'
  if (!focusElement(target)) focusElement('judul-halaman')
}
