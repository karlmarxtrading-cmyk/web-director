/** Hitungan memakai code point Unicode, tidak memotong pasangan surrogate. */
export const codePoints = (s: string): number => [...s].length
export const isBlank = (s: string): boolean => s.trim() === ''
export const withinLimit = (s: string, max: number): boolean => !isBlank(s) && codePoints(s.trim()) <= max

/** Kunci pembanding nama: trim, NFC, lipat kapital dan spasi. Teks asli tidak diubah. */
export const nameKey = (s: string): string => s.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase()

/** JSON kanonik dengan kunci terurut menurut code unit, bebas locale. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x === undefined ? null : x)).join(',')}]`
  if (v !== null && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}

/** cyrb53: sidik non-kriptografis yang stabil untuk mendeteksi perubahan fakta. */
export function fingerprint(v: unknown): string {
  const s = typeof v === 'string' ? v : canonical(v)
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).padStart(11, '0')
}

const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/
export function slugify(name: string): string {
  const s = name.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')
  if (!s) return 'proyek'
  return RESERVED.test(s) ? `${s}-proyek` : s
}

export function safeHttpsUrl(s: string): boolean {
  if (/[\s\p{Cc}]/u.test(s) || !/^https:\/\//i.test(s)) return false
  try {
    const u = new URL(s)
    return u.protocol === 'https:' && u.hostname !== '' && u.username === '' && u.password === ''
  } catch {
    return false
  }
}

/** Menyeragamkan akhir baris untuk keluaran tanpa menyentuh isi lain. */
export const lfTrim = (s: string): string => s.replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, '')
