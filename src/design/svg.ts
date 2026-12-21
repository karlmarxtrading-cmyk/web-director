/** Primitif SVG murni. Hanya elemen gambar yang diizinkan: svg, g, rect, circle, ellipse, path, line, text. */
export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const n = (v: number): string => String(Math.round(v * 10) / 10)

export const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, stroke = '', sw = 1): string =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" fill="${fill}"${r ? ` rx="${n(r)}"` : ''}${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`
export const circle = (x: number, y: number, r: number, fill: string, stroke = '', sw = 1): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`
export const path = (d: string, fill: string, stroke = '', sw = 1): string =>
  `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`
export const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, sw = 1): string =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${sw}"/>`

export interface TextOpt {
  size: number
  fill: string
  font: string
  weight?: number
  anchor?: 'start' | 'middle' | 'end'
  max?: number
}

/** Perkiraan lebar yang sengaja konservatif karena gambar SVG memakai huruf perangkat. */
export function textWidth(s: string, size: number, weight = 400, font = ''): number {
  if (/mono/i.test(font)) return [...s].length * size * 0.61
  let units = 0
  for (const ch of s) {
    units += /[ilI.,:;'|!·]/.test(ch) ? 0.3 : /[mwMW@%—]/.test(ch) ? 0.88 : /[A-Z0-9]/.test(ch) ? 0.66 : ch === ' ' ? 0.29 : 0.55
  }
  return units * size * (weight >= 600 ? 1.07 : 1)
}

export function fit(s: string, max: number, size: number, weight = 400, font = ''): string {
  if (textWidth(s, size, weight, font) <= max) return s
  const chars = [...s]
  while (chars.length > 1 && textWidth(chars.join('') + '…', size, weight, font) > max) chars.pop()
  return chars.join('').trimEnd() + '…'
}

export function text(x: number, y: number, s: string, o: TextOpt): string {
  const t = o.max === undefined ? s : fit(s, o.max, o.size, o.weight, o.font)
  return `<text x="${n(x)}" y="${n(y)}" font-family="${esc(o.font)}" font-size="${n(o.size)}" fill="${o.fill}"${o.weight ? ` font-weight="${o.weight}"` : ''}${o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}>${esc(t)}</text>`
}

export function wrap(s: string, max: number, size: number, weight = 400, font = ''): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of s.split(' ')) {
    const next = cur ? `${cur} ${w}` : w
    if (cur && textWidth(next, size, weight, font) > max) {
      out.push(cur)
      cur = w
    } else cur = next
  }
  if (cur) out.push(cur)
  return out
}

/** Teks berbaris. Mengembalikan markup dan posisi y sesudahnya. */
export function para(x: number, y: number, w: number, s: string, o: TextOpt, lh = 1.45, maxLines = 99): [string, number] {
  let lines = wrap(s, w, o.size, o.weight, o.font)
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    lines[maxLines - 1] = fit(`${lines[maxLines - 1]} …`, w, o.size, o.weight, o.font)
  }
  const body = lines.map((l, i) => text(x, y + o.size + i * o.size * lh, l, { ...o, max: w })).join('')
  return [body, y + lines.length * o.size * lh]
}
