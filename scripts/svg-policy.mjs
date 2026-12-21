/** Daftar izin elemen dan atribut gambar. Apa pun di luar daftar menghentikan build. */
const ELEMENTS = new Set(['svg', 'g', 'rect', 'circle', 'ellipse', 'line', 'path', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'clipPath'])
const ATTRS = new Set(['xmlns', 'viewBox', 'width', 'height', 'id', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-variant-numeric', 'letter-spacing', 'text-anchor', 'transform', 'clip-path'])

export function checkSvg(svg) {
  const errors = []
  if (/<!|<\?|&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(svg)) errors.push('deklarasi atau entitas tidak diizinkan')
  for (const m of svg.matchAll(/<\/?([A-Za-z:]+)([^>]*)>/g)) {
    if (!ELEMENTS.has(m[1])) errors.push(`elemen ${m[1]}`)
    for (const a of m[2].matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) {
      if (!ATTRS.has(a[1])) errors.push(`atribut ${a[1]}`)
      if (a[1] !== 'xmlns' && /javascript:|data:|https?:|\/\/|url\((?!#)/i.test(a[2])) errors.push(`rujukan luar pada ${a[1]}`)
    }
  }
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  if (new Set(ids).size !== ids.length) errors.push('id ganda')
  for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) if (!ids.includes(m[1])) errors.push(`rujukan ${m[1]} tidak ada`)
  return errors
}
export const idsOf = (svg) => [...svg.matchAll(/<g id="([^"]+)"/g)].map((m) => m[1])
