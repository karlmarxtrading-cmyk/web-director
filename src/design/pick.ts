import type { Command, SlotSeed } from '../domain/types.ts'
import { layout } from './compose.ts'
import type { TemplateDef } from './types.ts'

export const readingOrder = (t: TemplateDef): string[] => layout({ template: t, view: 'wide' }).slots.map((s) => s.key)

/** Perintah pemilihan desain. Area opsional ikut hanya bila diminta. */
export function pickTemplate(pageId: string, t: TemplateDef, optional: 'all' | 'core' | readonly string[], mapping: Record<string, string> = {}): Command {
  const slots: SlotSeed[] = t.slots
    .filter((s) => !s.optional || optional === 'all' || (optional !== 'core' && optional.includes(s.key)) || mapping[s.key] !== undefined)
    .map((s) => ({ key: s.key, kind: s.kind, name: s.name }))
  return { op: 'template/set', pageId, template: { id: t.id, version: t.version }, slots, mapping, order: readingOrder(t) }
}

export interface OldArea { slotKey: string; kind: string; label: string; actionKinds: string[]; filled: boolean }
export interface SlotMatch { to: string; candidates: string[]; chosen: string | null; ambiguous: boolean }

/**
 * Pencocokan peran semantik. Kunci yang sama selalu didahulukan. Tanpa kunci yang sama,
 * calon harus sejenis, serumpun kunci dan aksinya didukung. Lebih dari satu calon harus dipilih manual.
 * Koordinat dan nomor urut tidak pernah dipakai.
 */
export function matchSlots(old: readonly OldArea[], next: TemplateDef): SlotMatch[] {
  const exact = new Set(next.slots.filter((s) => old.some((o) => o.slotKey === s.key && o.kind === s.kind)).map((s) => s.key))
  const family = (k: string) => k.split('.')[0]
  return next.slots.map((s) => {
    if (exact.has(s.key)) return { to: s.key, candidates: [s.key], chosen: s.key, ambiguous: false }
    const candidates = old
      .filter((o) => !exact.has(o.slotKey) && o.kind === s.kind && o.actionKinds.every((a) => s.allowedActions.includes(a)))
      .filter((o) => o.filled)
      .map((o) => o.slotKey)
    const related = candidates.filter((k) => family(k) === family(s.key))
    return { to: s.key, candidates, chosen: null, ambiguous: related.length > 1 || candidates.length > 1 }
  }).map((m, _i, all) => {
    // Satu calon yang tidak diperebutkan area lain cukup jelas untuk diusulkan.
    const only = m.candidates[0]
    if (m.chosen || m.candidates.length !== 1 || only === undefined) return m
    const contested = all.filter((x) => !x.chosen && x.candidates.includes(only)).length > 1
    return contested ? { ...m, ambiguous: true } : { ...m, chosen: only }
  })
}
