import { SCHEMA_VERSION } from '../domain/types.ts'

type Json = Record<string, unknown>
export interface Migration { from: number; describe: string[]; run: (p: Json) => Json }

const STORES = ['save', 'create', 'update']

/** Setiap langkah menaikkan tepat satu versi dan bekerja pada salinan. */
export const MIGRATIONS: Migration[] = [
  {
    from: 1,
    describe: ['Aksi menyatakan secara eksplisit apakah hasilnya disimpan permanen.', 'Proyek menyimpan arsip area yang diganti dan ruang ekstensi.'],
    run: (p) => {
      const actions = Object.fromEntries(Object.entries((p['actions'] ?? {}) as Record<string, Json>).map(([k, a]) => [k, { ...a, permanent: STORES.includes(String(a['kind'])) }]))
      return { ...p, actions, archive: [], extensions: {}, schemaVersion: 2 }
    },
  },
]

export function migrate(input: Json): { project: Json; steps: string[] } {
  let project = structuredClone(input)
  const steps: string[] = []
  for (let v = Number(project['schemaVersion']); v < SCHEMA_VERSION; v++) {
    const m = MIGRATIONS.find((x) => x.from === v)
    if (!m) throw new Error(`Tidak ada jalur migrasi dari skema ${v}`)
    project = m.run(project)
    steps.push(...m.describe)
    if (project['schemaVersion'] !== v + 1) throw new Error(`Migrasi skema ${v} tidak menghasilkan skema ${v + 1}`)
  }
  return { project, steps }
}
