import { catalog, CUSTOM_ENGINE } from '../catalog/index.ts'
import type { Cond, EngineDef, Need } from '../catalog/types.ts'
import type { Capability, Project } from '../domain/types.ts'
import { isBlank } from '../domain/text.ts'

export const activeCapabilities = (p: Project): Capability[] =>
  Object.values(p.capabilities).filter((c) => c.active).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
export const byEngine = (p: Project, ref: string): Capability | undefined => activeCapabilities(p).find((c) => c.engineRef === ref)
export const engineOf = (c: Capability): EngineDef => (c.engineRef === 'X' ? CUSTOM_ENGINE : catalog.engine(c.engineRef)) ?? CUSTOM_ENGINE

/** Evaluator kondisi deklaratif. Hanya operator pada tipe Cond yang dikenal. */
export function test(cond: Cond, p: Project): boolean {
  if ('all' in cond) return cond.all.every((c) => test(c, p))
  if ('any' in cond) return cond.any.some((c) => test(c, p))
  if ('not' in cond) return !test(cond.not, p)
  if ('active' in cond) return byEngine(p, cond.active) !== undefined
  if ('config' in cond) return cond.in.includes(byEngine(p, cond.config[0])?.config[cond.config[1]] ?? '')
  return cond.in.includes(p.targetConstraints[cond.constraint])
}

export const needsNetwork = (c: Capability): boolean => {
  const n = engineOf(c).network
  return n !== null && n.in.includes(c.config[n.key] ?? '')
}

export function satisfied(n: Need, p: Project): boolean {
  if ('allOf' in n) return n.allOf.every((x) => satisfied(x, p))
  if ('anyOf' in n) return n.anyOf.some((x) => satisfied(x, p))
  const c = byEngine(p, n.requires)
  return c !== undefined && (!n.with || n.with.in.includes(c.config[n.with.key] ?? ''))
}

export interface Leaf { requires: string; with?: { key: string; in: string[] } }
/** Daftar alternatif setara. Lebih dari satu berarti pengguna harus memilih. */
export function alternatives(n: Need): Leaf[][] {
  if ('requires' in n) return [[n]]
  if ('anyOf' in n) return n.anyOf.flatMap(alternatives)
  return n.allOf.reduce<Leaf[][]>((acc, x) => acc.flatMap((a) => alternatives(x).map((b) => [...a, ...b])), [[]])
}

const live = (d: { when?: { key: string; in: string[] } }, c: Capability): boolean => !d.when || d.when.in.includes(c.config[d.when.key] ?? '')

export const fieldsOf = (c: Capability) => engineOf(c).fields.filter((f) => live(f, c))
export const dependsOf = (c: Capability) => engineOf(c).depends.filter((d) => live(d, c))
export const missingFields = (c: Capability) =>
  fieldsOf(c).filter((f) => {
    const v = c.config[f.key] ?? ''
    return f.options ? !f.options.some(([x]) => x === v) : isBlank(v)
  })

/** Kebutuhan transitif dari satu kemampuan, dengan himpunan visited agar selalu berhenti. */
export function transitive(ref: string, engines: readonly EngineDef[] = catalog.engines): string[] {
  const index = new Map(engines.map((e) => [e.id, e]))
  const visited = new Set<string>()
  const walk = (id: string) => {
    for (const d of index.get(id)?.depends ?? []) {
      for (const leaf of alternatives(d.need).flat()) {
        if (visited.has(leaf.requires)) continue
        visited.add(leaf.requires)
        walk(leaf.requires)
      }
    }
  }
  walk(ref)
  return [...visited].sort()
}

/**
 * Cacat katalog: kemampuan yang tidak mungkin dipenuhi karena rujukan hilang atau siklus tanpa jalan keluar.
 * Titik tetap terkecil: sebuah kemampuan terpenuhi bila semua kebutuhannya punya alternatif yang terpenuhi.
 */
export function catalogDefects(engines: readonly EngineDef[] = catalog.engines): string[] {
  const ids = new Set(engines.map((e) => e.id))
  const errors: string[] = []
  for (const e of engines) {
    for (const d of e.depends) for (const l of alternatives(d.need).flat()) if (!ids.has(l.requires)) errors.push(`${e.id} merujuk ${l.requires} yang tidak ada`)
    for (const x of e.excludes) if (!ids.has(x.engine)) errors.push(`${e.id} mengecualikan ${x.engine} yang tidak ada`)
    for (const x of e.suggests) if (!ids.has(x)) errors.push(`${e.id} menyarankan ${x} yang tidak ada`)
  }
  const ok = new Set<string>()
  for (let changed = true; changed; ) {
    changed = false
    for (const e of engines) {
      if (!ok.has(e.id) && e.depends.every((d) => alternatives(d.need).some((alt) => alt.every((l) => ok.has(l.requires))))) {
        ok.add(e.id)
        changed = true
      }
    }
  }
  for (const e of engines) if (!ok.has(e.id)) errors.push(`${e.id} berada dalam ketergantungan yang tidak dapat dipenuhi`)
  return errors
}

export const parseList = (s: string | undefined): string[] => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean)
/** Kunci kemampuan yang dikecualikan dari cakupan luring sebagian. */
export const offlineExceptions = (e18: Capability): string[] => (e18.config['mode'] === 'partial' ? parseList(e18.config['exceptions']) : [])

export const OFFLINE_BEHAVIOR: Record<string, string> = {
  tunda: 'ditunda sampai jaringan kembali',
  batal: 'dibatalkan dengan pesan',
  ulang: 'gagal dengan pesan dan dapat dicoba ulang',
}

export const persistentStorage = (p: Project): boolean =>
  ['local', 'server', 'hybrid'].includes(byEngine(p, 'E21')?.config['location'] ?? '') || byEngine(p, 'E22')?.config['provides'] === 'storage'

export const allowedConfigKeys = (ref: string): Set<string> => {
  const e = ref === 'X' ? CUSTOM_ENGINE : catalog.engine(ref)
  return new Set([...(e?.fields.map((f) => f.key) ?? []), ...(ref === 'E18' ? ['exceptions', 'offlineMessage'] : [])])
}
export const isAllowedConfigKey = (ref: string, key: string): boolean => allowedConfigKeys(ref).has(key) || (ref === 'E18' && /^offline\.(E\d\d|K\d{3,})$/.test(key))
