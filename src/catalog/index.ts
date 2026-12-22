import { CUSTOM_ENGINE, ENGINES } from '../../content/catalog/engines.ts'
import { PROFILES } from '../../content/catalog/profiles.ts'
import { RULES } from '../../content/catalog/rules.ts'
import { TEMPLATES } from '../../content/catalog/templates.ts'
import type { ProfileDef, ProfileId, TemplateDef } from '../design/types.ts'
import { CATALOG_VERSION } from '../domain/types.ts'
import type { EngineDef } from './types.ts'

export type { EngineDef } from './types.ts'

/** Port katalog. Pemanggil tidak bergantung pada letak data. */
export interface CatalogProvider {
  readonly version: string
  readonly templates: readonly TemplateDef[]
  readonly profiles: readonly ProfileDef[]
  readonly engines: readonly EngineDef[]
  template(ref: { id: string; version: number } | null): TemplateDef | undefined
  engine(id: string): EngineDef | undefined
  profile(id: ProfileId): ProfileDef
}

const templateIndex = new Map(TEMPLATES.map((t) => [`${t.id}@${t.version}`, t]))
const engineIndex = new Map([...ENGINES, CUSTOM_ENGINE].map((e) => [e.id, e]))
const profileIndex = new Map(PROFILES.map((p) => [p.id, p]))

export const catalog: CatalogProvider = {
  version: CATALOG_VERSION,
  templates: TEMPLATES,
  profiles: PROFILES,
  engines: ENGINES,
  template: (ref) => (ref ? templateIndex.get(`${ref.id}@${ref.version}`) : undefined),
  engine: (id) => engineIndex.get(id),
  profile: (id) => {
    const p = profileIndex.get(id)
    if (!p) throw new Error(`Profil tidak dikenal: ${id}`)
    return p
  },
}

export { CUSTOM_ENGINE, ENGINES, PROFILES, RULES, TEMPLATES }
export const RULE_INDEX = new Map(RULES.map((r) => [r.id, r]))

const fold = (s: string): string => s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()

/** Pencarian lokal: semua kata harus cocok dengan nama, istilah teknis, ID, sinonim atau contoh. */
export function searchEngines(query: string, list: readonly EngineDef[] = ENGINES): EngineDef[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return [...list]
  return list
    .map((e) => {
      const strong = fold([e.id, e.name, e.tech, ...e.synonyms].join(' '))
      const weak = fold([e.purpose, e.example].join(' '))
      const hit = words.every((w) => strong.includes(w) || weak.includes(w))
      return { e, score: hit ? (words.every((w) => strong.includes(w)) ? 2 : 1) : 0 }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.e.id < b.e.id ? -1 : 1))
    .map((x) => x.e)
}
