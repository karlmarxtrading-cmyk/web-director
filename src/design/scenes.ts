import { circle, path, rect } from './svg.ts'
import type { SceneName, Tokens } from './types.ts'

/** Ilustrasi orisinal untuk contoh isi. Digambar dalam ruang 100 × 100 lalu diskalakan ke sisi terpendek kotak. */
export function scene(v: SceneName, x: number, y: number, w: number, h: number, t: Tokens): string {
  const base = Math.min(w, h) / 100
  const cx = x + w / 2
  const p = (d: string, fill: string, stroke = '', sw = 1) => {
    // d ditulis dalam ruang 100 dan diskalakan di sini agar tidak memakai transform.
    let i = 0
    const scaled = d.replace(/-?\d+(\.\d+)?/g, (m) => {
      const val = Number(m)
      const r = i % 2 === 0 ? cx + (val - 50) * base : y + h / 2 + (val - 50) * base
      i++
      return String(Math.round(r * 10) / 10)
    })
    return path(scaled, fill, stroke, sw)
  }
  const c = (px: number, py: number, r: number, fill: string) => circle(cx + (px - 50) * base, y + h / 2 + (py - 50) * base, r * base, fill)
  const bg = rect(x, y, w, h, t.accent)
  const floor = rect(x, y + h * 0.72, w, h * 0.28, t.surface)
  const pr = t.primary
  const ink = t.ink
  const art: Record<SceneName, string> = {
    vas: bg + floor + c(70, 30, 13, t.surface) + p('M42 30 L58 30 L57 40 C72 50 70 78 60 84 L40 84 C30 78 28 50 43 40 Z', pr) + p('M50 30 C48 18 40 14 34 8 M50 30 C52 16 60 14 63 6 M50 30 L50 5', 'none', ink, 1.6 * base) + c(34, 8, 3.4, t.surface) + c(63, 6, 3.4, pr) + c(50, 5, 3, ink) + p('M33 60 C44 65 56 65 67 60', 'none', t.accent, 2 * base),
    lengkung: rect(x, y, w, h, t.surface) + p('M14 95 L14 48 C14 4 86 4 86 48 L86 95 Z', pr) + p('M28 95 L28 52 C28 20 72 20 72 52 L72 95 Z', t.accent) + p('M42 95 L42 58 C42 40 58 40 58 58 L58 95 Z', ink) + c(78, 16, 6, t.accent),
    daun: bg + p('M38 74 L62 74 L58 94 L42 94 Z', pr) + p('M50 74 C48 50 34 36 20 34 C22 52 34 66 50 74 Z', ink) + p('M50 74 C50 46 60 24 80 20 C82 42 70 64 50 74 Z', pr) + p('M50 74 C44 44 46 20 50 8 C58 24 58 52 50 74 Z', t.surface) + p('M50 72 L50 18 M50 72 L74 28 M50 72 L26 38', 'none', t.accent, 1 * base),
    kursi: bg + floor + p('M30 16 C44 10 56 10 70 16 L66 54 L34 54 Z', pr) + p('M28 54 L72 54 L76 64 L24 64 Z', ink) + p('M28 64 L22 92 M72 64 L78 92 M38 64 L36 86 M62 64 L64 86', 'none', ink, 3 * base) + p('M40 22 L42 50 M50 20 L50 50 M60 22 L58 50', 'none', t.accent, 1.6 * base),
    bukit: rect(x, y, w, h, t.accent) + circle(x + w * 0.72, y + h * 0.3, Math.min(w, h) * 0.11, t.surface) + path(`M${x} ${y + h * 0.62} C${x + w * 0.2} ${y + h * 0.3} ${x + w * 0.34} ${y + h * 0.42} ${x + w * 0.5} ${y + h * 0.56} C${x + w * 0.68} ${y + h * 0.36} ${x + w * 0.86} ${y + h * 0.46} ${x + w} ${y + h * 0.6} L${x + w} ${y + h} L${x} ${y + h} Z`, pr) + path(`M${x} ${y + h * 0.8} C${x + w * 0.3} ${y + h * 0.62} ${x + w * 0.6} ${y + h * 0.9} ${x + w} ${y + h * 0.7} L${x + w} ${y + h} L${x} ${y + h} Z`, ink),
    buku: bg + floor + p('M20 28 L48 34 L48 82 L20 74 Z', pr) + p('M80 28 L52 34 L52 82 L80 74 Z', ink) + p('M26 42 L42 46 M26 52 L42 56 M58 46 L74 42 M58 56 L74 52', 'none', t.accent, 1.6 * base),
    cangkir: bg + floor + p('M28 40 L66 40 C66 66 60 80 47 80 C34 80 28 66 28 40 Z', pr) + p('M66 46 C82 44 80 66 62 64', 'none', pr, 4 * base) + p('M22 84 L74 84 L70 89 L26 89 Z', ink) + p('M38 32 C34 26 42 22 38 14 M52 32 C48 26 56 22 52 14', 'none', t.surface, 2 * base),
    kain: rect(x, y, w, h, t.surface) + p('M12 12 L88 12 L88 18 L12 18 Z', ink) + p('M18 18 C22 44 14 66 20 92 L46 92 C40 66 48 44 44 18 Z', pr) + p('M50 18 C54 44 46 66 52 92 L80 92 C74 66 84 44 80 18 Z', t.accent) + p('M28 18 C32 44 24 66 30 92 M62 18 C66 44 58 66 64 92', 'none', ink, 0.8 * base),
    peta: bg + p('M0 30 L30 22 L62 34 L100 24 M0 66 L36 58 L64 70 L100 60 M30 0 L36 100 M66 0 L62 100', 'none', t.surface, 4 * base) + p('M50 74 C34 52 38 34 50 34 C62 34 66 52 50 74 Z', pr) + c(50, 47, 5, t.surface),
    potret: bg + c(50, 38, 17, pr) + p('M18 96 C20 66 36 58 50 58 C64 58 80 66 82 96 Z', ink) + p('M33 36 C34 14 66 14 67 36 C58 30 44 30 33 36 Z', ink),
  }
  return art[v]
}
