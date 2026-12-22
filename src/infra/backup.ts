import { catalog } from '../catalog/index.ts'
import { invariantErrors } from '../domain/project.ts'
import { canonical, fingerprint, safeHttpsUrl, slugify } from '../domain/text.ts'
import { BACKUP_FORMAT, COMPILER_VERSION, LIMITS, RULE_VERSION, SCHEMA_VERSION } from '../domain/types.ts'
import type { Project } from '../domain/types.ts'
import { isAllowedConfigKey } from '../rules/resolver.ts'
import { migrate } from './migrate.ts'

export type BackupResult =
  | { status: 'ok'; project: Project; migration: string[]; original: string }
  | { status: 'readonly'; reason: string; summary: { name: string; pages: number; schemaVersion: number; catalogVersion: string }; original: string }
  | { status: 'rejected'; reason: string }

export const backupName = (p: Project): string => `${slugify(p.name)}.director.json`

export function serializeBackup(p: Project): string {
  const text = `${JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, schemaVersion: p.schemaVersion, catalogVersion: p.catalogVersion, ruleVersion: RULE_VERSION, compilerVersion: COMPILER_VERSION, checksum: fingerprint(canonical(p)), project: p }, null, 1)}\n`
  if (new TextEncoder().encode(text).length > LIMITS.importBytes) throw new Error('Cadangan melebihi 10 MiB. Hapus halaman yang tidak dipakai atau bagi proyek menjadi dua, lalu cadangkan lagi.')
  return text
}

/** Menghitung kedalaman dari teks sebelum objek apa pun dibentuk. */
export function jsonDepth(text: string): number {
  let depth = 0
  let max = 0
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (quoted) {
      if (c === 92) i++
      else if (c === 34) quoted = false
    } else if (c === 34) quoted = true
    else if (c === 123 || c === 91) max = Math.max(max, ++depth)
    else if (c === 125 || c === 93) depth--
  }
  return max
}

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype'])
function dangerousKey(v: unknown): string | null {
  const stack: unknown[] = [v]
  while (stack.length) {
    const x = stack.pop()
    if (x === null || typeof x !== 'object') continue
    for (const k of Object.keys(x)) {
      if (FORBIDDEN.has(k)) return k
      stack.push((x as Record<string, unknown>)[k])
    }
  }
  return null
}

/** Pemeriksaan isi yang tidak dapat dinyatakan skema. */
export function semanticErrors(p: Project): string[] {
  const e = invariantErrors(p)
  for (const a of Object.values(p.actions)) if (a.target.type === 'url' && a.target.url !== '' && !safeHttpsUrl(a.target.url)) e.push(`alamat luar pada ${a.key} bukan HTTPS yang sah`)
  for (const c of Object.values(p.capabilities)) for (const k of Object.keys(c.config)) if (!isAllowedConfigKey(c.engineRef, k)) e.push(`konfigurasi ${k} pada ${c.key} tidak dikenal`)
  return e
}

export async function validateProject(data: unknown): Promise<{ ok: true; project: Project } | { ok: false; reason: string }> {
  const { validateDraft } = await import('../generated/validators.js')
  if (!validateDraft(data)) {
    const e = validateDraft.errors?.[0]
    return { ok: false, reason: `Bentuk data tidak sah pada ${e?.instancePath || 'akar'} (${e?.keyword ?? 'bentuk'}).` }
  }
  const errors = semanticErrors(data as Project)
  return errors.length ? { ok: false, reason: `Hubungan data tidak sah: ${errors.slice(0, 3).join('; ')}.` } : { ok: true, project: data as Project }
}

export async function parseBackup(text: string): Promise<BackupResult> {
  const no = (reason: string): BackupResult => ({ status: 'rejected', reason })
  if (new TextEncoder().encode(text).length > LIMITS.importBytes) return no('Berkas melebihi 10 MiB.')
  if (jsonDepth(text) > LIMITS.importDepth) return no(`Susunan berkas lebih dalam dari ${LIMITS.importDepth} tingkat.`)
  let data: unknown
  try { data = JSON.parse(text) } catch { return no('Berkas rusak atau bukan JSON.') }
  const bad = dangerousKey(data)
  if (bad) return no(`Berkas memuat kunci terlarang “${bad}”.`)
  const { validateBackup } = await import('../generated/validators.js')
  if (!validateBackup(data)) return no('Ini bukan cadangan UI/UX DIRECTOR yang dikenali.')
  const b = data as { schemaVersion: number; catalogVersion: string; checksum: string; project: Record<string, unknown> }
  const raw = b.project
  const readonly = (reason: string): BackupResult => ({ status: 'readonly', reason, original: text, summary: { name: String(raw['name'] ?? '').slice(0, 200), pages: Array.isArray(raw['pageOrder']) ? raw['pageOrder'].length : 0, schemaVersion: b.schemaVersion, catalogVersion: b.catalogVersion } })
  if (raw['schemaVersion'] !== b.schemaVersion) return no('Versi pada berkas saling bertentangan.')
  if (fingerprint(canonical(raw)) !== b.checksum) return no('Isi berkas berubah atau terpotong sejak dibuat.')
  if (b.schemaVersion > SCHEMA_VERSION) return readonly('Cadangan dibuat dengan versi yang lebih baru.')
  if (b.catalogVersion !== catalog.version || raw['catalogVersion'] !== b.catalogVersion) return readonly(`Katalog ${b.catalogVersion} tidak tersedia di versi ini.`)
  let migrated: ReturnType<typeof migrate>
  try { migrated = migrate(raw) } catch (e) { return no(`Migrasi gagal: ${(e as Error).message}. Berkas asli tidak berubah.`) }
  const checked = await validateProject(migrated.project)
  if (!checked.ok) return no(checked.reason)
  return { status: 'ok', project: checked.project, migration: migrated.steps, original: text }
}

/** Cadangan dibuka sebagai salinan baru sehingga proyek asal tidak tertimpa. */
export const asCopy = (p: Project, id: string, name = p.name): Project => ({ ...structuredClone(p), id, name })
