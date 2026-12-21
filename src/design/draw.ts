import { scene } from './scenes.ts'
import { circle, line, para, path, rect, text, textWidth } from './svg.ts'
import type { TextOpt } from './svg.ts'
import type { DrawSpec, Rect, Tokens, ViewName } from './types.ts'

const TAG_PAD = 10

/** Menggambar isi satu area ke dalam kotaknya. Fungsi murni tanpa pengukuran DOM. */
export function drawSlot(spec: DrawSpec, r: Rect, t: Tokens, view: ViewName): string {
  const [x, y, w, h] = r
  const sm = view === 'narrow' || w < 300
  const body = sm ? Math.min(15, t.bodySize) : t.bodySize
  const small = sm ? 12 : Math.max(13, t.bodySize - 3)
  const head = sm ? Math.min(30, Math.max(24, t.headSize * 0.5)) : t.headSize
  const rad = t.radius
  const pad = sm ? 14 : Math.max(16, Math.min(28, t.space))
  const T = (px: number, py: number, s: string, o: Partial<TextOpt> = {}) =>
    text(px, py, s, { size: body, fill: t.ink, font: t.fontBody, ...o })
  const P = (px: number, py: number, pw: number, s: string, o: Partial<TextOpt> = {}, lh = 1.45, max = 99) =>
    para(px, py, pw, s, { size: body, fill: t.ink, font: t.fontBody, ...o }, lh, max)
  const H = { font: t.fontHead, weight: 700 }
  const panel = () =>
    (t.elevation === 'none' ? '' : rect(x + 1, y + (t.elevation === 'sedang' ? 6 : 3), w - 2, h, t.line, rad)) + rect(x, y, w, h, t.surface, rad, t.line)
  const button = (bx: number, by: number, bw: number, bh: number, label: string, main: boolean) =>
    rect(bx, by, bw, bh, main ? t.primary : t.surface, Math.min(rad, bh / 2), main ? '' : t.line, 1.5) +
    T(bx + bw / 2, by + bh / 2 + body * 0.35, label, { anchor: 'middle', weight: 600, fill: main ? t.onPrimary : t.ink, max: bw - 16 })
  const chip = (cx: number, cy: number, label: string, on: boolean, max = 400): [string, number] => {
    const cw = Math.min(max, textWidth(label, small, 500, t.fontBody) + 24)
    const ch = sm ? 30 : 34
    return [rect(cx, cy, cw, ch, on ? t.accent : t.surface, ch / 2, on ? t.ink : t.line, on ? 1.5 : 1) + T(cx + cw / 2, cy + ch / 2 + small * 0.35, label, { size: small, anchor: 'middle', weight: 500, fill: on ? t.onAccent : t.ink, max: cw - 10 }), cw]
  }
  const field = (fx: number, fy: number, fw: number, label: string, value: string): string =>
    T(fx, fy + small, label, { size: small, fill: t.muted, max: fw }) +
    rect(fx, fy + small + 8, fw, sm ? 38 : 44, t.canvas, Math.min(rad, 10), t.line, 1.5) +
    T(fx + 12, fy + small + 8 + (sm ? 38 : 44) / 2 + body * 0.35, value, { max: fw - 24 })

  switch (spec.d) {
    case 'nav': {
      let out = line(x, y + h, x + w, y + h, t.line)
      const cy = y + h / 2 + body * 0.35
      out += rect(x, y + h / 2 - 9, 18, 18, t.primary, 3) + T(x + 28, cy, spec.brand, { ...H, size: body + 1, max: sm ? w - 80 : 300 })
      if (sm) return out + [0, 6, 12].map((d) => rect(x + w - 26, y + h / 2 - 7 + d, 24, 2, t.ink)).join('')
      let px = x + w
      if (spec.cta) {
        const cw = textWidth(spec.cta, body, 600, t.fontBody) + 40
        px -= cw
        out += button(px, y + h / 2 - 20, cw, 40, spec.cta, true)
        px -= 28
      }
      for (const [i, item] of [...spec.items].reverse().entries()) {
        px -= textWidth(item, body, 500, t.fontBody)
        const active = i === spec.items.length - 1
        out += T(px, cy, item, { weight: 500, fill: active ? t.primary : t.ink })
        if (active) out += rect(px, y + h - 3, textWidth(item, body, 500, t.fontBody), 3, t.primary)
        px -= 32
      }
      return out
    }
    case 'scene': {
      const capH = spec.caption ? small + 14 : 0
      return scene(spec.v, x, y, w, h - capH, t) + (spec.caption ? T(x, y + h - 4, spec.caption, { size: small, fill: t.muted, max: w }) : '')
    }
    case 'hero': {
      let out = ''
      let cy = y
      const cx = spec.center ? x + w / 2 : x
      const anchor = spec.center ? 'middle' as const : 'start' as const
      if (spec.eyebrow) {
        out += T(cx, cy + small, spec.eyebrow, { size: small, fill: t.primary, weight: 600, anchor, max: w })
        cy += small + 12
      }
      const room = h - (cy - y) - (spec.sub ? body * 3.1 : 0)
      let size = head
      const lh = 1.1
      const count = (s: number) => Math.ceil(para(0, 0, w, spec.title, { size: s, fill: '', ...H }, lh)[1] / (s * lh) - 0.01)
      while (size > 20 && count(size) * size * lh > room) size -= 2
      const [a, ny] = P(cx, cy, w, spec.title, { ...H, size, anchor }, lh)
      out += a
      if (spec.sub) out += P(cx, ny + 10, spec.center ? w : Math.min(w, 620), spec.sub, { fill: t.muted, anchor }, 1.4, 2)[0]
      return out
    }
    case 'buttons': {
      const bh = sm ? 48 : Math.min(56, h)
      if (sm) return spec.labels.map((l, i) => button(x, y + i * (bh + 8), w, bh, l, i === 0 && !spec.quiet)).join('')
      let bx = x
      return spec.labels.map((l, i) => {
        const bw = Math.min(w / spec.labels.length - 8, textWidth(l, body, 600, t.fontBody) + 56)
        const out = button(bx, y + (h - bh) / 2, bw, bh, l, i === 0 && !spec.quiet)
        bx += bw + 14
        return out
      }).join('')
    }
    case 'metric': {
      const vs = Math.min(sm ? 30 : 44, h * 0.32, (w - pad * 2) / Math.max(4, spec.value.length * 0.62))
      return panel() + T(x + pad, y + pad + small, spec.label, { size: small, fill: t.muted, max: w - pad * 2 }) +
        T(x + pad, y + pad + small + 12 + vs, spec.value, { ...H, size: vs, max: w - pad * 2 }) +
        T(x + pad, y + pad + small + 22 + vs + small, spec.delta, { size: small, max: w - pad * 2, weight: 500 })
    }
    case 'line': case 'bars': {
      let out = panel() + T(x + pad, y + pad + body, spec.title, { ...H, max: w - pad * 2 }) + T(x + pad, y + pad + body + small + 8, spec.unit, { size: small, fill: t.muted })
      const top = y + pad + body + small + 34
      const bottom = y + h - pad - small - 10
      const left = x + pad + (sm ? 26 : 40)
      const right = x + w - pad
      const max = Math.max(...spec.values) * 1.12
      for (let g = 0; g <= 3; g++) {
        const gy = bottom - ((bottom - top) * g) / 3
        out += line(left, gy, right, gy, t.line) + T(left - 8, gy + 4, String(Math.round((max * g) / 3)), { size: small - 1, fill: t.muted, anchor: 'end' })
      }
      const step = (right - left) / spec.values.length
      const pts = spec.values.map((v, i): [number, number] => [left + step * (i + 0.5), bottom - ((bottom - top) * v) / max])
      if (spec.d === 'bars') {
        out += pts.map(([px, py], i) => rect(px - step * 0.3, py, step * 0.6, bottom - py, i === pts.length - 1 ? t.primary : t.accent, 3, t.ink, 1) + T(px, py - 8, String(spec.values[i]), { size: small, anchor: 'middle', weight: 600 })).join('')
      } else {
        const d = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join(' ')
        out += path(d, 'none', t.primary, 3) + pts.map(([px, py]) => circle(px, py, 4, t.surface, t.primary, 2.5)).join('')
        const last = pts[pts.length - 1] as [number, number]
        out += T(last[0], last[1] - 14, String(spec.values[spec.values.length - 1]).replace('.', ','), { size: small, weight: 700, anchor: 'middle' })
      }
      return out + pts.map(([px], i) => T(px, bottom + small + 8, spec.labels[i] ?? '', { size: small, fill: t.muted, anchor: 'middle' })).join('')
    }
    case 'table': {
      const cols = sm && spec.cols.length > 2 ? [0, spec.cols.length - 1] : spec.cols.map((_, i) => i)
      const lead = spec.check ? 34 : 0
      const weights = cols.map((c) => Math.max(8, ...[spec.cols[c] ?? '', ...spec.rows.map((q) => q[c] ?? '')].map((s) => Math.min(24, s.length))))
      const sum = weights.reduce((a, b) => a + b, 0)
      const inner = w - pad * 2 - lead
      const rh = Math.min(sm ? 50 : 64, (h - 6) / (spec.rows.length + 1))
      let out = panel()
      const rowAt = (ri: number, cells: string[], headRow: boolean) => {
        let cx = x + pad + lead
        const ty = y + rh * ri + rh / 2 + small * 0.35
        let o = ''
        if (spec.check) {
          const on = ri === 1 || ri === 4
          o += rect(x + pad, y + rh * ri + rh / 2 - 9, 18, 18, on ? t.primary : t.canvas, 3, on ? t.primary : t.muted, 1.5)
          if (on) o += path(`M${x + pad + 4} ${y + rh * ri + rh / 2} l4 4 l7 -8`, 'none', t.onPrimary, 2)
        }
        for (const [i, c] of cols.entries()) {
          const cw = (inner * (weights[i] ?? 1)) / sum
          o += T(cx, ty, cells[c] ?? '', { size: headRow ? small : sm ? 13 : body, fill: headRow ? t.muted : t.ink, weight: headRow || i === 0 ? 600 : 400, max: cw - 10 })
          cx += cw
        }
        return o + line(x + 1, y + rh * (ri + 1), x + w - 1, y + rh * (ri + 1), t.line)
      }
      out += rowAt(0, spec.cols, true)
      out += spec.rows.map((q, i) => rowAt(i + 1, q, false)).join('')
      return out
    }
    case 'rows': {
      let out = panel()
      let top = y
      if (spec.title) {
        out += T(x + pad, y + pad + body * 0.8, spec.title, { ...H, max: w - pad * 2 })
        top += pad + body + 10
      }
      const rh = Math.min(118, (y + h - top) / spec.items.length)
      out += spec.items.map(([title, meta, tag], i) => {
        const ry = top + rh * i
        const mid = ry + rh / 2
        const tw = Math.min(110, textWidth(tag, small, 500, t.fontBody) + TAG_PAD * 2)
        const sel = spec.selected === i
        let o = sel ? rect(x + 1, ry, w - 2, rh, t.accent) + rect(x + 1, ry, 5, rh, t.primary) : ''
        const ink = sel ? t.onAccent : t.ink
        const lx = x + pad + (spec.mark ? 44 : 0)
        if (spec.mark) o += rect(x + pad, mid - 15, 30, 30, t.accent, 6) + T(x + pad + 15, mid + 6, String(i + 1), { size: 15, weight: 700, anchor: 'middle', fill: t.onAccent })
        o += T(lx, mid - 3, title, { weight: 600, fill: ink, max: x + w - pad - tw - 14 - lx })
        o += T(lx, mid + small + 5, meta, { size: small, fill: sel ? ink : t.muted, max: x + w - pad - tw - 14 - lx })
        o += rect(x + w - pad - tw, mid - 14, tw, 28, t.surface, 14, t.ink) + T(x + w - pad - tw / 2, mid + small * 0.35, tag, { size: small, anchor: 'middle', max: tw - 12 })
        return o + (i ? line(x + 1, ry, x + w - 1, ry, t.line) : '')
      }).join('')
      return out
    }
    case 'tiles': {
      const cols = view === 'narrow' ? spec.cols[1] : spec.cols[0]
      const gap = sm ? 12 : 28
      const rowsN = Math.ceil(spec.items.length / cols)
      const tw = (w - gap * (cols - 1)) / cols
      const th = (h - gap * (rowsN - 1)) / rowsN
      const cap = body + small + 24
      return spec.items.map(([title, meta, v], i) => {
        const tx = x + (i % cols) * (tw + gap)
        const ty = y + Math.floor(i / cols) * (th + gap)
        return scene(v, tx, ty, tw, th - cap, t) + T(tx, ty + th - cap + body + 8, title, { weight: 600, max: tw }) + T(tx, ty + th - 4, meta, { size: small, fill: t.muted, max: tw })
      }).join('')
    }
    case 'form': {
      const cols = sm ? 1 : (spec.cols ?? 1)
      const gap = 16
      const fw = (w - pad * 2 - gap * (cols - 1)) / cols
      const fh = small + 8 + (sm ? 38 : 44) + (sm ? 10 : 14)
      let out = panel() + T(x + pad, y + pad + body, spec.title, { ...H, size: body + 3, max: w - pad * 2 })
      const top = y + pad + body + 18
      out += spec.fields.map(([l, v], i) => field(x + pad + (i % cols) * (fw + gap), top + Math.floor(i / cols) * fh, fw, l, v)).join('')
      if (spec.submit) out += button(x + pad, y + h - pad - (sm ? 44 : 50), w - pad * 2, sm ? 44 : 50, spec.submit, true)
      return out
    }
    case 'filters': {
      let out = panel() + T(x + pad, y + pad + body, spec.title, { ...H })
      let cy = y + pad + body + 20
      for (const [label, options] of spec.groups) {
        out += T(x + pad, cy + small, label, { size: small, fill: t.muted, weight: 600 })
        cy += small + 10
        let cx = x + pad
        for (const [i, o] of options.entries()) {
          const [, cw] = chip(0, 0, o, false, w - pad * 2)
          if (cx > x + pad && cx + cw > x + w - pad) { cx = x + pad; cy += 40 }
          out += chip(cx, cy, o, i === 0, w - pad * 2)[0]
          cx += cw + 8
        }
        cy += sm ? 42 : 56
      }
      return out
    }
    case 'search': {
      const sw = sm ? w : Math.min(w * 0.42, 380)
      const bh = sm ? 44 : Math.min(48, h)
      let out = rect(x, y, sw, bh, t.surface, Math.min(rad + 2, bh / 2), t.line, 1.5) + circle(x + 22, y + bh / 2 - 1, 6, 'none', t.ink, 2) + line(x + 26, y + bh / 2 + 4, x + 31, y + bh / 2 + 9, t.ink, 2) + T(x + 42, y + bh / 2 + body * 0.35, spec.placeholder, { fill: t.muted, max: sw - 54 })
      let cx = sm ? x : x + sw + 14
      const cy = sm ? y + bh + 12 : y + (bh - 34) / 2
      for (const [i, c] of spec.chips.entries()) {
        const [m, cw] = chip(cx, cy, c, i === 0)
        if (cx + cw > x + w) break
        out += m
        cx += cw + 8
      }
      return out
    }
    case 'article': {
      let out = ''
      let cy = y
      if (spec.title) {
        const [a, ny] = P(x, cy, w, spec.title, { ...H, size: sm ? 21 : 28 }, 1.2, 2)
        out += a
        cy = ny + 12
      }
      const limit = y + h
      for (const p of spec.paras) {
        const max = Math.floor((limit - cy) / (body * 1.55))
        if (max < 1) break
        const [a, ny] = P(x, cy, w, p, {}, 1.55, max)
        out += a
        cy = ny + 14
      }
      if (spec.quote && limit - cy > body * 3) {
        const [a, ny] = P(x + 22, cy + 6, w - 22, spec.quote, { ...H, size: body + 4 }, 1.35, Math.max(1, Math.floor((limit - cy - 6) / ((body + 4) * 1.35))))
        out += rect(x, cy + 8, 5, ny - cy - 4, t.primary) + a
      }
      return out
    }
    case 'math': {
      const size = sm ? 30 : 44
      const cy = y + h / 2 + (sm ? 16 : 22)
      const cx = x + w / 2
      const frac = (fx: number, [a, b]: [number, number]) =>
        T(fx, cy - 12, String(a), { size, anchor: 'middle', font: t.fontHead, weight: 500 }) + rect(fx - size * 0.55, cy - 2, size * 1.1, 3, t.ink) + T(fx, cy + size, String(b), { size, anchor: 'middle', font: t.fontHead, weight: 500 })
      const gap = size * 1.7
      return panel() + T(cx, y + pad + body, spec.prompt, { anchor: 'middle', fill: t.muted, max: w - pad * 2 }) + frac(cx - gap, spec.a) + T(cx, cy + size * 0.32, spec.op, { size, anchor: 'middle', font: t.fontHead }) + frac(cx + gap, spec.b)
    }
    case 'options': {
      const top = y + body + 18
      const gap = 10
      const oh = (h - (top - y) - gap * (spec.items.length - 1)) / spec.items.length
      return T(x, y + body, spec.title, { weight: 600 }) + spec.items.map((o, i) => {
        const oy = top + i * (oh + gap)
        const on = i === spec.selected
        return rect(x, oy, w, oh, on ? t.accent : t.surface, rad, on ? t.primary : t.line, on ? 2.5 : 1.5) + circle(x + 28, oy + oh / 2, 10, t.surface, on ? t.primary : t.muted, 2) + (on ? circle(x + 28, oy + oh / 2, 5, t.primary) : '') + T(x + 54, oy + oh / 2 + body * 0.35, o, { size: body + 2, weight: 500, fill: on ? t.onAccent : t.ink, max: w - 70 })
      }).join('')
    }
    case 'steps': {
      const k = spec.items.length
      if (spec.vertical && view === 'wide') {
        return spec.items.map((s, i) => {
          const on = i === spec.current
          const ry = y + i * 60
          return (on ? rect(x, ry, w, 48, t.accent, Math.min(rad, 12)) + rect(x, ry, 5, 48, t.primary) : '') + T(x + 20, ry + 24 + body * 0.35, s, { weight: on ? 700 : 500, fill: on ? t.onAccent : t.ink, max: w - 30 })
        }).join('') + line(x + w, y, x + w, y + h, t.line)
      }
      const cw = w / k
      return spec.items.map((s, i) => {
        const on = i === spec.current
        const px = x + cw * i
        return rect(px + 2, y + h - 8, cw - 4, 5, i <= spec.current ? t.primary : t.line, 2) + T(px + 4, y + h / 2 + 2, s, { size: small, weight: on ? 700 : 500, fill: on ? t.ink : t.muted, max: cw - 8 })
      }).join('')
    }
    case 'solution': {
      let out = rect(x, y, w, h, t.accent, rad) + T(x + pad, y + pad + body, spec.title, { ...H, size: body + 2, fill: t.onAccent, max: w - pad * 2 })
      let cy = y + pad + body + 18
      for (const [i, s] of spec.steps.entries()) {
        const left = Math.floor((y + h - 8 - cy) / (body * 1.35))
        if (left < 1) break
        const [a, ny] = P(x + pad + 28, cy, w - pad * 2 - 28, s, { fill: t.onAccent }, 1.35, left)
        out += T(x + pad, cy + body, `${i + 1}.`, { weight: 700, fill: t.onAccent }) + a
        cy = ny + 9
      }
      return out
    }
    case 'board': {
      const k = spec.cols.length
      const gap = 14
      if (sm) {
        const bh = (h - gap * (k - 1)) / k
        return spec.cols.map(([name, cards], i) => {
          const by = y + i * (bh + gap)
          const ch = (bh - 40) / 2 - 6
          return rect(x, by, w, bh, t.surface, rad, t.line) + T(x + 12, by + 24, `${name} · ${cards.length}`, { weight: 700, max: w - 24 }) + cards.map((c, j) => rect(x + 10, by + 36 + j * (ch + 6), w - 20, ch, t.canvas, 6, t.line) + T(x + 22, by + 36 + j * (ch + 6) + ch / 2 + 5, c, { size: 14, max: w - 44 })).join('')
        }).join('')
      }
      const cw = (w - gap * (k - 1)) / k
      return spec.cols.map(([name, cards], i) => {
        const cx = x + i * (cw + gap)
        return rect(cx, y, cw, h, t.surface, rad, t.line) + rect(cx, y, cw, 6, i === k - 1 ? t.primary : t.accent, 3) + T(cx + 16, y + 40, name, { ...H, max: cw - 60 }) + T(cx + cw - 16, y + 40, String(cards.length), { anchor: 'end', fill: t.muted }) + cards.map((c, j) => {
          const cy = y + 60 + j * 132
          return rect(cx + 12, cy, cw - 24, 118, t.canvas, 8, t.line) + P(cx + 26, cy + 12, cw - 52, c, { weight: 600 }, 1.3, 2)[0] + circle(cx + 36, cy + 94, 11, t.accent, t.ink) + T(cx + 56, cy + 99, ['Joko', 'Sari', 'Wawan'][(i + j) % 3] ?? '', { size: small, fill: t.muted })
        }).join('')
      }).join('')
    }
    case 'timeline': {
      const dw = sm ? 58 : 96
      const lx = x + dw + 12
      const rh = h / spec.items.length
      return line(lx, y + 10, lx, y + h - rh + 30, t.line, 3) + spec.items.map(([date, title, note], i) => {
        const ty = y + i * rh
        const done = note === 'Selesai'
        return T(x, ty + 20, date, { size: small, weight: 600, fill: t.muted, max: dw }) + circle(lx, ty + 15, 8, done ? t.primary : t.surface, t.primary, 3) + P(lx + 24, ty + 4, x + w - lx - 24, title, { weight: 600, size: sm ? body : body + 2 }, 1.25, rh > 78 ? 2 : 1)[0] + T(lx + 24, ty + 4 + (sm && textWidth(title, body, 600) > x + w - lx - 24 && rh > 78 ? body * 2.5 : body * 1.4) + small + 6, note, { size: small, fill: t.muted, max: x + w - lx - 24 })
      }).join('')
    }
    case 'artboard': {
      const aw = Math.min(w * 0.72, h * 0.74)
      const ah = aw * 1.22 > h * 0.9 ? h * 0.9 : aw * 1.22
      const ax = x + (w - aw) / 2
      const ay = y + (h - ah) / 2
      const u = aw / 100
      return rect(x, y, w, h, t.surface, rad, t.line) + rect(ax, ay, aw, ah, '#FFF3DA') + circle(ax + 62 * u, ay + 42 * u, 27 * u, '#FF8A5B') + rect(ax + 12 * u, ay + 34 * u, 40 * u, 46 * u, '#273B7A') + path(`M${ax + 12 * u} ${ay + 34 * u} l${20 * u} ${-18 * u} l${20 * u} ${18 * u} Z`, '#F2B84B') + rect(ax + 26 * u, ay + 58 * u, 12 * u, 22 * u, '#FFF3DA') + text(ax + 12 * u, ay + ah - 22 * u, 'Pasar', { size: 13 * u, fill: '#1D1B26', font: t.fontHead, weight: 700 }) + text(ax + 12 * u, ay + ah - 9 * u, 'Malam', { size: 13 * u, fill: '#1D1B26', font: t.fontHead, weight: 700 }) + rect(ax + 34 * u, ay + 14 * u, 56 * u, 56 * u, 'none', 0, t.accent, 2.5) + [[34, 14], [90, 14], [34, 70], [90, 70]].map(([a, b]) => rect(ax + (a ?? 0) * u - 5, ay + (b ?? 0) * u - 5, 10, 10, '#FFFFFF', 0, t.accent, 2)).join('')
    }
    case 'tools': {
      if (spec.vertical && view === 'wide') {
        const s = Math.min(76, h / spec.items.length - 8)
        return rect(x, y, w, h, t.surface, rad, t.line) + spec.items.map((l, i) => {
          const ty = y + 12 + i * (s + 10)
          const on = i === 1
          const c = on ? t.onAccent : t.ink
          const gx = x + w / 2
          const icons = [path(`M${gx - 8} ${ty + 12} l16 8 l-7 3 l-3 7 Z`, c), circle(gx, ty + 22, 10, 'none', c, 2.5), T(gx, ty + 32, 'T', { anchor: 'middle', size: 26, weight: 700, fill: c }), rect(gx - 11, ty + 12, 22, 18, 'none', 2, c, 2.5), circle(gx, ty + 22, 10, t.primary)]
          return (on ? rect(x + 8, ty, w - 16, s, t.accent, 8) : '') + (icons[i] ?? '') + T(gx, ty + s - 9, l, { size: 13, anchor: 'middle', fill: c, max: w - 12 })
        }).join('')
      }
      let cx = x + 12
      let cy = y
      const rowH = sm ? 46 : h
      let out = rect(x, y, w, h, t.surface, Math.min(rad, 12), t.line)
      for (const [i, l] of spec.items.entries()) {
        const lw = textWidth(l, body, 500, t.fontBody) + 24
        if (cx + lw > x + w - 6 && cx > x + 12) { cx = x + 12; cy += rowH }
        if (cy + rowH > y + h + 1) break
        const last = i === spec.items.length - 1
        out += (last ? rect(cx, cy + rowH / 2 - 18, lw, 36, t.canvas, 8, t.ink, 1.5) : '') + T(cx + lw / 2, cy + rowH / 2 + body * 0.35, l, { anchor: 'middle', weight: i === 0 || last ? 600 : 500, max: lw })
        cx += lw + (sm ? 4 : 12)
      }
      return out
    }
    case 'code': {
      const mono = "ui-monospace, 'DejaVu Sans Mono', Consolas, monospace"
      const fs = sm ? 13 : 17
      let out = panel() + T(x + pad, y + pad + small, spec.title, { size: small, fill: t.muted, font: mono })
      const top = y + pad + small + 18
      const lh = Math.min(fs * 2, (h - (top - y) - 8) / spec.lines.length)
      out += spec.lines.map((l, i) => text(x + pad, top + lh * i + fs, String(i + 1), { size: fs - 2, fill: t.muted, font: mono }) + (l ? text(x + pad + 32, top + lh * i + fs, l, { size: fs, fill: l.startsWith('#') || l.startsWith('>') ? t.primary : t.ink, font: mono, weight: l.startsWith('#') ? 700 : 400, max: w - pad * 2 - 36 }) : '')).join('')
      return out
    }
    case 'note': {
      const [a] = P(x + pad, y + pad + body + 12, w - pad * 2, spec.text, { fill: t.muted }, 1.4, Math.max(1, Math.floor((h - pad - body - 20) / (body * 1.4))))
      return panel() + T(x + pad, y + pad + body, spec.title, { ...H, max: w - pad * 2 }) + a
    }
    case 'toggles': {
      const top = y + pad + body + 16
      const rh = (y + h - 6 - top) / spec.items.length
      return panel() + T(x + pad, y + pad + body, spec.title, { ...H, size: body + 3, max: w - pad * 2 }) + spec.items.map(([l, d, on], i) => {
        const ry = top + rh * i
        const mid = ry + rh / 2
        const tx = x + w - pad - 52
        return line(x + pad, ry, x + w - pad, ry, t.line) + T(x + pad, mid - 2, l, { weight: 600, max: w - pad * 2 - 100 }) + T(x + pad, mid + small + 5, d, { size: small, fill: t.muted, max: w - pad * 2 - 100 }) + rect(tx, mid - 14, 52, 28, on ? t.primary : t.canvas, 14, on ? t.primary : t.muted, 2) + circle(on ? tx + 38 : tx + 14, mid, 9, on ? t.onPrimary : t.muted) + T(tx - 8, mid + small * 0.35, on ? 'Ya' : 'Tidak', { size: small, anchor: 'end' })
      }).join('')
    }
    case 'dialog': {
      const bh = sm ? 42 : 46
      let bx = x + pad
      return rect(x + 4, y + 6, w - 4, h - 6, t.line, rad) + rect(x, y, w - 4, h - 6, t.surface, rad, t.ink, 2) + T(x + pad, y + pad + body, spec.title, { ...H, size: body + 3, max: w - pad * 2 }) + P(x + pad, y + pad + body + 8, w - pad * 2, spec.text, { fill: t.muted, size: small + 1 }, 1.35, 2)[0] + spec.actions.map((l, i) => {
        const bw = Math.min((w - pad * 2 - 14) / 2, textWidth(l, body, 600, t.fontBody) + 36)
        const o = button(bx, y + h - 6 - pad * 0.7 - bh, bw, bh, l, i === 0)
        bx += bw + 10
        return o
      }).join('')
    }
    case 'person': {
      const s = Math.min(h - pad * 1.4, 72)
      return panel() + scene('potret', x + pad, y + (h - s) / 2, s, s, t) + T(x + pad + s + 16, y + h / 2 - 2, spec.name, { ...H, max: w - pad * 2 - s - 16 }) + T(x + pad + s + 16, y + h / 2 + small + 6, spec.role, { size: small, fill: t.muted, max: w - pad * 2 - s - 16 })
    }
    case 'footer': {
      let cx = x
      let out = ''
      for (const [i, l] of spec.items.entries()) {
        const lw = textWidth(l, small + 1, 500, t.fontBody)
        if (cx + lw > x + w && i) break
        out += T(cx, y + h / 2 + 5, l, { size: small + 1, weight: 500, fill: i === spec.items.length - 1 ? t.ink : t.primary, max: w })
        cx += lw + (sm ? 18 : 32)
      }
      return out
    }
  }
}
