/** Operator data terbatas untuk syarat. Tidak ada kode yang dijalankan dari data. */
export type Cond =
  | { all: Cond[] }
  | { any: Cond[] }
  | { not: Cond }
  | { active: string }
  | { config: [engine: string, key: string]; in: string[] }
  | { constraint: 'account' | 'data'; in: string[] }

/** Kebutuhan sebuah kemampuan. */
export type Need =
  | { requires: string; with?: { key: string; in: string[] } }
  | { allOf: Need[] }
  | { anyOf: Need[] }

export interface Dependency {
  /** Hanya berlaku bila konfigurasi pemilik cocok. */
  when?: { key: string; in: string[] }
  need: Need
  reason: string
  /** Aturan yang melaporkan kekurangan ini. Bawaan DEP. */
  rule?: 'R06' | 'R11'
}

export interface ConfigField {
  key: string
  label: string
  hint: string
  options?: [value: string, label: string][]
  when?: { key: string; in: string[] }
  /** Aturan khusus yang melaporkan kekosongan bidang ini. Bawaan BENTUK. */
  rule?: 'R11' | 'R17'
}

export interface EngineDef {
  id: string
  /** Istilah awam tampil lebih dahulu. */
  name: string
  tech: string
  synonyms: string[]
  purpose: string
  example: string
  when: string
  trigger: string
  impact: string
  limits: string
  alternatives: string
  fields: ConfigField[]
  depends: Dependency[]
  excludes: { engine: string; reason: string }[]
  suggests: string[]
  /** Konfigurasi yang membuat kemampuan ini memerlukan jaringan. */
  network: { key: string; in: string[] } | null
  tests: { success: string; failure: string }
}
