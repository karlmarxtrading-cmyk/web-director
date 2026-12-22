import type { ProfileDef, TemplateDef, Tokens } from './types.ts'

const channel = (v: number): number => {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
export const isHex = (s: string): boolean => /^#[0-9a-fA-F]{6}$/.test(s)

export function luminance(hex: string): number {
  const v = parseInt(hex.slice(1), 16)
  return 0.2126 * channel((v >> 16) & 255) + 0.7152 * channel((v >> 8) & 255) + 0.0722 * channel(v & 255)
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** Pasangan teks yang wajib memenuhi 4,5:1. */
export const TEXT_PAIRS: readonly [keyof Tokens, keyof Tokens, string][] = [
  ['ink', 'canvas', 'Teks utama pada kanvas'],
  ['ink', 'surface', 'Teks utama pada permukaan'],
  ['muted', 'canvas', 'Teks sekunder pada kanvas'],
  ['muted', 'surface', 'Teks sekunder pada permukaan'],
  ['onPrimary', 'primary', 'Teks tombol utama'],
  ['onAccent', 'accent', 'Teks pada aksen'],
]

export function failingPairs(t: Tokens): { label: string; fg: string; bg: string; ratio: number }[] {
  const out: { label: string; fg: string; bg: string; ratio: number }[] = []
  for (const [f, b, label] of TEXT_PAIRS) {
    const fg = String(t[f])
    const bg = String(t[b])
    const ratio = isHex(fg) && isHex(bg) ? contrast(fg, bg) : 0
    if (ratio < 4.5) out.push({ label, fg, bg, ratio: Math.floor(ratio * 100) / 100 })
  }
  return out
}

export function templateTokens(t: TemplateDef, profiles: readonly ProfileDef[]): Tokens {
  const p = profiles.find((q) => q.id === t.profile)
  if (!p) throw new Error(`Profil tidak dikenal: ${t.profile}`)
  return { ...p.tokens, ...t.tweak }
}
